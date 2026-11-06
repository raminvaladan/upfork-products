"""Stand-in pictures for testing the photo pipeline before Ramin's AI pictures arrive.

Synthetic garments on a mid-grey backdrop (#8C8C8C), drawn to hit the hard cases:
a garment whose lightness equals the backdrop's (sage, khaki), a near-black one, a light one,
a fuzzy mohair edge, a slip dress whose gaps under the straps are backdrop, a polished steel
hook nearly the backdrop's grey, a slight tilt, an uneven backdrop (a vignette and a gradient,
which the prompts forbid but generators often add), and JPEG compression.
Each side view is drawn at a slightly different scale and offset from its front, as a
generator would, so the alignment step has something to fix.

They never ship. Output: work/swivel-rail/review/standins/
Run: python -I standins.py
"""
from __future__ import annotations

import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[2] / "review" / "standins"
W, H, SS = 1024, 1536, 2  # portrait 2:3, drawn at 2x and reduced for anti-aliasing
BG = np.array([140, 140, 140], np.float32)
rng = np.random.default_rng(7)


def backdrop(vignette: float, gradient: float) -> np.ndarray:
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.hypot((xx - W / 2) / (W / 2), (yy - H / 2) / (H / 2))
    shade = 1 - vignette * r**2 + gradient * (yy / H - 0.5)
    img = BG[None, None, :] * shade[..., None]
    img += rng.normal(0, 1.6, img.shape)
    return img


def fbm(shape: tuple[int, int], scale: float, octaves: int = 4) -> np.ndarray:
    """Smooth noise for folds and fabric."""
    out = np.zeros(shape, np.float32)
    amp, total = 1.0, 0.0
    for o in range(octaves):
        s = max(2, int(scale / 2**o))
        small = rng.normal(0, 1, (shape[0] // s + 2, shape[1] // s + 2)).astype(np.float32)
        layer = np.asarray(Image.fromarray(small).resize((shape[1], shape[0]), Image.BICUBIC))
        out += amp * layer
        total += amp
        amp *= 0.5
    return out / total


def polygon_mask(points: list[tuple[float, float]], holes: list[list[tuple[float, float]]] = ()) -> np.ndarray:
    m = Image.new("L", (W * SS, H * SS), 0)
    d = ImageDraw.Draw(m)
    d.polygon([(x * SS, y * SS) for x, y in points], fill=255)
    for hole in holes:
        d.polygon([(x * SS, y * SS) for x, y in hole], fill=0)
    m = m.resize((W, H), Image.LANCZOS)
    return np.asarray(m, np.float32) / 255


def fuzz(mask: np.ndarray, strength: float) -> np.ndarray:
    """Mohair: fine fibres standing out of the outline, half transparent."""
    edge = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.FIND_EDGES), np.float32) / 255
    fibres = np.zeros_like(mask)
    ys, xs = np.nonzero(edge > 0.3)
    picks = rng.choice(len(ys), size=min(len(ys), 2600), replace=False)
    im = Image.fromarray(np.zeros((H, W), np.uint8))
    d = ImageDraw.Draw(im)
    for k in picks:
        y, x = ys[k], xs[k]
        a = rng.uniform(0, 2 * math.pi)
        length = rng.uniform(3, 14) * strength
        d.line([(x, y), (x + math.cos(a) * length, y + math.sin(a) * length)], fill=int(rng.uniform(70, 160)), width=1)
    fibres = np.asarray(im, np.float32) / 255
    return np.clip(np.maximum(mask, fibres), 0, 1)


def hook(img: np.ndarray, cx: float, top: float, neck: float, steel: float) -> None:
    """A polished steel hook: a stem from the neck up, then a curl. Nearly the backdrop's grey."""
    m = Image.new("L", (W * SS, H * SS), 0)
    d = ImageDraw.Draw(m)
    r = (neck - top) * 0.33
    stem_top = top + r
    d.line([(cx * SS, neck * SS), (cx * SS, stem_top * SS)], fill=255, width=int(7 * SS))
    box = [(cx - 2 * r) * SS, top * SS, cx * SS, (top + 2 * r) * SS]
    d.arc(box, start=-10, end=200, fill=255, width=int(7 * SS))
    m = np.asarray(m.resize((W, H), Image.LANCZOS), np.float32) / 255
    yy, xx = np.mgrid[0:H, 0:W]
    shine = steel + 40 * np.exp(-(((xx - cx + 1.5) / 2.2) ** 2))
    colour = np.dstack([shine, shine, shine + 3])
    img[:] = img * (1 - m[..., None]) + colour * m[..., None]


