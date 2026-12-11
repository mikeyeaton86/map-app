# Bakes the plaster-relief hillshade from NASA's 10800 x 5400 topography map.
# Output is grey, 50% = flat, so the page can soft-light it over any palette colour.
import sys
import numpy as np
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS = None
src, dst = sys.argv[1], sys.argv[2]
W = int(sys.argv[3]) if len(sys.argv) > 3 else 8192
H = W // 2
im = Image.open(src).convert('L').resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.7))
z = np.asarray(im).astype(np.float32) / 255 * 8800  # metres, roughly
px = 40075000 / W                                    # metres per pixel at the equator
lat = np.linspace(90, -90, H)[:, None] * np.pi / 180
dzdx = (np.roll(z, -1, 1) - np.roll(z, 1, 1)) / (2 * px * np.maximum(np.cos(lat), 0.45))
dzdy = (np.vstack([z[1:], z[-1:]]) - np.vstack([z[:1], z[:-1]])) / (2 * px)
ex = float(sys.argv[4]) if len(sys.argv) > 4 else 18.0  # vertical exaggeration
dzdx *= ex; dzdy *= ex
slope = np.arctan(np.hypot(dzdx, dzdy))
aspect = np.arctan2(dzdy, -dzdx)
def shade(az, alt):
    az, alt = np.radians(360 - az + 90), np.radians(alt)
    return np.sin(alt) * np.cos(slope) + np.cos(alt) * np.sin(slope) * np.cos(az - aspect)
s = 0.65 * shade(315, 40) + 0.2 * shade(270, 55) + 0.15 * shade(0, 55)
flat = np.sin(np.radians(40)) * 0.65 + np.sin(np.radians(55)) * 0.35
out = np.clip(128 + (s - flat) * 210, 0, 255).astype(np.uint8)
Image.fromarray(out).save(dst, quality=84, optimize=True)
