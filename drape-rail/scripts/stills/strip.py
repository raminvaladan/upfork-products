"""Filmstrips cut from the flow run's video: for each window the flows script recorded, 18 frames, evenly
spaced, with their time in ms from the start of the action. Not shipped.

    photos-work/.venv/Scripts/python.exe scripts/stills/strip.py .review/p3/light-flows.json
"""
import json
import sys
from pathlib import Path

import cv2
from PIL import Image, ImageDraw, ImageFont

meta = json.loads(Path(sys.argv[1]).read_text())
cap = cv2.VideoCapture(meta["video"])
fps = cap.get(cv2.CAP_PROP_FPS) or 25
# a recorded page drops frames when busy, so each frame is placed by its own timestamp, not by its count
frames, times = [], []
while True:
    ok, fr = cap.read()
    if not ok:
        break
    times.append(cap.get(cv2.CAP_PROP_POS_MSEC) / 1000)
    frames.append(fr)
try:
    font = ImageFont.truetype("segoeui.ttf", 18)
except OSError:
    font = ImageFont.load_default()
for w in meta["windows"]:
    span = [k for k, t in enumerate(times) if w["from"] <= t <= w["to"]]
    if not span:
        print(w["name"], "no frames in", w["from"], w["to"], "video ends at", times[-1] if times else None)
        continue
    a, b = span[0], span[-1]
    idx = [span[round(i * (len(span) - 1) / 17)] for i in range(18)]
    cw, ch, cols = 480, 300, 6
    sheet = Image.new("RGB", (cols * (cw + 8) + 8, 3 * (ch + 28) + 44), (248, 247, 244))
    dr = ImageDraw.Draw(sheet)
    dr.text((10, 10), f"{w['name']}: from the video at {fps:.0f} fps, {b - a + 1} frames, 18 shown", fill=(20, 20, 20), font=font)
    for k, i in enumerate(idx):
        im = Image.fromarray(cv2.cvtColor(frames[i], cv2.COLOR_BGR2RGB)).resize((cw, ch), Image.LANCZOS)
        x, y = 8 + (k % cols) * (cw + 8), 44 + (k // cols) * (ch + 28)
        sheet.paste(im, (x, y))
        dr.text((x, y + ch + 3), f"{round((times[i] - w['from']) * 1000)} ms", fill=(60, 60, 60), font=font)
    out = Path(sys.argv[1]).parent / f"filmstrip-{w['name']}.jpg"
    sheet.save(out, quality=85)
    print(out, b - a + 1, "frames")
