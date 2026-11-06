"""The light pool's grain: assets/noise.png, 64 x 64, each pixel black or white at random (seeded),
at alpha 5 of 255, tiled over the pool so its long gradient does not band.

Run: python -I noise.py
"""
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parents[4] / "products" / "swivel-rail" / "assets" / "noise.png"
rng = np.random.default_rng(20261106)
lum = (rng.integers(0, 2, size=(64, 64)) * 255).astype(np.uint8)
alpha = np.full((64, 64), 5, np.uint8)
Image.fromarray(np.dstack([lum, alpha]), "LA").save(OUT, optimize=True)
print(OUT, lum.mean().round(1))
