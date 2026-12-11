"""Draws the app icon: a kesri tile with the Gurmukhi letter ਖ (for Khoj). Run: python -I scripts/make-icon.py"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parent.parent
font_path = root / 'node_modules/@expo-google-fonts/noto-sans-gurmukhi/700Bold/NotoSansGurmukhi_700Bold.ttf'
SIZE = 1024
KESRI = (194, 98, 14)
PAPER = (251, 247, 240)

def draw(size: int, rounded: bool) -> Image.Image:
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0) if rounded else KESRI)
    d = ImageDraw.Draw(img)
    if rounded:
        d.rounded_rectangle([0, 0, size - 1, size - 1], radius=size // 5, fill=KESRI)
    font = ImageFont.truetype(str(font_path), int(size * 0.62))
    d.text((size / 2, size * 0.47), 'ਖ', font=font, fill=PAPER, anchor='mm')
    return img

out = root / 'assets/images'
draw(SIZE, False).convert('RGB').save(out / 'icon.png')
draw(180, False).convert('RGB').save(root / 'public/apple-touch-icon.png')
draw(512, False).convert('RGB').save(root / 'public/icon-512.png')
draw(48, True).save(out / 'favicon.png')
print('icons written', file=sys.stderr)
