"""P1 review sheets from .review/p1: every desktop state and every phone state, both themes. Not shipped.

    python scripts/stills/p1_sheets.py
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
P1 = ROOT / ".review" / "p1"


def font(size):
    try:
        return ImageFont.truetype("segoeui.ttf", size)
    except OSError:
        return ImageFont.load_default()


def sheet(items, cols, cell_w, out, title):
    cells = []
    for name, label in items:
        im = Image.open(P1 / name).convert("RGB")
        im = im.resize((cell_w, round(im.height * cell_w / im.width)), Image.LANCZOS)
        cells.append((im, label))
    rows = -(-len(cells) // cols)
    row_h = [max(c[0].height for c in cells[r * cols:(r + 1) * cols]) for r in range(rows)]
    pad, cap = 28, 34
    W = pad + cols * (cell_w + pad)
    H = 90 + sum(h + cap + pad for h in row_h)
    s = Image.new("RGB", (W, H), (248, 247, 244))
    d = ImageDraw.Draw(s)
    d.text((pad, 26), title, fill=(26, 25, 23), font=font(30))
    y = 90
    for r in range(rows):
        for c in range(cols):
            k = r * cols + c
            if k >= len(cells):
                break
            im, label = cells[k]
            x = pad + c * (cell_w + pad)
            d.text((x, y), label, fill=(70, 66, 60), font=font(19))
            s.paste(im, (x, y + cap))
            d.rectangle([x - 1, y + cap - 1, x + im.width, y + cap + im.height], outline=(210, 206, 199))
        y += row_h[r] + cap + pad
    s.save(out, optimize=True)
    print(out, s.size)


desk = []
for state, label in (("rest", "rest"), ("hover", "a queued piece hovered"), ("detail", "the piece up close"), ("tray", "the tray"), ("tray-chosen", "the tray, a piece chosen")):
    for theme in ("light", "dark"):
        desk.append((f"1440x900-{theme}-{state}@1x.png", f"{label}, {'day' if theme == 'light' else 'evening'}"))
sheet(desk, 2, 1100, ROOT / "docs" / "p1-sheet-desktop.png", "Hangline P1, desktop 1440 x 900 (1x shown; 2x files in .review/p1)")
phone = []
for state, label in (("rest", "rest"), ("detail", "detail"), ("detail-scrolled", "detail, scrolled"), ("guide", "size guide"), ("tray", "tray"), ("tray-chosen", "tray, chosen"), ("bag", "bag")):
    for theme in ("light", "dark"):
        phone.append((f"390x844-{theme}-{state}@1x.png", f"{label}, {'day' if theme == 'light' else 'evening'}"))
phone.append(("320x568-light-rest@2x.png", "rest at 320 x 568, day"))
sheet(phone, 7, 390, ROOT / "docs" / "p1-sheet-phone.png", "Hangline P1, phone 390 x 844 (1x shown; 3x files in .review/p1)")
