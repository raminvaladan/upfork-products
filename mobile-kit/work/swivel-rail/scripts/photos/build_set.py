"""The whole photo set in one command, resolved from what is in Ramin's folder.

    python -I build_set.py [--folder DIR] [--work DIR] [--dest DIR]

1. check_incoming: the report by file name (review/incoming-report.md);
2. cut out every hanging view present (front, back, side, side90), except views on hold
   (slots.json "hold"), into <work>/masters;
3. match.py: views whose colour drifted from their front are brought back to it;
4. seethrough.py: the V10 gate. A speck or a see-through pixel stops the build;
5. pairs.py: front/side and colourway joins (reported; P1's strips judge the turn);
6. export.py: detail@1x, detail@2x and rail@2x WebP and shadows, into <dest>;
7. the gallery's worn and close-up photos: crops from slots.json "crop", a close-up cut to a
   centred square, at the gallery's 1x and 2x width (390 and 780 px), into <dest>;
8. the slots: every planned slot stays. A slot whose front is in the folder is real; any other
   shows its look from slots.json and is marked standIn with the look's source, so it takes all
   of its catalogue data except its id from that source. Written to <dest>/slots.json.

Run it again whenever Ramin adds pictures: a slot whose own pictures arrived switches to them,
with no code change. The default dest is review/export; at P1 it becomes the product's
assets/garments, and make_data.py writes demos/data/garments.ts from the records.
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import export  # noqa: E402

REVIEW = HERE.parents[1] / "review"
SLOTS = json.loads((HERE / "slots.json").read_text(encoding="utf8"))
HANGING = ("front", "back", "side", "side90")
GALLERY = ("worn", "close")
GALLERY_W = (("{stem}.webp", 390), ("{stem}@2x.webp", 780))  # Metro reads them as 1x and 2x


def run(*args: str) -> int:
    print("$", " ".join(Path(a).name if a.endswith(".py") else a for a in args), flush=True)
    return subprocess.call([sys.executable, "-I", *args], cwd=HERE)


def pictures(folder: Path) -> dict[str, Path]:
    return {p.stem: p for p in sorted(folder.glob("*")) if p.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp")}


def gallery(files: dict[str, Path], dest: Path) -> dict:
    done = {}
    for stem, p in files.items():
        view = stem.split("-", 1)[1] if "-" in stem else ""
        if view not in GALLERY or not stem.startswith("g") or stem in SLOTS["hold"]:
            continue
        im = Image.open(p).convert("RGB")
        top = SLOTS["crop"].get(stem, {}).get("top", 0)
        if top:
            im = im.crop((0, round(im.height * top), im.width, im.height))
        if view == "close":
            s = min(im.size)
            im = im.crop(((im.width - s) // 2, (im.height - s) // 2, (im.width - s) // 2 + s, (im.height - s) // 2 + s))
        entry = dict(source=p.name, files={})
        for name, w in GALLERY_W:
            # Never enlarged: a picture narrower than the 2x width ships at its own width.
            ww = min(w, im.width)
            out = im.resize((ww, round(im.height * ww / im.width)), Image.LANCZOS) if ww != im.width else im
            data, q = export.fit(out, export.SPEC["scale"]["max_kb_2x"])
            (dest / name.format(stem=stem)).write_bytes(data)
            entry["files"][name.format(stem=stem)] = dict(size=list(out.size), kb=round(len(data) / 1024, 1), quality=q, enlarged=False)
        done[stem] = entry
    return done


def slots(files: dict[str, Path]) -> list[dict]:
    have = {s for s in files if s not in SLOTS["hold"]}
    def views(gid: str) -> list[str]:
        return [v for v in (*HANGING, *GALLERY) if f"{gid}-{v}" in have]
    out = []
    for sid in SLOTS["rail"]:
        if f"{sid}-front" in have:
            ways = [c for c in SLOTS["colourways"].get(sid, [sid]) if f"{c}-front" in have]
            out.append(dict(id=sid, standIn=None, colourways=[dict(set=c, views=views(c)) for c in ways]))
        else:
            if sid not in SLOTS["stand_in"]:
                out.append(dict(id=sid, standIn=None, colourways=[]))
                continue
            look = SLOTS["looks"][SLOTS["stand_in"][sid]]
            ways = [c for c in look["colourways"] if f"{c}-front" in have]
            out.append(dict(id=sid, standIn=look["source"], look=SLOTS["stand_in"][sid],
                            colourways=[dict(set=c, views=views(c)) for c in ways]))
    return out


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--folder", type=Path, default=Path(r"C:\Ramin\irinlayer\Temp\garments"))
    ap.add_argument("--work", type=Path, default=REVIEW / "real")
    ap.add_argument("--dest", type=Path, default=REVIEW / "export")
    a = ap.parse_args()
    masters = a.work / "masters"
    masters.mkdir(parents=True, exist_ok=True)
    a.dest.mkdir(parents=True, exist_ok=True)
    files = pictures(a.folder)
    # A report step that crashes stops the build: on 2026-11-07 check_incoming.py read a setting
    # renamed at P1, and the build carried on without its report.
    if run("check_incoming.py", str(a.folder)):
        sys.exit("check_incoming.py failed (see above)")
    hanging = [str(p) for s, p in files.items() if s.startswith("g") and s.split("-", 1)[-1] in HANGING and s not in SLOTS["hold"]]
    for old in masters.glob("*"):  # a held or removed picture must not linger as a master
        old.unlink()
    if run("pipeline.py", "--out", str(masters), *hanging):
        sys.exit("pipeline failed")
    if run("match.py", str(masters)):
        sys.exit("match.py failed (see above)")
    gate = sorted(str(p) for p in masters.glob("g*.png") if not p.stem.endswith("-shadow"))
    # Garments on a clip hanger: the gate leaves the hanger's band alone (seethrough.clip_band).
    cat = json.loads((HERE / "catalogue.json").read_text(encoding="utf8"))["garments"]
    clip = ",".join(sorted(c for g, v in cat.items() if v.get("hanger") == "trousers" for c in v["colourways"]))
    if run("seethrough.py", "--clip", clip, *gate):
        sys.exit("V10 gate failed: a master has see-through pixels or specks (see above)")
    if run("pairs.py", str(masters)) not in (0, 2):  # 2: a pair to look at, reported above
        sys.exit("pairs.py failed (see above)")
    if run("export.py", str(masters), str(a.dest)):
        sys.exit("export over budget")
    g = gallery(files, a.dest)
    resolved = slots(files)
    # The build's records stay in the work folder: the dest may be the product's assets, which ship.
    (a.dest / "manifest.json").replace(a.work / "manifest.json")
    (a.work / "gallery.json").write_text(json.dumps(g, indent=1), encoding="utf8")
    (a.work / "slots.json").write_text(json.dumps(resolved, indent=1), encoding="utf8")
    empty = [s["id"] for s in resolved if not s["colourways"]]
    if empty:
        sys.exit(f"slots with nothing to show: {', '.join(empty)} (their front and their look's source are both missing)")
    real = [s["id"] for s in resolved if not s["standIn"]]
    print(f"slots: {len(resolved)}, real {len(real)} ({', '.join(real)}), stand-ins {len(resolved) - len(real)}")
    for s in resolved:
        print(f"  {s['id']}: " + ("real" if not s["standIn"] else f"stand-in, look {s['look']} from {s['standIn']}")
              + " | " + "; ".join(f"{c['set']} {'+'.join(c['views'])}" for c in s["colourways"]))


if __name__ == "__main__":
    main()
