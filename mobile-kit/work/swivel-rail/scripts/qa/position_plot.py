"""The rail's front position against time, from drive.mjs records: one panel per move, every animation
frame a point, so a step or a jerk shows as a jump (polish §2). Also printed: the biggest jump in
position between two frames, as a share of a step, and the biggest jump in speed.

python -I position_plot.py <out.png> <name=samples.json> …
"""
import json
import sys

from PIL import Image, ImageDraw, ImageFont

out, runs = sys.argv[1], [a.split("=", 1) for a in sys.argv[2:]]
W, H, PAD = 560, 300, 44
sheet = Image.new("RGB", (W, (H + 10) * len(runs)), "white")
d = ImageDraw.Draw(sheet)
font = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 14)
for k, (name, path) in enumerate(runs):
    s = json.load(open(path, encoding="utf8"))["samples"]
    t0 = s[0]["t"]
    ts = [x["t"] - t0 for x in s]
    ps = [x["p"] for x in s]
    lo, hi = min(ps), max(ps)
    span = max(1e-6, hi - lo)
    top = k * (H + 10)
    x_of = lambda t: PAD + (W - 2 * PAD) * t / max(1, ts[-1])
    y_of = lambda p: top + H - PAD - (H - 2 * PAD) * (p - lo) / span
    d.rectangle([PAD, top + PAD, W - PAD, top + H - PAD], outline="#BBBBBB")
    for i in range(1, len(s)):
        d.line([x_of(ts[i - 1]), y_of(ps[i - 1]), x_of(ts[i]), y_of(ps[i])], fill="#1C1B19", width=2)
    jumps = [abs(ps[i] - ps[i - 1]) for i in range(1, len(ps))]
    speeds = [(ps[i] - ps[i - 1]) / max(1e-3, ts[i] - ts[i - 1]) * 1000 for i in range(1, len(ps))]
    accel = [abs(speeds[i] - speeds[i - 1]) for i in range(1, len(speeds))]
    big = max(jumps) if jumps else 0
    d.text((PAD, top + 8), f"{name}: {len(s)} frames, {ts[-1] / 1000:.1f} s; position {lo:.2f} to {hi:.2f} steps; "
           f"largest change between frames {big:.3f} steps", fill="#111111", font=font)
    print(f"{name}: frames {len(s)}, largest frame-to-frame change {big:.3f} steps, largest change in speed {max(accel) if accel else 0:.1f} steps/s")
sheet.save(out)
print(out)