def wood_neck(img: np.ndarray, cx: float, y: float, width: float) -> None:
    m = polygon_mask([(cx - width / 2, y), (cx + width / 2, y), (cx + width / 2 + 6, y + 22), (cx - width / 2 - 6, y + 22)])
    grain = 10 * fbm((H, W), 6, 2)
    colour = np.dstack([201 + grain, 167 + grain, 122 + grain])
    img[:] = img * (1 - m[..., None]) + colour * m[..., None]


def garment(img: np.ndarray, mask: np.ndarray, rgb: tuple[int, int, int], folds: float, gloss: float = 0.0) -> None:
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    light = 1.06 - 0.18 * (yy / H) - 0.06 * (xx / W)  # soft key from above, front, a little left
    fold = folds * fbm((H, W), 90)
    fine = 0.035 * rng.normal(0, 1, (H, W)).astype(np.float32)
    shade = light + fold + fine
    colour = np.array(rgb, np.float32)[None, None, :] * shade[..., None]
    if gloss:
        colour += gloss * 255 * np.clip(fbm((H, W), 60, 2) - 0.35, 0, 1)[..., None]
    img[:] = img * (1 - mask[..., None]) + colour * mask[..., None]


def top_shape(cx: float, neck: float, shoulder: float, length: float, sleeve: float, half: float) -> list[tuple[float, float]]:
    """A jacket or a hoodie seen from the front: shoulders, sleeves to the hips, a straight hem."""
    s = shoulder
    return [
        (cx - 45, neck), (cx + 45, neck),
        (cx + s, neck + 40), (cx + s + 40, neck + 90), (cx + s + 70, neck + sleeve), (cx + s + 22, neck + sleeve + 8),
        (cx + s + 8, neck + 170), (cx + half, neck + length), (cx - half, neck + length),
        (cx - s - 8, neck + 170), (cx - s - 22, neck + sleeve + 8), (cx - s - 70, neck + sleeve),
        (cx - s - 40, neck + 90), (cx - s, neck + 40),
    ]


def side_shape(cx: float, neck: float, depth: float, length: float, front_strip: float) -> list[tuple[float, float]]:
    """Near profile: the body's depth, a sleeve hanging in front of it, the front strip at the left."""
    return [
        (cx - 20, neck), (cx + 20, neck),
        (cx + depth * 0.55, neck + 50), (cx + depth * 0.62, neck + length * 0.6), (cx + depth * 0.58, neck + length),
        (cx - depth * 0.45 - front_strip, neck + length), (cx - depth * 0.5 - front_strip, neck + length * 0.55),
        (cx - depth * 0.42, neck + 46),
    ]


def save(img: np.ndarray, name: str, angle: float = 0.0, quality: int = 90) -> None:
    out = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    if angle:
        out = out.rotate(angle, resample=Image.BICUBIC, fillcolor=(138, 138, 138))
    OUT.mkdir(parents=True, exist_ok=True)
    out.save(OUT / f"{name}.jpg", quality=quality)


