"""Filmstrip sheets from .review/p2/<theme>-<scenario>/fNNN.png: every 4th frame, labelled. Not shipped.

    python scripts/stills/filmstrip.py light step chain
"""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
P2 = ROOT / ".review" / "p2"
theme = sys.argv[1] if len(sys.argv) > 1 else "light"
names = sys.argv[2:] or ["step", "back", "chain", "reverse", "pick", "flick", "hover"]
try:
    font = ImageFont.truetype("segoeui.ttf", 18)
except OSError:
    font = ImageFont.load_default()
for name in names:
    d = P2 / f"{theme}-{name}"
    frames = sorted(d.glob("f*.png"))[::2]
    data = {x["f"]: x for x in json.loads((d / "frames.json").read_text())}
    cw, ch = 432, 270
    cols = 6
    rows = -(-len(frames) // cols)
    sheet = Image.new("RGB", (cols * (cw + 8) + 8, rows * (ch + 30) + 50), (248, 247, 244))
    dr = ImageDraw.Draw(sheet)
    dr.text((10, 12), f"{name} ({theme}): every 4th frame at 60 fps, rail position under each", fill=(20, 20, 20), font=font)
    for k, f in enumerate(frames):
        im = Image.open(f).convert("RGB").resize((cw, ch), Image.LANCZOS)
        x, y = 8 + (k % cols) * (cw + 8), 50 + (k // cols) * (ch + 30)
        sheet.paste(im, (x, y))
        n = int(f.stem[1:])
        dr.text((x, y + ch + 4), f"f{n}  t {n / 60:.3f}s  pos {data[n]['pos']:.3f}", fill=(60, 60, 60), font=font)
    out = P2 / f"filmstrip-{theme}-{name}.jpg"
    sheet.save(out, quality=86)
    print(out)
