"""Sharp hillshade around each sample venue, from the AWS open terrain tiles (Terrarium, z10, ~150 m).
Usage: python3 relief.py public/streets/index.json public/relief
Writes <key>.jpg (1024 x 1024 grey, 50% = flat, same lighting as tools/hillshade.py) covering
lat +-SPAN, lon +-SPAN/cos(lat) around the region centre, and index.json {key: [lat, lon, span]}."""
import sys, json, math, os, io, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

# Two tiers: near (python3 relief.py idx out) and wide (python3 relief.py idx out wide: 12 degree boxes, z8 ~600 m, for country-level zoom).
WIDE = len(sys.argv) > 3 and sys.argv[3] == 'wide'
SPAN, Z, N, CL, PRE, Q = (6.0, 8, 2048, 9.0, 'w', 78) if WIDE else (1.0, 10, 1024, 1.4, '', 82)
cuts = json.load(open(sys.argv[1])); out = sys.argv[2]; os.makedirs(out, exist_ok=True)
regions = {}
for k, (lat, lon) in cuts.items():
    rk = f"{PRE}{round(lat / CL)}_{round(lon / CL)}"
    regions.setdefault(rk, []).append((lat, lon))
regions = {k: (sum(p[0] for p in v) / len(v), sum(p[1] for p in v) / len(v)) for k, v in regions.items()}
print(len(regions), 'regions')

cache = {}
def tile(x, y):
    x %= 2 ** Z
    if (x, y) in cache: return cache[(x, y)]
    url = f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png'
    for _ in range(3):
        try:
            a = np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(url, timeout=30).read())).convert('RGB')).astype(np.float32)
            break
        except Exception: a = None
    h = np.zeros((256, 256), np.float32) if a is None else a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    cache[(x, y)] = h; return h

def mx(lon): return (lon + 180) / 360 * 2 ** Z * 256
def my(lat):
    s = math.sin(math.radians(max(-85, min(85, lat))))
    return (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * 2 ** Z * 256

def build(item):
    k, (clat, clon) = item
    dl = SPAN / max(math.cos(math.radians(clat)), 0.25)
    lats = np.linspace(clat + SPAN, clat - SPAN, N); lons = np.linspace(clon - dl, clon + dl, N)
    X = np.array([mx(l) for l in lons]); Y = np.array([my(l) for l in lats])
    x0, x1 = int(X.min() // 256), int(X.max() // 256); y0, y1 = int(Y.min() // 256), int(Y.max() // 256)
    mos = np.vstack([np.hstack([tile(x, y) for x in range(x0, x1 + 1)]) for y in range(y0, y1 + 1)])
    gx = np.clip(X - x0 * 256, 0, mos.shape[1] - 1); gy = np.clip(Y - y0 * 256, 0, mos.shape[0] - 1)
    # Bilinear resample onto the lat/lon grid.
    ix, iy = np.floor(gx).astype(int), np.floor(gy).astype(int); fx, fy = gx - ix, gy - iy
    ix1, iy1 = np.minimum(ix + 1, mos.shape[1] - 1), np.minimum(iy + 1, mos.shape[0] - 1)
    a = mos[np.ix_(iy, ix)]; b = mos[np.ix_(iy, ix1)]; c = mos[np.ix_(iy1, ix)]; d = mos[np.ix_(iy1, ix1)]
    z = (a * (1 - fx) + b * fx) * (1 - fy)[:, None] + (c * (1 - fx) + d * fx) * fy[:, None]
    z = np.maximum(z, 0)  # sea floor stays flat; water is drawn from the coastline anyway
    py = 2 * SPAN / N * 111320; pxm = py * (dl / SPAN) * math.cos(math.radians(clat))
    ex = 7.0 if WIDE else 2.6  # coarser pixels flatten slopes: exaggerate more so hills read at country zoom
    dzdx = (np.roll(z, -1, 1) - np.roll(z, 1, 1)) / (2 * pxm) * ex
    dzdy = (np.vstack([z[1:], z[-1:]]) - np.vstack([z[:1], z[:-1]])) / (2 * py) * ex
    slope = np.arctan(np.hypot(dzdx, dzdy)); aspect = np.arctan2(dzdy, -dzdx)
    def shade(az, alt):
        az, alt = np.radians(360 - az + 90), np.radians(alt)
        return np.sin(alt) * np.cos(slope) + np.cos(alt) * np.sin(slope) * np.cos(az - aspect)
    s = 0.65 * shade(315, 40) + 0.2 * shade(270, 55) + 0.15 * shade(0, 55)
    flat = np.sin(np.radians(40)) * 0.65 + np.sin(np.radians(55)) * 0.35
    img = np.clip(128 + (s - flat) * 210, 0, 255).astype(np.uint8)
    Image.fromarray(img).save(f'{out}/{k}.jpg', quality=Q, optimize=True)
    return k, [round(clat, 4), round(clon, 4), SPAN]

with ThreadPoolExecutor(8) as ex:
    idx = dict(ex.map(build, regions.items()))
old = {} if not os.path.exists(f'{out}/index.json') else json.load(open(f'{out}/index.json'))
old = {k: v for k, v in old.items() if k.startswith('w') != WIDE}
old.update(idx); json.dump(old, open(f'{out}/index.json', 'w'))
print('done', len(idx))
