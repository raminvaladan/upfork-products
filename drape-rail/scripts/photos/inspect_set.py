"""Measure every source picture, before anything is cut out. Reads only; writes to photos-work/.

    python scripts/photos/inspect_set.py                  # photos-source/, or HANGLINE_PHOTOS
    python scripts/photos/inspect_set.py D:/other/folder

For each file: size, the metadata that names the tool that made it, the backdrop (its value, how even it is,
and whether it darkens towards the corners), the piece's box and how much of the height it fills, where the
hook's tip is, the piece's own colour, and how much fine detail the pixels hold.

The backdrop is read from a band along the four edges, and the piece is whatever differs from the fitted
backdrop by a signed rule in LAB (L-5MHR): lighter, much darker or more colourful than it. Those numbers are
a first look for the report, not the cut-out: `pipeline.py` makes that.
"""

from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / "photos-work" / "inspect"
WORK.mkdir(parents=True, exist_ok=True)
SET = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(os.environ.get("HANGLINE_PHOTOS", Path(__file__).resolve().parents[2] / "photos-source"))
BACKDROP = np.array([0x8C, 0x8C, 0x8C], np.uint8)
NAME = re.compile(r"^(?P<id>[ga]\d\d[a-z]?)-(?P<view>front|back|side|side90|worn|close|top)$")


def lab(rgb: np.ndarray) -> np.ndarray:
    out = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32)
    out[..., 0] *= 100.0 / 255.0
    out[..., 1:] -= 128.0
    return out


def provenance(path: Path) -> dict:
    """What the file says about where it came from: C2PA manifests, XMP tool names, PNG text chunks."""
    raw = path.read_bytes()
    found = {}
    for key, pattern in {
        "c2pa": rb"c2pa|jumbf|contentauth",
        "openai": rb"OpenAI|ChatGPT|DALL|gpt-image",
        "xai": rb"xAI|Grok|Aurora",
        "google": rb"Google|Gemini|Imagen|SynthID",
        "midjourney": rb"Midjourney",
        "adobe": rb"Adobe|Firefly|Photoshop",
        "trainedAlgorithmicMedia": rb"trainedAlgorithmicMedia",
    }.items():
        hits = re.findall(pattern, raw[:4_000_000] if len(raw) > 4_000_000 else raw, re.I)
        if hits:
            found[key] = sorted({h.decode("latin1") for h in hits})[:4]
    with Image.open(path) as im:
        info = {k: (str(v)[:120]) for k, v in im.info.items() if k not in ("icc_profile", "exif")}
        exif = im.getexif()
        software = exif.get(0x0131)
    return {"markers": found, "info": info, "software": software}


