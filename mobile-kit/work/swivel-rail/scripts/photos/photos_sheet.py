"""The P0 gate's review sheets: review/photos-sheet-light.png and -dark.png.

One row per real set (g01, g01b, g02, ...): the side at rail size, the front at detail size, the
front and side as a pair at detail size (hooks on one line), the back, then the worn and close-up
photos. Everything at 2x from build_set.py's export (export sizes are 2x pixels: halve for pt).
Worn and close-up are drawn at the row's height, not their 2x size (noted on the sheet).

Run after build_set.py: python -I photos_sheet.py [export dir]
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
REVIEW = HERE.parents[1] / "review"
SURFACES = {"light": ((242, 238, 231), (60, 56, 52)), "dark": ((22, 21, 20), (200, 196, 190))}


def main() -> None:
    src = Path(sys.argv[1]) if len(sys.argv) > 1 else REVIEW / "export"
    man = json.loads((src / "manifest.json").read_text(encoding="utf8"))
    gal = json.loads((src / "gallery.json").read_text(encoding="utf8"))
    sets = sorted({k.split("-")[0] for k in man if k.endswith("-front")})
    for theme, (bg, ink) in SURFACES.items():
        rows = []
        for gid in sets:
            cells = []
            def hang(stem: str, size: str, label: str):
                p = src / f"{stem}-{size}.webp"
                if p.exists():
                    cells.append((label, [Image.open(p).convert("RGBA")]))
            hang(f"{gid}-side", "rail@2x", "side, rail")
            hang(f"{gid}-front", "detail@2x", "front, detail")
            pair = [Image.open(src / f"{gid}-{v}-detail@2x.webp").convert("RGBA") for v in ("front", "side") if (src / f"{gid}-{v}-detail@2x.webp").exists()]
            if len(pair) == 2:
                cells.append(("front + side, detail", pair))
            hang(f"{gid}-back", "detail@2x", "back, detail")
            for v in ("worn", "close"):
                p = src / f"{gid}-{v}-gallery@2x.webp"
                if p.exists():
                    cells.append((f"{v} (scaled)", [Image.open(p).convert("RGBA")]))
            H = max(max(i.height for i in c) for _, c in cells if not _.endswith("(scaled)")) if cells else 300
            pad, x = 24, 24
            parts = []
            for label, imgs in cells:
                if label.endswith("(scaled)"):
                    imgs = [i.resize((round(i.width * H / i.height), H), Image.LANCZOS) for i in imgs]
                w = sum(i.width for i in imgs) + 12 * (len(imgs) - 1)
                parts.append((label, imgs, x, w))
                x += w + pad
            row = Image.new("RGBA", (x, H + 60), bg + (255,))
            d = ImageDraw.Draw(row)
            d.text((8, 6), gid, fill=ink)
            d.line([(0, 24), (x, 24)], fill=ink + (60,) if len(ink) == 3 else ink)
            for label, imgs, x0, w in parts:
                xx = x0
                for im in imgs:
                    row.alpha_composite(im, (xx, 26))
                    xx += im.width + 12
                d.text((x0, H + 36), label, fill=ink)
            rows.append(row)
        W = max(r.width for r in rows)
        sheet = Image.new("RGB", (W, sum(r.height for r in rows)), bg)
        y = 0
        for r in rows:
            sheet.paste(r.convert("RGB"), (0, y))
            y += r.height
        out = REVIEW / f"photos-sheet-{theme}.png"
        sheet.save(out, optimize=True)
        print(out, sheet.size)


if __name__ == "__main__":
    main()
