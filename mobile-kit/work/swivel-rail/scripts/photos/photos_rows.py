"""PHOTOS.md's "Every picture" table, from the pictures the product ships and catalogue.json.

    python -I photos_rows.py [--assets DIR] [--write]

One row per view (g05-front, g05b-worn…), with the piece's own name and colour from the catalogue
and every file made from that view. Without --write it prints the table; with --write it replaces
the table in products/swivel-rail/PHOTOS.md, from its header row to the first blank line after it.
The page's "Pieces" and "Made on" rows above are not touched: they are words for a person to update.
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
PRODUCT = HERE.parents[3] / "products" / "swivel-rail"
CAT = json.loads((HERE / "catalogue.json").read_text(encoding="utf8"))["garments"]
HEADER = "| View | Piece and colour | Shows | Files |"
VIEW = {
    "front": ("from the front", "front view, on its hanger"),
    "side": ("from the side", "side view, on its hanger"),
    "side90": ("from the side, square on", "side view at 90°, on its hanger"),
    "back": ("from the back", "back view, on its hanger"),
    "worn": ("worn", "worn by an invented figure, face not shown"),
    "close": ("up close", "close view of the cloth"),
}
FILE = re.compile(r"^(?P<stem>(?P<set>g\d+[a-z]?)-(?P<view>[a-z0-9]+))(-rail|-shadow)?(@[23]x)?\.(webp|png)$")


def colour_of(set_id: str) -> tuple[str, str]:
    for g in CAT.values():
        if set_id in g["colourways"]:
            return g["name"], g["colourways"][set_id]["name"]
    raise SystemExit(f"{set_id}: no catalogue entry has this colourway")


def table(assets: Path) -> list[str]:
    views: dict[str, list[str]] = {}
    for f in sorted(p.name for p in assets.iterdir() if p.is_file()):
        m = FILE.match(f)
        if m:
            views.setdefault(m["stem"], []).append(f)
    rows = [HEADER, "|---|---|---|---|"]
    for stem in sorted(views):
        set_id, view = stem.split("-", 1)
        name, colour = colour_of(set_id)
        words, shows = VIEW[view]
        files = ", ".join(f"`{f}`" for f in views[stem])
        rows.append(f"| `{stem}` | {name} in {colour}, {words} | {shows} | {files} |")
    return rows


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--assets", type=Path, default=PRODUCT / "assets" / "garments")
    ap.add_argument("--write", action="store_true")
    a = ap.parse_args()
    rows = table(a.assets)
    if not a.write:
        print("\n".join(rows))
        return
    page = (PRODUCT / "PHOTOS.md").read_text(encoding="utf8").replace("\r\n", "\n").split("\n")
    start = page.index(HEADER)
    end = next(i for i in range(start, len(page)) if not page[i].strip())
    page[start:end] = rows
    (PRODUCT / "PHOTOS.md").write_text("\n".join(page), encoding="utf8", newline="\n")
    print(f"PHOTOS.md: {len(rows) - 2} views")


if __name__ == "__main__":
    main()
