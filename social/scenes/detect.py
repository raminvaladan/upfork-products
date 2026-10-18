"""
Finds the screen in each scene photo and writes the scene's files:

  scenes/<name>/photo.jpg    the photo (quality 95)
  scenes/<name>/screen.png   the screen's matte, white where the product shows (rounded corners and a notch stay out)
  scenes/<name>/scene.json   size, the screen's four corners (TL, TR, BR, BL) and its aspect
  scenes/_review/<name>.jpg  the photo with the corners drawn, for checking by eye

The screens were generated as one flat grey, so a flood fill from a point inside follows the screen's soft gradient
and stops at the bezel. Run:  python -I detect.py
"""
import json
import os
import sys

import cv2
import numpy as np

SRC = r"C:\Ramin\irinlayer\instagram\photo"
HERE = os.path.dirname(os.path.abspath(__file__))

# name: (seed x, seed y) as fractions of the photo, a point well inside the screen. Scenes in FIXED fill only the
# colours within a few levels of the seed's own (their bezel is too soft for a fill that follows gradients).
FIXED = {"phone-flatlay": 22, "laptop-cafe": 9, "desk-blue-shelf": 9}
SCENES = {
    "desk-night": (0.50, 0.48),
    "desk-panels": (0.50, 0.57),
    "desk-day": (0.50, 0.40),
    "desk-blue-studio": (0.50, 0.39),
    "desk-blue-shelf": (0.50, 0.44),
    "laptop-cafe": (0.50, 0.52),
    "phone-flatlay": (0.50, 0.50),
}


def corners(mask):
    """The four corners of a screen-shaped blob: the hull points furthest along each diagonal."""
    ys, xs = np.nonzero(mask)
    pts = np.stack([xs, ys], 1).astype(np.float64)
    s, d = pts[:, 0] + pts[:, 1], pts[:, 0] - pts[:, 1]
    tl, br = pts[np.argmin(s)], pts[np.argmax(s)]
    tr, bl = pts[np.argmax(d)], pts[np.argmin(d)]
    return [tl, tr, br, bl]


def edge_lines(mask):
    """Corners from straight lines fitted to the blob's four edges: exact for square screens, and for rounded ones
    (a phone) the corners of the rectangle the rounded corners are cut from."""
    cnts, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cnts, key=cv2.contourArea)[:, 0, :].astype(np.float64)
    x0, y0, x1, y1 = c[:, 0].min(), c[:, 1].min(), c[:, 0].max(), c[:, 1].max()
    w, h = x1 - x0, y1 - y0
    # keep the middle 70% of each edge, away from any rounding
    top = c[(np.abs(c[:, 1] - y0) < h * 0.06) & (c[:, 0] > x0 + w * 0.15) & (c[:, 0] < x1 - w * 0.15)]
    bot = c[(np.abs(c[:, 1] - y1) < h * 0.06) & (c[:, 0] > x0 + w * 0.15) & (c[:, 0] < x1 - w * 0.15)]
    lef = c[(np.abs(c[:, 0] - x0) < w * 0.06) & (c[:, 1] > y0 + h * 0.15) & (c[:, 1] < y1 - h * 0.15)]
    rig = c[(np.abs(c[:, 0] - x1) < w * 0.06) & (c[:, 1] > y0 + h * 0.15) & (c[:, 1] < y1 - h * 0.15)]

    def fit(p, horizontal):
        if horizontal:  # y = a x + b
            a, b = np.polyfit(p[:, 0], p[:, 1], 1)
            return ("h", a, b)
        a, b = np.polyfit(p[:, 1], p[:, 0], 1)  # x = a y + b
        return ("v", a, b)

    def meet(hl, vl):
        _, ah, bh = hl
        _, av, bv = vl
        # y = ah x + bh, x = av y + bv
        y = (ah * bv + bh) / (1 - ah * av)
        return np.array([av * y + bv, y])

    T, B, L, R = fit(top, True), fit(bot, True), fit(lef, False), fit(rig, False)
    return [meet(T, L), meet(T, R), meet(B, R), meet(B, L)]


