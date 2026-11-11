"""V10 on a master: fabric that turned see-through.

Three counts:
- deep: partial pixels more than `deep` px inside the garment's outline (the 50% contour,
  gaps included). That can only be fabric that turned see-through. It must be 0.
- specks: clear holes enclosed by the garment that are not a gap the pipeline may keep (an
  opening 4% long and wide, or a bridged mouth beside the outside). A speck is a seam, a faded
  thread or a zip that keyed out. It must be 0. The first version had only `deep`, which cannot
  see a hole that is wholly clear: it sits behind its own outline. Ramin's denim passed it with
  1043 holes (LESSONS 15). Holes within the outline's 3 px ramp are the soft edge, not counted.
  Proven on planted faults in a copy of g04-front: a 3x3 hole, a 40x1 seam deep inside, a haze.
- rim: partial pixels near the outline but more than `reach` px from any clear pixel. These are
  legitimate where a gap closes to under a pixel (a crotch, a sleeve against the body) or where
  fibres stand out (mohair), and a sign of a haze otherwise. Look at them; they are not a gate.
Gaps (enclosed holes at least 4% long) are listed too: look at each, they should be real.
Run: python -I seethrough.py <master.png> [...]
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi


# The distances are for a master about 1000 px tall, the size of Ramin's first pictures. A bigger
# picture has a wider soft edge in pixels: g02-front enlarged 1.5x put its cuff's edge 6.7 px in,
# against 5.4 px at its own size. So both distances grow with the master's height above that.
REF_HEIGHT = 1000


def see_through(alpha: np.ndarray, reach: float = 3, deep: float = 6) -> tuple[int, int]:
    s = max(1.0, alpha.shape[0] / REF_HEIGHT)
    clear = alpha < 5
    near_clear = ndi.binary_dilation(clear, iterations=max(1, round(reach * s)))
    partial = (alpha >= 5) & (alpha < 250)
    inside = ndi.distance_transform_edt(alpha >= 128) > deep * s
    return int((partial & inside).sum()), int((partial & ~near_clear & ~inside).sum())


def clip_band(solid: np.ndarray, tall: int) -> int:
    """The last row of a clip hanger's band: down to the top edge of the waistband (the first row at
    least 60% as wide as the widest, for 3% of the height) and 1.5% of the height into it. On g13 and g14 (2026-11-11) the
    hanger's thin wire meets the waistband there, and the backdrop between wire and cloth showed as
    1-12 px holes; the cloth itself starts below."""
    # The hanger's wooden bar is as wide but only a few rows deep: the waistband is the first row that
    # starts 3% of the height of rows all that wide.
    wide = solid.sum(1) >= 0.6 * solid.sum(1).max()
    run = max(1, round(0.03 * tall))
    top = next(r for r in range(len(wide) - run) if wide[r : r + run].all())
    return top + round(0.015 * tall)


def enclosed(alpha: np.ndarray, gap_len: float = 0.04, mouth_len: float = 0.015, mouth_px: float = 6.0,
             clip: bool = False) -> tuple[int, int, int]:
    """(specks, gaps, gap px): clear holes the garment surrounds. A gap is what the pipeline keeps
    open: an opening (gap_len long) or a bridged mouth (mouth_len long, within mouth_px of the
    outside); see pipeline.key. With clip, a hole that starts in a clip hanger's band (clip_band)
    is the hanger's, not the garment's, and is not counted."""
    solid = alpha >= 128
    # Eight-connected outside: a pixel that touches the backdrop only at a corner is a notch in
    # the antialiased outline, not a hole.
    full = ndi.binary_fill_holes(solid, structure=np.ones((3, 3), bool))
    holes = full & ~solid
    # A hole wholly within the outline's 3 px antialiased ramp is the soft edge (alpha just under
    # half beside pixels just over it), not a hole: Ramin's denim had 24-30 of them per view.
    outside = ndi.distance_transform_edt(full)
    rows = np.flatnonzero(solid.any(1))
    tall = (rows[-1] - rows[0] + 1) if rows.size else 0
    lab, n = ndi.label(holes)
    band = clip_band(solid, tall) if clip else -1
    specks = gaps = gap_px = 0
    for k, box in enumerate(ndi.find_objects(lab), 1):
        hole = lab[box] == k
        if box[0].start <= band:
            continue
        span = max(box[0].stop - box[0].start, box[1].stop - box[1].start)
        near = float(outside[box][hole].min())
        # Padded: on its tight box a hole has no edge to measure from, and a 1 px seam read as wide.
        wide = bool((ndi.distance_transform_edt(np.pad(hole, 1)) >= 3).any())
        if (span >= gap_len * tall and wide) or (span >= mouth_len * tall and near <= mouth_px):
            gaps += 1
            gap_px += int(hole.sum())
        elif float(outside[box][hole].max()) > 3.0 and (hole.sum() >= 2 or int(alpha[box][hole].min()) < 32):
            specks += 1  # one pixel at most 3/4 clear, inside a hem's stitching, is not a hole
    return specks, gaps, gap_px


if __name__ == "__main__":
    # --clip g13,g14: those garments hang on a clip hanger (catalogue.json "hanger": "trousers").
    args = sys.argv[1:]
    clipped: set[str] = set()
    if args[:1] == ["--clip"]:
        clipped, args = set(filter(None, args[1].split(","))), args[2:]
    bad = 0
    for p in args:
        a = np.asarray(Image.open(p).convert("RGBA"))[..., 3]
        deep, rim = see_through(a)
        stem = Path(p).stem
        specks, gaps, gap_px = enclosed(a, clip=stem.split("-")[0] in clipped)
        bad += deep > 0 or specks > 0
        print(f"{p}: deep {deep}, specks {specks}, gaps {gaps} ({gap_px} px), rim {rim}")
    sys.exit(1 if bad else 0)
