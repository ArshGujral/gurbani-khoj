"""Cuts the Gurbani Khoj logo (assets/images/logo/source.png) into clean transparent layers (arc, pages,
onkar, covers) for the animated logo, and draws every app and website icon from it.
Run: python -I scripts/make-logo.py"""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
src = root / 'assets/images/logo/source.png'
images, logo_dir, public = root / 'assets/images', root / 'assets/images/logo', root / 'public'
BG = (253, 246, 236)
DARK = (57, 51, 50)
ORANGE = (234, 136, 38)
BOX = (225, 265, 1030, 905)  # the mark, inside the rounded tile and away from its shadow

im = Image.open(src).convert('RGB')
w, h = BOX[2] - BOX[0], BOX[3] - BOX[1]
layers = {k: Image.new('RGBA', (w, h), (0, 0, 0, 0)) for k in ('arc', 'pages', 'onkar', 'covers')}
px = im.load()
lp = {k: v.load() for k, v in layers.items()}
for y in range(h):
    for x in range(w):
        r, g, b = px[x + BOX[0], y + BOX[1]]
        a = (BG[2] - b) / (BG[2] - 44)
        if a < 0.06:
            continue
        a = min(1.0, a)
        r_dark = BG[0] - a * (BG[0] - DARK[0])
        r_orange = BG[0] - a * (BG[0] - ORANGE[0])
        is_orange = abs(r - r_orange) < abs(r - r_dark)
        yy = y + BOX[1]
        if is_orange:
            key, col = ('arc' if yy < 640 else 'pages'), ORANGE
        else:
            key, col = ('onkar' if yy < 728 else 'covers'), DARK
        lp[key][x, y] = (*col, round(a * 255))

full = Image.new('RGBA', (w, h), (0, 0, 0, 0))
for k in ('arc', 'pages', 'covers', 'onkar'):
    full = Image.alpha_composite(full, layers[k])
bbox = full.getbbox()
pad = 8
crop = (max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(w, bbox[2] + pad), min(h, bbox[3] + pad))
for k, layer in layers.items():
    for folder in (logo_dir, public / 'logo'):
        layer.crop(crop).save(folder / f'{k}.png', optimize=True)
mark = full.crop(crop)
# the book in halves, split at its spine, so the animation can open it like a real book
spine_x = None
covers = layers['covers'].crop(crop)
alpha = covers.getchannel('A')
for y in range(covers.height - 1, -1, -1):
    xs = [x for x in range(covers.width) if alpha.getpixel((x, y)) > 128]
    if xs:
        spine_x = (min(xs) + max(xs) + 1) // 2
        print('spine', spine_x, y, 'of', covers.size)
        break
for k in ('covers', 'pages'):
    layer = layers[k].crop(crop)
    for side, box in (('left', (0, 0, spine_x, layer.height)), ('right', (spine_x, 0, layer.width, layer.height))):
        half = Image.new('RGBA', layer.size, (0, 0, 0, 0))
        half.paste(layer.crop(box), box[:2])
        for folder in (logo_dir, public / 'logo'):
            half.save(folder / f'{k}-{side}.png', optimize=True)
for folder in (logo_dir, public / 'logo'):
    mark.save(folder / 'mark.png', optimize=True)
print('mark size', mark.size)

def on_tile(size, scale, bg=(253, 246, 236, 255), lift=0.02):
    tile = Image.new('RGBA', (size, size), bg)
    mw = round(size * scale)
    mh = round(mark.height * mw / mark.width)
    m = mark.resize((mw, mh), Image.LANCZOS)
    tile.alpha_composite(m, ((size - mw) // 2, round((size - mh) / 2 - size * lift)))
    return tile

on_tile(1024, 0.70).convert('RGB').save(images / 'icon.png')
on_tile(180, 0.72).convert('RGB').save(public / 'apple-touch-icon.png')
on_tile(512, 0.70).convert('RGB').save(public / 'icon-512.png')
on_tile(48, 0.84, lift=0).save(images / 'favicon.png')
on_tile(1024, 0.56, bg=(0, 0, 0, 0), lift=0).save(images / 'android-icon-foreground.png')
Image.new('RGBA', (1024, 1024), (253, 246, 236, 255)).save(images / 'android-icon-background.png')
mono = on_tile(1024, 0.56, bg=(0, 0, 0, 0), lift=0)
alpha = mono.getchannel('A')
Image.merge('RGBA', (alpha.point(lambda _: 0),) * 3 + (alpha,)).save(images / 'android-icon-monochrome.png')
mark.resize((600, round(mark.height * 600 / mark.width)), Image.LANCZOS).save(images / 'splash-icon.png')
