# Genereaza logo.png si iconitele din tools/logo-original.jpg: python tools/images.py (necesita Pillow)
from PIL import Image, ImageDraw, ImageFilter

src = Image.open('tools/logo-original.jpg').convert('RGB')
w, h = src.size
# Fundalul alb legat de colturi devine transparent; marginea se restrange ca sa nu ramana contur alb.
key = src.copy()
for xy in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
    ImageDraw.floodfill(key, xy, (255, 0, 255), thresh=120)
mask = Image.new('L', (w, h), 255)
mask.putdata([0 if p == (255, 0, 255) else 255 for p in key.getdata()])
mask = mask.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1))
logo = src.convert('RGBA')
logo.putalpha(mask)
x0, y0, x1, y1 = mask.getbbox()
side = max(x1 - x0, y1 - y0)
sq = Image.new('RGBA', (side, side), (0, 0, 0, 0))
sq.paste(logo.crop((x0, y0, x1, y1)), ((side - x1 + x0) // 2, (side - y1 + y0) // 2))
sq.resize((900, 900), Image.LANCZOS).quantize(256, method=Image.Quantize.FASTOCTREE).save('logo.png', optimize=True)

# Iconitele: doar paleta cu casti, pe bleumarin (textul e ilizibil la dimensiune mica).
bg = Image.new('RGBA', (w, h), (5, 22, 60, 255))
bg.alpha_composite(logo)
s = w / 1254
icon = bg.crop(tuple(round(v * s) for v in (155, 0, 1095, 940))).convert('RGB')
for name, size in [('icon-512.png', 512), ('icon-192.png', 192), ('apple-touch-icon.png', 180)]:
    icon.resize((size, size), Image.LANCZOS).save(name, optimize=True)
print(src.size, (x0, y0, x1, y1))
