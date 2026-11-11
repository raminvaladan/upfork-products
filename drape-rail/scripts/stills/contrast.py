"""Contrast of every visible text against the real pixels behind it (L-SB37). Reads .review/contrast/.

    node scripts/stills/contrast.mjs && python scripts/stills/contrast.py

For each text box: the worst 1% of the background pixels (the ones closest in luminance to the text) against
the text's own colour. 4.5:1 is required, 3:1 for large text (24 px, or 18.66 px bold).
"""
import json
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image

import os
D = Path(__file__).resolve().parents[2] / ".review" / (f"contrast-{os.environ['HL_LOOK']}" if os.environ.get("HL_LOOK") else "contrast")


def lum(rgb):
    c = np.asarray(rgb, np.float64) / 255.0
    c = np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2]


def parse(color):
    m = re.findall(r"[\d.]+", color)
    return [float(v) for v in m[:3]], (float(m[3]) if len(m) > 3 else 1.0)


worst_all = []
fails = 0
for name in json.loads((D / "index.json").read_text()):
    img = np.asarray(Image.open(D / f"{name}-bg.png").convert("RGB")).astype(np.float64)
    texts = json.loads((D / f"{name}.json").read_text())
    worst = None
    for t in texts:
        (r, g, b), a = parse(t["color"])
        x0, y0 = max(0, int(t["x"])), max(0, int(t["y"]))
        x1, y1 = min(img.shape[1], int(t["x"] + t["w"]) + 1), min(img.shape[0], int(t["y"] + t["h"]) + 1)
        if x1 <= x0 or y1 <= y0:
            continue
        bg = img[y0:y1, x0:x1].reshape(-1, 3)
        # a translucent text colour is drawn over the background: blend it per pixel
        fg = np.array([r, g, b]) * a + bg * (1 - a)
        lf, lb = lum(fg), lum(bg)
        ratio = (np.maximum(lf, lb) + 0.05) / (np.minimum(lf, lb) + 0.05)
        low = float(np.percentile(ratio, 1))
        large = t["size"] >= 24 or (t["size"] >= 18.66 and t["weight"] >= 700)
        need = 3.0 if large else 4.5
        if worst is None or low / need < worst[0] / worst[1]:
            worst = (low, need, t["text"])
        if low < need:
            fails += 1
            print(f"FAIL {name}: '{t['text']}' {low:.2f}:1 < {need}:1 ({t['color']}, {t['size']}px)")
    if worst:
        worst_all.append((name, worst))
for name, (low, need, text) in worst_all:
    print(f"{name:34} lowest {low:5.2f}:1 (needs {need}) '{text}'")
print("failures:", fails)
sys.exit(1 if fails else 0)
