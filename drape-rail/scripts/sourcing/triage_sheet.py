"""Contact sheets of the Commons candidates, numbered, for a first look by eye.

Not shipped. Thumbnails are only for the first cut (is it a garment, on a hanger, straight
on, on a plain ground?). Anything that passes is opened at 1400 px or more (L-1D5M).

    python scripts/sourcing/triage_sheet.py
"""

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / "photos-work" / "commons"
CELL, COLS, ROWS = 200, 8, 6


def font(size: int):
    for name in ("segoeui.ttf", "arial.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default()


def main() -> None:
    recs = json.loads((WORK / "candidates-big.json").read_text(encoding="utf-8"))
    per = COLS * ROWS
    for page in range(0, len(recs), per):
        sheet = Image.new("RGB", (COLS * CELL, ROWS * (CELL + 22)), (245, 244, 242))
        d = ImageDraw.Draw(sheet)
        for i, r in enumerate(recs[page:page + per]):
            x, y = (i % COLS) * CELL, (i // COLS) * (CELL + 22)
            f = WORK / "thumbs" / r.get("thumb_file", "")
            if f.is_file():
                try:
                    t = Image.open(f).convert("RGB")
                    t.thumbnail((CELL - 8, CELL - 8))
                    sheet.paste(t, (x + (CELL - t.width) // 2, y + 4))
                except Exception:
                    pass
            d.text((x + 4, y + CELL), f"{page + i:03d} {r['width']}x{r['height']}", fill=(30, 30, 30), font=font(14))
        out = WORK / f"triage-{page // per + 1:02d}.jpg"
        sheet.save(out, quality=85)
        print(out)


if __name__ == "__main__":
    main()
