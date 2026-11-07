"""Check Ramin's pictures against the prompt file's rules, by file name.

Reads the expected names from prompt/component/clothing-image-prompts.txt (97: g01-g14 with
front, back, side, worn and close; side90 for g05, g09, g13; colourways g01b and g05b; Drape's
accessories a01-a07, top and close) and looks in C:\\Ramin\\irinlayer\\Temp\\garments.

The report has two lists. "Remake" holds only what breaks Swivel: a cut-out that cannot work, a
garment out of frame, colours that change between views, a side too thin to turn, a picture too
small for the largest size the phone shows. "Off the prompt, usable as is" holds the rest of what
differs from the prompt: the pipeline copes, and a remake would buy nothing (LESSONS 14, 16).

What a script can see, per picture:
- the name is one of the 97 (a typo is listed), any of .png, .jpg, .jpeg, .webp;
- the shape: 2:3 portrait for front, back, side, side90 and worn; 1:1 for close and top. Off it
  is usable: a close-up is cropped to a centred square;
- the size: a hanging view must hold the garment at the detail size at 2x (length in cm x 6 px)
  without enlarging; a close-up's square crop 780 px or more (the gallery at 2x on a 390 pt
  phone). Drape's 1600 px is noted for Drape;
for the hanging views (front, back, side, side90):
- the backdrop: mid grey (#8C8C8C is L 58.6) and even. The pipeline fits a smooth surface to it,
  so any grey, a gradient or a vignette is usable; Ramin's first 15 were L 70-76 with up to 21 L
  of vignette, and every cut-out passed the see-through gate;
- the whole garment in frame (nothing touches the edge) and about 85% of the height;
- a hook found at the top;
per garment:
- the same colours in every view (Delta E 76 under 6 against the front): the median colour for
  a one-colour piece, its main colours matched for a two-colour one (pipeline.colour_de, LESSONS 16);
- the side view at least a third of the front's width; the side90 too (that one may fail: it is
  there to show what a full profile does).
What it cannot see, and what the contact sheet is for: logos, letters, labels, faces, the side
view's front facing the image's left, and whether it is the same garment at all.

Run: python -I check_incoming.py [folder]  -> review/incoming-report.md and review/incoming-sheet.jpg
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import pipeline  # noqa: E402

REVIEW = HERE.parents[1] / "review"
PROMPTS = Path(r"C:\Ramin\irinlayer\prompt\component\clothing-image-prompts.txt")
FOLDER = Path(r"C:\Ramin\irinlayer\Temp\garments")
SPEC = json.loads((HERE / "garments.json").read_text(encoding="utf8"))
HANGING = ("front", "back", "side", "side90")
SQUARE = ("close", "top")


def expected() -> list[str]:
    text = PROMPTS.read_text(encoding="utf8")
    return [m[: -len(".png")] for m in re.findall(r"^([ga]\d{2}b?-[a-z0-9]+\.png)$", text, re.M)]


def base_id(gid: str) -> str:
    known = [k for k in SPEC["garments"] if gid.startswith(k)]
    return max(known, key=len) if known else gid


def quick(path: Path) -> dict:
    """The pipeline's key and hook on a copy 900 px tall: enough to judge, quick to run."""
    im = Image.open(path).convert("RGB")
    s = min(1.0, 900 / im.height)
    small = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS) if s < 1 else im
    rgb = np.asarray(small, np.float32)
    mask, dist, back, stats = pipeline.key(rgb)
    alpha, _ = pipeline.edge_alpha(rgb, mask, dist, back)
    hook = pipeline.hook_point(alpha)
    solid = alpha > 0.5
    rows, cols = np.flatnonzero(solid.any(1)), np.flatnonzero(solid.any(0))
    touches = bool(solid[0].any() or solid[-1].any() or solid[:, 0].any() or solid[:, -1].any())
    below = solid[int(hook["y"]):]
    spans = [int(np.flatnonzero(r)[-1] - np.flatnonzero(r)[0] + 1) for r in below if r.any()]
    return dict(
        backdrop_L=stats["L_centre"], backdrop_range=stats["L_range"], touches=touches,
        fill=round((rows[-1] - rows[0] + 1) / solid.shape[0], 3) if rows.size else 0,
        hook=hook["found"], width=max(spans) if spans else 0,
        length=int(rows[-1] - int(hook["y"]) + 1) if rows.size else 0, scale=s,
        lab=pipeline.mean_lab(rgb, alpha),
        palette=pipeline.palette(rgb, alpha),
        noise=stats["noise"],
    )


