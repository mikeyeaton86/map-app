# Crops a transparent render and adds a white die-cut border plus a soft drop shadow.
import sys
from PIL import Image, ImageFilter, ImageChops
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGBA')
im = im.crop(im.getbbox())
pad = 40
canvas = Image.new('RGBA', (im.width + pad * 2, im.height + pad * 2), (0, 0, 0, 0))
canvas.paste(im, (pad, pad), im)
a = canvas.getchannel('A').point(lambda v: 255 if v > 40 else 0)
edge = a.filter(ImageFilter.MaxFilter(23)).filter(ImageFilter.GaussianBlur(1.2)).point(lambda v: 255 if v > 110 else 0).filter(ImageFilter.GaussianBlur(0.8))
white = Image.new('RGBA', canvas.size, (255, 255, 255, 0)); white.putalpha(edge)
out = Image.alpha_composite(white, canvas)
out = out.crop(out.getbbox())
out.thumbnail((420, 420), Image.LANCZOS)
out.save(dst, optimize=True)
