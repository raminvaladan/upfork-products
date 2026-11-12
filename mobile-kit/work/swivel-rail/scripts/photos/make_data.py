"""Write the demo's data: products/swivel-rail/lib/demo-garments.ts, from the built set.

In lib/, not demos/data/ as the prompt first named it: the kit's demo-export rule reads every
file under demos/ as a screen, and the kit's products keep demo data in lib/ (Filmstrip's scenes).

Reads build_set.py's records (slots.json, manifest.json, gallery.json in its work folder,
review/real) and catalogue.json; the pictures are already in the product's assets. A real slot gets its own catalogue data; a stand-in takes all
of it from its look's source except its id, and says so in `standIn` (slots.json, Ramin's plan).

Run: python -I make_data.py [work dir] [out file]   (after build_set.py --dest ../../../../products/swivel-rail/assets/garments)
The out file defaults to the product's lib/demo-garments.ts; a dry run writes elsewhere.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
PRODUCT = HERE.parents[3] / "products" / "swivel-rail"
CAT = json.loads((HERE / "catalogue.json").read_text(encoding="utf8"))
LENGTHS = json.loads((HERE / "garments.json").read_text(encoding="utf8"))["garments"]
VIEW_WORDS = {"front": "from the front", "side": "from the side", "back": "from the back", "worn": "worn", "close": "up close"}
KIND = {"close": "detail"}


def js(v) -> str:
    return json.dumps(v, ensure_ascii=False)


def main() -> None:
    work = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE.parents[1] / "review" / "real"
    slots = json.loads((work / "slots.json").read_text(encoding="utf8"))
    man = json.loads((work / "manifest.json").read_text(encoding="utf8"))
    gal = json.loads((work / "gallery.json").read_text(encoding="utf8"))
    rel = "../assets/garments/"
    out = [
        "// Generated from the photo set and its catalogue by our own script. Demo store data: nothing is for sale.",
        "import type { Garment } from '../components/turnrail';",
        "",
        "/** A demo slot whose own pictures are not made yet shows another piece, with all of that piece's data. */",
        "export type DemoGarment = Garment & { standIn?: string };",
        "",
        "export const garments: DemoGarment[] = [",
    ]

    def photo(stem: str) -> str:
        m = man[stem]
        w, h = m["files"][f"{stem}.webp"]["size"]
        return ("{ " + f"source: require('{rel}{stem}.webp'), rail: require('{rel}{stem}-rail.webp'), "
                f"shadow: require('{rel}{stem}-shadow.png'), width: {w}, height: {h}, "
                f"hook: [{m['hook'][0]}, {m['hook'][1]}], average: {js(m['average'])}" + " }")

    for s in slots:
        src = s["standIn"] or s["id"]
        c = CAT["garments"][src]
        lines = [f"  {{ id: {js(s['id'])},"]
        if s["standIn"]:
            lines.append(f"    standIn: {js(s['standIn'])},")
        lines.append(f"    name: {js(c['name'])}, kind: {js(c['kind'])}, category: {js(c['category'])},")
        lines.append(f"    price: {c['price']}," + (f" compareAtPrice: {c['compareAtPrice']}," if c.get("compareAtPrice") else "") + f" currency: {js(CAT['currency'])},")
        if c.get("badge"):
            lines.append(f"    badge: {js(c['badge'])},")
        lines.append(f"    hanger: {js(c['hanger'])}, length: {LENGTHS[src]['length']},")
        lines.append("    colourways: [")
        for way in s["colourways"]:
            cw = c["colourways"][way["set"]]
            views = way["views"]
            lines.append(f"      {{ name: {js(cw['name'])}, swatch: {js(cw['swatch'])},")
            lines.append(f"        front: {photo(way['set'] + '-front')},")
            if "side" in views:
                lines.append(f"        side: {photo(way['set'] + '-side')},")
            shots = []
            for v in ("front", "side", "back", "worn", "close"):
                if v not in views:
                    continue
                stem = f"{way['set']}-{v}"
                if v in ("worn", "close"):
                    w, h = gal[stem]["files"][f"{stem}.webp"]["size"]
                else:
                    w, h = man[stem]["files"][f"{stem}.webp"]["size"]
                alt = f"{c['name']} in {cw['name']}, {VIEW_WORDS[v]}"
                shots.append(f"{{ kind: {js(KIND.get(v, v))}, source: require('{rel}{stem}.webp'), width: {w}, height: {h}, alt: {js(alt)} }}")
            lines.append("        gallery: [\n          " + ",\n          ".join(shots) + "],")
            lines.append("        sizes: [" + ", ".join(f"{{ label: {js(l)}, stock: {n} }}" for l, n in c["sizes"]) + "] },")
        lines.append("    ],")
        lines.append(f"    description: {js(c['description'])},")
        lines.append(f"    material: {js(c['material'])}, care: {js(c['care'])},")
        cols = c["chart"]["cols"]
        rows = []
        for r in c["chart"]["rows"]:
            parts = [f"size: {js(r[0])}"] + [f"{col}: {v}" for col, v in zip(cols, r[1:]) if v is not None]
            rows.append("{ " + ", ".join(parts) + " }")
        lines.append(f"    sizeChart: {{ unit: {js(c['chart']['unit'])}, fitNote: {js(c['fit'])}, rows: [" + ", ".join(rows) + "] },")
        lines.append("  },")
        out += lines
    out += ["];", ""]
    dest = Path(sys.argv[2]) if len(sys.argv) > 2 else PRODUCT / "lib" / "demo-garments.ts"
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text("\n".join(out), encoding="utf8", newline="\n")
    print(dest, len(slots), "slots")


if __name__ == "__main__":
    main()
