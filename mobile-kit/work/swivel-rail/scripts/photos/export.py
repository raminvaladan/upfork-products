"""Export masters at the phone's sizes, as WebP, with names Metro reads as one picture's densities.

Two sizes per view (§4: 1x and 2x of the largest size it is drawn at, plus a rail size):
- detail: the piece fills the detail's hero box, 340 x 400 pt (680 x 800 px at 2x). Every view of
  one colourway gets the same real length, so the front, side and back join at one scale. It is
  never enlarged: the target is the shortest view's own length, if that is under the box. Files
  `<stem>.webp` (1x) and `<stem>@2x.webp`; `require('<stem>.webp')` gives the phone the right one.
- rail: real lengths. A piece's length in cm x 6 px (3 pt per cm at 2x, the rail's largest), so a cropped
  cardigan hangs shorter than a dress, as on a real rail. File `<stem>-rail@2x.webp` (a 2x file
  and `-rail.webp` (1x) and `-rail@3x.webp`. Metro would resolve the 2x file alone, but the kit's
  missing-file rule (and UpFork's import, which says the same codes) wants the base file itself.
  Never enlarged either; a capped one is listed.
Shadows: `<stem>-shadow.png`, copied from the master.
manifest.json: per stem its hook point (0..1), sizes, average colour, file sizes, and whether a
size was capped. Fails if any 2x file is over the budget (120 KB).

Run: python -I export.py [masters dir] [out dir]
"""
from __future__ import annotations

import io
import json
import shutil
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
REVIEW = HERE.parents[1] / "review"
SPEC = json.loads((HERE / "garments.json").read_text(encoding="utf8"))


def base_id(stem: str) -> str:
    gid = stem.split("-")[0]
    known = [k for k in SPEC["garments"] if gid.startswith(k)]
    return max(known, key=len) if known else gid


def webp(img: Image.Image, quality: int) -> bytes:
    buf = io.BytesIO()
    img.save(buf, "WEBP", quality=quality, method=6, alpha_quality=90)
    return buf.getvalue()


def fit(img: Image.Image, max_kb: float) -> tuple[bytes, int]:
    """The best quality that keeps the file within the budget."""
    for q in (86, 82, 78, 74, 70, 64):
        data = webp(img, q)
        if len(data) <= max_kb * 1024:
            return data, q
    return data, q


def main() -> None:
    src = Path(sys.argv[1]) if len(sys.argv) > 1 else REVIEW / "real" / "masters"
    out = Path(sys.argv[2]) if len(sys.argv) > 2 else REVIEW / "export"
    out.mkdir(parents=True, exist_ok=True)
    sc = SPEC["scale"]
    box_w, box_h = sc["detail_box_2x"]
    infos = {j.stem: json.loads(j.read_text(encoding="utf8")) for j in sorted(src.glob("*.json")) if j.stem != "pairs"}
    sets: dict[str, list[str]] = {}
    for stem in infos:
        sets.setdefault(stem.split("-")[0], []).append(stem)
    manifest, over = {}, []
    for gid, stems in sorted(sets.items()):
        spec = SPEC["garments"].get(base_id(gid))
        if not spec:
            continue
        # One real length for every view of this colourway in the detail: the box's, unless a view
        # is shorter (never enlarge) or a view is so wide that the box's width limits it.
        target = min(box_h, *(infos[s]["length_px"] for s in stems), *(box_w * infos[s]["length_px"] / infos[s]["width_px"] for s in stems))
        for stem in stems:
            info = infos[stem]
            master = Image.open(src / f"{stem}.png").convert("RGBA")
            entry = dict(hook=info["hook"], average=info["average"], master=info["master"], files={}, capped=[])
            f2 = target / info["length_px"]
            fr = spec["length"] * sc["rail_px_per_cm_2x"] / info["length_px"]
            if fr > 1:
                entry["capped"].append(f"rail wants {fr:.2f}x")
                fr = 1.0
            # The rail at 3x too, from the master, so a 3x phone does not enlarge the 2x file by 1.5;
            # capped at the master's own size (never enlarged), which a long piece may hit.
            fr3 = 1.5 * spec["length"] * sc["rail_px_per_cm_2x"] / info["length_px"]
            if fr3 > 1:
                entry["capped"].append(f"rail@3x wants {fr3:.2f}x")
                fr3 = 1.0
            # Only the views that hang on the rail (front, side) get rail sizes and a shadow: a back,
            # worn or close view is only ever in the gallery (16 unused files shipped before).
            on_rail = stem.endswith("-front") or stem.endswith("-side")
            sizes = [(f"{stem}@2x.webp", f2), (f"{stem}.webp", f2 / 2)]
            if on_rail:
                sizes += [(f"{stem}-rail.webp", fr / 2), (f"{stem}-rail@2x.webp", fr), (f"{stem}-rail@3x.webp", fr3)]
            for name, f in sizes:
                size = (max(1, round(master.width * f)), max(1, round(master.height * f)))
                img = master.resize(size, Image.LANCZOS) if size != master.size else master
                data, q = fit(img, sc["max_kb_2x"])
                (out / name).write_bytes(data)
                kb = round(len(data) / 1024, 1)
                entry["files"][name] = dict(size=list(size), kb=kb, quality=q)
                if "@2x" in name and kb > sc["max_kb_2x"]:
                    over.append(f"{name} {kb} KB")
            if on_rail:
                shutil.copyfile(src / f"{stem}-shadow.png", out / f"{stem}-shadow.png")
            entry["shadow_pad"] = info["shadow_pad"]
            entry["length_cm"] = spec["length"]
            manifest[stem] = entry
            d2, r2 = entry["files"][f"{stem}@2x.webp"], entry["files"].get(f"{stem}-rail@2x.webp")
            rail = f"  rail@2x {r2['size']} {r2['kb']} KB" if r2 else ""
            print(f"{stem:12} detail@2x {d2['size']} {d2['kb']} KB q{d2['quality']}{rail}" + (f"  capped: {entry['capped']}" if entry["capped"] else ""))
    (out / "manifest.json").write_text(json.dumps(manifest, indent=1), encoding="utf8")
    if over:
        print("over budget:", ", ".join(over))
        sys.exit(1)


if __name__ == "__main__":
    main()
