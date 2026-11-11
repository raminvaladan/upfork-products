"""The cut-out of one hanger photograph: backdrop fit, signed key, soft edge, hook point. No file I/O here.

A garment photographed on a plain grey backdrop is keyed by asking, for each pixel, whether it is lighter,
much darker or more colourful than the backdrop fitted at that place (L-5MHR). A distance without a sign
cannot tell a soft shadow, which only darkens and has no colour, from a garment in shade.

The edge is solved in a narrow band: each pixel is a mix of the backdrop and the garment just inside it, and
its alpha is the share of the garment along that line. Its colour is then the garment's own, with the
backdrop taken out, and it may be at most a little brighter than the material inside it (L-9VVE): a rim of
backdrop or baked rim light would show as a halo on the evening wall.
"""

from __future__ import annotations

import cv2
import numpy as np
from scipy import ndimage as ndi


def to_lab(rgb: np.ndarray) -> np.ndarray:
    out = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    out[..., 0] *= 100.0 / 255.0
    out[..., 1:] -= 128.0
    return out


def from_lab(lab: np.ndarray) -> np.ndarray:
    tmp = lab.copy()
    tmp[..., 0] *= 255.0 / 100.0
    tmp[..., 1:] += 128.0
    return cv2.cvtColor(np.clip(tmp, 0, 255).astype(np.uint8), cv2.COLOR_LAB2RGB)


def _terms(x: np.ndarray, y: np.ndarray) -> np.ndarray:
    return np.stack([np.ones_like(x), x, y, x * x, y * y, x * y, x * x * y, x * y * y, x**3, y**3], -1)


def fit_backdrop(lab: np.ndarray, known_bg: np.ndarray) -> np.ndarray:
    """A smooth surface per LAB channel through pixels known to be backdrop: it follows a gradient or vignette."""
    h, w = lab.shape[:2]
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    xs /= w
    ys /= h
    step = max(1, int(np.sqrt(known_bg.sum() / 60000)))
    pick = np.zeros_like(known_bg)
    pick[::step, ::step] = known_bg[::step, ::step]
    A = _terms(xs[pick], ys[pick])
    full = _terms(xs, ys)
    model = np.empty_like(lab)
    for c in range(3):
        coef, *_ = np.linalg.lstsq(A, lab[..., c][pick], rcond=None)
        model[..., c] = full @ coef
    return model


def border(h: int, w: int, share: float = 0.03) -> np.ndarray:
    band = max(8, int(share * min(h, w)))
    m = np.zeros((h, w), bool)
    m[:band, :] = m[-band:, :] = True
    m[:, :band] = m[:, -band:] = True
    return m


def key(lab: np.ndarray, model: np.ndarray, light: float, dark: float, chroma: float,
        shadow: float = 0.0, shadow_depth: float = 30.0) -> np.ndarray:
    """Material is lighter, much darker or more colourful than the backdrop at that place.

    With `shadow` set, a pixel that is darker but no more colourful than the backdrop (its chroma step under
    `shadow`), and not deeper than `shadow_depth`, is the backdrop in shade: a cast shadow beside a hat, or the
    shaded gap between two legs. Those were keyed as material and showed as a grey rim (polish, LESSONS 78). Much
    darker pixels stay material: black trousers are neutral too, but far deeper than any shadow on this backdrop.
    """
    d = lab - model
    c = np.hypot(d[..., 1], d[..., 2])
    darker = d[..., 0] < -dark
    if shadow > 0:
        darker &= ~((d[..., 0] > -shadow_depth) & (c < shadow))
    return (d[..., 0] > light) | darker | (c > chroma)


