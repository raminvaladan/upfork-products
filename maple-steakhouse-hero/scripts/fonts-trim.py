"""Run by `pnpm fonts` (needs Python with fontTools and brotli). Trims the hero's four variable fonts to what it
uses: OpenType features cut to the ones the text needs (same Latin glyphs), then the weight ranges cut to 400-800
(the CSS uses 450-800) and Fraunces' softness to 0-80 (it uses 0-80). Writes woff2 to the output folder (the same
folder is fine: every table is read before saving) and prints the sizes."""
import os, sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset

src, out = sys.argv[1], sys.argv[2]
sizes = {name: os.path.getsize(os.path.join(src, name)) for name in os.listdir(src) if name.endswith(".woff2")}
os.makedirs(out, exist_ok=True)
plan = {
    "fraunces-latin-full-normal.woff2": ({"wght": (400, 800), "SOFT": (0, 80)}, ["liga", "rvrn", "kern", "mark", "mkmk"]),
    "fraunces-latin-full-italic.woff2": ({"wght": (400, 800), "SOFT": (0, 80)}, ["liga", "rvrn", "kern", "mark", "mkmk"]),
    "inter-tight-latin-wght-normal.woff2": ({"wght": (400, 800)}, ["ccmp", "locl", "pnum", "tnum", "kern", "mark", "mkmk"]),
    "jetbrains-mono-latin-wght-normal.woff2": ({"wght": (400, 700)}, ["ccmp", "locl", "kern", "mark", "mkmk"]),
}
for name, (limits, features) in plan.items():
    font = TTFont(os.path.join(src, name))
    # The gvar table loads lazily and loses glyphs without deltas when subset: read every table first.
    for tag in font.keys():
        font[tag]
    if "gvar" in font:
        gv = font["gvar"]
        gv.variations = {g: gv.variations.get(g, []) for g in font.getGlyphOrder()} if hasattr(gv.variations, "get") else gv.variations
    opts = subset.Options()
    opts.layout_features = features
    opts.name_IDs = ["*"]
    opts.glyph_names = False
    opts.hinting = False
    sub = subset.Subsetter(options=opts)
    sub.populate(unicodes=font.getBestCmap().keys())
    sub.subset(font)
    font = instancer.instantiateVariableFont(font, limits)
    font.flavor = "woff2"
    path = os.path.join(out, name)
    font.save(path)
    print(f"{name:42} {sizes[name] / 1024:6.1f} KB -> {os.path.getsize(path) / 1024:6.1f} KB")
