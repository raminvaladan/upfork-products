"""Restores video frames with a Real-ESRGAN model: the region around Maple is upscaled by the model (which also takes
out the video's compression smear and brings back fur detail), then scaled to `--scale` times the source with
Lanczos and pasted into a frame of the same geometry, so the frame pipeline reads it like an extracted frame.

    python scripts/maple-frames/restore.py --src <frames dir> --out <dir> --model <.pth> --frames 18,31-92,...
        [--blend <.pth> --strength 0.5] [--box x0,y0,x1,y1] [--scale 1] [--tile 400]

--blend mixes a second model's weights in, as Real-ESRGAN's own --denoise_strength does: realesr-general-x4v3
(strong clean-up) with realesr-general-wdn-x4v3 (light clean-up) at 0.5 keeps more of the fur's texture.

Needs Python with torch (CPU is fine), spandrel and Pillow. Model weights from the Real-ESRGAN releases
(github.com/xinntao/Real-ESRGAN), loaded with weights_only. Called by restore.mjs, which picks the frames.
"""
import argparse
import os
import sys
import time

import numpy as np
import torch
from PIL import Image
from spandrel import ImageModelDescriptor, ModelLoader


def frames_of(spec):
    out = []
    for part in spec.split(","):
        if "-" in part:
            a, b = part.split("-")
            out.extend(range(int(a), int(b) + 1))
        elif part:
            out.append(int(part))
    return sorted(set(out))


def upscale(model, img, tile, pad=16):
    """img: float tensor 1×3×H×W in 0..1. Tiled so memory stays small; tiles overlap by `pad` px."""
    _, _, h, w = img.shape
    s = model.scale
    out = torch.zeros((1, 3, h * s, w * s))
    for y in range(0, h, tile):
        for x in range(0, w, tile):
            y0, x0 = max(0, y - pad), max(0, x - pad)
            y1, x1 = min(h, y + tile + pad), min(w, x + tile + pad)
            with torch.inference_mode():
                t = model(img[:, :, y0:y1, x0:x1])
            ty, tx = (y - y0) * s, (x - x0) * s
            th, tw = (min(h, y + tile) - y) * s, (min(w, x + tile) - x) * s
            out[:, :, y * s : y * s + th, x * s : x * s + tw] = t[:, :, ty : ty + th, tx : tx + tw]
    return out.clamp(0, 1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--model", required=True)
    ap.add_argument("--frames", required=True)
    ap.add_argument("--box", default="360,0,900,720")
    ap.add_argument("--scale", type=float, default=1.0)
    ap.add_argument("--tile", type=int, default=400)
    ap.add_argument("--blend", default=None)
    ap.add_argument("--strength", type=float, default=0.5)
    a = ap.parse_args()

    torch.set_num_threads(max(1, os.cpu_count() or 1))
    model = ModelLoader().load_from_file(a.model)
    assert isinstance(model, ImageModelDescriptor), "not an image-to-image model"
    if a.blend:
        other = ModelLoader().load_from_file(a.blend)
        with torch.no_grad():
            for p, q in zip(model.model.parameters(), other.model.parameters()):
                p.copy_(a.strength * p + (1 - a.strength) * q)
    model.eval()
    x0, y0, x1, y1 = (int(v) for v in a.box.split(","))
    os.makedirs(a.out, exist_ok=True)
    frames = frames_of(a.frames)
    t0 = time.time()
    for k, n in enumerate(frames):
        name = f"{n:03d}.png"
        dst = os.path.join(a.out, name)
        if os.path.exists(dst):
            continue
        src = Image.open(os.path.join(a.src, name)).convert("RGB")
        w, h = src.size
        region = np.asarray(src.crop((x0, y0, x1, y1)), dtype=np.float32) / 255.0
        t = torch.from_numpy(region).permute(2, 0, 1).unsqueeze(0)
        up = upscale(model, t, a.tile)
        up = (up[0].permute(1, 2, 0).numpy() * 255.0 + 0.5).astype(np.uint8)
        rw, rh = round((x1 - x0) * a.scale), round((y1 - y0) * a.scale)
        region_out = Image.fromarray(up).resize((rw, rh), Image.LANCZOS)
        frame = src.resize((round(w * a.scale), round(h * a.scale)), Image.LANCZOS) if a.scale != 1 else src.copy()
        frame.paste(region_out, (round(x0 * a.scale), round(y0 * a.scale)))
        frame.save(dst + ".tmp.png", compress_level=1)
        os.replace(dst + ".tmp.png", dst)
        done = k + 1
        left = (time.time() - t0) / done * (len(frames) - done)
        print(f"{name} {done}/{len(frames)}  ~{left / 60:.1f} min left", flush=True)


if __name__ == "__main__":
    sys.exit(main())
