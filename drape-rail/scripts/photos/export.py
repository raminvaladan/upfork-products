"""Hangline's photo pipeline, step 2: align, match, size and encode the cut-outs, and write the data modules.

    python scripts/photos/pipeline.py && python scripts/photos/export.py

Run both after new pictures land in the source folder: a slot switches from its stand-in to its own pictures
and its own planned data (catalogue.json) as soon as its gNN-front file exists, with no code change.

What it does:
  - colourways: each extra colour's front is registered onto the first colour's front (scale and shift that
    best overlay the two silhouettes), so a swatch change is a clean crossfade. The hook point and the
    shoulder line of the pair are then measured again and the difference is printed at 1600 px wide.
  - backs: registered onto their own front, and their colour moved onto the front's (mean and spread in
    LAB, inside the garment): a back made in another chat can come out a different yellow.
  - one canvas per garment for all its colours, from the hook point down, with the same margin for every
    garment, so every hook point lands at the same place on the canvas's top edge.
  - sizes 480, 960 and 1600 px wide, never wider than the source: a smaller source gets fewer sizes and
    the largest is the source's own width. WebP and AVIF, and a small lqip.
  - shadow masks: the alpha blurred at two strengths, black, a quarter size, with a margin.
  - registry/ellund/garments.ts and accessories.ts, with stand-ins resolved by file presence.
"""

from __future__ import annotations

import base64
import io
import json
import os
import sys
import time
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import cutout as C  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
SRC = Path(os.environ.get("HANGLINE_PHOTOS", "C:/Ramin/irinlayer/Temp/garments"))
WORK = ROOT / "photos-work"
CUT = WORK / "cut"
ALIGNED = WORK / "aligned"
PUBLIC = ROOT / "public" / "hangline"
DATA = ROOT / "registry" / "ellund"  # the demo store's data, beside the component, so the importer brings it
for d in (ALIGNED, PUBLIC / "garments", PUBLIC / "accessories", DATA):
    d.mkdir(parents=True, exist_ok=True)
HERE = Path(__file__).parent
CAT = json.loads((HERE / "catalogue.json").read_text(encoding="utf8"))
MEASURES = json.loads((WORK / "measures.json").read_text(encoding="utf8"))
WIDTHS = (480, 960, 1600)
MARGIN = 0.035  # of the canvas height, on the sides and the bottom
SHADOW_PAD = 0.18  # the shadow image reaches this share of the photo's width beyond it on every side
REPORT: dict = {"pairs": {}, "colour": {}, "sizes": {}}


def has(stem: str) -> Path | None:
    for ext in (".png", ".jpg", ".jpeg", ".webp"):
        p = SRC / f"{stem}{ext}"
        if p.exists():
            return p
    return None


def load_cut(stem: str) -> np.ndarray:
    return np.asarray(Image.open(CUT / f"{stem}.png").convert("RGBA")).copy()


# ---------------------------------------------------------------- registration


