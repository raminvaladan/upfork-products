"""Lays the looks' stills out in one labelled sheet: a column per look and scheme, a row per state.

python -I looks_sheet.py <out.png> <still.png …>   (still names: <look>-<scheme>-<state>.png)
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

NAMES = {"a": "a · Gallery", "b": "b · Linen", "c": "c · Concrete"}
out, files = sys.argv[1], [Path(f) for f in sys.argv[2:]]
cols = sorted({tuple(f.stem.split("-")[:2]) for f in files}, key=lambda c: (c[0], c[1] != "light"))
rows = [s for s in ("rail", "detail") if any(f.stem.endswith(s) for f in files)]
scale = 0.5
w, h = 780, 1688
cw, ch = int(w * scale), int(h * scale)
pad, head = 16, 56
sheet = Image.new("RGB", (pad + len(cols) * (cw + pad), head + len(rows) * (ch + pad)), "#FFFFFF")
draw = ImageDraw.Draw(sheet)
try:
    font = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 22)
except OSError:
    font = ImageFont.load_default()
for i, (look, scheme) in enumerate(cols):
    x = pad + i * (cw + pad)
    draw.text((x, 16), f"{NAMES.get(look, look)}, {scheme}", fill="#111111", font=font)
    for j, state in enumerate(rows):
        f = next((g for g in files if g.stem == f"{look}-{scheme}-{state}"), None)
        if f:
            sheet.paste(Image.open(f).convert("RGB").resize((cw, ch), Image.LANCZOS), (x, head + j * (ch + pad)))
sheet.save(out)
print(out, sheet.size)
