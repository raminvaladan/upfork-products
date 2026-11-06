"""A review sheet of masters on Swivel's two surfaces, with 100% crops of the hook cut and an edge.

Run: python -I review_sheet.py [masters dir] [out.png]
Each row: the master on the light surface and on the dark one, each with its hook point marked,
then two crops at 100%: the hanger's top (where the hook was removed) and the left outline at
mid height, both on light and on dark.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

REVIEW = Path(__file__).resolve().parents[2] / "review"
LIGHT, DARK = (242, 238, 231), (22, 21, 20)


def over(rgba: Image.Image, colour) -> Image.Image:
    base = Image.new("RGBA", rgba.size, colour + (255,))
    return Image.alpha_composite(base, rgba).convert("RGB")


def crop_at(rgba: Image.Image, cx: int, cy: int, size: int) -> Image.Image:
    x0, y0 = max(0, cx - size // 2), max(0, cy - size // 2)
    return rgba.crop((x0, y0, x0 + size, y0 + size))


def main() -> None:
    src = Path(sys.argv[1]) if len(sys.argv) > 1 else REVIEW / "masters"
    out = Path(sys.argv[2]) if len(sys.argv) > 2 else REVIEW / "masters-sheet.png"
    items = sorted(p for p in src.glob("*.png") if not p.stem.endswith("-shadow"))
    th, crop = 300, 120
    row_h = th + 30
    sheet = Image.new("RGB", (2 * 230 + 4 * (crop + 8) + 40, row_h * len(items) + 10), (255, 255, 255))
    d = ImageDraw.Draw(sheet)
    for i, p in enumerate(items):
        info = json.loads(p.with_suffix(".json").read_text(encoding="utf8"))
        rgba = Image.open(p).convert("RGBA")
        hx, hy = info["hook_px"]
        y = 10 + i * row_h
        for k, colour in enumerate((LIGHT, DARK)):
            im = over(rgba, colour)
            s = th / im.height
            small = im.resize((max(1, round(im.width * s)), th), Image.LANCZOS)
            x = 10 + k * 230
            sheet.paste(small, (x, y))
            dd = ImageDraw.Draw(sheet)
            px, py = x + hx * s, y + hy * s
            dd.line([(px - 6, py), (px + 6, py)], fill=(220, 40, 40))
            dd.line([(px, py - 6), (px, py + 6)], fill=(220, 40, 40))
        x = 10 + 2 * 230
        mid = rgba.height // 2
        row = np.asarray(rgba)[mid, :, 3]
        left = int(np.flatnonzero(row > 128)[0]) if (row > 128).any() else rgba.width // 2
        crops = [crop_at(rgba, int(hx), int(hy) + crop // 3, crop), crop_at(rgba, left + 20, mid, crop)]
        for j, c in enumerate(crops):
            for k, colour in enumerate((LIGHT, DARK)):
                sheet.paste(over(c, colour), (x + (2 * j + k) * (crop + 8), y))
        d.text((10, y + th + 4), f"{p.stem}  hook {info['hook']}  level {info['level_deg']} deg  {info['master']}  avg {info['average']}", fill=(0, 0, 0))
    sheet.save(out)
    print(out, len(items))


if __name__ == "__main__":
    main()