def backdrop_stats(L: np.ndarray, rgb: np.ndarray) -> dict:
    h, w = L.shape
    band = max(8, int(0.03 * min(h, w)))
    edge = np.zeros_like(L, bool)
    edge[:band, :] = edge[-band:, :] = True
    edge[:, :band] = edge[:, -band:] = True
    corner = band * 3

    def patch(y0, y1, x0, x1):
        return float(np.median(L[y0:y1, x0:x1]))

    corners = [patch(0, corner, 0, corner), patch(0, corner, w - corner, w),
               patch(h - corner, h, 0, corner), patch(h - corner, h, w - corner, w)]
    mids = [patch(0, band, w // 2 - corner, w // 2 + corner), patch(h - band, h, w // 2 - corner, w // 2 + corner),
            patch(h // 2 - corner, h // 2 + corner, 0, band), patch(h // 2 - corner, h // 2 + corner, w - band, w)]
    med_rgb = np.median(rgb[edge], axis=0)
    return {
        "rgb": [int(round(c)) for c in med_rgb],
        "hex": "#%02X%02X%02X" % tuple(int(round(c)) for c in med_rgb),
        "L_edge": round(float(np.median(L[edge])), 1),
        "L_target": round(float(lab(BACKDROP[None, None, :])[0, 0, 0]), 1),
        "L_corners": [round(c, 1) for c in corners],
        "L_mids": [round(c, 1) for c in mids],
        "vignette": round(float(np.mean(mids) - np.mean(corners)), 1),  # > 0: corners darker
        "L_spread": round(float(np.percentile(L[edge], 95) - np.percentile(L[edge], 5)), 1),
    }


def piece_mask(lab_img: np.ndarray, edge_lab: np.ndarray) -> np.ndarray:
    """Signed rule against the backdrop fitted per row and column (it may have a gradient)."""
    h, w = lab_img.shape[:2]
    # Fit L, a, b of the border band with a quadratic surface in x and y.
    band = max(8, int(0.03 * min(h, w)))
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    xs /= w
    ys /= h
    border = np.zeros((h, w), bool)
    border[:band, :] = border[-band:, :] = True
    border[:, :band] = border[:, -band:] = True
    terms = lambda x, y: np.stack([np.ones_like(x), x, y, x * x, y * y, x * y], -1)  # noqa: E731
    A = terms(xs[border], ys[border])
    model = np.empty_like(lab_img)
    for c in range(3):
        coef, *_ = np.linalg.lstsq(A, lab_img[..., c][border], rcond=None)
        model[..., c] = terms(xs, ys) @ coef
    d = lab_img - model
    chroma = np.hypot(d[..., 1], d[..., 2])
    shape = (d[..., 0] > 5) | (d[..., 0] < -9) | (chroma > 6)
    shape = cv2.morphologyEx(shape.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, labels, stats, _ = cv2.connectedComponentsWithStats(shape, 8)
    if n <= 1:
        return np.zeros((h, w), bool)
    keep = np.zeros(n, bool)
    biggest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    keep[biggest] = True
    # thin parts (the hook) can come apart from the body: keep anything of size above the body's top
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] > 0.0005 * h * w:
            keep[i] = True
    return keep[labels]


def detail(L: np.ndarray, mask: np.ndarray) -> dict:
    """How much fine detail the pixels hold: the share of the piece's spectral energy at the top octave."""
    g = L.astype(np.float32)
    lap = cv2.Laplacian(g, cv2.CV_32F, ksize=3)
    inner = cv2.erode(mask.astype(np.uint8), np.ones((15, 15), np.uint8)).astype(bool)
    if inner.sum() < 1000:
        return {}
    half = cv2.resize(cv2.resize(g, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA), g.shape[::-1],
                      interpolation=cv2.INTER_CUBIC)
    lost = np.abs(g - half)[inner]  # what a 2x down-and-up loses: real fine detail if large
    return {"laplacian_var": round(float(lap[inner].var()), 2),
            "top_octave_mean": round(float(lost.mean()), 3)}


def main() -> None:
    files = sorted(p for p in SET.iterdir() if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp"))
    report = []
    for path in files:
        m = NAME.match(path.stem)
        with Image.open(path) as im:
            mode = im.mode
            rgb = np.asarray(im.convert("RGB"))
        h, w = rgb.shape[:2]
        L3 = lab(rgb)
        bd = backdrop_stats(L3[..., 0], rgb)
        entry = {"file": path.name, "id": m["id"] if m else None, "view": m["view"] if m else None,
                 "size": [w, h], "mode": mode, "bytes": path.stat().st_size, "backdrop": bd,
                 "provenance": provenance(path)}
        mask = piece_mask(L3, None)
        if mask.any():
            ys, xs = np.nonzero(mask)
            y0, y1, x0, x1 = int(ys.min()), int(ys.max()), int(xs.min()), int(xs.max())
            entry["box"] = [x0, y0, x1, y1]
            entry["fill_height"] = round((y1 - y0 + 1) / h, 3)
            entry["margins"] = {"top": y0, "bottom": h - 1 - y1, "left": x0, "right": w - 1 - x1}
            top_rows = mask[y0:y0 + max(3, int(0.01 * h))]
            tx = np.nonzero(top_rows.any(0))[0]
            entry["hook_tip"] = [round(float(tx.mean()) / w, 4), round(y0 / h, 4)]
            body = L3[mask]
            entry["piece_lab_median"] = [round(float(np.median(body[:, c])), 1) for c in range(3)]
            entry["detail"] = detail(L3[..., 0], mask)
            Image.fromarray((mask * 255).astype(np.uint8)).save(WORK / f"{path.stem}-mask.png")
        report.append(entry)
        print(f"{path.name:18} {w}x{h} {mode:4} bd {bd['hex']} L{bd['L_edge']:5} vign {bd['vignette']:5} "
              f"spread {bd['L_spread']:5} fill {entry.get('fill_height', '-')} margins {entry.get('margins')} "
              f"lab {entry.get('piece_lab_median')} prov {list(entry['provenance']['markers'])}")
    (WORK / "inspect.json").write_text(json.dumps(report, indent=1), encoding="utf8")
    contact(files)


def contact(files: list[Path]) -> None:
    cell_w, cell_h, cap = 220, 330, 22
    cols = 10
    rows = -(-len(files) // cols)
    sheet = Image.new("RGB", (cols * cell_w, rows * (cell_h + cap)), (245, 244, 241))
    from PIL import ImageDraw

    d = ImageDraw.Draw(sheet)
    for i, path in enumerate(files):
        with Image.open(path) as im:
            im = im.convert("RGB")
            im.thumbnail((cell_w - 8, cell_h - 8), Image.LANCZOS)
        x, y = (i % cols) * cell_w, (i // cols) * (cell_h + cap)
        sheet.paste(im, (x + (cell_w - im.width) // 2, y + 4))
        d.text((x + 6, y + cell_h + 2), path.stem, fill=(20, 20, 20))
    sheet.save(WORK / "contact.jpg", quality=90)
    print(WORK / "contact.jpg")


if __name__ == "__main__":
    main()
