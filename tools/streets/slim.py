import json, glob, os
from shapely.geometry import LineString, Polygon
KEEP = {'motorway': 0, 'trunk': 1, 'primary': 2, 'secondary': 3, 'tertiary': 4, 'residential': 5, 'unclassified': 5, 'living_street': 5, 'pedestrian': 6, 'service': 7, 'rail': 8, 'unknown': 5}
def pts(a): return [(a[i + 1], a[i]) for i in range(0, len(a), 2)]
def enc(p):
    out, px, py = [], 0, 0
    for x, y in p: x, y = round(x), round(y); out += [y - py, x - px]; px, py = x, y
    return out
for f in glob.glob('/tmp/streets/out/*.json'):
    if f.endswith('index.json'): continue
    d = json.load(open(f)); names = {}; roads = []
    for cl, nm, a in d['roads']:
        if cl not in KEEP or len(a) < 4: continue
        ls = LineString(pts(a)).simplify(1.2)
        ni = names.setdefault(nm, len(names)) if nm else -1
        roads.append([KEEP[cl], ni, enc(ls.coords)])
    def polys(lst):
        o = []
        for poly in lst:
            rs = [enc(Polygon(pts(r)).exterior.simplify(2).coords) for r in poly if len(r) >= 8]
            if rs and len(rs[0]) >= 8: o.append(rs)
        return o
    river = [[c, enc(LineString(pts(a)).simplify(2).coords)] for c, a in d['river'] if len(a) >= 4]
    s = {'c': d['c'], 'n': list(names), 'r': roads, 'w': polys(d['water']), 'v': river, 'p': polys(d['park'])}
    json.dump(s, open('/tmp/streets/slim/' + os.path.basename(f), 'w'), separators=(',', ':'))
import shutil; shutil.copy('/tmp/streets/out/index.json', '/tmp/streets/slim/index.json')
