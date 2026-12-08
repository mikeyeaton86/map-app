# Colour grade for NASA Blue Marble: deep navy oceans and a gentle shadow lift. Per-pixel, so tiles match the base.
import sys
from PIL import Image
import numpy as np
Image.MAX_IMAGE_PIXELS = None
def grade(im):
    a = np.asarray(im).astype(np.float32) / 255
    navy = np.array([22, 44, 78], np.float32) / 255
    lum = a.mean(axis=2, keepdims=True)
    blueish = np.clip((a[..., 2:3] - a[..., 0:1]) * 10 + 0.3, 0, 1)
    w = np.clip(1 - lum / 0.16, 0, 1) ** 1.5 * blueish
    b = np.clip(a + (navy - a) * w * 0.85, 0, 1) ** 0.92
    return Image.fromarray((b * 255 + 0.5).astype(np.uint8))
src = Image.open(sys.argv[1]); src.load()
out = sys.argv[2]
grade(src.resize((8192, 4096), Image.LANCZOS)).save(out + 'earth-8k.jpg', quality=88, optimize=True, progressive=True)
grade(src.resize((4096, 2048), Image.LANCZOS)).save(out + 'earth-blue-marble.jpg', quality=90, optimize=True, progressive=True)
for j in range(4):
    for i in range(8):
        grade(src.crop((i * 2700, j * 2700, (i + 1) * 2700, (j + 1) * 2700))).save(out + f'bm/{j}-{i}.jpg', quality=86, optimize=True)
