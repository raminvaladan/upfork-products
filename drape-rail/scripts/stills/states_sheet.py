"""Lay out the states sheet from states.mjs: one row per control, its states left to right, day and night side by side.

    python scripts/stills/states_sheet.py <states_dir> <look> <out.png>
"""
import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw

d, look, out = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3])
cols = []
for theme in ("light", "dark"):
    f = d / f"{look}-{theme}.json"
    if f.exists():
        cols.append((theme, json.loads(f.read_text())))
SCALE = 0.5  # the crops are at 2x
rows = {}
for theme, shots in cols:
    for s in shots:
        rows.setdefault(s["control"], {}).setdefault(theme, []).append(s)
LABEL_W, GAP, HEAD = 190, 14, 16
blocks = []
for control, by in rows.items():
    parts = []
    for theme, _ in cols:
        tiles = []
        for s in by.get(theme, []):
            im = Image.open(s["file"]).convert("RGB")
            im = im.resize((max(1, int(im.width * SCALE)), max(1, int(im.height * SCALE))), Image.LANCZOS)
            tiles.append((s["state"], im))
        parts.append(tiles)
    h = max((im.height for tiles in parts for _, im in tiles), default=40) + HEAD + 8
    w = LABEL_W + sum(sum(im.width + GAP for _, im in tiles) + 30 for tiles in parts)
    blk = Image.new("RGB", (w, h), (255, 255, 255))
    dr = ImageDraw.Draw(blk)
    dr.text((6, HEAD + 4), control, fill=(0, 0, 0))
    x = LABEL_W
    for tiles in parts:
        for state, im in tiles:
            dr.text((x, 2), state, fill=(80, 80, 80))
            blk.paste(im, (x, HEAD))
            x += im.width + GAP
        x += 30
    blocks.append(blk)
W = max(b.width for b in blocks)
H = sum(b.height + 10 for b in blocks) + 30
sheet = Image.new("RGB", (W, H), (255, 255, 255))
ImageDraw.Draw(sheet).text((6, 6), f"Hangline controls, look {look.upper()}: day on the left, night on the right of each row (real hovers, presses and keyboard focus)", fill=(0, 0, 0))
y = 30
for b in blocks:
    sheet.paste(b, (0, y))
    y += b.height + 10
sheet.save(out)
print(out, sheet.size)
