"""How far the black shoe's outline stands off the dark wall, measured on a real screenshot.

    python scripts/qa/separation.py qa-output

Compares pixels just outside the shoe with pixels just inside, around the upper only:
the sole sits on the shelf, where there is nothing to separate from.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

folder = Path(sys.argv[1] if len(sys.argv) > 1 else "qa-output")
root = Path(__file__).resolve().parents[2]
box = json.loads((folder / "dark-black-shoe.json").read_text())
shot = np.asarray(Image.open(folder / "dark-black-shoe.png").convert("RGB"), np.float64) / 255

master = Image.open(root / "photos-work" / "cut" / "black-lace.png").getchannel("A")
w, h = round(box["width"]), round(box["height"])
alpha = np.asarray(master.resize((w, h), Image.LANCZOS), np.float64) / 255
x0, y0 = round(box["x"]), round(box["y"])
area = shot[y0 : y0 + h, x0 : x0 + w]


def luminance(rgb):
    linear = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    return linear @ np.array([0.2126, 0.7152, 0.0722])


solid = alpha > 0.95
clear = alpha < 0.02
outer = clear & ~ndi.binary_erosion(clear, iterations=3)
inner = solid & ~ndi.binary_erosion(solid, iterations=3)
# The upper only: above the band where the sole meets the shelf.
limit = int(h * 0.82)
outer[limit:] = False
inner[limit:] = False
lum = luminance(area)
out_value = np.median(lum[outer])
in_value = np.median(lum[inner])
ratio = (max(out_value, in_value) + 0.05) / (min(out_value, in_value) + 0.05)
print(f"outside {out_value:.4f}, inside {in_value:.4f}, contrast {ratio:.2f}:1 ({'pass' if ratio >= 1.6 else 'FAIL'}, needs 1.6:1)")
sys.exit(0 if ratio >= 1.6 else 1)
