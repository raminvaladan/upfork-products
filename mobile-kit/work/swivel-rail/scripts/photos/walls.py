"""The three wall materials behind the rail: limewash, linen and plaster, as small tiles that repeat
without a seam (every pattern is periodic in the tile), from fixed seeds.

Each tile is a shade layer laid over the wall's own colour, at a low alpha (a few per cent), drawn
black on a light wall and white on a dark one, so one tile serves every palette. The fine grain that dithers the gradients stays noise.png.

python -I walls.py [out dir]   (default: products/swivel-rail/assets/walls)
writes <name>-shade and <name>-light, each .webp (256 px, drawn at 256 pt) and @2x.webp (512 px).
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[4] / "products" / "swivel-rail" / "assets" / "walls"
N = 512  # the @2x tile; the 1x is it halved


def periodic_noise(rng, n, falloff, low=1, high=None):
    """Noise that tiles: random phases in the spectrum, amplitude ~ 1/f**falloff, band-limited."""
    fy = np.fft.fftfreq(n)[:, None] * n
    fx = np.fft.fftfreq(n)[None, :] * n
    f = np.sqrt(fx ** 2 + fy ** 2)
    amp = np.where(f > 0, 1 / np.maximum(f, 1) ** falloff, 0)
    amp[(f < low)] = 0
    if high:
        amp[f > high] = 0
    spec = amp * np.exp(2j * np.pi * rng.random((n, n)))
    out = np.real(np.fft.ifft2(spec))
    return (out - out.mean()) / (out.std() + 1e-9)


def stretched(rng, n, sx, sy, falloff, high):
    """Periodic noise stretched along one axis (brush strokes, trowel sweeps)."""
    fy = np.fft.fftfreq(n)[:, None] * n * sy
    fx = np.fft.fftfreq(n)[None, :] * n * sx
    f = np.sqrt(fx ** 2 + fy ** 2)
    amp = np.where(f > 0, 1 / np.maximum(f, 1) ** falloff, 0)
    amp[f > high] = 0
    out = np.real(np.fft.ifft2(amp * np.exp(2j * np.pi * rng.random((n, n)))))
    return (out - out.mean()) / (out.std() + 1e-9)


def limewash(rng):
    # Cloudy mottling from broad brushwork, a few soft diagonal sweeps, nothing sharp.
    cloud = periodic_noise(rng, N, 1.3, low=3, high=60)
    sweep = stretched(rng, N, 0.35, 1.4, 1.1, 60)
    return 0.7 * cloud + 0.5 * sweep, 0.018


def linen(rng):
    # A plain weave: warp and weft threads, every thread its own weight, with slubs along it.
    y, x = np.mgrid[0:N, 0:N]
    period = 4  # px at 2x: 2 pt a thread
    warp_w = np.repeat(rng.normal(0, 1, N // period), period)[None, :]
    weft_w = np.repeat(rng.normal(0, 1, N // period), period)[:, None]
    warp = np.cos(2 * np.pi * x / period) * (1 + 0.35 * warp_w)
    weft = np.cos(2 * np.pi * y / period) * (1 + 0.35 * weft_w)
    over = np.where(((x // period) + (y // period)) % 2 == 0, warp, weft)
    slub = stretched(rng, N, 1.0, 0.08, 1.0, 60) * 0.5 + stretched(rng, N, 0.08, 1.0, 1.0, 60) * 0.5
    cloud = periodic_noise(rng, N, 1.4, low=3, high=24)
    return 0.7 * over + 0.35 * slub + 0.2 * cloud, 0.026


def plaster(rng):
    # Fine trowelled plaster: a soft mottle, overlapping trowel sweeps, and a few tiny pores.
    mottle = periodic_noise(rng, N, 1.0, low=4, high=140)
    trowel = 0.6 * (stretched(rng, N, 0.25, 1.0, 1.2, 70) + stretched(rng, N, 1.0, 0.3, 1.2, 70))
    pores = np.zeros((N, N))
    for _ in range(140):
        py, px = rng.integers(0, N, 2)
        pores[py, px] = -rng.uniform(3, 6)
    return 0.7 * mottle + 0.4 * trowel + pores, 0.02


def tile(field, strength):
    """Shade only, all in the alpha (one colour throughout): a pixel 2.5 standard deviations below the
    mean is clear, and the alpha grows by `strength` per deviation. Drawn black on a light wall and
    white on a dark one (the Image's tintColor). Light and shade in one tile, as black or white
    pixels, made the colour flip wherever the field crossed zero: 3-5 times the bytes."""
    a = np.clip((field + 2.5) * strength * 0.5, 0, 0.12)
    rgb = np.zeros(field.shape + (3,))
    return np.dstack([rgb, np.round(a * 255)]).astype(np.uint8)


OUT.mkdir(parents=True, exist_ok=True)
for name, make, seed in (("limewash", limewash, 11), ("linen", linen, 23), ("plaster", plaster, 37)):
    field, strength = make(np.random.default_rng(seed))
    shade = tile(field, strength)
    # Two inks of one tile: black shade for a light wall, white for a dark one. (An Image's tintColor
    # does it on the web with an SVG filter, which is not wanted on a layer under the moving rail.)
    for ink, value in (("shade", 0), ("light", 255)):
        px = shade.copy()
        px[..., :3] = value
        big = Image.fromarray(px, "RGBA")
        small = big.resize((N // 2, N // 2), Image.LANCZOS)
        big.save(OUT / f"{name}-{ink}@2x.webp", lossless=True, method=6)
        small.save(OUT / f"{name}-{ink}.webp", lossless=True, method=6)
        print(f"{name}-{ink}", (OUT / f"{name}-{ink}.webp").stat().st_size, (OUT / f"{name}-{ink}@2x.webp").stat().st_size, "bytes")
