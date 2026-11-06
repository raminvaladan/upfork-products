"""A filmstrip sheet from a drive.mjs --film run: 24 frames picked evenly over the part that moves,
cropped to the rail, each with its number and time. Frames where nothing changed are skipped.

Run: python -I film_sheet.py <film dir> <out.png> [--crop top,bottom] (in the frames' pixels)
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

src = Path(sys.argv[1])
out = Path(sys.argv[2])
crop = None
if "--crop" in sys.argv:
    a, b = sys.argv[sys.argv.index("--crop") + 1].split(",")
    crop = (int(a), int(b))
times = json.loads((src / "frames.json").read_text())
files = sorted(src.glob("*.jpg"))
ims = [np.asarray(Image.open(f).convert("L").resize((96, 208)), np.float32) for f in files]
moving = [k for k in range(1, len(ims)) if np.abs(ims[k] - ims[k - 1]).mean() > 0.15]
if not moving:
    moving = list(range(len(files)))
lo, hi = max(0, moving[0] - 1), min(len(files) - 1, moving[-1] + 1)
pick = [round(lo + (hi - lo) * i / 23) for i in range(24)]
tiles = []
for k in pick:
    im = Image.open(files[k]).convert("RGB")
    if crop:
        im = im.crop((0, crop[0], im.width, crop[1]))
    im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 92, 16), fill=(255, 255, 255))
    d.text((3, 2), f"{k}  {1000 * (times[k] - times[lo]):.0f} ms", fill=(0, 0, 0))
    tiles.append(im)
w, h = tiles[0].size
S = Image.new("RGB", (6 * (w + 6), 4 * (h + 6)), "white")
for i, t in enumerate(tiles):
    S.paste(t, ((i % 6) * (w + 6), (i // 6) * (h + 6)))
S.save(out)
print(out, S.size, f"frames {lo}-{hi} of {len(files)}")
