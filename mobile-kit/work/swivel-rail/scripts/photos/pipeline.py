"""Swivel's photo pipeline: one picture of a garment on a hanger in, one clean master out.

For each picture:
1. Key: fit the backdrop as a smooth surface through the border, measure every pixel's
   distance from it in Lab, and grow the garment from sure pixels (hysteresis).
2. Edge: alpha in a narrow band from the known backdrop, projecting each pixel onto the
   line between the backdrop and the material just inside (no matting library needed:
   the backdrop is known everywhere).
3. Hook point: where the thin steel hook meets the hanger's top. Everything above it is
   removed, because the component draws one hook for every hanger.
4. Level: a hanging garment's centre of mass lies straight below its hook, so the picture
   is turned about the hook until it does.
5. Colour: the old backdrop is taken out of the outline, which leans on the material inside,
   and may be at most `rim_allow` levels brighter (L-9VVE).
6. Trim, measure, and write the master (RGBA PNG), a shadow mask and the numbers (JSON).

Run: python -I pipeline.py <picture> [<picture> ...] [--out DIR]
Masters never ship; export.py makes the product's sizes from them.
"""
from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

REVIEW = Path(__file__).resolve().parents[2] / "review"

SETTINGS = dict(
    ring=0.035,       # border share used to fit the backdrop
    t_high=14.0,      # Lab distance of sure garment pixels
    t_low=6.0,        # Lab distance a pixel may grow into
    band=4,           # px of the outline used to take the fabric colour from inside
    gap_len=0.04,     # an opening (strap, legs): longer side at least this share of the garment's height
    gap_de=3.0,       # ... and median Lab distance from the backdrop under this (or 2x noise + 1)
    mouth_len=0.015,  # a bridged gap: longer side at least this share of the garment's height
    mouth_px=6.0,     # ... and within this many px of the backdrop outside
    rim_allow=36.0,   # an outline pixel may be at most this much brighter than the material inside
    shadow_h=160,     # shadow mask height in px
    max_level=6.0,    # degrees; a larger tilt is reported, not fixed
)


def to_lab(rgb: np.ndarray) -> np.ndarray:
    return cv2.cvtColor((rgb / 255).astype(np.float32), cv2.COLOR_RGB2LAB)


