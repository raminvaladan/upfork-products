"""The hover shots side by side (hover_sheet.mjs): a row per theme, at rest first, then one per
pointed-at piece, the mouse marked with a small ring.

python -I hover_sheet.py <dir> <out.png> <marks file: lines "<theme>-<k> piece <n> <x> <y>">
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

d, out, marks = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3]).read_text(encoding="utf8").split("\n")
pos = {}
for line in marks:
    p = line.split()
    if len(p) == 5:
        pos[p[0]] = (int(p[3]), int(p[4]), p[2])
font = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 22)
rows = []
for theme in ("light", "dark"):
    shots = sorted(d.glob(f"{theme}-*.png"), key=lambda q: int(q.stem.split("-")[1]))
    row = []
    for q in shots:
        im = Image.open(q).convert("RGB")
        g = ImageDraw.Draw(im)
        key = q.stem
        if key in pos:
            x, y, n = pos[key]
            g.ellipse([2 * x - 9, 2 * y - 9, 2 * x + 9, 2 * y + 9], outline="#E0218A", width=3)
            label = f"{theme}: mouse on piece {n}"
        else:
            label = f"{theme}: at rest"
        g.rectangle([0, 0, im.width, 34], fill="#FFFFFF")
        g.text((10, 4), label, fill="#111111", font=font)
        row.append(im)
    rows.append(row)
w = max(sum(i.width for i in r) + 10 * (len(r) - 1) for r in rows)
h = sum(r[0].height for r in rows) + 10
sheet = Image.new("RGB", (w, h), "white")
y = 0
for r in rows:
    x = 0
    for im in r:
        sheet.paste(im, (x, y))
        x += im.width + 10
    y += r[0].height + 10
sheet.save(out)
print(out, sheet.size)
