"""The wall's relief and the tray's surface, from the Poly Haven scans in photos-work/surfaces/ (CC0).

    python scripts/photos/surfaces.py

wall-relief.webp: plaster_grey_04 as one tile stretched across the wall (a scan tiled at its real size
repeats, LESSONS 8), grey, centred on 128 with a small spread. The component lays it over the wall's own
tone with soft-light, so one file serves the day wall and the evening wall.
tray.webp: silver_oak_veneer_01 at 2k, its colour kept, its lightness evened out at a large scale so the
tray has no hot spot of its own (the room's light is drawn on top).
"""

from __future__ import annotations

from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "photos-work" / "surfaces"
OUT = ROOT / "public" / "hangline" / "room"
OUT.mkdir(parents=True, exist_ok=True)


def wall() -> None:
    g = np.asarray(Image.open(SRC / "ph-plaster_grey_04-2k.jpg").convert("L")).astype(np.float32)
    # one tile, stretched to the wall's shape. 1600 px, not 2400: the scan is 2048 px, so more was an upscale,
    # and the wall is the first view's largest picture (P6: 518 KB at 2400 and q78; here 1600 at q66)
    g = cv2.resize(g, (1600, 1000), interpolation=cv2.INTER_AREA)
    g = (g - g.mean()) / (g.std() + 1e-6)
    g = np.clip(g, -2.6, 2.6)
    relief = 128 + 16 * g
    Image.fromarray(np.clip(relief, 0, 255).astype(np.uint8)).save(OUT / "wall-relief.webp", "WEBP", quality=66, method=6)


def tray() -> None:
    rgb = np.asarray(Image.open(SRC / "ph-silver_oak_veneer_01-2k.jpg").convert("RGB")).astype(np.float32)
    lab = cv2.cvtColor(rgb / 255.0, cv2.COLOR_RGB2LAB)
    L = lab[..., 0]
    low = cv2.GaussianBlur(L, (0, 0), 120)
    lab[..., 0] = L - low + low.mean()  # keep the grain, drop the scan's own large-scale shading
    out = cv2.cvtColor(lab, cv2.COLOR_LAB2RGB)
    img = Image.fromarray(np.clip(out * 255, 0, 255).astype(np.uint8)).rotate(90, expand=True)  # grain across
    img.resize((1800, 1800), Image.LANCZOS).save(OUT / "tray.webp", "WEBP", quality=80, method=6)


if __name__ == "__main__":
    wall()
    tray()
    for f in OUT.iterdir():
        print(f.name, round(f.stat().st_size / 1024), "KB")
