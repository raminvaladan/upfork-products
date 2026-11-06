"""V10 on a master: partly transparent pixels that are not beside a clear one.

Two counts:
- deep: partial pixels more than `deep` px inside the garment's outline (the 50% contour,
  gaps included). That can only be fabric that turned see-through. It must be 0.
- rim: partial pixels near the outline but more than `reach` px from any clear pixel. These are
  legitimate where a gap closes to under a pixel (a crotch, a sleeve against the body) or where
  fibres stand out (mohair), and a sign of a haze otherwise. Look at them; they are not a gate.
Run: python -I seethrough.py <master.png> [...]
"""
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ndi


def see_through(alpha: np.ndarray, reach: int = 3, deep: int = 6) -> tuple[int, int]:
    clear = alpha < 5
    near_clear = ndi.binary_dilation(clear, iterations=reach)
    partial = (alpha >= 5) & (alpha < 250)
    inside = ndi.distance_transform_edt(alpha >= 128) > deep
    return int((partial & inside).sum()), int((partial & ~near_clear & ~inside).sum())


if __name__ == "__main__":
    bad = 0
    for p in sys.argv[1:]:
        deep, rim = see_through(np.asarray(Image.open(p).convert("RGBA"))[..., 3])
        bad += deep > 0
        print(f"{p}: deep {deep}, rim {rim}")
    sys.exit(1 if bad else 0)
