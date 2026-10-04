"""Turns the rendered art into the demo's media.

    python art/build-media.py <stillsDir> [<framesRoot>]

- every <stillsDir>/<name>.png (4096 x 2560) becomes public/media/<name>.webp at 2048 x 1280;
- a 24 x 15 blur-up placeholder of each goes into src/data/placeholders.json as a data URI;
- with <framesRoot>, the frames in <framesRoot>/frames-<name>/ are encoded to public/media/<name>.mp4 (H.264, no
  audio, fast start) for the pieces that loop.
"""

import base64
import io
import json
import os
import subprocess
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
DEMO = os.path.dirname(HERE)
MEDIA = os.path.join(DEMO, "public", "media")
PLACEHOLDERS = os.path.join(DEMO, "src", "data", "placeholders.json")
LOOPS = ["halo", "chroma"]

# Cover size: 2048 px is the brief's texture cap and enough for the detail view at 1440 px wide x 1.4 DPR.
COVER = (2048, 1280)
# The placeholder only has to suggest the colours while the cover loads.
LQIP = (24, 15)
WEBP_QUALITY = 84


def main():
    stills = sys.argv[1]
    frames_root = sys.argv[2] if len(sys.argv) > 2 else None
    os.makedirs(MEDIA, exist_ok=True)
    placeholders = {}
    for file in sorted(os.listdir(stills)):
        if not file.endswith(".png"):
            continue
        name = file[:-4]
        image = Image.open(os.path.join(stills, file)).convert("RGB")
        cover = image.resize(COVER, Image.LANCZOS)
        out = os.path.join(MEDIA, f"{name}.webp")
        cover.save(out, "WEBP", quality=WEBP_QUALITY, method=6)
        tiny = image.resize(LQIP, Image.LANCZOS)
        buf = io.BytesIO()
        tiny.save(buf, "WEBP", quality=55, method=6)
        placeholders[name] = "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode("ascii")
        print(f"{name}: {os.path.getsize(out) // 1024} KB, placeholder {len(placeholders[name])} chars")
    with open(PLACEHOLDERS, "w", encoding="utf-8", newline="\n") as f:
        json.dump(placeholders, f, indent=2)
        f.write("\n")

    if frames_root:
        import imageio_ffmpeg

        ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
        for name in LOOPS:
            frames = os.path.join(frames_root, f"frames-{name}")
            if not os.path.isdir(frames):
                continue
            out = os.path.join(MEDIA, f"{name}.mp4")
            subprocess.run(
                [ffmpeg, "-y", "-loglevel", "error", "-framerate", "30", "-i", os.path.join(frames, "%04d.png"),
                 "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-pix_fmt", "yuv420p", "-profile:v", "high",
                 "-movflags", "+faststart", "-an", out],
                check=True,
            )
            print(f"{name}.mp4: {os.path.getsize(out) // 1024} KB")


if __name__ == "__main__":
    main()
