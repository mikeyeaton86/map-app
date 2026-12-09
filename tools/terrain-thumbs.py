# Renders the terrain picker thumbnails (public/tpl/terrain-<style>.png): a close, lit view of the
# globe over the Alps and Mediterranean, so each style's character (flat, relief, borders) reads at 56px.
# Usage: python3 tools/terrain-thumbs.py
import numpy as np
from PIL import Image

N = 224  # rendered at 4x the 56px display size
LAT0, LON0, ZOOM = np.radians(45), np.radians(12), 4.2  # centre and how far in

def render(tex, lines=None, line_col=None):
    W, H = tex.shape[1], tex.shape[0]
    ys, xs = np.mgrid[0:N, 0:N]
    u = (xs - N / 2 + .5) / (N / 2) / ZOOM
    v = -(ys - N / 2 + .5) / (N / 2) / ZOOM
    rr = u * u + v * v
    inside = rr <= 1
    z = np.sqrt(np.clip(1 - rr, 0, 1))
    # inverse orthographic projection
    lat = np.arcsin(np.clip(z * np.sin(LAT0) + v * np.cos(LAT0), -1, 1))
    lon = LON0 + np.arctan2(u, z * np.cos(LAT0) - v * np.sin(LAT0))
    px = (((np.degrees(lon) + 180) % 360) / 360 * W).astype(int) % W
    py = np.clip(((90 - np.degrees(lat)) / 180 * H).astype(int), 0, H - 1)
    img = tex[py, px].astype(float)
    if lines is not None:
        a = np.clip(lines[py, px, 0:1].astype(float) / 255 * 1.15, 0, 1)
        img = img * (1 - a) + np.array(line_col, float) * a
    # soft studio light from the upper left
    light = 0.82 + 0.18 * np.clip(-u * 0.4 + v * 0.5 + z * 0.75, 0, 1)
    img = img * light[..., None]
    out = np.zeros((N, N, 4), np.uint8)
    out[..., :3] = np.clip(img, 0, 255).astype(np.uint8)
    out[..., 3] = np.where(inside, 255, 0)
    return Image.fromarray(out, 'RGBA').resize((112, 112), Image.LANCZOS)

load = lambda f: np.asarray(Image.open(f).convert('RGB'))
render(load('public/tex/terrain-flat-8k.jpg')).save('public/tpl/terrain-flat.png')
render(load('public/tex/terrain-relief-8k.jpg')).save('public/tpl/terrain-relief.png')
render(load('public/tex/terrain-outline-8k.jpg'), load('public/tex/terrain-lines-8k.jpg'), (111, 135, 150)).save('public/tpl/terrain-outline.png')
print('ok')
