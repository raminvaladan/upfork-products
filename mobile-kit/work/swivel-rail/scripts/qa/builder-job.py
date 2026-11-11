"""A job for UpFork's mobile builder (irinlayer/builder/build.mjs), made as the API makes one: the product's code under
src/ at its paths, its demos in LISTING order, its packages beyond the workspace's, and its assets by path where UpFork
would host them (here a local server), each picture with its size; posters allowed to fetch from that origin.

python -I builder-job.py <work-dir> <asset-origin>

The builder takes only http(s) addresses for assets (a data: address leaves its require unresolved). Run the job with
builder-run.mjs: Chrome refuses the posters' page any request to a loopback server, see there.
"""
import json
import shutil
import sys
from pathlib import Path

from PIL import Image

work, origin = Path(sys.argv[1]), sys.argv[2].rstrip("/")
product = Path(__file__).resolve().parents[4] / "products" / "swivel-rail"
src = work / "src"
if src.exists():
    shutil.rmtree(src)
for rel in ["components", "lib", "demos"]:
    shutil.copytree(product / rel, src / rel)
# The assets the import plan keeps: every file a require names, with its @2x and @3x copies since
# irinlayer 346068d (2026-11-07), as UpFork hosts them; the builder gives each picture the copy for
# the screen's density.
assets = {}
for f in sorted((product / "assets").rglob("*")):
    if not f.is_file() or f.suffix in (".txt",):
        continue
    rel = f.relative_to(product).as_posix()
    url = f"{origin}/{rel}"
    if f.suffix == ".ttf":
        assets[rel] = {"url": url, "kind": "font"}
    else:
        w, h = Image.open(f).size
        assets[rel] = {"url": url, "kind": "image", "width": w, "height": h}
job = {
    "format": "mobile",
    "workDir": str(work),
    "output": str(work / "preview.html"),
    "title": "Turnrail",
    "demos": ["store", "in-a-page", "front-only"],
    "dependencies": ["expo-font"],
    "assets": assets,
    "posters": {"allow": [origin]},
}
(work / "job.json").write_text(json.dumps(job, indent=1), encoding="utf8")
print(len(assets), "assets;", work / "job.json")
