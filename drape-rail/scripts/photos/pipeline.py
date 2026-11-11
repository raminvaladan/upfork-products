"""Hangline's photo pipeline, step 1: cut out every hanger photograph that exists, find its hook point, measure it.

    python scripts/photos/pipeline.py                 # every hanger photo found in the source folder
    python scripts/photos/pipeline.py g01-front       # one file
    HANGLINE_PHOTOS=D:/other python scripts/photos/pipeline.py

The source folder (default C:/Ramin/irinlayer/Temp/garments) is only read. Output, all in photos-work/:
  cut/<name>.png        RGBA at source size, the photo's own hook removed above the hook point
  check/<name>.jpg      the cut-out on magenta, the evening wall and the day wall, for the eye
  measures.json         per file: hook point, steel hook height, box, shoulder line, colour, backdrop

Settings per file in set.json under "files": light / dark / chroma (the key's three limits), clone (small
marks cloned from a clean patch of the same panel: [x, y, r, dx, dy] in source px), crop ([x0, y0, x1, y1]),
shadow / shadow_depth (neutral shade, not material: cast shadows and shaded gaps), band (the solved edge's
width, wider for soft materials).
Each retouch is listed in PHOTOS.md. Nothing here invents detail: no upscaling, no inpainting.
"""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import cutout as C  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
SRC = Path(os.environ.get("HANGLINE_PHOTOS", "C:/Ramin/irinlayer/Temp/garments"))
WORK = ROOT / "photos-work"
CUT, CHECK = WORK / "cut", WORK / "check"
for d in (CUT, CHECK):
    d.mkdir(parents=True, exist_ok=True)
CONFIG = json.loads((Path(__file__).parent / "set.json").read_text(encoding="utf8"))
HANGER_VIEWS = ("front", "back")
CUT_VIEWS = HANGER_VIEWS + ("worn", "top")  # worn: a figure cut off by the frame; top: an accessory from above
DAY, EVE = (0xEC, 0xE8, 0xE1), (0x1C, 0x1B, 0x19)


def find(stem: str) -> Path | None:
    for ext in (".png", ".jpg", ".jpeg", ".webp"):
        p = SRC / f"{stem}{ext}"
        if p.exists():
            return p
    return None


def clone(rgb: np.ndarray, spots: list[list[int]]) -> np.ndarray:
    out = rgb.copy()
    for x, y, r, dx, dy in spots:
        patch = out[y + dy - r:y + dy + r, x + dx - r:x + dx + r].astype(np.float32)
        yy, xx = np.mgrid[-r:r, -r:r]
        w = np.clip(1.4 - np.hypot(yy, xx) / r, 0, 1)[..., None]  # feathered disc
        base = out[y - r:y + r, x - r:x + r].astype(np.float32)
        out[y - r:y + r, x - r:x + r] = (w * patch + (1 - w) * base).astype(np.uint8)
    return out


