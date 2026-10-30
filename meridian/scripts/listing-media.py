"""The eight listing pictures (2880x1800, 16:10) from scripts/listing-shots.mjs's raw screenshots.

    python scripts/listing-media.py [raw dir] [out dir]

Seven are screens as captured; the eighth puts Finance overview, Equities (live, in dark) and invoice #5099 on three
phones over a soft sapphire field.
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

RAW = Path(sys.argv[1] if len(sys.argv) > 1 else ".review/listing/raw")
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else "../dist/meridian-media")
OUT.mkdir(parents=True, exist_ok=True)
W, H = 2880, 1800

SCREENS = [
    ("01-finance-overview", "01-finance-overview.jpg"),
    ("02-cash-flow-dark", "02-cash-flow-dark.jpg"),
    ("03-equities-live", "03-equities-live-prices.jpg"),
    ("04-invoice-5099", "04-invoice-5099.jpg"),
    ("05-loan-simulator-dark", "05-loan-prepayment-simulator-dark.jpg"),
    ("06-theme-customizer", "06-theme-customizer.jpg"),
    ("07-cards-dark", "07-cards-dark.jpg"),
]
for src, name in SCREENS:
    Image.open(RAW / f"{src}.png").convert("RGB").save(OUT / name, quality=92, optimize=True)
    print(name)


def font(size, bold=False):
    for f in (["C:/Windows/Fonts/segoeuib.ttf"] if bold else []) + ["C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/arial.ttf"]:
        if Path(f).exists():
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


# Background: a vertical wash from near-white to a pale sapphire (Meridian's primary is #355edd), with a faint dot grid.
bg = Image.new("RGB", (W, H))
top, bottom = (247, 248, 252), (218, 226, 249)
px = bg.load()
for y in range(H):
    t = y / (H - 1)
    c = tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
    for x in range(W):
        px[x, y] = c
dots = ImageDraw.Draw(bg)
for y in range(40, H, 48):
    for x in range(40, W, 48):
        dots.ellipse((x - 2, y - 2, x + 2, y + 2), fill=(204, 212, 236))

PHONE_W = 640  # screen width on the canvas; the raw shots are 1170x2532 (390x844 at 3x)
PHONE_H = round(PHONE_W * 2532 / 1170)
BEZEL = 22
RADIUS = 92
phones = [("phone-finance", "Finance overview"), ("phone-equities", "Equities, live, in dark"), ("phone-invoice", "Invoice #5099")]
gap = 150
total = len(phones) * (PHONE_W + 2 * BEZEL) + (len(phones) - 1) * gap
x0 = (W - total) // 2
y0 = (H - (PHONE_H + 2 * BEZEL)) // 2 - 50

for i, (shot, label) in enumerate(phones):
    x = x0 + i * (PHONE_W + 2 * BEZEL + gap)
    body = (x, y0, x + PHONE_W + 2 * BEZEL, y0 + PHONE_H + 2 * BEZEL)
    # Soft shadow under each phone.
    shadow = Image.new("L", (W, H), 0)
    ImageDraw.Draw(shadow).rounded_rectangle((body[0] + 10, body[1] + 40, body[2] - 10, body[3] + 40), RADIUS + BEZEL, fill=110)
    shadow = shadow.filter(ImageFilter.GaussianBlur(48))
    bg.paste(Image.new("RGB", (W, H), (36, 52, 104)), (0, 0), shadow)
    d = ImageDraw.Draw(bg)
    d.rounded_rectangle(body, RADIUS + BEZEL, fill=(18, 20, 26))
    screen = Image.open(RAW / f"{shot}.png").convert("RGB").resize((PHONE_W, PHONE_H), Image.LANCZOS)
    mask = Image.new("L", screen.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, PHONE_W - 1, PHONE_H - 1), RADIUS, fill=255)
    bg.paste(screen, (x + BEZEL, y0 + BEZEL), mask)
    f = font(46, bold=True)
    w = d.textlength(label, font=f)
    d.text((x + BEZEL + (PHONE_W - w) / 2, body[3] + 54), label, font=f, fill=(28, 36, 64))

bg.save(OUT / "08-on-phones.jpg", quality=92, optimize=True)
print("08-on-phones.jpg")
