"""How far each shoe moves when the canvas takes over from the poster. The brief allows 2 px.

Compares the edges of each shoe in the two photographs that `everywhere.mjs jump` takes, one with the posters and one
with the canvas. Lighting differs between them, edges do not, so the best offset is where the edges line up.
"""
import json
import pathlib
import sys

import cv2
import numpy as np

root = pathlib.Path(__file__).resolve().parents[2] / ".review" / "p4" / "jump"
sheet = json.loads((root / "sheet.json").read_text())
SEARCH = 8
worst = 0.0
for entry in sheet:
    canvas = cv2.imread(str(root / f"{entry['name']}-canvas.png"), cv2.IMREAD_GRAYSCALE).astype(np.float32)
    poster = cv2.imread(str(root / f"{entry['name']}-poster.png"), cv2.IMREAD_GRAYSCALE).astype(np.float32)
    h, w = canvas.shape
    offsets = []
    for x0, y0, x1, y1 in entry["cards"]:
        X0, Y0, X1, Y1 = int(x0), int(y0), int(np.ceil(x1)), int(np.ceil(y1))
        if X0 < SEARCH or Y0 < SEARCH or X1 > w - SEARCH or Y1 > h - SEARCH:
            continue  # off the window on a phone: nothing to see
        if (X1 - X0) < 40 or (Y1 - Y0) < 40:
            continue
        # The poster's own alpha decides what counts as the shoe: anything that is not the flat grey behind it.
        crop = poster[Y0:Y1, X0:X1]
        mask = (np.abs(crop - 128) > 6).astype(np.uint8)
        mask = cv2.dilate(mask, np.ones((5, 5), np.uint8))
        grad = lambda im: cv2.magnitude(cv2.Sobel(im, cv2.CV_32F, 1, 0), cv2.Sobel(im, cv2.CV_32F, 0, 1))
        a = grad(crop) * mask
        best = (-2.0, 0, 0)
        for dy in range(-SEARCH, SEARCH + 1):
            for dx in range(-SEARCH, SEARCH + 1):
                b = grad(canvas[Y0 + dy : Y1 + dy, X0 + dx : X1 + dx]) * mask
                score = float(np.sum(a * b) / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-6))
                if score > best[0]:
                    best = (score, dx, dy)
        offsets.append(best)
    if not offsets:
        print(entry["name"], "no shoe fully on screen")
        continue
    big = max(max(abs(o[1]), abs(o[2])) for o in offsets)
    worst = max(worst, big)
    low = min(o[0] for o in offsets)
    print(f"{entry['name']:<18} {len(offsets)} shoes, largest offset {big} px, lowest match {low:.2f}: " + " ".join(f"({o[1]},{o[2]})" for o in offsets))
print(f"largest anywhere: {worst} px")
sys.exit(0 if worst <= 2 else 1)