def fit_surface(values: np.ndarray, known: np.ndarray) -> np.ndarray:
    """A smooth second-order surface per channel through the known pixels (after Floodlit)."""
    h, w = values.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    xn, yn = (xx / w).astype(np.float32), (yy / h).astype(np.float32)
    basis = np.stack([np.ones_like(xn), xn, yn, xn * yn, xn**2, yn**2], -1)
    picks = np.flatnonzero(known.ravel())
    if picks.size > 80000:
        picks = picks[:: picks.size // 80000]
    design = basis.reshape(-1, 6)[picks]
    out = np.zeros_like(values)
    for c in range(values.shape[2]):
        coef, *_ = np.linalg.lstsq(design, values[..., c].ravel()[picks], rcond=None)
        out[..., c] = basis @ coef
    return out


def fit_backdrop(lab: np.ndarray) -> tuple[np.ndarray, dict]:
    h, w = lab.shape[:2]
    t = max(4, int(min(h, w) * SETTINGS["ring"]))
    ring = np.zeros((h, w), bool)
    ring[:t] = ring[-t:] = True
    ring[:, :t] = ring[:, -t:] = True
    known = ring.copy()
    for _ in range(2):  # drop outliers (a sleeve touching the border) and refit
        model = fit_surface(lab, known)
        res = np.linalg.norm(lab - model, axis=-1)
        known = ring & (res < max(3.0, 3 * float(np.std(res[known]))))
    model = fit_surface(lab, known)
    res = np.linalg.norm(lab - model, axis=-1)
    corners = [model[0, 0, 0], model[0, -1, 0], model[-1, 0, 0], model[-1, -1, 0], model[h // 2, w // 2, 0]]
    stats = dict(
        L_centre=round(float(model[h // 2, w // 2, 0]), 1),
        L_range=round(float(max(corners) - min(corners)), 1),  # an even backdrop has a small range
        noise=round(float(np.std(res[known])), 2),
        ring_kept=round(float(known.sum() / ring.sum()), 3),
    )
    return model, stats


def key(rgb: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray, dict]:
    lab = to_lab(rgb)
    model, stats = fit_backdrop(lab)
    dist = np.linalg.norm(lab - model, axis=-1)
    weak = dist > SETTINGS["t_low"]
    strong = ndi.binary_erosion(dist > SETTINGS["t_high"], iterations=1)
    parts, n = ndi.label(weak)
    keep = np.unique(parts[strong])
    mask = np.isin(parts, keep[keep > 0])
    # The garment is the largest piece; a hook that keyed apart stays if it is close above it.
    parts, n = ndi.label(mask)
    if n > 1:
        sizes = ndi.sum(mask, parts, index=range(1, n + 1))
        body = parts == 1 + int(np.argmax(sizes))
        near = ndi.binary_dilation(body, iterations=12)
        mask = body | (mask & np.isin(parts, np.unique(parts[near & mask])))
    # Holes are pixels of the backdrop's colour enclosed by the garment. Some are fabric in a fold
    # that came close to the backdrop's grey (fill them); some are the backdrop itself, seen through
    # a gap between a sleeve and the body, between the legs or under a strap (keep them open).
    # Size alone does not tell them apart. A hole stays open only as one of two kinds of gap:
    # - an opening: long (gap_len of the garment's height), wide (a core 3 px in) and the
    #   backdrop's own colour within its noise: under a strap, between the legs;
    # - a mouth: at least mouth_len long and within mouth_px of the backdrop outside, where the
    #   key bridged a narrowing gap (a sleeve against the hem, a collar at the hanger).
    # Every other hole is a faded thread, a seam or a zip that came close to the backdrop's grey,
    # and is filled. The first rule kept every hole thinner than 5 px open, and opened Ramin's
    # denim along its seams (1043 holes) and a puffer along its zip (LESSONS 15). Known cost: the
    # sage stand-in's 1-2 px sleeve gap, deep inside, is filled again (LESSONS 8); no real
    # picture so far has such a gap.
    # Texture vetoes either kind: fabric has a weave where the backdrop is smooth.
    full = ndi.binary_fill_holes(mask)
    holes = full & ~mask
    hp, hn = ndi.label(holes)
    filled = kept = 0
    if hn:
        light = lab[..., 0]
        mean = cv2.blur(light, (5, 5))
        texture = np.sqrt(np.maximum(cv2.blur(light * light, (5, 5)) - mean * mean, 0))
        ring_noise = float(np.std(light[: int(lab.shape[0] * 0.03)]))
        depth = ndi.distance_transform_edt(holes)
        to_outside = ndi.distance_transform_edt(full)
        rows = np.flatnonzero(mask.any(1))
        tall = (rows[-1] - rows[0] + 1) if rows.size else 0
        like_back = max(SETTINGS["gap_de"], 2.0 * stats["noise"] + 1.0)
        boxes = ndi.find_objects(hp)
        for k in range(1, hn + 1):
            box = boxes[k - 1]
            hole = hp[box] == k
            span = max(box[0].stop - box[0].start, box[1].stop - box[1].start)
            core = hole & (depth[box] >= 3)
            # An opening is wide as well as long (a core 3 px from its edge): a long thin line
            # deep inside is a seam, as planted in the gate's test.
            opening = span >= SETTINGS["gap_len"] * tall and core.any() and float(np.median(dist[box][hole])) <= like_back
            mouth = span >= SETTINGS["mouth_len"] * tall and float(to_outside[box][hole].min()) <= SETTINGS["mouth_px"]
            is_gap = opening or mouth
            if is_gap and core.any() and float(np.median(texture[box][core])) > 2.0 * ring_noise + 0.4:
                is_gap = False
            if is_gap:
                kept += 1
            else:
                mask[box] |= hole
                filled += 1
    stats["holes_filled"], stats["holes_kept"] = filled, kept
    back_rgb = cv2.cvtColor(model.astype(np.float32), cv2.COLOR_LAB2RGB) * 255
    return mask, dist, back_rgb, stats


def edge_alpha(rgb: np.ndarray, mask: np.ndarray, dist: np.ndarray, back: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Alpha from the known backdrop: where a pixel sits between the backdrop and the material inside."""
    b = SETTINGS["band"]
    # Fabric more than 2 px inside the outline is opaque, whatever its texture: an antialiased
    # edge is 1-2 px wide. First attempt eroded by the whole band (4 px), and the weave there
    # projected to alpha 0.9: a see-through rim on every garment (LESSONS 10).
    inner = ndi.binary_erosion(mask, iterations=2)
    if inner.sum() < 50:
        inner = mask
    # Outside the key, only the 2 px next to it can be part fabric (antialiasing). Further out,
    # backdrop noise projected on the fabric's colour gave alpha 0.02-0.2: a haze (LESSONS 10).
    near = ndi.binary_dilation(mask, iterations=2)
    idx = ndi.distance_transform_edt(~inner, return_distances=False, return_indices=True)
    fg = rgb[idx[0], idx[1]]
    fg = cv2.GaussianBlur(fg.astype(np.float32), (0, 0), 2.0)
    diff = fg - back
    span = np.maximum((diff**2).sum(-1), 1e-3)
    proj = np.clip(((rgb - back) * diff).sum(-1) / span, 0, 1)
    ramp = np.clip((dist - SETTINGS["t_low"]) / (SETTINGS["t_high"] - SETTINGS["t_low"]), 0, 1)
    trust = np.clip((np.sqrt(span) - 15) / 20, 0, 1)  # projection is unreliable when the material is near the backdrop
    alpha = trust * proj + (1 - trust) * ramp
    alpha = np.where(~mask & (alpha < 0.08), 0.0, alpha)
    alpha = np.where(inner, 1.0, np.where(near, alpha, 0.0)).astype(np.float32)

    # Not done here, on purpose: un-mixing a gap narrower than a pixel inside the solid mask.
    # Both attempts (pixels on the backdrop-to-fabric line in a thin valley; then only thin chains
    # joined to the backdrop) made parts of a garment near the backdrop's colour see-through
    # (LESSONS 9). A hair-thin seam is a lesser fault than a see-through garment (V10).
    return alpha, fg


def hook_point(alpha: np.ndarray) -> dict:
    """The row where the thin hook meets the hanger, and the hook's x there."""
    solid = alpha > 0.5
    rows = np.flatnonzero(solid.any(1))
    if rows.size == 0:
        raise ValueError("nothing keyed")
    y0 = int(rows[0])
    w_img = alpha.shape[1]
    thin_limit = max(10, int(0.02 * w_img))
    xs = np.flatnonzero(solid[y0])
    cx = float(xs.mean())
    widths, centres = [], []
    for y in range(y0, min(alpha.shape[0], y0 + int(0.3 * alpha.shape[0]))):
        cols = np.flatnonzero(solid[y])
        if cols.size == 0:
            widths.append(0)
            centres.append(cx)
            continue
        # the run nearest the tracked centre
        runs = np.split(cols, np.flatnonzero(np.diff(cols) > 1) + 1)
        run = min(runs, key=lambda r: abs((r[0] + r[-1]) / 2 - cx))
        widths.append(int(run[-1] - run[0] + 1))
        centres.append((run[0] + run[-1]) / 2)
        cx = centres[-1]
    widths = np.array(widths)
    thin = widths[: max(1, int(0.02 * alpha.shape[0]))]
    found = bool(thin.size and np.median(thin) <= thin_limit)
    if not found:
        return dict(x=float(centres[0]), y=float(y0), found=False, wire=0)
    wire = float(np.median(widths[widths > 0][:20]))
    limit = max(2.5 * wire, thin_limit * 1.5)
    for i in range(len(widths) - 6):
        if np.all(widths[i : i + 6] > limit):
            return dict(x=float(np.mean(centres[max(0, i - 6) : i])), y=float(y0 + i), found=True, wire=wire)
    return dict(x=float(centres[0]), y=float(y0), found=False, wire=wire)


def level_angle(alpha: np.ndarray, hook: dict) -> float:
    """Degrees to turn the picture about the hook so the centre of mass is straight below it."""
    hy = int(hook["y"])
    a = alpha[hy:]
    total = a.sum()
    if total <= 0:
        return 0.0
    yy, xx = np.mgrid[0 : a.shape[0], 0 : a.shape[1]]
    com_x = float((a * xx).sum() / total)
    com_y = float((a * yy).sum() / total)
    return math.degrees(math.atan2(com_x - hook["x"], com_y))


def turn(img: np.ndarray, angle: float, centre: tuple[float, float], border) -> np.ndarray:
    m = cv2.getRotationMatrix2D(centre, -angle, 1.0)
    return cv2.warpAffine(img, m, (img.shape[1], img.shape[0]), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=border)


def clean_colour(rgb: np.ndarray, alpha: np.ndarray, fg: np.ndarray, back: np.ndarray) -> np.ndarray:
    """Take the backdrop out of the outline: un-mix it, then lean on the material inside."""
    a = alpha[..., None]
    unmixed = back + (rgb - back) / np.maximum(a, 0.08)
    out = np.where(a > 0.985, rgb, 0.55 * unmixed + 0.45 * fg)
    capped = np.minimum(out, fg + SETTINGS["rim_allow"])
    out = np.where(a < 0.985, capped, out)
    out = np.where(a <= 0.0, fg, out)  # pixels past the outline only show through mip levels
    return np.clip(out, 0, 255)


def measure(alpha: np.ndarray, hook_xy: tuple[float, float], ref_width: float | None = None) -> dict:
    solid = alpha > 0.5
    rows = np.flatnonzero(solid.any(1))
    cols = np.flatnonzero(solid.any(0))
    hy = hook_xy[1]
    spans = np.array([(np.flatnonzero(r)[-1] - np.flatnonzero(r)[0] + 1) if r.any() else 0 for r in solid])
    below = spans[int(hy) :]
    width = int(below.max()) if below.size else 0
    ref = ref_width or width
    over = np.flatnonzero(below >= 0.25 * ref)
    shoulder = float(hy + over[0]) if over.size else hy
    return dict(
        length=float(rows[-1] - hy),
        width=width,
        shoulder=shoulder,
        bbox=[int(cols[0]), int(rows[0]), int(cols[-1]), int(rows[-1])],
    )


def average_colour(rgb: np.ndarray, alpha: np.ndarray) -> str:
    sel = alpha > 0.95
    lin = (rgb[sel] / 255) ** 2.2
    mean = lin.mean(0) ** (1 / 2.2) * 255
    return "#%02X%02X%02X" % tuple(int(round(v)) for v in mean)


def mean_lab(rgb: np.ndarray, alpha: np.ndarray) -> list[float]:
    sel = ndi.binary_erosion(alpha > 0.95, iterations=6)
    if sel.sum() < 100:
        sel = alpha > 0.95
    lab = to_lab(rgb)[sel]
    return [round(float(v), 2) for v in np.median(lab, 0)]


def palette(rgb: np.ndarray, alpha: np.ndarray, k: int = 4) -> list[list[float]]:
    """The garment's main colours: k Lab centres with their share, [L, a, b, share] each.

    A median colour cannot compare views of a two-colour piece: a varsity jacket's side shows
    mostly its cream sleeve and its front mostly green wool, Delta E 52 for the same jacket
    (LESSONS 16). Each view's colours, matched to the nearest in the other, can. See colour_de.
    """
    sel = ndi.binary_erosion(alpha > 0.95, iterations=4)
    if sel.sum() < 100:
        sel = alpha > 0.95
    lab = to_lab(rgb)[sel].astype(np.float64)
    pts = lab[np.random.default_rng(7).choice(len(lab), size=min(6000, len(lab)), replace=False)]
    order = np.argsort(pts[:, 0])
    centres = pts[order[np.linspace(0, len(pts) - 1, k).astype(int)]]  # seeded by lightness
    for _ in range(25):
        near = np.argmin(((pts[:, None] - centres[None]) ** 2).sum(-1), 1)
        centres = np.array([pts[near == j].mean(0) if (near == j).any() else centres[j] for j in range(k)])
    share = np.bincount(near, minlength=k) / len(pts)
    return [[round(float(v), 2) for v in c] + [round(float(s), 3)] for c, s in zip(centres, share)]


def palette_de(p: list, q: list) -> float:
    """How far two palettes are apart: each colour's distance to the nearest in the other,
    weighted by its share, the larger of the two directions."""
    def one(a, b):
        return sum(c[3] * min(float(np.linalg.norm(np.array(c[:3]) - np.array(d[:3]))) for d in b) for c in a)
    return max(one(p, q), one(q, p))


def colour_de(view: dict, front: dict) -> float:
    """Delta E between a view and its front, by the measure that fits the piece.

    One colour (its palette is only that colour's shading, clusters under 40 apart): the median
    colour, which matches the eye; palettes there split on highlights and read leather's side
    as Delta E 7.3 where the eye and the median see 4.6. Two colours or more (two clusters of
    15% or more over 40 apart: a varsity's green and cream, stripes): the palettes, matched
    (LESSONS 16). Both `view` and `front` hold `lab` and `palette`.
    """
    big = [c for c in front["palette"] if c[3] >= 0.15]
    several = any(np.linalg.norm(np.array(a[:3]) - np.array(b[:3])) > 40 for i, a in enumerate(big) for b in big[i + 1:])
    if several:
        return palette_de(view["palette"], front["palette"])
    return float(np.linalg.norm(np.array(view["lab"]) - np.array(front["lab"])))


def shadow_mask(alpha: np.ndarray) -> tuple[Image.Image, float]:
    """A blurred silhouette, padded so the blur is not clipped. The component tints it per theme."""
    h = SETTINGS["shadow_h"]
    pad = 0.12
    small = cv2.resize(alpha, (max(1, round(alpha.shape[1] * h / alpha.shape[0])), h), interpolation=cv2.INTER_AREA)
    p = int(round(h * pad))
    canvas = np.pad(small, p)
    blurred = cv2.GaussianBlur(canvas, (0, 0), h * 0.035)
    # The blur goes in the alpha, over black: the component tints it per scheme, and a tint
    # colours every opaque pixel, so a greyscale mask (the first version) would draw as a dark box.
    a = (np.clip(blurred, 0, 1) * 255).astype(np.uint8)
    return Image.fromarray(np.stack([np.zeros_like(a), a], -1), "LA"), pad


def process(path: Path, out_dir: Path) -> dict:
    rgb = np.asarray(Image.open(path).convert("RGB"), np.float32)
    mask, dist, back, stats = key(rgb)
    alpha, fg = edge_alpha(rgb, mask, dist, back)
    hook = hook_point(alpha)
    angle = level_angle(alpha, hook)
    levelled = abs(angle) >= 0.25 and abs(angle) <= SETTINGS["max_level"]
    if levelled:
        c = (hook["x"], hook["y"])
        rgb = turn(rgb, angle, c, tuple(float(v) for v in back[0, 0]))
        back = turn(back, angle, c, tuple(float(v) for v in back[0, 0]))
        mask, dist, _, _ = key(rgb)
        alpha, fg = edge_alpha(rgb, mask, dist, back)
        hook = hook_point(alpha)
    colour = clean_colour(rgb, alpha, fg, back)
    # Remove the photo's own hook: above the hanger's top, nothing stays.
    cut = int(round(hook["y"]))
    alpha[: max(0, cut - 1)] = 0
    alpha[max(0, cut - 1) : cut + 1] *= 0.5
    touches = bool((alpha[0] > 0.5).any() or (alpha[-1] > 0.5).any() or (alpha[:, 0] > 0.5).any() or (alpha[:, -1] > 0.5).any())
    m = measure(alpha, (hook["x"], hook["y"]))
    x0, y0, x1, y1 = m["bbox"]
    pad = 4
    x0, y0 = max(0, x0 - pad), max(0, y0 - pad)
    x1, y1 = min(alpha.shape[1] - 1, x1 + pad), min(alpha.shape[0] - 1, y1 + pad)
    a = alpha[y0 : y1 + 1, x0 : x1 + 1]
    c = colour[y0 : y1 + 1, x0 : x1 + 1]
    hx, hy = hook["x"] - x0, hook["y"] - y0
    rgba = np.dstack([c, a * 255]).astype(np.uint8)
    out_dir.mkdir(parents=True, exist_ok=True)
    stem = path.stem
    Image.fromarray(rgba, "RGBA").save(out_dir / f"{stem}.png")
    shadow, shadow_pad = shadow_mask(a)
    shadow.save(out_dir / f"{stem}-shadow.png")
    info = dict(
        source=path.name,
        size=[int(rgb.shape[1]), int(rgb.shape[0])],
        master=[int(a.shape[1]), int(a.shape[0])],
        hook=[round(hx / a.shape[1], 4), round(hy / a.shape[0], 4)],
        hook_found=hook["found"],
        wire_px=hook["wire"],
        level_deg=round(angle, 2),
        levelled=levelled,
        length_px=m["length"],
        width_px=m["width"],
        shoulder_px=round(m["shoulder"] - y0, 1),
        hook_px=[round(hx, 1), round(hy, 1)],
        fill_height=round((m["bbox"][3] - min(m["bbox"][1], hook["y"])) / rgb.shape[0], 3),
        touches_edge=touches,
        average=average_colour(c, a),
        lab=mean_lab(c, a),
        palette=palette(c, a),
        backdrop=stats,
        shadow_pad=shadow_pad,
    )
    (out_dir / f"{stem}.json").write_text(json.dumps(info, indent=1), encoding="utf8")
    return info


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("pictures", nargs="+", type=Path)
    ap.add_argument("--out", type=Path, default=REVIEW / "masters")
    args = ap.parse_args()
    for p in args.pictures:
        info = process(p, args.out)
        print(p.name, json.dumps({k: info[k] for k in ("hook", "hook_found", "level_deg", "length_px", "width_px", "average", "touches_edge")}))


if __name__ == "__main__":
    main()
