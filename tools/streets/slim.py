import json, glob, os
SRC, DST = os.environ.get('SRC', '/tmp/streets/out2'), os.environ.get('DST', '/tmp/streets/slim2')
from shapely.geometry import LineString, Polygon
from shapely.validation import make_valid
KEEP = {'motorway': 0, 'trunk': 1, 'primary': 2, 'secondary': 3, 'tertiary': 4, 'residential': 5, 'unclassified': 5, 'living_street': 5, 'pedestrian': 6, 'service': 7, 'rail': 8, 'unknown': 5}
def pts(a): return [(a[i + 1], a[i]) for i in range(0, len(a), 2)]
def enc(p):
    out, px, py = [], 0, 0
    for x, y in p: x, y = round(x), round(y); out += [y - py, x - px]; px, py = x, y
    return out
for f in glob.glob(SRC + '/*.json'):
    if f.endswith('index.json'): continue
    d = json.load(open(f)); names = {}; roads = []
    for cl, nm, a in d['roads']:
        if cl not in KEEP or len(a) < 4: continue
        # Tertiary roads and rail only in the middle of the cut (dense cities would be huge otherwise).
        if KEEP[cl] in (4, 8) and max(abs(a[0]), abs(a[1])) > 7000: continue
        ls = LineString(pts(a)).simplify(1.2 if KEEP[cl] >= 5 else 2.5)
        ni = names.setdefault(nm, len(names)) if nm else -1
        roads.append([KEEP[cl], ni, enc(ls.coords)])
    def polys(lst, min_area, tol):
        # Drop small ponds and pocket parks, simplify, and repair: a self-crossing ring triangulates into long wedges.
        o = []
        for poly in lst:
            if len(poly[0]) < 8: continue
            try:
                P = Polygon(pts(poly[0]), [pts(r) for r in poly[1:] if len(r) >= 8])
                P = make_valid(P.simplify(tol, preserve_topology=True))
            except Exception: continue
            parts = [P] if P.geom_type == 'Polygon' else [g for g in getattr(P, 'geoms', []) if g.geom_type == 'Polygon']
            for g in parts:
                if g.area < min_area: continue
                rs = [enc(g.exterior.coords[:-1])] + [enc(h.coords[:-1]) for h in g.interiors if Polygon(h).area >= min_area / 4]
                if len(rs[0]) >= 6: o.append(rs)
        return o
    river = [[c, enc(LineString(pts(a)).simplify(3).coords)] for c, a in d['river'] if len(a) >= 4 and c in ('river', 'canal')]
    s = {'c': d['c'], 'n': list(names), 'r': roads, 'w': polys(d['water'], 6000, 3), 'v': river, 'p': polys(d['park'], 25000, 4)}
    json.dump(s, open(DST + '/' + os.path.basename(f), 'w'), separators=(',', ':'))
import shutil; shutil.copy(SRC + '/index.json', DST + '/index.json')
