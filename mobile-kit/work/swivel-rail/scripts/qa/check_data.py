"""V18 and V17 on the demo data: every garment's sizes in their real order, and none pre-chosen.

Reads scripts/photos/catalogue.json (the source of demos/data/garments.ts). Letter sizes must run
XXS..XXXL, numeric sizes must rise; a stand-in takes its source's sizes, so the source is enough.
Run: python -I check_data.py  -> exit 1 on a size out of order.
"""
import json
import sys
from pathlib import Path

ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"]
cat = json.loads((Path(__file__).resolve().parents[1] / "photos" / "catalogue.json").read_text(encoding="utf8"))
bad = 0
for gid, g in cat["garments"].items():
    labels = [s[0] for s in g["sizes"]]
    if all(l in ORDER for l in labels):
        ok = [ORDER.index(l) for l in labels] == sorted(ORDER.index(l) for l in labels)
    elif all(l.isdigit() for l in labels):
        ok = [int(l) for l in labels] == sorted(int(l) for l in labels)
    else:
        ok = False
    chart = [r[0] for r in g["chart"]["rows"]]
    same = chart == labels
    print(f"{gid}: {' '.join(labels):22} order {'ok' if ok else 'WRONG'}  chart {'matches' if same else 'DIFFERS'}")
    bad += (not ok) + (not same)
sys.exit(1 if bad else 0)