def shape_from_key(raw: np.ndarray, hole_px: int, min_part: float) -> np.ndarray:
    """Clean a raw key: open away speckle, keep the parts big enough to be the garment, fill small holes only.

    A hole is filled only if it is small: the gap between a hanging sleeve and the body is backdrop, and a
    flood fill of every hole would paint it in.
    """
    h, w = raw.shape
    m = cv2.morphologyEx(raw.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    n, labels, stats, _ = cv2.connectedComponentsWithStats(m, 8)
    keep = np.zeros(n, bool)
    if n > 1:
        big = stats[1:, cv2.CC_STAT_AREA].max()
        for i in range(1, n):
            if stats[i, cv2.CC_STAT_AREA] >= min_part * big:
                keep[i] = True
    m = keep[labels]
    holes = ndi.binary_fill_holes(m) & ~m
    hl, hn = ndi.label(holes)
    if hn:
        sizes = ndi.sum(holes, hl, index=np.arange(1, hn + 1))
        small = np.isin(hl, 1 + np.nonzero(sizes <= hole_px)[0])
        m = m | small
    return m


def soft_edge(rgb: np.ndarray, shape: np.ndarray, model_rgb: np.ndarray, band: int = 2,
              rim_allow: float = 14.0) -> tuple[np.ndarray, np.ndarray]:
    """Alpha and decontaminated colour along the outline. Inside the band's inner side alpha is 1, outside 0."""
    f = rgb.astype(np.float32)
    inner = cv2.erode(shape.astype(np.uint8), np.ones((2 * band + 1, 2 * band + 1), np.uint8)).astype(bool)
    outer = cv2.dilate(shape.astype(np.uint8), np.ones((2 * band + 1, 2 * band + 1), np.uint8)).astype(bool)
    unknown = outer & ~inner
    # The backdrop at each pixel is the one actually beside the piece there, not the smooth surface fitted to the
    # whole frame: a cast shadow, a shaded gap or a vignette next to the outline is what the edge pixels are mixed
    # with. Measured on pixels clearly outside (beyond the band), averaged nearby; the fitted surface only where
    # none is near (polish, LESSONS 78).
    away = ~cv2.dilate(shape.astype(np.uint8), np.ones((2 * band + 3, 2 * band + 3), np.uint8)).astype(bool)
    sig = 3.0 * band + 3.0
    wsum = cv2.GaussianBlur(away.astype(np.float32), (0, 0), sig)
    csum = cv2.GaussianBlur(f * away[..., None], (0, 0), sig)
    local = csum / np.maximum(wsum, 1e-6)[..., None]
    trust = np.clip((wsum - 0.02) / 0.1, 0.0, 1.0)[..., None]
    # the garment's own colour at each unknown pixel: the nearest certainly-inside pixel, taken one pixel
    # deeper than the band, because a generated image's outline is itself blurred over two or three pixels
    deep = cv2.erode(inner.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
    _, (iy, ix) = ndi.distance_transform_edt(~deep, return_indices=True)
    F = f[iy, ix]
    B = trust * local + (1.0 - trust) * model_rgb.astype(np.float32)
    fb = F - B
    denom = (fb * fb).sum(-1)
    a = ((f - B) * fb).sum(-1) / np.maximum(denom, 1e-3)
    a = np.clip(a, 0.0, 1.0)
    # where garment and backdrop are too close in colour, the projection is noise: trust the hard shape
    weak = denom < 18.0**2
    a = np.where(weak, shape.astype(np.float32), a)
    # A pixel that is the backdrop within its noise is backdrop, whatever the projection says: the first
    # version let those pixels keep a few per cent each and blurred the result, which drew a dark fuzz
    # three pixels wide round a pale collar on the evening wall (LESSONS 12).
    d = np.sqrt(((f - B) ** 2).sum(-1))
    a = np.where(d < 7.0, 0.0, a)
    alpha = np.where(inner, 1.0, np.where(unknown, a, 0.0)).astype(np.float32)
    alpha = np.where(unknown & ~shape, np.minimum(alpha, 0.6), alpha)  # outside the key, never more than a fringe
    # half a pixel of smoothing, taken only inwards (the minimum), so the outline loses its stair steps
    # without growing a fringe back
    alpha = np.minimum(alpha, cv2.GaussianBlur(alpha, (0, 0), 0.55))
    alpha = np.where(deep, 1.0, alpha)
    # colour: take the backdrop out, then cap brightness against the material just inside
    safe = np.maximum(alpha, 0.05)[..., None]
    C = (f - (1.0 - alpha[..., None]) * B) / safe
    # Both ways: a pale rim shows on the evening wall, a grey one on the day wall (a cream sleeve's outline,
    # half cream and half backdrop, is darker than either and draws a line round it).
    C = np.clip(C, F - rim_allow, F + rim_allow)
    C = np.where(unknown[..., None], 0.35 * C + 0.65 * F, f)  # lean on the material inside
    return alpha, np.clip(C, 0, 255).astype(np.uint8)


def hook_point(shape: np.ndarray, scale: float) -> tuple[int, int, int]:
    """Where the hanger's neck meets its hook: the top of the thick part under the thin steel.

    An opening with a disk wider than the steel's stroke removes the hook and keeps the wood. Returns
    (x, y, top of the original key in that column band) in pixels.
    """
    r = max(3, int(round(6 * scale)))
    opened = cv2.morphologyEx(shape.astype(np.uint8), cv2.MORPH_OPEN,
                              cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))).astype(bool)
    rows = np.nonzero(opened.any(1))[0]
    y = int(rows.min())
    xs = np.nonzero(opened[y:y + max(2, r // 2)].any(0))[0]
    x = int(round(xs.mean()))
    # A clip hanger has a flat bar, and its metal clips reach above the wood at the ends: the highest wood
    # was a clip (g13-back, g14-front, P8). The hook is always the highest part of the key, so when the
    # apex found is far from it, look for the neck only under the hook.
    top0 = int(np.nonzero(shape.any(1))[0].min())
    curl = np.nonzero(shape[top0:top0 + max(2, r)].any(0))[0]
    xc = int(round(curl.mean()))
    band = max(30, int(round(60 * scale)))
    if abs(x - xc) > band:
        near = np.zeros_like(opened)
        near[:, max(0, xc - band):xc + band] = True
        rows = np.nonzero((opened & near).any(1))[0]
        y = int(rows.min())
        # the stem just above the wood is the only thing in the band there: its centre is the hook's x
        stem = np.nonzero(shape[max(0, y - 2 * r), max(0, xc - band):xc + band])[0]
        x = int(round(stem.mean())) + max(0, xc - band) if stem.size else xc
    # an opening rounds the apex off by about r: walk up the original key while it stays wide
    yy = y
    while yy > 0:
        run = shape[yy - 1, max(0, x - 4 * r):x + 4 * r]
        if run.sum() < 2 * r:  # narrower than the wood: the steel starts here
            break
        yy -= 1
    return x, yy, int(np.nonzero(shape.any(1))[0].min())


def steel_top(rgb: np.ndarray, model_lab: np.ndarray, lab: np.ndarray, hx: int, hy: int, scale: float) -> int:
    """The top of the photo's own hook, found by local contrast above the apex (steel is grey on grey)."""
    h, w = lab.shape[:2]
    x0, x1 = max(0, hx - int(70 * scale)), min(w, hx + int(70 * scale))
    y0 = max(0, hy - int(160 * scale))
    d = np.abs(lab[y0:hy, x0:x1, 0] - model_lab[y0:hy, x0:x1, 0])
    hit = d > 6.0
    hit = cv2.morphologyEx(hit.astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)).astype(bool)
    rows = np.nonzero(hit.sum(1) >= 2)[0]
    return int(y0 + rows.min()) if rows.size else hy


def shadow_masks(alpha: np.ndarray, near: float, far: float) -> tuple[np.ndarray, np.ndarray]:
    """Alpha blurred at two strengths, for a piece close to the wall and one pulled out from it."""
    pad = int(3 * far) + 2
    a = np.pad(alpha, pad)
    return (cv2.GaussianBlur(a, (0, 0), near), cv2.GaussianBlur(a, (0, 0), far), pad)  # type: ignore[return-value]


def match_colour(lab_src: np.ndarray, mask_src: np.ndarray, lab_ref: np.ndarray, mask_ref: np.ndarray,
                 strength: float = 1.0) -> np.ndarray:
    """Move one view's garment colour onto another's: mean and spread per LAB channel, inside the masks."""
    out = lab_src.copy()
    for c in range(3):
        s, r = lab_src[..., c][mask_src], lab_ref[..., c][mask_ref]
        ms, ss, mr, sr = s.mean(), s.std() + 1e-3, r.mean(), r.std() + 1e-3
        target = (lab_src[..., c] - ms) * (sr / ss if c else 1.0 + (sr / ss - 1.0) * 0.6) + mr
        out[..., c] = lab_src[..., c] + strength * (target - lab_src[..., c])
    return out
