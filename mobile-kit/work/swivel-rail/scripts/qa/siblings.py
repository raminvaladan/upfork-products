"""Swivel beside Drape at P1 (prompt §5: siblings, not twins). Drape's sheet is read, never changed.

Run: python -I siblings.py  -> review/p1/siblings.png
"""
from pathlib import Path

from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
REVIEW = HERE.parents[1] / "review" / "p1"
DRAPE = Path(r"C:\Ramin\irinlayer\upfork-products\drape-rail\docs\p1-sheet-phone.png")

d = Image.open(DRAPE).convert("RGB")
k = d.width / 2000  # the sheet was read at 2000 px wide: panels at x 19-283 and 302-566, y 84-656
day = d.crop((int(19 * k), int(84 * k), int(283 * k), int(656 * k)))
night = d.crop((int(302 * k), int(84 * k), int(566 * k), int(656 * k)))
H = 844
day = day.resize((round(day.width * H / day.height), H), Image.LANCZOS)
night = night.resize((round(night.width * H / night.height), H), Image.LANCZOS)
ours = [Image.open(REVIEW / "stills" / f"rail-390x844-{t}@2x.png").convert("RGB").resize((390, 844), Image.LANCZOS) for t in ("light", "dark")]
cells = [("Drape, day", day), ("Drape, evening", night), ("Swivel, light", ours[0]), ("Swivel, dark", ours[1])]
S = Image.new("RGB", (sum(c.width for _, c in cells) + 20 * 5, H + 50), (250, 249, 246))
dr = ImageDraw.Draw(S)
x = 20
for label, c in cells:
    S.paste(c, (x, 40))
    dr.text((x, 14), label, fill=(30, 30, 30))
    x += c.width + 20
S.save(REVIEW / "siblings.png")
print(REVIEW / "siblings.png", S.size)
