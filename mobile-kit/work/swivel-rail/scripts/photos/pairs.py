"""Check that the views of one garment join: front with side (and side90), and colourways.

The turn draws the front and the side photo of one piece from the same hook point at the
same scale (§7.2), and a colourway swaps in place (§9). For each pair, after aligning the
hook points and scaling by the garment's length (a turned garment hangs to the same hem):
- the shoulder line must agree within 2 px at the detail's 2x size;
- the side view must be at least a third of the front's width (V9, LESSONS 4);
- the colour must agree (median Lab inside, Delta E 76 under 6);
- a colourway's outline must overlap its first colour's (IoU at least 0.97).

Run: python -I pairs.py [masters dir]   -> prints a table, writes pairs.json beside the masters.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import pipeline  # noqa: E402

HERE = Path(__file__).resolve().parent
REVIEW = HERE.parents[1] / "review"
SPEC = json.loads((HERE / "garments.json").read_text(encoding="utf8"))


def load(dir_: Path, stem: str):
    j = dir_ / f"{stem}.json"
    if not j.exists():
        return None
    info = json.loads(j.read_text(encoding="utf8"))
    alpha = np.asarray(Image.open(dir_ / f"{stem}.png").convert("RGBA"))[..., 3].astype(np.float32) / 255
    return info, alpha


def row_width(solid: np.ndarray, y: int) -> int:
    cols = np.flatnonzero(solid[y]) if 0 <= y < solid.shape[0] else np.array([])
    return int(cols[-1] - cols[0] + 1) if cols.size else 0


def shoulder(alpha: np.ndarray, hook_y: float) -> float:
    """Rows from the hook to where the outline first spreads past twice the hanger's neck.

    Each view is measured against its own neck (the hanger's top seen from the front, or edge
    on), so the line is where the fabric starts to spread in that view. A first version measured
    every view against the front's width: a near profile's narrower top reached it later, and a
    clip hanger's bar counted as shoulders.
    """
    solid = alpha > 0.5
    y0 = int(hook_y)
    neck = max(row_width(solid, y0 + k) for k in range(2, 8))
    for y in range(y0 + 8, solid.shape[0]):
        if row_width(solid, y) > 2 * neck:
            return float(y - hook_y)
    return 0.0


def delta_e(a, b) -> float:
    return float(np.linalg.norm(np.array(a) - np.array(b)))


def aligned_iou(fa: np.ndarray, fi: dict, ba: np.ndarray, bi: dict) -> float:
    """Scale b to a's length, put its hook on a's hook, and compare the solid shapes."""
    s = fi["length_px"] / bi["length_px"]
    bh, bw = ba.shape
    scaled = cv2.resize(ba, (max(1, round(bw * s)), max(1, round(bh * s))), interpolation=cv2.INTER_AREA)
    dx = round(fi["hook_px"][0] - bi["hook_px"][0] * s)
    dy = round(fi["hook_px"][1] - bi["hook_px"][1] * s)
    canvas = np.zeros_like(fa)
    h, w = canvas.shape
    y0, x0 = max(0, dy), max(0, dx)
    y1, x1 = min(h, dy + scaled.shape[0]), min(w, dx + scaled.shape[1])
    if y1 > y0 and x1 > x0:
        canvas[y0:y1, x0:x1] = scaled[y0 - dy : y1 - dy, x0 - dx : x1 - dx]
    a, b = fa > 0.5, canvas > 0.5
    return float((a & b).sum() / max(1, (a | b).sum()))


def check(dir_: Path) -> list[dict]:
    rows = []
    fronts = sorted(p.stem[: -len("-front")] for p in dir_.glob("*-front.json"))
    for gid in fronts:
        # A second colourway is named after its first (g01b after g01): the longest known id it starts with.
        known = [k for k in SPEC["garments"] if gid.startswith(k)]
        base = max(known, key=len) if known else gid
        spec = SPEC["garments"].get(base)
        if not spec:
            continue
        front = load(dir_, f"{gid}-front")
        fi, fa = front
        # Master pixels to the detail at 2x, as export.py sizes the front: its box's height, unless
        # the front is shorter (never enlarged) or so wide that the box's width limits it.
        box_w, box_h = SPEC["scale"]["detail_box_2x"]
        px_2x = min(box_h, fi["length_px"], box_w * fi["length_px"] / fi["width_px"]) / fi["length_px"]
        for view in ("side", "side90"):
            other = load(dir_, f"{gid}-{view}")
            if not other:
                continue
            si, sa = other
            s = fi["length_px"] / si["length_px"]
            tops = spec["hanger"] == "top"  # trousers: only the hook and the hem have to join
            sh_f = shoulder(fa, fi["hook_px"][1]) if tops else 0.0
            sh_s = shoulder(sa, si["hook_px"][1]) * s if tops else 0.0
            ratio = si["width_px"] * s / fi["width_px"]
            row = dict(pair=f"{gid}-front / {view}", scale=round(s, 4), shoulder_2x=round(abs(sh_f - sh_s) * px_2x, 2),
                       width_ratio=round(ratio, 3), delta_e=round(pipeline.colour_de(si, fi), 2))
            row["ok"] = row["shoulder_2x"] <= 2 and ratio >= 1 / 3 and row["delta_e"] < 6
            rows.append(row)
        if gid != base:  # a second colourway against its first
            first = load(dir_, f"{base}-front")
            if first:
                bi, ba = first
                iou = aligned_iou(ba, bi, fa, fi)
                row = dict(pair=f"{base}-front / {gid}-front", scale=round(bi["length_px"] / fi["length_px"], 4), iou=round(iou, 4))
                row["ok"] = iou >= 0.97
                rows.append(row)
    return rows


def main() -> None:
    dir_ = Path(sys.argv[1]) if len(sys.argv) > 1 else REVIEW / "masters"
    rows = check(dir_)
    for r in rows:
        print(json.dumps(r))
    (dir_ / "pairs.json").write_text(json.dumps(rows, indent=1), encoding="utf8")
    # 2 for a pair to look at (a report, not a stop); a crash exits 1, which build_set.py stops on.
    sys.exit(0 if all(r["ok"] for r in rows) else 2)


if __name__ == "__main__":
    main()