def warp(rgba: np.ndarray, s: float, tx: float, ty: float, size: tuple[int, int]) -> np.ndarray:
    M = np.array([[s, 0, tx], [0, s, ty]], np.float32)
    # premultiplied, so the edge does not drag transparent black in
    a = rgba[..., 3:4].astype(np.float32) / 255.0
    pm = np.dstack([rgba[..., :3].astype(np.float32) * a, a * 255.0])
    out = cv2.warpAffine(pm, M, size, flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    out = np.clip(out, 0, 255)
    alpha = out[..., 3:4] / 255.0
    rgb = np.where(alpha > 1e-3, out[..., :3] / np.maximum(alpha, 1e-3), 0)
    return np.dstack([np.clip(rgb, 0, 255), out[..., 3]]).astype(np.uint8)


def register(moving: np.ndarray, fixed: np.ndarray) -> tuple[float, float, float, float]:
    """Scale and shift that best overlay moving's silhouette on fixed's. Returns s, tx, ty, IoU."""
    h, w = fixed.shape[:2]
    fa = cv2.GaussianBlur(fixed[..., 3].astype(np.float32) / 255.0, (0, 0), 1.5)
    fixed_solid = fixed[..., 3] > 127
    best = (1.0, 0.0, 0.0, -1.0)

    def trial(s: float) -> tuple[float, float, float, float]:
        M = np.array([[s, 0, 0], [0, s, 0]], np.float32)
        ma = cv2.warpAffine(moving[..., 3].astype(np.float32) / 255.0, M, (w, h), flags=cv2.INTER_LINEAR)
        ma_b = cv2.GaussianBlur(ma, (0, 0), 1.5)
        win = cv2.createHanningWindow((w, h), cv2.CV_32F)
        (dx, dy), _ = cv2.phaseCorrelate(ma_b * 0 + ma_b, fa, win)
        M2 = np.array([[s, 0, dx], [0, s, dy]], np.float32)
        mw = cv2.warpAffine(moving[..., 3].astype(np.float32), M2, (w, h), flags=cv2.INTER_LINEAR) > 127
        iou = float((mw & fixed_solid).sum() / max(1, (mw | fixed_solid).sum()))
        return s, float(dx), float(dy), iou

    # Every hanger photo is framed the same way (the piece about 85% of the height), so the two sources'
    # heights give the scale to start from: a front enlarged 2x registers its 1x back near 0.5, not at 1.
    s0 = fixed.shape[0] / moving.shape[0]
    for s in np.arange(0.85 * s0, 1.1505 * s0, 0.005 * s0):  # a back made in another chat can be 10% off
        r = trial(float(s))
        if r[3] > best[3]:
            best = r
    for s in np.arange(best[0] - 0.005 * s0, best[0] + 0.0051 * s0, 0.001 * s0):
        r = trial(float(s))
        if r[3] > best[3]:
            best = r
    return best


def hook_subpixel(rgba: np.ndarray) -> tuple[float, float]:
    """The hook point to a fraction of a pixel: x from the apex's top rows, y where the apex's alpha crosses half."""
    solid = rgba[..., 3] > 127
    scale = rgba.shape[0] / 1168.0
    hx, hy, _ = C.hook_point(solid, scale)
    a = rgba[..., 3].astype(np.float32) / 255.0
    band = a[max(0, hy - 6):hy + 8, int(hx) - 3:int(hx) + 4].mean(1)
    y = float(hy)
    for i in range(1, band.size):
        if band[i - 1] < 0.5 <= band[i]:
            y = max(0, hy - 6) + i - 1 + (0.5 - band[i - 1]) / max(1e-3, band[i] - band[i - 1])
            break
    rows = a[hy:hy + 5]
    xs = np.arange(a.shape[1], dtype=np.float32)
    weights = rows[:, max(0, int(hx) - 40):int(hx) + 41]
    x = float((weights * xs[max(0, int(hx) - 40):int(hx) + 41]).sum() / max(1e-3, weights.sum()))
    return float(x), float(y)


def measure_lines(rgba: np.ndarray) -> tuple[float, float, float]:
    """Hook point x, y and the shoulder line y of a cut-out (the hook already removed above the point)."""
    solid = rgba[..., 3] > 127
    scale = rgba.shape[0] / 1168.0
    hx, hy, _ = C.hook_point(solid, scale)
    widths = solid.sum(1)
    wide = np.nonzero(widths >= 0.7 * widths.max())[0]
    shoulder = float(wide[wide > hy].min()) if (wide > hy).any() else float(hy)
    return float(hx), float(hy), shoulder


# ---------------------------------------------------------------- colour


def match_to(src: np.ndarray, ref: np.ndarray) -> tuple[np.ndarray, dict]:
    lab_s = C.to_lab(np.ascontiguousarray(src[..., :3]))
    lab_r = C.to_lab(np.ascontiguousarray(ref[..., :3]))
    ms, mr = src[..., 3] > 250, ref[..., 3] > 250
    before = [round(float(lab_s[..., c][ms].mean()), 1) for c in range(3)]
    target = [round(float(lab_r[..., c][mr].mean()), 1) for c in range(3)]
    out = C.match_colour(lab_s, ms, lab_r, mr)
    rgb = C.from_lab(out)
    after = [round(float(C.to_lab(rgb)[..., c][ms].mean()), 1) for c in range(3)]
    return np.dstack([rgb, src[..., 3]]), {"before": before, "after": after, "target": target}


# ---------------------------------------------------------------- encoding


def encode(img: Image.Image, fmt: str, quality: int) -> bytes:
    buf = io.BytesIO()
    if fmt == "WEBP":
        img.save(buf, "WEBP", quality=quality, alpha_quality=90, method=6, exact=False)
    else:
        img.save(buf, "AVIF", quality=quality, speed=6)
    return buf.getvalue()


def lqip(img: Image.Image) -> str:
    for width in (24, 20, 16):
        small = img.resize((width, max(1, round(img.height * width / img.width))), Image.LANCZOS)
        data = encode(small, "WEBP", 30)
        if len(data) < 420:
            break
    return "data:image/webp;base64," + base64.b64encode(data).decode()


def write_sizes(img: Image.Image, folder: Path, name: str, widths=WIDTHS, quality=84) -> dict:
    """Every width up to the source's own; the largest is the source width when it falls between steps."""
    w0 = img.width
    chosen = [w for w in widths if w < w0 - 8]
    if not chosen or chosen[-1] < w0:
        chosen.append(w0)
    entries = []
    for w in chosen:
        im = img if w == w0 else img.resize((w, round(img.height * w / w0)), Image.LANCZOS)
        for fmt, ext, q in (("WEBP", "webp", quality), ("AVIF", "avif", 58)):
            (folder / f"{name}-{w}.{ext}").write_bytes(encode(im, fmt, q))
        entries.append(w)
    base = f"/hangline/{folder.name}/{name}"
    REPORT["sizes"][name] = {"source_w": w0, "widths": entries,
                             "kb_largest_webp": round((folder / f"{name}-{entries[-1]}.webp").stat().st_size / 1024, 1)}
    return {
        "src": f"{base}-{entries[min(1, len(entries) - 1)]}.webp" if len(entries) > 1 else f"{base}-{entries[0]}.webp",
        "srcSet": ", ".join(f"{base}-{w}.webp {w}w" for w in entries),
        "srcSetAvif": ", ".join(f"{base}-{w}.avif {w}w" for w in entries),
        "width": img.width, "height": img.height,
    }


def write_shadow(alpha: np.ndarray, folder: Path, name: str, sigma_share: float) -> str:
    h, w = alpha.shape
    pad = int(round(SHADOW_PAD * w))
    a = np.pad(alpha.astype(np.float32) / 255.0, pad)
    small_w = max(120, (w + 2 * pad) // 4)
    f = small_w / (w + 2 * pad)
    a = cv2.resize(a, (small_w, max(1, round(a.shape[0] * f))), interpolation=cv2.INTER_AREA)
    a = cv2.GaussianBlur(a, (0, 0), max(0.6, sigma_share * h * f))
    rgba = np.zeros((*a.shape, 4), np.uint8)
    rgba[..., 3] = np.clip(a * 255, 0, 255).astype(np.uint8)
    (folder / f"{name}.webp").write_bytes(encode(Image.fromarray(rgba, "RGBA"), "WEBP", 70))
    return f"/hangline/{folder.name}/{name}.webp"


def outline(alpha: np.ndarray, bands: int = 24) -> str:
    """The piece's silhouette as a CSS polygon, in percentages of the photo: per band of rows, the leftmost and
    rightmost solid pixel, widened by about 1% of the width. Only this shape answers the pointer, so a waiting
    piece seen beside the front one can be pointed at through the front photo's clear margin."""
    h, w = alpha.shape
    solid = alpha > 40
    rows = np.nonzero(solid.any(axis=1))[0]
    y0, y1 = int(rows.min()), int(rows.max()) + 1
    grow = 0.012 * w
    edges = np.linspace(y0, y1, bands + 1).round().astype(int)
    left, right = [], []
    for k, (a, b) in enumerate(zip(edges[:-1], edges[1:])):
        xs = np.nonzero(solid[a:max(b, a + 1)].any(axis=0))[0]
        if not len(xs):
            continue
        # the first and the last band reach the silhouette's own top and bottom, the others sit at their middle
        y = y0 - grow if k == 0 else y1 + grow if k == bands - 1 else (a + b) / 2
        left.append((max(0.0, xs.min() - grow), y))
        right.append((min(float(w), xs.max() + 1 + grow), y))
    pts = left + right[::-1]
    return ", ".join(f"{x / w * 100:.1f}% {max(0.0, min(h, y)) / h * 100:.1f}%" for x, y in pts)


# ---------------------------------------------------------------- garments


def garment_photos(photo_ids: list[str]) -> dict:
    """Align every colour of one garment, cut one canvas for all, write its files. Keyed by photo id."""
    base = photo_ids[0]
    front = load_cut(f"{base}-front")
    h, w = front.shape[:2]
    views = {base: {"front": front}}
    for pid in photo_ids[1:]:
        mv = load_cut(f"{pid}-front")
        s, tx, ty, iou = register(mv, front)
        # then lock the hook: the swap must not move the point that rides the rail
        bx, by = hook_subpixel(front)
        for _ in range(2):
            ax, ay = hook_subpixel(warp(mv, s, tx, ty, (w, h)))
            tx, ty = tx + (bx - ax), ty + (by - ay)
        al = warp(mv, s, tx, ty, (w, h))
        views[pid] = {"front": al}
        ax, ay = hook_subpixel(al)
        _, _, bs = measure_lines(front)
        _, _, as_ = measure_lines(al)
        to1600 = 1600.0 / w
        REPORT["pairs"][f"{pid}-front onto {base}-front"] = {
            "scale": round(float(s), 4), "shift_px": [round(float(tx), 2), round(float(ty), 2)], "iou": round(iou, 4),
            "hook_dx_at_1600": round(float(ax - bx) * to1600, 2), "hook_dy_at_1600": round(float(ay - by) * to1600, 2),
            "shoulder_dy_at_1600": round(float(as_ - bs) * to1600, 2)}
    for pid in photo_ids:
        if has(f"{pid}-back") and (CUT / f"{pid}-back.png").exists():
            bk = load_cut(f"{pid}-back")
            s, tx, ty, iou = register(bk, views[pid]["front"])
            al = warp(bk, s, tx, ty, (w, h))
            al, colour = match_to(al, views[pid]["front"])
            REPORT["colour"][f"{pid}-back"] = colour
            REPORT["pairs"][f"{pid}-back onto {pid}-front"] = {"scale": round(s, 4), "shift_px": [round(tx, 2), round(ty, 2)],
                                                              "iou": round(iou, 4)}
            views[pid]["back"] = al
    # one canvas for every colour's front (and back) of this garment
    hx, hy, _ = measure_lines(front)
    boxes = []
    for v in views.values():
        for img in v.values():
            ys, xs = np.nonzero(img[..., 3] > 8)
            boxes.append((xs.min(), ys.min(), xs.max(), ys.max()))
    x0 = min(b[0] for b in boxes)
    x1 = max(b[2] for b in boxes)
    y1 = max(b[3] for b in boxes)
    top = int(hy) - 2  # the canvas starts at the hook point: the drawn hook stands above it
    m = int(round(MARGIN * (y1 - top)))
    half = int(max(hx - x0, x1 - hx)) + m  # symmetric about the hook, so the hook point's x is 0.5
    cx0, cx1 = int(round(hx)) - half, int(round(hx)) + half
    cy0, cy1 = top, int(y1) + m

    def crop(img: np.ndarray) -> np.ndarray:
        pad = np.zeros((cy1 - cy0, cx1 - cx0, 4), np.uint8)
        sx0, sy0 = max(0, cx0), max(0, cy0)
        sx1, sy1 = min(img.shape[1], cx1), min(img.shape[0], cy1)
        pad[sy0 - cy0:sy1 - cy0, sx0 - cx0:sx1 - cx0] = img[sy0:sy1, sx0:sx1]
        return pad

    hook = [round((hx - cx0) / (cx1 - cx0), 4), round((hy - cy0) / (cy1 - cy0), 4)]
    # The piece's physical height, independent of the source's resolution: the canvas height in units of a
    # 1168 px tall source, over the 900 units of a typical canvas. An enlarged picture keeps its size.
    size = round((cy1 - cy0) * (1168.0 / h) / 900.0, 4)
    out = {}
    for pid, v in views.items():
        entry = {}
        f = crop(v["front"])
        Image.fromarray(f, "RGBA").save(ALIGNED / f"{pid}-front.png")
        img = Image.fromarray(f, "RGBA")
        entry["photo"] = {**write_sizes(img, PUBLIC / "garments", f"{pid}-front"), "hook": hook, "size": size,
                          "lqip": lqip(img), "outline": outline(f[..., 3]),
                          "shadow": {"near": write_shadow(f[..., 3], PUBLIC / "garments", f"{pid}-shadow-near", 0.012),
                                     "far": write_shadow(f[..., 3], PUBLIC / "garments", f"{pid}-shadow-far", 0.035),
                                     "pad": SHADOW_PAD}}
        if "back" in v:
            b = crop(v["back"])
            Image.fromarray(b, "RGBA").save(ALIGNED / f"{pid}-back.png")
            bi = Image.fromarray(b, "RGBA")
            entry["back"] = {**write_sizes(bi, PUBLIC / "garments", f"{pid}-back"), "lqip": lqip(bi)}
        for view in ("worn", "close"):
            p = has(f"{pid}-{view}")
            if not p:
                continue
            entry[view] = gallery_image(pid, view, p)
        out[pid] = entry
    return out


def gallery_image(pid: str, view: str, path: Path) -> dict:
    if view == "worn":
        rgba = load_cut(f"{pid}-worn")
        ys, xs = np.nonzero(rgba[..., 3] > 8)
        h = rgba.shape[0]
        mx = int(0.04 * h)
        rgba = rgba[max(0, ys.min() - mx):, max(0, xs.min() - mx):min(rgba.shape[1], xs.max() + mx)]
        img = Image.fromarray(rgba, "RGBA")
    else:
        img = Image.open(path).convert("RGB")
        side = min(img.size)
        l, t = (img.width - side) // 2, (img.height - side) // 2
        img = img.crop((l, t, l + side, t + side))
    name = f"{pid}-{view}"
    return {**write_sizes(img, PUBLIC / "garments", name, widths=(480, 960)), "lqip": lqip(img)}


# ---------------------------------------------------------------- accessories


def accessory_photos(aid: str) -> dict:
    rgba = load_cut(f"{aid}-top")
    ys, xs = np.nonzero(rgba[..., 3] > 8)
    side = max(xs.max() - xs.min(), ys.max() - ys.min())
    m = int(0.06 * side)
    cx, cy = (xs.min() + xs.max()) // 2, (ys.min() + ys.max()) // 2
    half = side // 2 + m
    pad = np.zeros((2 * half, 2 * half, 4), np.uint8)
    sx0, sy0 = max(0, cx - half), max(0, cy - half)
    sx1, sy1 = min(rgba.shape[1], cx + half), min(rgba.shape[0], cy + half)
    pad[sy0 - (cy - half):sy1 - (cy - half), sx0 - (cx - half):sx1 - (cx - half)] = rgba[sy0:sy1, sx0:sx1]
    img = Image.fromarray(pad, "RGBA")
    if img.width > 1600:  # a 4096 px source: keep 1600 as the largest, the tray never draws more
        img = img.resize((1600, 1600), Image.LANCZOS)
    entry = {"photo": {**write_sizes(img, PUBLIC / "accessories", f"{aid}-top", widths=(480, 960, 1600)), "lqip": lqip(img),
                       "shadow": write_shadow(np.asarray(img)[..., 3], PUBLIC / "accessories", f"{aid}-shadow", 0.02),
                       "shadowPad": SHADOW_PAD}}
    p = has(f"{aid}-close")
    if p:
        # a close-up whose backdrop shows is cut out (set.json "cut"), so it sits on the one plate tone (V19)
        im = Image.open(CUT / f"{aid}-close.png") if (CUT / f"{aid}-close.png").exists() else Image.open(p).convert("RGB")
        s = min(im.size)
        l, t = (im.width - s) // 2, (im.height - s) // 2
        im = im.crop((l, t, l + s, t + s))
        if im.width > 1600:
            im = im.resize((1600, 1600), Image.LANCZOS)
        entry["close"] = {**write_sizes(im, PUBLIC / "accessories", f"{aid}-close", widths=(480, 960)), "lqip": lqip(im)}
    return entry


# ---------------------------------------------------------------- data modules


def ts(value, level: int = 0) -> str:
    """JSON laid out for reading: whatever fits in 100 characters stays on one line, the rest is indented.
    Plain indent=2 made garments.ts 106,711 characters, over the 100,000 a file may have on UpFork (P7)."""
    flat = json.dumps(value, ensure_ascii=False, separators=(", ", ": "))
    if len(flat) <= 100 or not isinstance(value, (dict, list)) or not value:
        return flat
    pad = "  " * (level + 1)
    if isinstance(value, dict):
        items = [f"{pad}{json.dumps(k, ensure_ascii=False)}: {ts(v, level + 1)}" for k, v in value.items()]
        return "{\n" + ",\n".join(items) + "\n" + "  " * level + "}"
    return "[\n" + ",\n".join(pad + ts(v, level + 1) for v in value) + "\n" + "  " * level + "]"


def sizes_list(sizes: dict) -> list[dict]:
    return [{"label": k, "stock": v} for k, v in sizes.items()]


def chart(name: str | None) -> dict | None:
    if not name:
        return None
    c = CAT["charts"][name]
    rows = []
    for size, a, b, cc in c["rows"]:
        row = {"size": size}
        if c.get("waist"):
            row.update({"waist": a, "length": b})
        else:
            row.update({"chest": a, "length": b})
            if cc is not None:
                row["sleeve"] = cc
        rows.append(row)
    return {"unit": c["unit"], "rows": rows, "fitNote": c["fitNote"]}


def main() -> None:
    for folder in (PUBLIC / "garments", PUBLIC / "accessories"):  # a slot that lost its pictures leaves no files
        for f in folder.iterdir():
            f.unlink()
    plan = CAT["garments"]
    real = {g["id"]: g for g in plan if has(f"{g['id']}-front")}
    photos: dict = {}
    for g in real.values():
        ids = [cw["photo"] for cw in g["colourways"] if has(f"{cw['photo']}-front")]
        photos.update(garment_photos(ids))
        print("garment", g["id"], "colours", ids)

    def colourway(cw: dict, name_for_alt: str) -> dict:
        ph = photos[cw["photo"]]
        gallery = []
        for kind, key, label in (("worn", "worn", "worn"), ("back", "back", "from the back"), ("detail", "close", "up close")):
            if key in ph:
                gi = ph[key]
                gallery.append({"kind": kind, "src": gi["src"], "srcSet": gi["srcSet"], "width": gi["width"],
                                "height": gi["height"], "lqip": gi["lqip"],
                                "alt": f"{name_for_alt} in {cw['name'].lower()}, {label}"})
        p = ph["photo"]
        return {"name": cw["name"], "swatch": cw["swatch"],
                "photo": {"src": p["src"], "srcSet": p["srcSet"], "width": p["width"], "height": p["height"],
                          "hook": p["hook"], "size": p["size"], "shadow": p["shadow"], "lqip": p["lqip"],
                          "outline": p["outline"], "alt": f"{name_for_alt} in {cw['name'].lower()}, on a hanger"},
                "gallery": gallery}

    out = []
    seen_slugs: dict[str, int] = {}
    for g in plan:
        src = g if g["id"] in real else real.get(g["standIn"]) if g.get("standIn") else None
        if src is None:
            print("slot", g["id"], "has neither pictures nor a stand-in with pictures: left out")
            continue
        cws = [cw for cw in src["colourways"] if cw["photo"] in photos]
        if src is not g and g.get("standInColourDefault"):
            k = g["standInColourDefault"]
            if k < len(cws):
                cws = [cws[k]] + cws[:k] + cws[k + 1:]
        n = seen_slugs.get(src["slug"], 0) + 1
        seen_slugs[src["slug"]] = n
        slug = src["slug"] if n == 1 else f"{src['slug']}-{n}"
        item = {
            "id": g["id"], "slug": slug, "href": f"/pieces/{slug}", "name": src["name"], "price": src["price"],
            "currency": CAT["currency"], "description": src["description"], "material": src["material"], "care": src["care"],
            "colourways": [{**colourway(cw, src["name"]), "sizes": sizes_list(src["sizes"])} for cw in cws],
            "sizeChart": chart(src.get("chart")), "wearWith": src.get("wearWith", []),
        }
        if src is not g:
            item["standIn"] = src["id"]
        out.append(item)

    acc_plan = CAT["accessories"]
    acc_real = {a["id"]: a for a in acc_plan if has(f"{a['id']}-top")}
    acc_photos = {aid: accessory_photos(aid) for aid in acc_real}
    acc_out = []
    seen_slugs = {}
    for a in acc_plan:
        src = a if a["id"] in acc_real else acc_real.get(a["standIn"]) if a.get("standIn") else None
        if src is None:
            continue
        ph = acc_photos[src["id"]]
        n = seen_slugs.get(src["slug"], 0) + 1
        seen_slugs[src["slug"]] = n
        slug = src["slug"] if n == 1 else f"{src['slug']}-{n}"
        p = ph["photo"]
        gallery = [{"kind": "detail", "src": p["src"], "srcSet": p["srcSet"], "width": p["width"], "height": p["height"],
                    "lqip": p["lqip"], "alt": f"{src['name']}, from above"}]
        if "close" in ph:
            c = ph["close"]
            gallery.append({"kind": "detail", "src": c["src"], "srcSet": c["srcSet"], "width": c["width"], "height": c["height"],
                            "lqip": c["lqip"], "alt": f"{src['name']}, up close"})
        item = {"id": a["id"], "slug": slug, "href": f"/pieces/{slug}", "name": src["name"], "price": src["price"],
                "currency": CAT["currency"], "description": src["description"],
                "photo": {"src": p["src"], "srcSet": p["srcSet"], "width": p["width"], "height": p["height"],
                          "shadow": p["shadow"], "lqip": p["lqip"], "alt": f"{src['name']}, from above"},
                "place": a["place"], "gallery": gallery}
        if src.get("variants"):
            item["variants"] = {"label": src["variants"]["label"], "options": sizes_list(src["variants"]["options"])}
        if src is not a:
            item["standIn"] = src["id"]
        acc_out.append(item)

    header = ("// Written by scripts/photos/export.py from scripts/photos/catalogue.json and the pictures found in the\n"
              "// source folder. Do not edit by hand: change the catalogue or the pictures and run the pipeline again.\n"
              "// A piece with standIn shows another slot's pictures and data until its own pictures exist.\n")
    # The tiny previews (lqip) stay out of the modules: the component draws a picture only once it is decoded,
    # never a blurred stand-in (LESSONS 35, 36), and they were 35,000 of garments.ts's characters (P7).
    def bare(v):
        if isinstance(v, dict):
            return {k: bare(x) for k, x in v.items() if k != "lqip"}
        return [bare(x) for x in v] if isinstance(v, list) else v

    (DATA / "garments.ts").write_text(
        header + 'import type { Garment } from "../hangline/types";\n\n'
        f"export const garments: (Garment & {{ standIn?: string }})[] = {ts(bare(out))};\n", encoding="utf8")
    (DATA / "accessories.ts").write_text(
        header + 'import type { Accessory } from "../hangline/types";\n\n'
        f"export const accessories: (Accessory & {{ standIn?: string }})[] = {ts(bare(acc_out))};\n", encoding="utf8")
    (WORK / "export-report.json").write_text(json.dumps(REPORT, indent=1), encoding="utf8")
    print(json.dumps(REPORT["pairs"], indent=1))
    print(json.dumps(REPORT["colour"], indent=1))
    print("garments", len(out), "of which stand-ins", sum(1 for g in out if "standIn" in g),
          "| accessories", len(acc_out), "of which stand-ins", sum(1 for a in acc_out if "standIn" in a))


if __name__ == "__main__":
    t = time.time()
    main()
    print(f"{time.time() - t:.0f} s")
