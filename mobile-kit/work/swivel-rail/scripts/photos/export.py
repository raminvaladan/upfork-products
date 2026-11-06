"""Export masters at the phone's sizes: detail 1x and 2x, and the rail at 2x, as WebP.

Every picture arrives filling 85% of its height (the prompts ask for it), so a cropped puffer
and a midi dress come in the same size. Here each is scaled from its real length (garments.json),
so the rail shows real differences in length and the front and side of one piece come out at
one scale, with their hooks in one place.

Run: python -I export.py [masters dir] [out dir]
Writes <stem>-detail@1x.webp, -detail@2x.webp, -rail@2x.webp and <stem>-shadow.png into the
out dir, and manifest.json with each picture's size, hook point, average colour and file size.
Fails if any 2x file is over the budget (120 KB).
"""
from __future__ import annotations

import io
import json
import shutil
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
REVIEW = HERE.parents[1] / "review"
SPEC = json.loads((HERE / "garments.json").read_text(encoding="utf8"))


def base_id(stem: str) -> str:
    gid = stem.split("-")[0]
    known = [k for k in SPEC["garments"] if gid.startswith(k)]
    return max(known, key=len) if known else gid


def webp(img: Image.Image, quality: int) -> bytes:
    buf = io.BytesIO()
    img.save(buf, "WEBP", quality=quality, method=6, alpha_quality=90)
    return buf.getvalue()


def fit(img: Image.Image, max_kb: float) -> tuple[bytes, int]:
    """The best quality that keeps the file within the budget."""
    for q in (86, 82, 78, 74, 70, 64):
        data = webp(img, q)
        if len(data) <= max_kb * 1024:
            return data, q
    return data, q


def main() -> None:
    src = Path(sys.argv[1]) if len(sys.argv) > 1 else REVIEW / "masters"
    out = Path(sys.argv[2]) if len(sys.argv) > 2 else REVIEW / "export"
    out.mkdir(parents=True, exist_ok=True)
    sc = SPEC["scale"]
    manifest, over = {}, []
    for j in sorted(src.glob("*.json")):
        if j.name == "pairs.json":
            continue
        info = json.loads(j.read_text(encoding="utf8"))
        stem = j.stem
        spec = SPEC["garments"].get(base_id(stem))
        if not spec:
            continue
        master = Image.open(src / f"{stem}.png").convert("RGBA")
        entry = dict(hook=info["hook"], average=info["average"], master=info["master"], files={})
        for name, ppc in (("detail@1x", sc["detail_px_per_cm_1x"]), ("detail@2x", 2 * sc["detail_px_per_cm_1x"]), ("rail@2x", sc["rail_px_per_cm_2x"])):
            f = spec["length"] * ppc / info["length_px"]
            size = (max(1, round(master.width * f)), max(1, round(master.height * f)))
            img = master.resize(size, Image.LANCZOS)
            data, q = fit(img, sc["max_kb_2x"])
            (out / f"{stem}-{name}.webp").write_bytes(data)
            kb = round(len(data) / 1024, 1)
            entry["files"][name] = dict(size=list(size), kb=kb, quality=q)
            if "@2x" in name and kb > sc["max_kb_2x"]:
                over.append(f"{stem}-{name} {kb} KB")
        shutil.copyfile(src / f"{stem}-shadow.png", out / f"{stem}-shadow.png")
        entry["shadow_pad"] = info["shadow_pad"]
        manifest[stem] = entry
        d2 = entry["files"]["detail@2x"]
        print(f"{stem:12} detail@2x {d2['size']} {d2['kb']} KB q{d2['quality']}  rail@2x {entry['files']['rail@2x']['size']} {entry['files']['rail@2x']['kb']} KB")
    (out / "manifest.json").write_text(json.dumps(manifest, indent=1), encoding="utf8")
    if over:
        print("over budget:", ", ".join(over))
        sys.exit(1)


if __name__ == "__main__":
    main()
