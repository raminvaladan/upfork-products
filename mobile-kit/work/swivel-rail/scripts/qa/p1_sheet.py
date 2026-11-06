"""P1's overview sheets for Ramin: every state, size and scheme from review/p1/stills, scaled down.

One sheet per size (phone, small phone, landscape, tablet); the full-resolution 2x and 3x files
stay beside it. Run: python -I p1_sheet.py  -> review/p1/sheet-<size>.png
"""
from pathlib import Path

from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
P1 = HERE.parents[1] / "review" / "p1"
STATES = [("rail", "the rail at rest"), ("detail", "the detail"), ("guide", "size guide"), ("bag2", "bag, two lines"), ("bagEmpty", "empty bag")]
SIZES = {"390x844": 0.5, "320x568": 0.5, "844x390": 0.5, "820x1180": 0.36}
for size, k in SIZES.items():
    cells = []
    for scheme in ("light", "dark"):
        for state, label in STATES:
            p = P1 / "stills" / f"{state}-{size}-{scheme}@2x.png"
            if p.exists():
                im = Image.open(p).convert("RGB")
                cells.append((f"{label}, {scheme}", im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)))
    if not cells:
        continue
    cols = 5
    cw = max(c.width for _, c in cells)
    ch = max(c.height for _, c in cells)
    rows = (len(cells) + cols - 1) // cols
    S = Image.new("RGB", (cols * (cw + 16) + 16, rows * (ch + 34) + 46), (250, 249, 246))
    d = ImageDraw.Draw(S)
    d.text((16, 12), f"Swivel P1, {size} (shown at 1x; 2x and 3x files in review/p1/stills)", fill=(20, 20, 20))
    for i, (label, im) in enumerate(cells):
        x = 16 + (i % cols) * (cw + 16)
        y = 40 + (i // cols) * (ch + 34)
        d.text((x, y), label, fill=(60, 60, 60))
        S.paste(im, (x, y + 18))
    S.save(P1 / f"sheet-{size}.png", optimize=True)
    print(P1 / f"sheet-{size}.png", S.size)
