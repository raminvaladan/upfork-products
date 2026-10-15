"""
Renders the Sofreh mark (src/components/brand/logo.tsx) into the PWA and browser icons in public/:
icon.svg, favicon.ico, apple-icon.png (180), icons/icon-192.png, icons/icon-512.png, icons/maskable-512.png
and one 96 px shortcut icon each for the POS, the kitchen display and the guest menu.

    python scripts/icons.py
"""
import os
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(__file__), "..", "public")
ESPRESSO = (28, 23, 19, 255)
SAFFRON = (240, 165, 58, 255)
SS = 8  # supersampling


def rounded_square_poly(cx, cy, half, r, angle_deg, steps=12):
    """A rounded square as a polygon, rotated about its centre."""
    import math

    pts = []
    corners = [(half - r, half - r), (-(half - r), half - r), (-(half - r), -(half - r)), (half - r, -(half - r))]
    starts = [0, 90, 180, 270]
    for (ox, oy), a0 in zip(corners, starts):
        for k in range(steps + 1):
            a = math.radians(a0 + 90 * k / steps)
            pts.append((ox + r * math.cos(a), oy + r * math.sin(a)))
    a = math.radians(angle_deg)
    return [(cx + x * math.cos(a) - y * math.sin(a), cy + x * math.sin(a) + y * math.cos(a)) for x, y in pts]


def mark(size, pad=0.0, tile=True, radius=9 / 32):
    s = size * SS
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if tile:
        d.rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * radius), fill=ESPRESSO)
    inner = s * (1 - 2 * pad)
    off = s * pad
    u = inner / 32  # one unit of the 32-unit viewBox
    cx = cy = off + 16 * u
    for ang in (0, 45):
        d.polygon(rounded_square_poly(cx, cy, 7 * u, 2.6 * u, ang), fill=SAFFRON)
    d.ellipse([cx - 3.1 * u, cy - 3.1 * u, cx + 3.1 * u, cy + 3.1 * u], fill=ESPRESSO)
    d.ellipse([cx - 1.25 * u, cy - 1.25 * u, cx + 1.25 * u, cy + 1.25 * u], fill=SAFFRON)
    return img.resize((size, size), Image.LANCZOS)


def badge(size, glyph):
    """The mark with a small pictogram dot, for the shortcut icons."""
    img = mark(size)
    d = ImageDraw.Draw(img)
    r = size * 0.2
    x, y = size - r - size * 0.04, size - r - size * 0.04
    colors = {"pos": (58, 148, 98, 255), "kds": (200, 65, 79, 255), "menu": (63, 98, 196, 255)}
    d.ellipse([x - r, y - r, x + r, y + r], fill=colors[glyph], outline=ESPRESSO, width=max(1, size // 40))
    return img


def main():
    os.makedirs(os.path.join(ROOT, "icons"), exist_ok=True)
    mark(512).save(os.path.join(ROOT, "icons", "icon-512.png"))
    mark(192).save(os.path.join(ROOT, "icons", "icon-192.png"))
    # Maskable: full-bleed espresso, the mark inside the 80 % safe zone.
    m = Image.new("RGBA", (512, 512), ESPRESSO)
    m.alpha_composite(mark(512, pad=0.04, tile=False))
    m.save(os.path.join(ROOT, "icons", "maskable-512.png"))
    apple = Image.new("RGBA", (180, 180), ESPRESSO)
    apple.alpha_composite(mark(180, pad=0.0, tile=False))
    apple.convert("RGB").save(os.path.join(ROOT, "apple-icon.png"))
    for g in ("pos", "kds", "menu"):
        badge(96, g).save(os.path.join(ROOT, "icons", f"shortcut-{g}.png"))
    mark(48).save(os.path.join(ROOT, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)])
    with open(os.path.join(ROOT, "icon.svg"), "w", encoding="utf-8") as f:
        f.write(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="9" fill="#1C1713"/>'
            '<g fill="#F0A53A"><rect x="9" y="9" width="14" height="14" rx="2.6"/><rect x="9" y="9" width="14" height="14" rx="2.6" transform="rotate(45 16 16)"/></g>'
            '<circle cx="16" cy="16" r="3.1" fill="#1C1713"/><circle cx="16" cy="16" r="1.25" fill="#F0A53A"/></svg>\n'
        )
    print("icons written to public/")


if __name__ == "__main__":
    main()
