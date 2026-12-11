"""Cut Overture Maps streets and water around each sample venue into small JSON files.
Usage: python3 extract.py venues.json outdir
Overture data is ODbL (OpenStreetMap) and CDLA; credit 'Overture Maps Foundation, OpenStreetMap contributors'."""
import sys, json, math, os
from concurrent.futures import ThreadPoolExecutor
import pyarrow.fs as fs, pyarrow.parquet as pq, pyarrow.compute as pc
from shapely import wkb
from shapely.geometry import box

REL = 'overturemaps-us-west-2/release/2026-11-18.0'
S3 = fs.S3FileSystem(anonymous=True, region='us-west-2')
RAD = 0.125  # half-size of a cut in degrees of latitude (~14 km): main roads, water, parks
INNER = 0.032  # side streets only this close to the venue (~3.5 km)
MAJOR = {'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'rail'}

venues = json.load(open(sys.argv[1])); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
# One cut per cluster of nearby venues.
cuts = {}
for v in venues:
    k = f"{round(v['lat'] / 0.16)}_{round(v['lon'] / 0.16)}"
    c = cuts.setdefault(k, {'lat': v['lat'], 'lon': v['lon'], 'n': [], 'pts': []}); c['n'].append(v['name']); c['pts'].append((v['lat'], v['lon']))
for k, c in cuts.items():
    dl = RAD / max(math.cos(math.radians(c['lat'])), 0.2)
    c['box'] = (c['lon'] - dl, c['lat'] - RAD, c['lon'] + dl, c['lat'] + RAD)
print(len(cuts), 'cuts')

def plan(path):
    """Row groups of one file that touch any cut."""
    md = pq.ParquetFile(path, filesystem=S3).metadata
    names = [md.row_group(0).column(i).path_in_schema for i in range(md.num_row_groups and md.row_group(0).num_columns)]
    ix = {n: i for i, n in enumerate(names)}
    hits = []
    for g in range(md.num_row_groups):
        rg = md.row_group(g); st = lambda n: rg.column(ix[n]).statistics
        x0, x1, y0, y1 = st('bbox.xmin').min, st('bbox.xmax').max, st('bbox.ymin').min, st('bbox.ymax').max
        ks = [k for k, c in cuts.items() if c['box'][0] < x1 and c['box'][2] > x0 and c['box'][1] < y1 and c['box'][3] > y0]
        if ks: hits.append((path, g, ks))
    return hits

def files(kind):
    return [f.path for f in S3.get_file_info(fs.FileSelector(f'{REL}/{kind}')) if f.path.endswith('.parquet')]

def read(job, cols, keep):
    path, g, ks = job
    t = pq.ParquetFile(path, filesystem=S3).read_row_group(g, columns=cols)
    rows = t.to_pylist(); res = []
    for k in ks:
        bx = cuts[k]['box']; clip = box(*bx)
        for r in rows:
            b = r['bbox']
            if b['xmin'] > bx[2] or b['xmax'] < bx[0] or b['ymin'] > bx[3] or b['ymax'] < bx[1]: continue
            if not keep(r): continue
            try: geo = wkb.loads(r['geometry']).intersection(clip)
            except Exception: continue
            if geo.is_empty: continue
            res.append((k, r, geo))
    return res

def lines(geo):
    t = geo.geom_type
    if t == 'LineString': return [list(geo.coords)]
    if t in ('MultiLineString', 'GeometryCollection'): return [c for g in geo.geoms for c in lines(g)]
    return []
def rings(geo):
    t = geo.geom_type
    if t == 'Polygon': return [[list(geo.exterior.coords)] + [list(i.coords) for i in geo.interiors]]
    if t in ('MultiPolygon', 'GeometryCollection'): return [p for g in geo.geoms for p in rings(g)]
    return []

data = {k: {'c': [round(c['lat'], 5), round(c['lon'], 5)], 'roads': [], 'water': [], 'river': [], 'park': []} for k, c in cuts.items()}
q = lambda pts, c: [v for x, y in pts for v in (round((y - c[0]) * 1e5), round((x - c[1]) * 1e5))]

with ThreadPoolExecutor(24) as ex:
    for kind, cols, keep, sink in [
        ('theme=transportation/type=segment', ['names', 'subtype', 'class', 'geometry', 'bbox'], lambda r: r['subtype'] in ('road', 'rail'), 'roads'),
        ('theme=base/type=water', ['names', 'subtype', 'class', 'geometry', 'bbox'], lambda r: True, 'water'),
        ('theme=base/type=land_use', ['names', 'subtype', 'class', 'geometry', 'bbox'], lambda r: r['subtype'] in ('park', 'recreation', 'cemetery') or r['class'] in ('park', 'garden', 'grass'), 'park'),
    ]:
        jobs = [j for hs in ex.map(plan, files(kind)) for j in hs]
        print(kind, len(jobs), 'row groups')
        for res in ex.map(lambda j: read(j, cols, keep), jobs):
            for k, r, geo in res:
                d = data[k]; c = d['c']; nm = (r.get('names') or {}).get('primary') or ''
                if sink == 'roads':
                    cl = r['class'] if r['subtype'] == 'road' else 'rail'
                    if cl not in MAJOR:
                        b = r['bbox']
                        near = False
                        for cy, cx in cuts[k]['pts']:
                            dl = INNER / max(math.cos(math.radians(cy)), 0.2)
                            if not (b['xmin'] > cx + dl or b['xmax'] < cx - dl or b['ymin'] > cy + INNER or b['ymax'] < cy - INNER): near = True; break
                        if not near: continue
                    for ln in lines(geo): d['roads'].append([cl or 'unknown', nm, q(ln, c)])
                else:
                    for poly in rings(geo.simplify(0.00002)):
                        d[sink].append([q(rg, c) for rg in poly])
                    if sink == 'water':
                        for ln in lines(geo): d['river'].append([r['class'] or '', q(ln, c)])

idx = {}
for k, d in data.items():
    json.dump(d, open(f'{out}/{k}.json', 'w'), separators=(',', ':'))
    idx[k] = [d['c'][0], d['c'][1]]
    print(k, cuts[k]['n'][0], len(d['roads']), len(d['water']), len(d['park']), os.path.getsize(f'{out}/{k}.json') // 1024, 'KB')
json.dump(idx, open(f'{out}/index.json', 'w'))
