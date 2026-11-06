"""Bring a view's colour back to its front's, where the generator drifted.

Ramin's generator made some views of one garment in another shade: g01-back lemon where the
front is butter (Delta E 17), g01b-back deeper blue, g04-back and g04-side lighter denim. He hit
the tool's limit, so they cannot be remade now; shown beside their front they would read as
another dye. This moves each such master's median colour onto its front's, in LCh: lightness
shifted, chroma scaled, hue turned. The shading inside (folds, highlights) keeps its own contrast.

Only for one-colour pieces (pipeline.colour_de picks the median there): a piece of several
colours would need each colour matched apart, and is reported instead.
Only views whose colour_de against the front is 6 or more; fronts are never touched.
The master PNG is rewritten (the source picture is not) and its JSON records what was done.

Run: python -I match.py [masters dir]
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import pipeline  # noqa: E402

LIMIT = 6.0


def several_colours(front: dict) -> bool:
    big = [c for c in front["palette"] if c[3] >= 0.15]
    return any(np.linalg.norm(np.array(a[:3]) - np.array(b[:3])) > 40 for i, a in enumerate(big) for b in big[i + 1:])


def lch(lab: np.ndarray) -> np.ndarray:
    c = np.hypot(lab[..., 1], lab[..., 2])
    h = np.arctan2(lab[..., 2], lab[..., 1])
    return np.stack([lab[..., 0], c, h], -1)


def match(rgba: np.ndarray, target_lab: list[float]) -> np.ndarray:
    rgb = rgba[..., :3].astype(np.float32)
    a = rgba[..., 3].astype(np.float32) / 255
    lab = pipeline.to_lab(rgb)
    here = np.array(pipeline.mean_lab(rgb, a))
    want = np.array(target_lab)
    hl, wl = lch(here[None, None])[0, 0], lch(want[None, None])[0, 0]
    p = lch(lab)
    p[..., 0] = np.clip(p[..., 0] + (wl[0] - hl[0]), 0, 100)
    p[..., 1] = p[..., 1] * (wl[1] / max(hl[1], 1e-3))
    p[..., 2] = p[..., 2] + (wl[2] - hl[2])
    out = np.stack([p[..., 0], p[..., 1] * np.cos(p[..., 2]), p[..., 1] * np.sin(p[..., 2])], -1).astype(np.float32)
    back = np.clip(cv2.cvtColor(out, cv2.COLOR_LAB2RGB) * 255, 0, 255)
    res = rgba.copy()
    res[..., :3] = np.round(back).astype(np.uint8)
    return res


def main() -> None:
    src = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE.parents[1] / "review" / "real" / "masters"
    infos = {j.stem: json.loads(j.read_text(encoding="utf8")) for j in src.glob("*.json") if j.stem != "pairs"}
    for stem, info in sorted(infos.items()):
        gid, view = stem.split("-", 1)
        front = infos.get(f"{gid}-front")
        if view == "front" or not front or "colour_matched" in info:
            continue
        de = pipeline.colour_de(info, front)
        if de < LIMIT:
            continue
        if several_colours(front):
            print(f"{stem}: Delta E {de:.1f} against {gid}-front, a piece of several colours: not matched, report it")
            continue
        rgba = np.asarray(Image.open(src / f"{stem}.png").convert("RGBA"))
        out = match(rgba, front["lab"])
        a = out[..., 3].astype(np.float32) / 255
        info["lab"] = pipeline.mean_lab(out[..., :3].astype(np.float32), a)
        info["palette"] = pipeline.palette(out[..., :3].astype(np.float32), a)
        info["average"] = pipeline.average_colour(out[..., :3].astype(np.float32), a)
        after = pipeline.colour_de(info, front)
        info["colour_matched"] = dict(to=f"{gid}-front", delta_e_before=round(de, 2), delta_e_after=round(after, 2))
        Image.fromarray(out).save(src / f"{stem}.png", optimize=True)
        (src / f"{stem}.json").write_text(json.dumps(info, indent=1), encoding="utf8")
        print(f"{stem}: matched to {gid}-front, Delta E {de:.1f} -> {after:.1f}")


if __name__ == "__main__":
    main()
