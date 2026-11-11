"""Edge audit of every cut-out as the store shows it: the largest exported picture of each view, its outline at
300% on each ground it meets. Writes crop sheets and a table of edge scores.

    python scripts/photos/audit_edges.py <out_dir> [stem ...]

Grounds: the day wall and the night wall for every cut; the oak tray and the panel's plate (day and night) for the
accessories. The spots: the outline split into sectors round the piece's centre, and in each sector the point whose
outer ring differs most from the material just inside it (a fringe of backdrop or shadow shows as a ring that is
greyer or darker than the piece). The score per file is the share of outline pixels whose ring is closer to a
neutral backdrop grey than to the material inside, with a colour step over 10 (CIELAB).
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[2]
PUB = ROOT / "public" / "hangline"
CUT = ROOT / "photos-work" / "cut"
DAY, EVE = (0xEC, 0xE8, 0xE1), (0x1C, 0x1B, 0x19)
PLATE_DAY, PLATE_EVE = (0xE3, 0xDE, 0xD6), (0x2A, 0x28, 0x25)
ZOOM = 3
CROP = 44  # export pixels per tile side


def largest(stem: str) -> Path | None:
    kind = "accessories" if stem.startswith("a") else "garments"
    files = sorted(PUB.glob(f"{kind}/{stem}-*.webp"), key=lambda p: int(p.stem.rsplit("-", 1)[-1]) if p.stem.rsplit("-", 1)[-1].isdigit() else -1)
    files = [f for f in files if f.stem.rsplit("-", 1)[-1].isdigit()]
    return files[-1] if files else None


def lab(rgb: np.ndarray) -> np.ndarray:
    out = cv2.cvtColor(rgb.astype(np.uint8), cv2.COLOR_RGB2LAB).astype(np.float32)
    out[..., 0] *= 100.0 / 255.0
    out[..., 1:] -= 128.0
    return out


def analyse(rgba: np.ndarray):
    a = rgba[..., 3].astype(np.float32) / 255.0
    rgb = rgba[..., :3]
    L = lab(rgb)
    vis = a >= 0.35
    ring = vis & ~cv2.erode(vis.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)
    solid = cv2.erode((a >= 0.99).astype(np.uint8), np.ones((7, 7), np.uint8)).astype(bool)
    if not solid.any():
        solid = a >= 0.99
    _, (iy, ix) = ndi.distance_transform_edt(~solid, return_indices=True)
    inner = L[iy, ix]
    d_in = np.linalg.norm(L - inner, axis=-1)
    # a neutral backdrop grey of the ring's own lightness: what a fringe of source backdrop or shadow looks like
    grey = np.stack([L[..., 0], np.zeros_like(a), np.zeros_like(a)], -1)
    d_grey = np.linalg.norm(L - grey, axis=-1)
    inner_chroma = np.hypot(inner[..., 1], inner[..., 2])
    fringe = ring & (d_in > 10) & (d_grey < d_in) & (inner_chroma > d_grey + 2)
    darker = ring & (L[..., 0] < inner[..., 0] - 12)
    score = float(fringe.sum()) / max(1, int(ring.sum()))
    dark_share = float(darker.sum()) / max(1, int(ring.sum()))
    return a, ring, d_in, fringe, score, dark_share


def spots(a: np.ndarray, ring: np.ndarray, d_in: np.ndarray, n: int) -> list[tuple[int, int]]:
    ys, xs = np.nonzero(ring)
    if not len(xs):
        return []
    cy, cx = np.nonzero(a > 0.5)
    my, mx = cy.mean(), cx.mean()
    ang = np.arctan2(ys - my, xs - mx)
    out = []
    for k in range(n):
        lo, hi = -np.pi + 2 * np.pi * k / n, -np.pi + 2 * np.pi * (k + 1) / n
        sel = (ang >= lo) & (ang < hi)
        if not sel.any():
            continue
        i = np.argmax(np.where(sel, d_in[ys, xs], -1))
        out.append((int(xs[i]), int(ys[i])))
    return out


def on(rgba: np.ndarray, ground) -> np.ndarray:
    a = rgba[..., 3:4].astype(np.float32) / 255.0
    c = rgba[..., :3].astype(np.float32)
    g = ground if isinstance(ground, np.ndarray) else np.array(ground, np.float32)
    return (c * a + g * (1 - a)).astype(np.uint8)


def main() -> None:
    out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    stems = sys.argv[2:] or sorted(p.stem for p in CUT.glob("*.png"))
    tray_img = np.asarray(Image.open(PUB / "room" / "tray.webp").convert("RGB")).astype(np.float32)
    rows, table = [], {}
    for stem in stems:
        f = largest(stem)
        if not f:
            continue
        rgba = np.asarray(Image.open(f).convert("RGBA"))
        a, ring, d_in, fringe, score, dark = analyse(rgba)
        table[stem] = {"file": f.name, "fringe": round(score, 4), "darker_ring": round(dark, 4)}
        acc = stem.startswith("a")
        pts = spots(a, ring, d_in, 4 if acc else 6)
        h, w = rgba.shape[:2]
        th, tw = tray_img.shape[:2]
        tray = cv2.resize(tray_img, (w, h)) if (th, tw) != (h, w) else tray_img
        grounds = [("day", DAY), ("night", EVE)] + ([("tray", tray), ("plate", PLATE_DAY), ("plate night", PLATE_EVE)] if acc else [])
        tiles = []
        for x, y in pts:
            x0 = int(np.clip(x - CROP // 2, 0, w - CROP)); y0 = int(np.clip(y - CROP // 2, 0, h - CROP))
            sub = rgba[y0:y0 + CROP, x0:x0 + CROP]
            for name, gr in grounds:
                gsub = gr[y0:y0 + CROP, x0:x0 + CROP] if isinstance(gr, np.ndarray) else gr
                t = Image.fromarray(on(sub, gsub)).resize((CROP * ZOOM, CROP * ZOOM), Image.NEAREST)
                tiles.append(t)
        tsz = CROP * ZOOM
        per = 5 if acc else 2
        row = Image.new("RGB", (len(tiles) * (tsz + 2) + 6 * len(pts), tsz + 18), (255, 255, 255))
        d = ImageDraw.Draw(row)
        d.text((4, 2), f"{stem}  ({f.name})  fringe {score:.1%}  darker ring {dark:.1%}   grounds per spot: {', '.join(n for n, _ in grounds)}", fill=(0, 0, 0))
        x = 0
        for i, t in enumerate(tiles):
            row.paste(t, (x, 16)); x += tsz + 2 + (6 if (i + 1) % per == 0 else 0)
        rows.append((stem, row))
    (out / "edges.json").write_text(json.dumps(table, indent=1))
    page, k = [], 1
    def flush():
        nonlocal page, k
        if not page:
            return
        W = max(r.width for _, r in page); H = sum(r.height + 6 for _, r in page)
        sheet = Image.new("RGB", (W, H), (255, 255, 255)); y = 0
        for _, r in page:
            sheet.paste(r, (0, y)); y += r.height + 6
        sheet.save(out / f"edges-{k:02d}.png"); k += 1; page = []
    for stem, r in rows:
        page.append((stem, r))
        if sum(rr.height for _, rr in page) > 1250:
            flush()
    flush()
    for s, v in sorted(table.items(), key=lambda kv: -kv[1]["fringe"]):
        print(f"{s:12} fringe {v['fringe']:.1%}  darker ring {v['darker_ring']:.1%}  {v['file']}")


if __name__ == "__main__":
    main()
