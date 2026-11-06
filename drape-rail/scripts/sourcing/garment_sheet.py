"""The real garments that passed the first cut, side by side at one height. Not shipped.

It shows what a rail made of them would look like before any cut-out: five photographers,
five hangers, five lights, five grounds. Read with docs/PROGRESS.md (P0, the count).

    python scripts/sourcing/garment_sheet.py
"""

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / "photos-work" / "commons"
PICKS = [  # index in candidates-big.json, file, short label
    (31, "big-031.jpg", "black T-shirt"),
    (201, "big-201.jpg", "white T-shirt"),
    (204, "big-204.jpg", "samue jacket"),
    (240, "big-240.jpg", "waistcoat"),
    (190, "big-190.png", "trousers, metal hanger"),
]
H = 900


def font(size: int):
    for name in ("segoeui.ttf", "arial.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            pass
    return ImageFont.load_default()


def main() -> None:
    recs = json.loads((WORK / "candidates-big.json").read_text(encoding="utf-8"))
    tiles = []
    for idx, name, label in PICKS:
        im = Image.open(WORK / name).convert("RGB")
        im = im.resize((round(im.width * H / im.height), H), Image.LANCZOS)
        r = recs[idx]
        tiles.append((im, f"{label}", f"{r['width']}x{r['height']}, {r['licence']}", f"by {r['user']}"))
    pad, cap = 20, 96
    w = pad + sum(t[0].width + pad for t in tiles)
    sheet = Image.new("RGB", (w, 70 + H + cap + pad), (250, 249, 247))
    d = ImageDraw.Draw(sheet)
    d.text((pad, 22), "Wikimedia Commons: the 5 real garments on hangers that passed the first cut (of 254 files at 1400 px or more)", fill=(26, 25, 23), font=font(24))
    x = pad
    for im, a, b, c in tiles:
        sheet.paste(im, (x, 70))
        for k, line in enumerate((a, b, c)):
            d.text((x, 70 + H + 10 + k * 26), line, fill=(50, 48, 45), font=font(20 if k == 0 else 17))
        x += im.width + pad
    out = ROOT / "docs" / "sourcing-sheet-garments.png"
    sheet.save(out, optimize=True)
    print(out, sheet.size)


if __name__ == "__main__":
    main()
