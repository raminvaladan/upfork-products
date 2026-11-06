"""P0 sourcing sheet for the wall and the tray: each candidate as it is, and toned to Hangline's room.

Not shipped. The wall is shown toned to the day wall (#ECE8E1) and the evening wall (#1C1B19)
with its own variation kept at low contrast and a soft window light from the upper left,
so the question "does it read as daylight limewash?" can be answered by eye.

    python scripts/sourcing/surface_sheet.py
"""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "photos-work" / "surfaces"
OUT = ROOT / "docs"

WALLS = [
    "painted_plaster_wall", "white_plaster_02", "white_stucco", "white_stucco_02",
    "white_plaster_rough_01", "plaster_grey_04", "plastered_wall_02", "clay_plaster", "beige_wall_001",
]
TRAYS = [
    "white_oak_veneer", "silver_oak_veneer_01", "silver_oak_veneer_02", "oak_veneer_01",
    "oak_veneer_03", "washed_grey_oak_veneer", "grey_oak_veneer_01", "kitchen_wood", "rough_linen",
]
DAY = np.array([0xEC, 0xE8, 0xE1], dtype=np.float32)
EVE = np.array([0x1C, 0x1B, 0x19], dtype=np.float32)
TILE = 360


def font(size: int) -> ImageFont.FreeTypeFont:
    for name in ("segoeui.ttf", "arial.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default()


def toned(img: Image.Image, base: np.ndarray, amount: float, lamp: bool) -> Image.Image:
    """The photo's own low-frequency variation around a base tone, plus one light."""
    g = np.asarray(img.convert("L").resize((TILE, TILE), Image.LANCZOS), dtype=np.float32) / 255.0
    var = (g - g.mean()) / (g.std() + 1e-6)  # relief and blotches, normalised
    var = np.clip(var, -2.5, 2.5)
    yy, xx = np.mgrid[0:TILE, 0:TILE].astype(np.float32) / TILE
    if lamp:  # evening: one warm pool in the middle
        light = 1.0 + 0.9 * np.exp(-(((xx - 0.45) ** 2) / 0.05 + ((yy - 0.45) ** 2) / 0.07))
    else:  # day: a high window at the upper left, falling off across the wall
        light = 1.05 - 0.10 * np.sqrt(xx**2 * 0.6 + yy**2 * 0.4)
    rgb = base[None, None, :] * light[..., None] * (1.0 + amount * var[..., None])
    if lamp:
        rgb = rgb * np.array([1.06, 1.0, 0.9])[None, None, :]
    return Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))


def grid(names: list[str], title: str, out: Path) -> None:
    pad, label, cols = 16, 34, 3
    rows = (len(names) + cols - 1) // cols
    page = Image.new("RGB", (pad + (TILE + pad) * cols, 70 + (TILE + label + pad) * rows), (250, 249, 247))
    d = ImageDraw.Draw(page)
    d.text((pad, 18), title, fill=(26, 25, 23), font=font(26))
    for i, n in enumerate(names):
        x, y = pad + (i % cols) * (TILE + pad), 70 + (i // cols) * (TILE + label + pad)
        page.paste(Image.open(SRC / f"ph-{n}-1k.jpg").convert("RGB").resize((TILE, TILE), Image.LANCZOS), (x, y + label))
        d.text((x, y + 6), n, fill=(60, 58, 54), font=font(17))
    page.save(out, optimize=True)
    print(out, page.size)


def sheet(names: list[str], title: str, out: Path, tone: bool) -> None:
    cols = 3 if tone else 1
    pad, label = 16, 34
    w = pad + (TILE + pad) * (cols + 1)
    h = 70 + (TILE + label + pad) * len(names)
    page = Image.new("RGB", (w, h), (250, 249, 247))
    d = ImageDraw.Draw(page)
    d.text((pad, 18), title, fill=(26, 25, 23), font=font(26))
    for r, n in enumerate(names):
        src = Image.open(SRC / f"ph-{n}-1k.jpg").convert("RGB")
        y = 70 + r * (TILE + label + pad)
        tiles = [src.resize((TILE, TILE), Image.LANCZOS)]
        caps = [f"{n}: as scanned"]
        if tone:
            tiles += [toned(src, DAY, 0.025, False), toned(src, DAY, 0.045, False), toned(src, EVE, 0.06, True)]
            caps += ["day, 2.5% variation", "day, 4.5% variation", "evening, one lamp"]
        for c, (t, cap) in enumerate(zip(tiles, caps)):
            x = pad + c * (TILE + pad)
            page.paste(t, (x, y + label))
            d.text((x, y + 6), cap, fill=(60, 58, 54), font=font(17))
    page.save(out, optimize=True)
    print(out, page.size)


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    sheet(WALLS, "Wall candidates (Poly Haven, CC0 scans): as scanned, then toned to Hangline's room", OUT / "sourcing-sheet-wall.png", True)
    grid(TRAYS, "Tray candidates (Poly Haven, CC0 scans), as scanned", OUT / "sourcing-sheet-tray.png")
