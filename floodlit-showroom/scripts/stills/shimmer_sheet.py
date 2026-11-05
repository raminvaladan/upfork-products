#!/usr/bin/env python3
"""Reads the slab-edge crops from a frame-by-frame walk. Writes a sheet to look at, and prints what can be measured.

    python scripts/stills/shimmer_sheet.py .review/p2/shimmer .review/p2/shimmer-sheet.png

Shimmer is an edge flickering from frame to frame while it barely moves. The crop follows the slab, so while the
camera glides or settles, a clean edge changes little between two frames. For each pair of neighbouring frames this
reports how far the brightest line moved against how much its brightness changed.
"""
import glob
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

files = sorted(glob.glob(str(Path(sys.argv[1]) / "f*.png")))
imgs = [np.asarray(Image.open(f).convert("L"), np.float32) for f in files]
cols = 5
h, w = imgs[0].shape
sheet = Image.new("L", (cols * (w + 6), (len(files) // cols + 1) * (h + 18)), 40)
d = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    x, y = (i % cols) * (w + 6), (i // cols) * (h + 18)
    sheet.paste(Image.open(f).convert("L"), (x, y + 14))
    d.text((x + 2, y), Path(f).stem, fill=220)
sheet.save(sys.argv[2])

# The settle: the last frames, when the camera moves by less than a pixel per frame.
tail = imgs[-14:]  # the crop stands still for these
worst = 0.0
for a, b in zip(tail, tail[1:]):
    worst = max(worst, float(np.abs(a - b).max()))
print("settling frames:", len(tail), "largest change of any pixel between two neighbouring frames:", round(worst, 1), "levels")
line = np.stack([im.max(axis=1) for im in tail])  # brightest pixel per row, per frame
print("brightest edge, frame to frame, largest change:", round(float(np.abs(np.diff(line, axis=0)).max()), 1), "levels")
# Shimmer proper: a pixel going up, down, up again. Motion moves a pixel one way; only flicker reverses repeatedly.
stack = np.stack(tail)
d = np.diff(stack, axis=0)
strong = np.abs(d) > 6
flips = ((d[1:] * d[:-1] < 0) & strong[1:] & strong[:-1]).sum(axis=0)
print("pixels reversing strongly 3 or more times in the settle:", int((flips >= 3).sum()), "of", flips.size)
print("sheet", sys.argv[2], sheet.size)