def main() -> None:
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else FOLDER
    want = expected()
    files = {p.stem: p for p in folder.glob("*") if p.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp")} if folder.exists() else {}
    unknown = sorted(set(files) - set(want))
    missing = [n for n in want if n not in files]
    remake, usable, results = {}, {}, {}
    # The detail draws a piece in a box (garments.json scale.detail_box_2x, 800 px tall at 2x since
    # P1): a garment shorter than that is enlarged on every 2x phone, and shorter than 1.5 times
    # that on a 3x phone (the 3x ratio Ramin's enlarged fronts are for).
    box_2x = SPEC["scale"]["detail_box_2x"][1]
    for name in want:
        if name not in files:
            continue
        p = files[name]
        gid, view = name.split("-", 1)
        w, h = Image.open(p).size
        ratio = w / h
        if view in SQUARE and abs(ratio - 1) > 0.02:
            usable.setdefault(name, []).append(f"not square ({w}x{h}); a centred square crop is {min(w, h)} px")
        if view not in SQUARE and abs(ratio - 2 / 3) > 0.03:
            usable.setdefault(name, []).append(f"not 2:3 portrait ({w}x{h})")
        long = max(w, h)
        if long < 1600:
            usable.setdefault(name, []).append(f"long side {long} px (Drape asks 1600)")
        # The gallery shows a close-up at the phone's width, about 780 px at 2x (390 pt): a
        # square crop under that is enlarged on every phone. Zoom softens any size.
        if view in SQUARE and min(w, h) < 780 and gid.startswith("g"):
            remake.setdefault(name, []).append(f"close-up {min(w, h)} px on its short side, under the gallery's 780 at 2x")
        if view not in HANGING:
            continue
        q = quick(p)
        results[name] = q
        spec = SPEC["garments"].get(base_id(gid))
        if spec and q["length"]:
            have = q["length"] / q["scale"]
            if have < box_2x:
                remake.setdefault(name, []).append(f"garment {have:.0f} px long, the detail at 2x needs {box_2x}")
            elif have < 1.5 * box_2x:
                usable.setdefault(name, []).append(f"garment {have:.0f} px long: enlarged {1.5 * box_2x / have:.2f}x in the detail on a 3x phone")
        if q["touches"]:
            remake.setdefault(name, []).append("garment touches the edge: not wholly in frame")
        if not q["hook"]:
            remake.setdefault(name, []).append("no hook found at the top")
        if abs(q["backdrop_L"] - 58.6) > 6:
            usable.setdefault(name, []).append(f"backdrop L {q['backdrop_L']} (asked 58.6)")
        if q["backdrop_range"] > 4:
            usable.setdefault(name, []).append(f"backdrop varies by {q['backdrop_range']} L")
        if not 0.75 <= q["fill"] <= 0.93:
            usable.setdefault(name, []).append(f"fills {round(q['fill'] * 100)}% of the height, asked about 85%")
    # Per garment: colours and side width against the front.
    for name, q in results.items():
        gid, view = name.split("-", 1)
        f = results.get(f"{gid}-front")
        if view == "front" or not f:
            continue
        de = pipeline.colour_de(q, f)
        q["palette_de"] = round(de, 2)
        if de >= 6:
            remake.setdefault(name, []).append(f"colours differ from {gid}-front (Delta E {de:.1f})")
        if view in ("side", "side90") and f["width"]:
            r = (q["width"] / q["length"]) / (f["width"] / f["length"]) if q["length"] and f["length"] else q["width"] / f["width"]
            q["width_ratio"] = round(r, 3)
            if r < 1 / 3:
                (usable if view == "side90" else remake).setdefault(name, []).append(f"narrower than a third of the front ({r:.2f})")
    present = [n for n in want if n in files]
    report = [f"# Incoming pictures: {len(files)} of {len(want)} present", ""]
    report += ["## Remake", ""] + ([f"- **{n}**: " + "; ".join(remake[n]) for n in present if n in remake] or ["None found by the script."]) + [""]
    report += ["## Off the prompt, usable as is", ""] + ([f"- {n}: " + "; ".join(usable[n]) for n in present if n in usable] or ["None."]) + [""]
    report += ["## Names not in the prompt file (typos?)", ""] + ([f"- {n}" for n in unknown] or ["None."]) + [""]
    report += [f"## Missing ({len(missing)})", "", ", ".join(missing) or "None.", ""]
    report += ["Not checked by the script: logos, letters, labels, faces, the side view's front facing left, and whether every view is the same garment. See incoming-sheet.jpg.", ""]
    REVIEW.mkdir(parents=True, exist_ok=True)
    (REVIEW / "incoming-report.md").write_text("\n".join(report), encoding="utf8")
    (REVIEW / "incoming.json").write_text(json.dumps(results, indent=1), encoding="utf8")
    sheet(files, want)
    print("\n".join(report))


def sheet(files: dict, want: list[str]) -> None:
    present = [n for n in want if n in files]
    if not present:
        return
    cw, ch, cols = 180, 290, 10
    rows = (len(present) + cols - 1) // cols
    S = Image.new("RGB", (cw * cols, ch * rows), "white")
    d = ImageDraw.Draw(S)
    for k, n in enumerate(present):
        im = Image.open(files[n]).convert("RGB")
        im.thumbnail((cw - 6, ch - 22))
        x, y = (k % cols) * cw, (k // cols) * ch
        S.paste(im, (x + 3, y + 3))
        d.text((x + 4, y + ch - 17), n, fill=(200, 0, 0))
    S.save(REVIEW / "incoming-sheet.jpg", quality=88)


if __name__ == "__main__":
    main()