def process(stem: str, path: Path) -> dict:
    view = stem.rsplit("-", 1)[-1]
    cfg = {**CONFIG["key"], **CONFIG.get("files", {}).get(stem, {})}
    rgb = np.asarray(Image.open(path).convert("RGB"))
    if cfg.get("crop"):
        x0, y0, x1, y1 = cfg["crop"]
        rgb = rgb[y0:y1, x0:x1]
    if cfg.get("clone"):
        rgb = clone(rgb, cfg["clone"])
    h, w = rgb.shape[:2]
    scale = h / 1168.0  # every limit below is set at 1168 px tall and scaled
    lab = C.to_lab(rgb)
    known = C.border(h, w)
    if cfg.get("border") == "tb":  # the piece runs off the left and right edges: fit on the top and bottom only
        band = max(8, int(0.03 * min(h, w)))
        known[band:h - band, :] = False
    if view == "worn":  # the figure runs off the bottom: fit on the top and the two sides, not the bottom band
        band = max(8, int(0.03 * min(h, w)))
        known[h - band:, band:w - band] = False
    for x0, y0, x1, y1 in cfg.get("not_backdrop", []):  # a light streak or a stray patch on the backdrop
        known[y0:y1, x0:x1] = False
    model = C.fit_backdrop(lab, known)
    # First pass with strict limits, so a vignette's dark corners or a soft baked shadow are not taken for the
    # piece and kept out of the refit; the refit then follows them, and the final key uses the real limits.
    strict = (max(cfg["light"], 12.0), max(cfg["dark"], 25.0), max(cfg["chroma"], 10.0))
    shade = {"shadow": cfg.get("shadow", 0.0), "shadow_depth": cfg.get("shadow_depth", 30.0)}
    shape = C.shape_from_key(C.key(lab, model, *strict, **shade), int(400 * scale**2), 0.02)
    # refit the backdrop through everything that is not near the garment, then key again
    from scipy import ndimage as ndi
    core = ndi.binary_fill_holes(shape)  # a highlight inside the piece is never backdrop for the refit
    away = ~cv2.dilate(core.astype(np.uint8), np.ones((25, 25), np.uint8)).astype(bool)
    for x0, y0, x1, y1 in cfg.get("not_backdrop", []):
        away[y0:y1, x0:x1] = False
    # A cast shadow is neither the piece nor the backdrop's own surface: kept in the refit, it pulled the fitted
    # backdrop down beside the hat, and the plain backdrop further out then read as lighter material (polish,
    # LESSONS 78). Neutral, darker pixels stay out of the refit.
    if shade["shadow"] > 0:
        d0 = lab - model
        c0 = np.hypot(d0[..., 1], d0[..., 2])
        away &= ~((d0[..., 0] < -cfg["dark"]) & (c0 < shade["shadow"]))
    model = C.fit_backdrop(lab, away)
    raw = C.key(lab, model, cfg["light"], cfg["dark"], cfg["chroma"], **shade)
    shape = C.shape_from_key(raw, int(400 * scale**2), 0.02)
    shape = fill_material_holes(shape, lab, model)

    # Thin steel that the key loses on a grey backdrop: a clip hanger's rods, grey on grey, which also hold its
    # wooden bar apart from the garment, so the cleanup dropped the bar as a stray part (g13, g14, P8). Inside
    # these boxes a looser key is added back, but only what joins a sizeable part of the key (the bar, the
    # clips, the garment): backdrop noise in the box stays out.
    for x0, y0, x1, y1 in cfg.get("keep", []):
        strong = raw[y0:y1, x0:x1] | shape[y0:y1, x0:x1]
        n, lbl, st, _ = cv2.connectedComponentsWithStats(strong.astype(np.uint8), 8)
        anchors = np.zeros(n, bool)
        anchors[1:] = st[1:, cv2.CC_STAT_AREA] >= int(200 * scale**2)
        anchor = anchors[lbl]
        loose = C.key(lab, model, 2.5, 3.5, 3.5)[y0:y1, x0:x1] | anchor
        n, lbl, _, _ = cv2.connectedComponentsWithStats(loose.astype(np.uint8), 8)
        joined = np.zeros(n, bool)
        joined[np.unique(lbl[anchor])] = True
        joined[0] = False
        shape[y0:y1, x0:x1] |= joined[lbl]

    for x0, y0, x1, y1 in cfg.get("drop", []):  # parts of the key that are not the piece
        shape[y0:y1, x0:x1] = False

    # Rings: the backdrop seen through each ring is lighter where the metal throws light on it, so patches of
    # it key as material and hang inside the hole (a06-top, P8). A hole is backdrop the piece encloses: fit a
    # circle to it and clear everything inside, a few pixels short of the ring's inner edge.
    if cfg.get("clear_holes"):
        bg = (~shape).astype(np.uint8)
        n, lbl, st, _ = cv2.connectedComponentsWithStats(bg, 8)
        h0, w0 = shape.shape
        for i in range(1, n):
            x, y, bw, bh, area = st[i]
            if x == 0 or y == 0 or x + bw >= w0 or y + bh >= h0 or area < int(2000 * scale**2):
                continue  # the open backdrop, or a small gap
            pts = np.column_stack(np.nonzero(lbl == i))[:, ::-1].astype(np.float32)
            (cx, cy), r = cv2.minEnclosingCircle(pts)
            yy, xx = np.ogrid[:h0, :w0]
            shape[(xx - cx) ** 2 + (yy - cy) ** 2 < (r - 3 * scale) ** 2] = False
    model_rgb = C.from_lab(model)
    # band: the width of the solved edge, wider for a soft material (mohair) whose fuzz is a mix of material and
    # backdrop over several pixels
    alpha, colour = C.soft_edge(rgb, shape, model_rgb, band=int(cfg.get("band", 2)), rim_allow=cfg.get("rim_allow", 10.0))
    if view not in HANGER_VIEWS:
        return plain_cut(stem, path, rgb, lab, model, alpha, colour, cfg)
    hx, hy, top = C.hook_point(shape, scale)
    steel = C.steel_top(rgb, model, lab, hx, hy, scale)

    # remove the photo's own hook: above the hook point only thick parts (a collar) may stay
    r = max(3, int(round(6 * scale)))
    thick = cv2.morphologyEx(shape.astype(np.uint8), cv2.MORPH_OPEN,
                             cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)))
    thick = thick.astype(bool)
    above = np.zeros_like(shape)
    above[: hy + 1] = True
    alpha = np.where(above & ~thick, 0.0, alpha)
    alpha[: max(0, hy - int(40 * scale))] = 0.0  # nothing at all far above the apex

    rgba = np.dstack([colour, (np.clip(alpha, 0, 1) * 255).astype(np.uint8)])
    Image.fromarray(rgba, "RGBA").save(CUT / f"{stem}.png", optimize=False)

    solid = alpha > 0.5
    ys, xs = np.nonzero(solid)
    box = [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())]
    widths = solid.sum(1)
    # shoulder line: the first row below the hook point where the garment is at least 70% of its widest
    wide = np.nonzero(widths >= 0.7 * widths.max())[0]
    shoulder = int(wide[wide > hy].min()) if (wide > hy).any() else hy
    body = lab[alpha > 0.98]
    m = {
        "file": path.name, "size": [w, h], "hook_px": [hx, hy], "hook": [round(hx / w, 4), round(hy / h, 4)],
        "steel_top_px": steel, "steel_height_px": hy - steel, "box": box, "shoulder_y": shoulder,
        "width_max_px": int(widths.max()), "height_px": box[3] - hy,
        "lab_median": [round(float(np.median(body[:, c])), 1) for c in range(3)],
        "lab_mean": [round(float(body[:, c].mean()), 2) for c in range(3)],
        "lab_std": [round(float(body[:, c].std()), 2) for c in range(3)],
        "backdrop_L_center": round(float(model[h // 2, w // 2, 0]), 1),
        "backdrop_L_corner": round(float(model[5, 5, 0]), 1),
        "retouch": {k: cfg[k] for k in ("clone", "crop") if cfg.get(k)},
    }
    check_sheet(stem, rgba, hx, hy, steel)
    return m


def fill_material_holes(shape: np.ndarray, lab: np.ndarray, model: np.ndarray) -> np.ndarray:
    """Fill a hole in the key if it is material, not backdrop seen through a gap.

    A gap between a sleeve and the body is the backdrop exactly: flat and neutral. A highlight on leather or
    a sheen on nylon that happens to land on the backdrop's lightness is textured or tinted. The first
    version filled only holes under 400 px, which left the big highlights on g03-worn's leather and
    g01b-worn's nylon as holes (LESSONS 13).
    """
    from scipy import ndimage as ndi

    holes = ndi.binary_fill_holes(shape) & ~shape
    labels, n = ndi.label(holes)
    if not n:
        return shape
    d = lab - model
    ch = np.hypot(d[..., 1], d[..., 2])
    # texture is what is left after a small blur: a soft shadow or a gradient inside a ring is smooth
    fine = np.abs(lab[..., 0] - cv2.GaussianBlur(lab[..., 0], (0, 0), 3.0))
    out = shape.copy()
    for i, sl in enumerate(ndi.find_objects(labels), start=1):
        m = labels[sl] == i
        area = int(m.sum())
        textured = float(np.median(fine[sl][m])) > 0.9
        tinted = float(np.median(ch[sl][m])) > 4.0
        if area < 400 or textured or tinted:
            out[sl] |= m
    return out


def plain_cut(stem, path, rgb, lab, model, alpha, colour, cfg) -> dict:
    h, w = rgb.shape[:2]
    rgba = np.dstack([colour, (np.clip(alpha, 0, 1) * 255).astype(np.uint8)])
    Image.fromarray(rgba, "RGBA").save(CUT / f"{stem}.png", optimize=False)
    solid = alpha > 0.5
    ys, xs = np.nonzero(solid)
    body = lab[alpha > 0.98]
    check_sheet(stem, rgba, None, None, None)
    return {"file": path.name, "size": [w, h], "box": [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())],
            "lab_median": [round(float(np.median(body[:, c])), 1) for c in range(3)],
            "lab_mean": [round(float(body[:, c].mean()), 2) for c in range(3)],
            "lab_std": [round(float(body[:, c].std()), 2) for c in range(3)],
            "backdrop_L_center": round(float(model[h // 2, w // 2, 0]), 1),
            "backdrop_L_corner": round(float(model[5, 5, 0]), 1),
            "retouch": {k: cfg[k] for k in ("clone", "crop") if cfg.get(k)}}


def check_sheet(stem: str, rgba: np.ndarray, hx: int, hy: int, steel: int) -> None:
    a = rgba[..., 3:4].astype(np.float32) / 255.0
    c = rgba[..., :3].astype(np.float32)
    tiles = []
    for bg in ((255, 0, 255), EVE, DAY):
        t = (c * a + np.array(bg, np.float32) * (1 - a)).astype(np.uint8)
        t = t.copy()
        if hx is not None:
            cv2.drawMarker(t, (hx, hy), (0, 200, 255), cv2.MARKER_CROSS, 18, 1)
            cv2.line(t, (hx - 30, steel), (hx + 30, steel), (0, 200, 255), 1)
        tiles.append(t)
    Image.fromarray(np.hstack(tiles)).save(CHECK / f"{stem}.jpg", quality=90)


def main() -> None:
    wanted = sys.argv[1:]
    stems = []
    for p in sorted(SRC.iterdir()):
        stem = p.stem
        if wanted and stem not in wanted:
            continue
        cut_close = stem.endswith("-close") and CONFIG.get("files", {}).get(stem, {}).get("cut")
        if stem[:1] in "ga" and (stem.rsplit("-", 1)[-1] in CUT_VIEWS or cut_close):
            stems.append((stem, p))
    path = WORK / "measures.json"
    measures = json.loads(path.read_text(encoding="utf8")) if path.exists() and wanted else {}
    for stem, p in stems:
        measures[stem] = process(stem, p)
        m = measures[stem]
        if "hook" in m:
            print(f"{stem:12} hook {m['hook']} steel {m['steel_height_px']:3}px box {m['box']} "
                  f"shoulder {m['shoulder_y']} width {m['width_max_px']} lab {m['lab_median']}")
        else:
            print(f"{stem:12} box {m['box']} lab {m['lab_median']} backdrop L {m['backdrop_L_center']}")
    path.write_text(json.dumps(measures, indent=1), encoding="utf8")


if __name__ == "__main__":
    main()
