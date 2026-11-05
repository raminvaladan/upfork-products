#!/usr/bin/env python3
"""Numbers from a still of the night wall, read from its pixels.

    python scripts/stills/measure.py .review/p1

 1. Glow edges: largest step between neighbouring pixels along and across a lit strip's glow, on bare wall.
    The rule: no jump of 20 levels between neighbours, so there is no edge to see.
 2. Wall per focus state: median level of a patch of bare wall far from the strip, for all ten focus stills.
    The wall must stay one wall: the exposure follows the state, not the shoe.
 3. Dim tails: distinct levels in a long run of wall, to show the dither is not banding.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

D = Path(sys.argv[1])
report = {}


def load(name):
    return np.asarray(Image.open(D / name).convert("RGB"), np.int16)


hover = load("night-hover-02.png")
h, w, _ = hover.shape
s = w / 1440  # stills are at 2x
# The lit shelf is the third in the top row. Below its slab is bare wall down to the next row's shoes.
col_x = int(720 * s)
col = hover[int(440 * s) : int(570 * s), col_x]
# Across the glow, along a line below the slab, between the captions and the next row.
row_y = int(470 * s)
row = hover[row_y, int(300 * s) : int(1150 * s)]
report["glow_across_max_step"] = int(np.abs(np.diff(col, axis=0)).max())
report["glow_along_max_step"] = int(np.abs(np.diff(row, axis=0)).max())
report["glow_peak_rgb_below_slab"] = [int(v) for v in hover[int(445 * s), col_x]]
report["wall_far_rgb"] = [int(v) for v in np.median(hover[int(470 * s) : int(490 * s), int(60 * s) : int(160 * s)].reshape(-1, 3), axis=0)]

# Wall under each focused shelf: the same patch of screen, away from the shoe and its glow.
walls = []
for i in range(10):
    f = load(f"night-focus-{i:02d}.png")
    patch = f[int(60 * s) : int(140 * s), int(1180 * s) : int(1400 * s)].reshape(-1, 3)
    walls.append([int(v) for v in np.median(patch, axis=0)])
report["night_focus_wall_rgb_far_corner"] = walls
spread = np.array(walls).max(axis=0) - np.array(walls).min(axis=0)
report["night_focus_wall_spread"] = [int(v) for v in spread]

# Dim tail: green channel along a long run towards the top right of a focus still.
f = load("night-focus-02.png")
tail = f[int(60 * s), int(900 * s) : int(1420 * s), 1]
steps = np.abs(np.diff(tail))
report["dim_tail_levels"] = int(len(np.unique(tail)))
report["dim_tail_max_step"] = int(steps.max())

print(json.dumps(report, indent=1))
