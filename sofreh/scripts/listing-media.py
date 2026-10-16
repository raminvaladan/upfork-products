"""
The eight store-listing pictures (2880x1800 JPEG, 16:10) from the raw shots of scripts/listing-shots.mjs:
six screens as they are, the guest QR menu as three phones, and six more screens as a collage.

    python scripts/listing-media.py [raw-dir] [out-dir]

Defaults: .review/listing/raw -> ../dist/sofreh-media. Needs Pillow.
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFilter

RAW = sys.argv[1] if len(sys.argv) > 1 else os.path.join(".review", "listing", "raw")
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join("..", "dist", "sofreh-media")
W, H = 2880, 1800
os.makedirs(OUT, exist_ok=True)


def raw(name):
    return Image.open(os.path.join(RAW, f"{name}.png")).convert("RGB")


def save(im, name):
    path = os.path.join(OUT, f"{name}.jpg")
    im.convert("RGB").save(path, "JPEG", quality=88, optimize=True, progressive=True)
    print(f"{name}.jpg  {os.path.getsize(path) / 1e6:.2f} MB")


def rounded(im, radius):
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, im.width - 1, im.height - 1), radius, fill=255)
    out = Image.new("RGBA", im.size)
    out.paste(im, (0, 0), mask)
    return out


def shadow(canvas, box, radius, blur, offset, alpha):
    """A soft drop shadow under a rounded box."""
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    x0, y0, x1, y1 = box
    ImageDraw.Draw(layer).rounded_rectangle((x0, y0 + offset, x1, y1 + offset), radius, fill=(30, 18, 8, alpha))
    canvas.alpha_composite(layer.filter(ImageFilter.GaussianBlur(blur)))


def backdrop(top, bottom, glow, glow_at, glow_r):
    """A vertical gradient with one soft radial glow."""
    bg = Image.new("RGB", (W, H))
    px = bg.load()
    for y in range(H):
        t = y / (H - 1)
        c = tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        for x in range(W):
            px[x, y] = c
    g = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    cx, cy = glow_at
    ImageDraw.Draw(g).ellipse((cx - glow_r, cy - glow_r, cx + glow_r, cy + glow_r), fill=glow)
    g = g.filter(ImageFilter.GaussianBlur(glow_r // 2))
    out = bg.convert("RGBA")
    out.alpha_composite(g)
    return out


# 1-5 and 7: the screens themselves (taken at 2x, so already 2880x1800).
for src, name in [("hub", "01-hub"), ("dashboard", "02-dashboard"), ("pos", "03-pos"), ("kds", "04-kitchen-display"), ("floor", "05-floor-plan"), ("fa-pos-dark", "07-persian-rtl-dark")]:
    im = raw(src)
    if im.size != (W, H):
        im = im.resize((W, H), Image.LANCZOS)
    save(im, name)

# 6: the guest's phone, three steps: the menu, a dish, the order cooking.
canvas = backdrop((248, 241, 231), (236, 222, 202), (240, 165, 58, 70), (W // 2, H // 2), 820)
phones = [raw(n) for n in ("guest-menu", "guest-dish", "guest-tracker")]
ph = 1460
pw = round(phones[0].width * ph / phones[0].height)
bezel, r_screen = 22, 78
gap = 150
total = 3 * (pw + 2 * bezel) + 2 * gap
x = (W - total) // 2
for i, p in enumerate(phones):
    lift = -56 if i == 1 else 18
    y = (H - ph) // 2 - bezel + lift
    box = (x, y, x + pw + 2 * bezel, y + ph + 2 * bezel)
    shadow(canvas, box, r_screen + bezel, 46, 34, 120)
    frame = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    ImageDraw.Draw(frame).rounded_rectangle(box, r_screen + bezel, fill=(28, 23, 19, 255))
    canvas.alpha_composite(frame)
    canvas.alpha_composite(rounded(p.resize((pw, ph), Image.LANCZOS), r_screen), (x + bezel, y + bezel))
    x += pw + 2 * bezel + gap
save(canvas, "06-guest-qr-menu")

# 8: six more screens, the sidebar trimmed so each shows its own content.
canvas = backdrop((33, 27, 22), (22, 18, 15), (240, 165, 58, 40), (W // 2, H // 3), 900)
names = ["more-reservations", "more-menu", "more-insights", "more-schedule", "more-invoice", "more-customer"]
side = 528  # the back office sidebar (264 px) at 2x
margin, gap = 96, 52
tw = (W - 2 * margin - 2 * gap) // 3
crop_w, crop_h = 2880 - side, 1800
th = round(tw * crop_h / crop_w)
top = (H - (2 * th + gap)) // 2
for i, n in enumerate(names):
    im = raw(n).crop((side, 0, side + crop_w, crop_h)).resize((tw, th), Image.LANCZOS)
    cx = margin + (i % 3) * (tw + gap)
    cy = top + (i // 3) * (th + gap)
    shadow(canvas, (cx, cy, cx + tw, cy + th), 22, 30, 20, 160)
    canvas.alpha_composite(rounded(im, 22), (cx, cy))
save(canvas, "08-more-screens")
