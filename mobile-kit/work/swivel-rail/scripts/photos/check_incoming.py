"""Check Ramin's pictures against the prompt file's rules, by file name.

Reads the expected names from prompt/component/clothing-image-prompts.txt (97: g01-g14 with
front, back, side, worn and close; side90 for g05, g09, g13; colourways g01b and g05b; Drape's
accessories a01-a07, top and close) and looks in C:\\Ramin\\irinlayer\\Temp\\garments.

What a script can see, per picture:
- the name is one of the 97 (a typo is listed), any of .png, .jpg, .jpeg, .webp;
- the shape: 2:3 portrait for front, back, side, side90 and worn; 1:1 for close and top;
- the size: the long side, against 1200 px (Swivel's floor) and 1600 px (Drape's);
for the hanging views (front, back, side, side90):
- the backdrop: mid grey (#8C8C8C is L 58.6) and even; a miss only when it is far off (12 L) or
  strongly uneven (12 L across), because the pipeline fits a smooth surface to it;
- the whole garment in frame (nothing touches the edge) and about 85% of the height;
- a hook found at the top;
per garment:
- the same colour in every view (median Lab, Delta E 76 under 6 against the front);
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
HANGING = ("front", "back", "side", "side90")
SQUARE = ("close", "top")


def expected() -> list[str]:
    text = PROMPTS.read_text(encoding="utf8")
    return [m[: -len(".png")] for m in re.findall(r"^([ga]\d{2}b?-[a-z0-9]+\.png)$", text, re.M)]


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
        lab=pipeline.mean_lab(rgb, alpha),
    )


def main() -> None:
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else FOLDER
    want = expected()
    files = {p.stem: p for p in folder.glob("*") if p.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp")} if folder.exists() else {}
    unknown = sorted(set(files) - set(want))
    missing = [n for n in want if n not in files]
    lines, notes, results = [], {}, {}
    for name in want:
        if name not in files:
            continue
        p = files[name]
        view = name.split("-", 1)[1]
        w, h = Image.open(p).size
        miss = []
        ratio = w / h
        if view in SQUARE and abs(ratio - 1) > 0.02:
            miss.append(f"not square ({w}×{h})")
        if view not in SQUARE and abs(ratio - 2 / 3) > 0.03:
            miss.append(f"not 2:3 portrait ({w}×{h})")
        long = max(w, h)
        if long < 1200:
            miss.append(f"long side {long} px, under Swivel's 1200")
        elif long < 1600:
            notes.setdefault(name, []).append(f"long side {long} px, under Drape's 1600")
        if view in HANGING:
            q = quick(p)
            results[name] = q
            # The pipeline fits the backdrop as a smooth surface, so a mild gradient or a grey a
            # little off costs nothing: those are notes. Only what breaks the cut-out is a miss.
            if abs(q["backdrop_L"] - 58.6) > 12:
                miss.append(f"backdrop far from mid grey (L {q['backdrop_L']}, asked 58.6)")
            elif abs(q["backdrop_L"] - 58.6) > 6:
                notes.setdefault(name, []).append(f"backdrop L {q['backdrop_L']} (asked 58.6)")
            if q["backdrop_range"] > 12:
                miss.append(f"backdrop strongly uneven (L varies by {q['backdrop_range']})")
            elif q["backdrop_range"] > 4:
                notes.setdefault(name, []).append(f"backdrop varies by {q['backdrop_range']} L (handled)")
            if q["touches"]:
                miss.append("garment touches the edge: not wholly in frame")
            if not 0.75 <= q["fill"] <= 0.93:
                notes.setdefault(name, []).append(f"fills {round(q['fill'] * 100)}% of the height, asked about 85%")
            if not q["hook"]:
                miss.append("no hook found at the top")
        if miss:
            lines.append(f"- **{name}**: " + "; ".join(miss))
    # Per garment: colour and side width against the front.
    for name, q in results.items():
        gid, view = name.split("-", 1)
        f = results.get(f"{gid}-front")
        if view == "front" or not f:
            continue
        de = float(np.linalg.norm(np.array(q["lab"]) - np.array(f["lab"])))
        if de >= 6:
            lines.append(f"- **{name}**: colour differs from {gid}-front (Delta E {de:.1f})")
        if view in ("side", "side90") and f["width"]:
            r = q["width"] / f["width"]
            if r < 1 / 3:
                (notes.setdefault(name, []) if view == "side90" else lines).append(
                    f"narrower than a third of the front ({r:.2f})" if view == "side90" else f"- **{name}**: narrower than a third of the front ({r:.2f})")
    report = [f"# Incoming pictures: {len(files)} of {len(want)} present", ""]
    report += ["## Misses to remake", ""] + (lines or ["None found by the script."]) + [""]
    report += ["## Notes, not misses", ""] + ([f"- {n}: " + "; ".join(v) for n, v in notes.items()] or ["None."]) + [""]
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