def main():
    os.makedirs(os.path.join(HERE, "_review"), exist_ok=True)
    for name, (sx, sy) in SCENES.items():
        img = cv2.imread(os.path.join(SRC, f"{name}.png"), cv2.IMREAD_COLOR)
        h, w = img.shape[:2]
        seed = (int(sx * w), int(sy * h))
        blur = cv2.GaussianBlur(img, (5, 5), 0)
        mask = np.zeros((h + 2, w + 2), np.uint8)
        tol = FIXED.get(name)
        flags = 4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8) | (cv2.FLOODFILL_FIXED_RANGE if tol else 0)
        cv2.floodFill(blur.copy(), mask, seed, 0, (tol or 3,) * 3, (tol or 3,) * 3, flags)
        m = mask[1:-1, 1:-1]
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
        # fill anything enclosed (specks the fill stepped around)
        cnts, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        big = max(cnts, key=cv2.contourArea)
        m = np.zeros_like(m)
        cv2.drawContours(m, [big], -1, 255, -1)
        area = m.sum() / 255 / (w * h)

        # a phone's screen has rounded corners and a notch: its corners are those of the smallest box around it
        if name.startswith("phone"):
            hull = cv2.convexHull(cv2.findNonZero(m))
            box = cv2.boxPoints(cv2.minAreaRect(hull))
            c = corners(cv2.fillConvexPoly(np.zeros_like(m), box.astype(np.int32), 255))
        else:
            c = edge_lines(m)
        rough = corners(m)
        # small photos are doubled once found (Lanczos, then a light unsharp mask): the camera's push-in would
        # otherwise leave the browser to stretch them, softer
        if w < 1400:
            img = cv2.resize(img, None, fx=2, fy=2, interpolation=cv2.INTER_LANCZOS4)
            img = cv2.addWeighted(img, 1.35, cv2.GaussianBlur(img, (0, 0), 1.6), -0.35, 0)
            m = cv2.resize(m, None, fx=2, fy=2, interpolation=cv2.INTER_LINEAR)
            c = [p * 2 + 0.5 for p in c]
            rough = [p * 2 + 0.5 for p in rough]
            h, w = img.shape[:2]
        top_w = np.linalg.norm(c[1] - c[0])
        left_h = np.linalg.norm(c[3] - c[0])

        d = os.path.join(HERE, name)
        os.makedirs(d, exist_ok=True)
        cv2.imwrite(os.path.join(d, "photo.jpg"), img, [cv2.IMWRITE_JPEG_QUALITY, 95])
        # the matte, eased by a pixel so the product's edge sits under the bezel's own anti-aliasing
        soft = cv2.GaussianBlur(m, (3, 3), 0)
        cv2.imwrite(os.path.join(d, "screen.png"), soft)
        scene = {
            "name": name,
            "width": w,
            "height": h,
            "screen": [[round(float(p[0]), 2), round(float(p[1]), 2)] for p in c],
            "aspect": round(float(top_w / left_h), 4),
            "coverage": round(float(area), 4),
        }
        with open(os.path.join(d, "scene.json"), "w") as f:
            json.dump(scene, f, indent=2)

        view = img.copy()
        overlay = view.copy()
        overlay[m > 0] = (0, 200, 255)
        view = cv2.addWeighted(overlay, 0.35, view, 0.65, 0)
        pts = np.array(c, np.int32)
        cv2.polylines(view, [pts], True, (0, 0, 255), max(2, w // 500))
        for p in rough:
            cv2.circle(view, (int(p[0]), int(p[1])), max(4, w // 250), (0, 255, 0), -1)
        cv2.imwrite(os.path.join(HERE, "_review", f"{name}.jpg"), cv2.resize(view, (w * 700 // h, 700)), [cv2.IMWRITE_JPEG_QUALITY, 85])
        print(f"{name:18s} {w}x{h}  screen {top_w:.0f}x{left_h:.0f}  aspect {top_w / left_h:.3f}  coverage {area:.3f}  "
              f"corners {[(round(float(p[0])), round(float(p[1]))) for p in c]}")


if __name__ == "__main__":
    sys.exit(main())
