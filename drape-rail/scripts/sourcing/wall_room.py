"""The four best wall candidates at room size, 1440x900, day and evening. Not shipped.

The wall is taken as 3 m wide on a 1440 px window and each scan tiled at its real size
(Poly Haven's `dimensions`), so a repeat shows if there is one. The variation is kept at
about 4% around Hangline's wall tone, with the window light (day) or one lamp (evening), and a
plain line where the rail will run, for scale.

    python scripts/sourcing/wall_room.py
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "photos-work" / "surfaces"
OUT = ROOT / "docs"
W, H, WALL_M = 1440, 900, 3.0
CANDIDATES = [  # file, real width in metres, label
    ("ph-painted_plaster_wall-4k.jpg", 2.0, "A  painted_plaster_wall (2 m scan; Floodlit's wall)"),
    ("ph-plaster_grey_04-2k.jpg", 1.5, "B  plaster_grey_04 (1.5 m scan)"),
    ("ph-clay_plaster-2k.jpg", 2.0, "C  clay_plaster (2 m scan)"),
    ("ph-white_plaster_02-2k.jpg", 1.0, "D  white_plaster_02 (1 m scan)"),
    # Tiled at real size, every scan repeats on 3 m of wall. One tile stretched across it does not:
    ("ph-painted_plaster_wall-4k.jpg", 3.0, "A2 painted_plaster_wall, one tile stretched to 3 m (x1.5)"),
    ("ph-plaster_grey_04-2k.jpg", 3.0, "B2 plaster_grey_04, one tile stretched to 3 m (x2)"),
]
DAY = np.array([0xEC, 0xE8, 0xE1], np.float32)
EVE = np.array([0x1C, 0x1B, 0x19], np.float32)


def font(size: int):
    for name in ("segoeui.ttf", "arial.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default()


def variation(path: Path, metres: float) -> np.ndarray:
    tile_px = int(round(W * metres / WALL_M))
    g = Image.open(path).convert("L").resize((tile_px, tile_px), Image.LANCZOS)
    reps_x, reps_y = -(-W // tile_px), -(-H // tile_px)
    big = Image.new("L", (tile_px * reps_x, tile_px * reps_y))
    for i in range(reps_x):
        for j in range(reps_y):
            big.paste(g, (i * tile_px, j * tile_px))
    a = np.asarray(big.crop((0, 0, W, H)), np.float32) / 255.0
    return np.clip((a - a.mean()) / (a.std() + 1e-6), -2.5, 2.5)


def render(var: np.ndarray, evening: bool) -> Image.Image:
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    xx /= W
    yy /= H
    if evening:
        light = 0.85 + 1.6 * np.exp(-(((xx - 0.33) ** 2) / 0.035 + ((yy - 0.5) ** 2) / 0.09))
        tint = np.array([1.07, 1.0, 0.88], np.float32)
        base, amount = EVE, 0.07
    else:
        light = 1.04 - 0.11 * np.sqrt(0.7 * xx**2 + 0.3 * yy**2)
        tint = np.array([1.0, 1.0, 1.0], np.float32)
        base, amount = DAY, 0.04
    rgb = base * light[..., None] * tint * (1.0 + amount * var[..., None])
    img = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    rail = (30, 30, 28) if not evening else (150, 145, 138)
    d.line([(-40, 150), (W * 0.62, 250)], fill=rail, width=5)  # where the rail will run, for scale
    return img


def main() -> None:
    pad, cap = 24, 40
    tw, th = W // 2, H // 2
    sheet = Image.new("RGB", (pad + 2 * (tw + pad), 80 + len(CANDIDATES) * (th + cap + pad)), (250, 249, 247))
    d = ImageDraw.Draw(sheet)
    d.text((pad, 24), "Wall candidates at room size: 3 m of wall across a 1440 px window, each scan tiled at its real size (shown at half size)", fill=(26, 25, 23), font=font(22))
    for r, (name, metres, label) in enumerate(CANDIDATES):
        var = variation(SRC / name, metres)
        y = 80 + r * (th + cap + pad)
        for c, evening in enumerate((False, True)):
            full = render(var, evening)
            full.save(ROOT / "photos-work" / f"wall-room-{label[:2].strip()}-{'evening' if evening else 'day'}.png")
            sheet.paste(full.resize((tw, th), Image.LANCZOS), (pad + c * (tw + pad), y + cap))
            d.text((pad + c * (tw + pad), y + 8), f"{label}, {'evening' if evening else 'day'}", fill=(50, 48, 45), font=font(19))
    out = OUT / "sourcing-sheet-wall-room.png"
    sheet.save(out, optimize=True)
    print(out, sheet.size)


if __name__ == "__main__":
    main()
