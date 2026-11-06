"""Sourcing survey on Openverse: garments on hangers under licences that allow commercial use
and changes, at large size. Not shipped.

Openverse indexes Flickr, StockSnap, Rawpixel, Wikimedia and others, and serves thumbnails
through its own address, so a first look works from this network even where the source site
itself is filtered. Anonymous use allows 20 requests a minute and 200 a day.

    python scripts/sourcing/survey_openverse.py
"""

from __future__ import annotations

import json
import ssl
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

try:
    import certifi
    CTX = ssl.create_default_context(cafile=certifi.where())
except ImportError:
    CTX = ssl.create_default_context()

UA = "UpForkHanglineSurvey/0.2 (https://upfork.dev; sourcing survey for a product demo)"
API = "https://api.openverse.org/v1/images/"
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "photos-work" / "openverse"
QUERIES = [
    "shirt on hanger", "coat on hanger", "jacket on hanger", "sweater on hanger",
    "dress on hanger", "trousers on hanger", "clothes hanger white background",
    "garment on hanger isolated", "cardigan hanger", "blazer on hanger",
]


def get(url: str) -> bytes:
    for attempt in range(5):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60, context=CTX) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 4:
                raise
            wait = int(e.headers.get("Retry-After") or 0) or 30
            print(f"  429, waiting {wait} s", file=sys.stderr, flush=True)
            time.sleep(wait)
        except Exception as e:
            if attempt == 4:
                raise
            print(f"  retry after {e!r}", file=sys.stderr, flush=True)
            time.sleep(5 * (attempt + 1))
    raise RuntimeError("unreachable")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "thumbs").mkdir(exist_ok=True)
    found: dict[str, dict] = {}
    totals: dict[str, int] = {}
    for q in QUERIES:
        params = {"q": q, "page_size": "20", "size": "large", "license_type": "commercial,modification"}
        data = json.loads(get(API + "?" + urllib.parse.urlencode(params)))
        totals[q] = data.get("result_count", 0)
        print(f"{q!r}: {totals[q]} large, commercial and modifiable; first {len(data['results'])} kept", flush=True)
        for r in data["results"]:
            rec = found.setdefault(r["id"], {k: r.get(k) for k in (
                "id", "title", "provider", "source", "license", "license_version", "creator",
                "width", "height", "url", "foreign_landing_url", "thumbnail")} | {"found_by": []})
            rec["found_by"].append(q)
        time.sleep(4)
    recs = sorted(found.values(), key=lambda r: (r["provider"] or "", r["id"]))
    # The day allows 200 requests in all: thumbnails only for 1400 px or more, at most 140.
    recs = [r for r in recs if max(r["width"] or 0, r["height"] or 0) >= 1400][:140]
    for i, r in enumerate(recs):
        r["thumb_file"] = f"{i:03d}.jpg"
        dest = OUT / "thumbs" / r["thumb_file"]
        if not dest.exists():
            try:
                dest.write_bytes(get(r["thumbnail"]))
            except Exception as e:
                print(f"  thumb failed {r['id']}: {e!r}", file=sys.stderr, flush=True)
            time.sleep(3.2)  # thumbnails count against the same 20 a minute
    (OUT / "candidates-big.json").write_text(json.dumps(recs, indent=1, ensure_ascii=False), encoding="utf-8")
    (OUT / "totals.json").write_text(json.dumps(totals, indent=1), encoding="utf-8")
    print(f"distinct: {len(recs)}")


if __name__ == "__main__":
    main()
