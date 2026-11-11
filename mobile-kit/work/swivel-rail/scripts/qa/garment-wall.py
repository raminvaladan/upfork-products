"""Each garment's front against each look's wall: CIE ΔE (how far apart the colours are) and the
luminance contrast, at the pool's centre (the lit wall behind the front piece) and at the wall's
own tone. A light garment on a light wall is carried by its shadow; this says where that matters.

python -I garment-wall.py
"""
import json
import re
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
LOOKS = (HERE.parents[3] / "products" / "swivel-rail" / "lib" / "looks.ts").read_text(encoding="utf8")
MAN = json.loads((HERE.parents[1] / "review" / "real" / "manifest.json").read_text(encoding="utf8"))
FRONTS = [s for s in sorted(MAN) if s.endswith("-front")]


def lab(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    v = [u / 12.92 if u <= 0.04045 else ((u + 0.055) / 1.055) ** 2.4 for u in v]
    x = (0.4124 * v[0] + 0.3576 * v[1] + 0.1805 * v[2]) / 0.95047
    y = 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]
    z = (0.0193 * v[0] + 0.1192 * v[1] + 0.9505 * v[2]) / 1.08883
    f = lambda t: t ** (1 / 3) if t > 0.008856 else 7.787 * t + 16 / 116
    return np.array([116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]), y


def walls():
    for key in "abc":
        block = LOOKS.split(f"  {key}: {{", 1)[1]
        name = re.search(r"name: '([^']+)'", block).group(1)
        for scheme in ("light", "dark"):
            part = block.split(f"{scheme}: {{", 1)[1]
            yield key, name, scheme, re.search(r"surface: '(#[0-9A-F]{6})'", part).group(1), re.search(r"pool: '(#[0-9A-F]{6})'", part).group(1)


for key, name, scheme, surface, pool in walls():
    rows = []
    for stem in FRONTS:
        g, gy = lab(MAN[stem]["average"])
        for wall in (pool, surface):
            w, wy = lab(wall)
            rows.append((stem[:-6], float(np.linalg.norm(g - w)), (max(gy, wy) + 0.05) / (min(gy, wy) + 0.05), wall == pool))
    at_pool = [r for r in rows if r[3]]
    low = sorted(at_pool, key=lambda r: r[1])[:3]
    print(f"{key} {name} {scheme}: at the pool, ΔE {min(r[1] for r in at_pool):.1f}–{max(r[1] for r in at_pool):.1f}, "
          f"lowest {', '.join(f'{r[0]} ΔE {r[1]:.1f} ({r[2]:.2f}:1)' for r in low)}")