def make() -> None:
    cx, top = W / 2, 150
    neck = 300
    # sA: sage hoodie, lightness close to the backdrop's; front, near profile, full profile
    for view, scale, dx, dy in [("front", 1.0, 0, 0), ("side", 0.97, 9, -6), ("side90", 1.02, -7, 5)]:
        img = backdrop(0.10, 0.06)
        n = neck + dy
        if view == "front":
            m = polygon_mask(top_shape(cx + dx, n, 190 * scale, 980 * scale, 760 * scale, 205 * scale))
        else:
            d = 300 if view == "side" else 230
            m = polygon_mask(side_shape(cx + dx, n, d * scale, 980 * scale, 70 if view == "side" else 0))
        hook(img, cx + dx, top + dy, n, steel=146)
        wood_neck(img, cx + dx, n - 22, 70 if view == "front" else 34)
        garment(img, m, (150, 162, 138), 0.09)
        save(img, f"sA-{view}")
    # sB: butter yellow puffer (light), tilted 1.5 degrees, JPEG at 82
    for view, scale, dx in [("front", 1.0, 0), ("side", 0.96, 12)]:
        img = backdrop(0.05, 0.0)
        if view == "front":
            m = polygon_mask(top_shape(cx + dx, neck, 200 * scale, 620 * scale, 560 * scale, 215 * scale))
        else:
            m = polygon_mask(side_shape(cx + dx, neck, 330 * scale, 620 * scale, 60))
        hook(img, cx + dx, top, neck, steel=150)
        wood_neck(img, cx + dx, neck - 22, 70 if view == "front" else 34)
        garment(img, m, (238, 214, 120), 0.12, gloss=0.25)
        save(img, f"sB-{view}", angle=1.5 if view == "front" else 0, quality=82)
    # sC: washed black jacket
    img = backdrop(0.0, 0.0)
    m = polygon_mask(top_shape(cx, neck, 185, 760, 700, 200))
    hook(img, cx, top, neck, steel=144)
    wood_neck(img, cx, neck - 22, 70)
    garment(img, m, (42, 41, 44), 0.12)
    save(img, "sC-front")
    # sD: lilac mohair cardigan with a fuzzy outline
    img = backdrop(0.0, 0.0)
    m = fuzz(polygon_mask(top_shape(cx, neck, 175, 560, 640, 185)), 1.0)
    hook(img, cx, top, neck, steel=146)
    wood_neck(img, cx, neck - 22, 70)
    garment(img, m, (196, 172, 214), 0.06)
    save(img, "sD-front")
    # sE: champagne slip dress: straps leave backdrop gaps that must stay backdrop
    img = backdrop(0.0, 0.03)
    body = [(cx - 150, neck + 170), (cx + 150, neck + 170), (cx + 230, neck + 1150), (cx - 230, neck + 1150)]
    straps = [[(cx - 120, neck + 172), (cx - 108, neck + 172), (cx - 36, neck), (cx - 48, neck)],
              [(cx + 108, neck + 172), (cx + 120, neck + 172), (cx + 48, neck), (cx + 36, neck)]]
    m = polygon_mask(body)
    for s in straps:
        m = np.maximum(m, polygon_mask(s))
    bar = polygon_mask([(cx - 60, neck - 8), (cx + 60, neck - 8), (cx + 60, neck + 6), (cx - 60, neck + 6)])
    hook(img, cx, top, neck - 8, steel=148)
    garment(img, bar, (201, 167, 122), 0.02)
    garment(img, m, (226, 206, 170), 0.08, gloss=0.35)
    save(img, "sE-front")
    # sF: khaki cargos on a clip hanger, lightness close to the backdrop
    for view, scale, dx in [("front", 1.0, 0), ("side", 0.98, -10)]:
        img = backdrop(0.08, -0.05)
        w = 190 if view == "front" else 120
        legs = [(cx - w, neck + 30), (cx + w, neck + 30), (cx + w + 40, neck + 1120 * scale), (cx + 12, neck + 1120 * scale),
                (cx, neck + 330), (cx - 12, neck + 1120 * scale), (cx - w - 40, neck + 1120 * scale)]
        if view == "side":
            legs = [(cx - w + dx, neck + 30), (cx + w + dx, neck + 30), (cx + w + 50 + dx, neck + 1120 * scale), (cx - w - 30 + dx, neck + 1120 * scale)]
        m = polygon_mask(legs)
        bar = polygon_mask([(cx - 230 + dx, neck), (cx + 230 + dx, neck), (cx + 230 + dx, neck + 26), (cx - 230 + dx, neck + 26)]) if view == "front" else \
            polygon_mask([(cx - 40 + dx, neck), (cx + 40 + dx, neck), (cx + 40 + dx, neck + 26), (cx - 40 + dx, neck + 26)])
        hook(img, cx + dx, top, neck, steel=146)
        garment(img, bar, (201, 167, 122), 0.02)
        garment(img, m, (150, 140, 104), 0.10)
        save(img, f"sF-{view}")

    # sG: a bad pair the checks must catch: the side's shoulders 25 px lower, its colour shifted
    for view, drop, rgb in [("front", 0, (150, 162, 138)), ("side", 25, (128, 170, 150))]:
        img = backdrop(0.0, 0.0)
        n = neck + drop
        m = polygon_mask(top_shape(cx, n, 190, 980 - drop, 760, 205)) if view == "front" else             polygon_mask(side_shape(cx, n, 300, 980 - drop, 70))
        hook(img, cx, top, neck, steel=146)
        img_neck = np.zeros_like(img)
        wood_neck(img, cx, neck - 22, 70 if view == "front" else 34)
        if drop:  # the hanger's neck runs down to the lowered shoulders
            post = polygon_mask([(cx - 17, neck - 22), (cx + 17, neck - 22), (cx + 17, n + 2), (cx - 17, n + 2)])
            garment(img, post, (201, 167, 122), 0.02)
        garment(img, m, rgb, 0.09)
        save(img, f"sG-{view}")
    # sH: a colourway of sB, the same shape in ice blue; sHx: a colourway whose outline drifted
    for name, rgb, widen in [("sB2", (176, 206, 226), 0), ("sBx", (176, 206, 226), 24)]:
        img = backdrop(0.05, 0.0)
        m = polygon_mask(top_shape(cx, neck, 200 + widen, 620, 560, 215 + widen))
        hook(img, cx, top, neck, steel=150)
        wood_neck(img, cx, neck - 22, 70)
        garment(img, m, rgb, 0.12, gloss=0.25)
        save(img, f"{name}-front", angle=1.5, quality=82)


if __name__ == "__main__":
    make()
    print("\n".join(sorted(p.name for p in OUT.glob("*.jpg"))))
