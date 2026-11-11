"""The photo sheets: docs/photos-sheet-day.png and docs/photos-sheet-night.png. Not shipped.

    python scripts/photos/make_sheets.py

Every real garment at front size and at rail size, its colourways side by side, every back, worn and
up-close picture at gallery size, and every accessory at tray size with its contact shadow, on the day wall
and the evening wall. Sizes are CSS pixels of the planned 1440x900 layout, drawn at 1x: the front piece
about 560 px tall, a queued piece about 300, a gallery image 420 and a tray piece 200.
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
PUB = ROOT / "public"
DATA = json.loads((ROOT / "photos-work" / "sheet-data.json").read_text(encoding="utf8")) if False else None
ALIGNED = ROOT / "photos-work" / "aligned"
CUT = ROOT / "photos-work" / "cut"
SRC = Path("C:/Ramin/irinlayer/Temp/garments")
THEMES = {
    "day": {"wall": (0xEC, 0xE8, 0xE1), "ink": (0x1A, 0x19, 0x17), "muted": (0x5F, 0x5B, 0x55), "plate": (0xE2, 0xDD, 0xD5),
            "tray": (0xD8, 0xC9, 0xB2), "shadow": 0.26},
    "night": {"wall": (0x1C, 0x1B, 0x19), "ink": (0xF2, 0xEF, 0xE9), "muted": (0xA8, 0xA3, 0x9B), "plate": (0x26, 0x24, 0x21),
              "tray": (0x3A, 0x31, 0x27), "shadow": 0.5},
}
# every garment and colour, and every accessory, in the catalogue's order (the hand-written lists of P0 showed
# only the first batch, P8)
_CAT = json.loads((ROOT / "scripts" / "photos" / "catalogue.json").read_text(encoding="utf8"))
GARMENTS = [(g["id"], [c["photo"] for c in g["colourways"] if (ALIGNED / f"{c['photo']}-front.png").exists()]) for g in _CAT["garments"]]
GARMENTS = [(gid, cols) for gid, cols in GARMENTS if cols]
ACCESSORIES = [a["id"] for a in _CAT["accessories"] if (CUT / f"{a['id']}-top.png").exists()]


def font(size: int, serif: bool = False):
    names = ("georgia.ttf", "times.ttf") if serif else ("segoeui.ttf", "arial.ttf")
    for n in names:
        try:
            return ImageFont.truetype(n, size)
        except OSError:
            pass
    return ImageFont.load_default()


def over(base: Image.Image, rgba: Image.Image, xy: tuple[int, int], shadow: float, blur: float, offset=(10, 14)):
    a = np.asarray(rgba)[..., 3].astype(np.float32) / 255.0
    pad = int(blur * 3) + 4
    sh = Image.fromarray((np.pad(a, pad) * 255 * shadow).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur))
    black = Image.new("RGB", sh.size, (0, 0, 0))
    base.paste(black, (xy[0] - pad + offset[0], xy[1] - pad + offset[1]), sh)
    base.paste(rgba, xy, rgba)


def fit_h(img: Image.Image, h: int) -> Image.Image:
    return img.resize((max(1, round(img.width * h / img.height)), h), Image.LANCZOS)


def sheet(theme: str) -> Image.Image:
    t = THEMES[theme]
    W = 2600
    img = Image.new("RGB", (W, 12000), t["wall"])
    d = ImageDraw.Draw(img)
    y = 40
    d.text((60, y), f"Hangline, every photograph on the {'day' if theme == 'day' else 'evening'} wall", fill=t["ink"], font=font(44, True))
    y += 64
    d.text((60, y), "Ramin's AI pictures (each file's marks in PHOTOS.md), cut out, the photo's own hook removed above the hook point (orange tick), "
           "backs colour-matched to their fronts. Drawn at 1x of the planned 1440 x 900 layout.", fill=t["muted"], font=font(22))
    y += 60
    # 1. fronts at front size, with colourways
    d.text((60, y), "Front size (about 560 px tall) and rail size (about 300 px), every colour", fill=t["ink"], font=font(26))
    y += 46
    x = 60
    for gid, colours in GARMENTS:
        for pid in colours:
            f = Image.open(ALIGNED / f"{pid}-front.png")
            big = fit_h(f, 560)
            if x + big.width > W - 40:
                x = 60
                y += 650
            over(img, big, (x, y + 20), t["shadow"], 14, (16, 22))
            hx = x + big.width // 2
            d.line([(hx - 9, y + 20), (hx + 9, y + 20)], fill=(232, 120, 40), width=2)
            d.text((x, y + 600), pid, fill=t["muted"], font=font(20))
            x += big.width + 24
    y += 650
    x = 60
    for gid, colours in GARMENTS:
        for pid in colours:
            f = Image.open(ALIGNED / f"{pid}-front.png")
            small = fit_h(f, 300)
            if x + small.width > W - 40:
                x = 60
                y += 340
            over(img, small, (x, y), t["shadow"], 6, (8, 10))
            x += small.width + 18
    y += 340
    # 2. gallery: back, worn, close for each colour
    d.text((60, y), "Gallery size (420 px): back, worn and up close, on one plate tone", fill=t["ink"], font=font(26))
    y += 46
    x = 60
    for gid, colours in GARMENTS:
        for pid in colours:
            for view in ("back", "worn", "close"):
                if view == "back":
                    p = ALIGNED / f"{pid}-back.png"
                    im = Image.open(p) if p.exists() else None
                elif view == "worn":
                    p = CUT / f"{pid}-worn.png"
                    im = Image.open(p) if p.exists() else None
                else:
                    cands = list(SRC.glob(f"{pid}-close.*"))
                    im = Image.open(cands[0]).convert("RGBA") if cands else None
                    if im is not None:
                        s = min(im.size)
                        im = im.crop(((im.width - s) // 2, (im.height - s) // 2, (im.width - s) // 2 + s, (im.height - s) // 2 + s))
                if im is None:
                    continue
                box_w, box_h = (420, 420) if view == "close" else (300, 420)
                plate = Image.new("RGB", (box_w, box_h), t["plate"])
                fitted = im.copy()
                fitted.thumbnail((box_w - (0 if view == "close" else 24), box_h - (0 if view == "close" else 24)), Image.LANCZOS)
                plate.paste(fitted, ((box_w - fitted.width) // 2, box_h - fitted.height if view == "worn" else (box_h - fitted.height) // 2),
                            fitted if fitted.mode == "RGBA" else None)
                if x + box_w > W - 40:
                    x = 60
                    y += box_h + 50
                img.paste(plate, (x, y))
                d.text((x, y + box_h + 6), f"{pid}-{view}", fill=t["muted"], font=font(18))
                x += box_w + 14
    y += 420 + 60
    # 3. accessories on the tray
    d.text((60, y), "Tray size (about 200 px), with contact shadows from one light", fill=t["ink"], font=font(26))
    y += 46
    tray = Image.new("RGB", (W - 120, 300), t["tray"])
    x = 60
    for aid in ACCESSORIES:
        a = Image.open(CUT / f"{aid}-top.png")
        bb = a.getbbox()
        a = a.crop(bb)
        a.thumbnail((220, 220), Image.LANCZOS)
        over(tray, a, (x, 40), t["shadow"] * 1.2, 4, (5, 7))
        ImageDraw.Draw(tray).text((x, 272), aid, fill=t["muted"], font=font(18))
        x += 280
    img.paste(tray, (60, y))
    y += 340
    return img.crop((0, 0, W, min(y, img.height)))


def main() -> None:
    for theme in THEMES:
        out = ROOT / "docs" / f"photos-sheet-{theme}.png"
        sheet(theme).save(out, optimize=True)
        print(out)


if __name__ == "__main__":
    main()
