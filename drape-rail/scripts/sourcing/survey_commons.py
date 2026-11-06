"""Sourcing survey on Wikimedia Commons: how many garments on hangers exist, at what size.

Not part of the photo pipeline, and not shipped to shops: it measures the supply of
real photographs for Hangline's P0, so the number can be put in front of the product's
owner (L-1ZTV). Commons answers from this network without a VPN; the stock sites do not.

    python scripts/sourcing/survey_commons.py            # writes photos-work/commons/
    python scripts/sourcing/survey_commons.py --thumbs   # also fetches 320 px thumbnails

Output: photos-work/commons/candidates.json, one record per distinct file, with its size,
licence, uploader and the queries that found it.
"""

from __future__ import annotations

import argparse
import json
import ssl
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

API = "https://commons.wikimedia.org/w/api.php"
UA = "UpForkHanglineSurvey/0.2 (https://upfork.dev; sourcing survey for a product demo)"
ROOT = Path(__file__).resolve().parents[2]
# Python on this Windows machine builds the chain from the system store and fails with
# "certificate has expired" on Commons, which curl accepts: use certifi's bundle (LESSONS 2).
try:
    import certifi
    CTX = ssl.create_default_context(cafile=certifi.where())
except ImportError:
    CTX = ssl.create_default_context()
OUT = ROOT / "photos-work" / "commons"

# What Hangline needs on a hanger, straight on: outerwear, shirts, knitwear, trousers, a dress.
QUERIES = [
    "shirt on hanger",
    "shirt hanging on hanger white background",
    "coat on hanger",
    "jacket on hanger",
    "overcoat hanging hanger",
    "sweater on hanger",
    "cardigan on hanger",
    "knit jumper hanger",
    "dress on hanger",
    "trousers on hanger",
    "blazer on hanger",
    "clothes hanger garment front",
    "garment on wooden hanger",
    "hanging jacket isolated",
    "parka on hanger",
    "back of shirt on hanger",
]
CATEGORIES = [
    "Category:Clothes hangers",
    "Category:Clothes on hangers",
    "Category:Shirts on hangers",
    "Category:Coats on hangers",
]


def get(params: dict) -> dict:
    params = {**params, "format": "json", "formatversion": "2"}
    url = API + "?" + urllib.parse.urlencode(params)
    for attempt in range(6):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60, context=CTX) as r:
                return json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:  # 429: Commons asks us to slow down
            if attempt == 5:
                raise
            wait = int(e.headers.get("Retry-After") or 0) or 20 * (attempt + 1)
            print(f"  HTTP {e.code}, waiting {wait} s", file=sys.stderr, flush=True)
            time.sleep(wait)
        except Exception as e:  # network on this line is poor: retry, then report
            if attempt == 5:
                raise
            print(f"  retry after {e!r}", file=sys.stderr, flush=True)
            time.sleep(5 * (attempt + 1))
    raise RuntimeError("unreachable")


def info_params() -> dict:
    return {
        "prop": "imageinfo",
        "iiprop": "size|url|mime|user|extmetadata",
        "iiurlwidth": "320",
        "iiextmetadatafilter": "LicenseShortName|Artist|ImageDescription|Categories",
    }


def collect_search(q: str, limit: int = 50) -> list[dict]:
    data = get({"action": "query", "generator": "search", "gsrnamespace": "6", "gsrsearch": q,
                "gsrlimit": str(limit), **info_params()})
    return (data.get("query") or {}).get("pages") or []


def collect_category(cat: str, limit: int = 200) -> list[dict]:
    data = get({"action": "query", "generator": "categorymembers", "gcmtitle": cat, "gcmtype": "file",
                "gcmlimit": str(limit), **info_params()})
    return (data.get("query") or {}).get("pages") or []


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--thumbs", action="store_true")
    args = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)

    found: dict[str, dict] = {}
    sources = [("search", q) for q in QUERIES] + [("category", c) for c in CATEGORIES]
    for kind, term in sources:
        pages = collect_search(term) if kind == "search" else collect_category(term)
        print(f"{kind:8} {term!r}: {len(pages)} files", flush=True)
        for p in pages:
            ii = (p.get("imageinfo") or [None])[0]
            if not ii or not str(ii.get("mime", "")).startswith("image/"):
                continue
            meta = ii.get("extmetadata") or {}
            rec = found.setdefault(p["title"], {
                "title": p["title"],
                "width": ii.get("width"),
                "height": ii.get("height"),
                "mime": ii.get("mime"),
                "url": ii.get("url"),
                "thumb": ii.get("thumburl"),
                "page": ii.get("descriptionurl"),
                "user": ii.get("user"),
                "licence": (meta.get("LicenseShortName") or {}).get("value"),
                "found_by": [],
            })
            rec["found_by"].append(term)
        time.sleep(4)

    recs = sorted(found.values(), key=lambda r: r["title"])
    big = [r for r in recs if max(r["width"] or 0, r["height"] or 0) >= 1400]
    (OUT / "candidates.json").write_text(json.dumps(recs, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"\ndistinct image files: {len(recs)}; long side >= 1400 px: {len(big)}")

    if args.thumbs:
        tdir = OUT / "thumbs"
        tdir.mkdir(exist_ok=True)
        for i, r in enumerate(big):
            name = f"{i:03d}.jpg"
            r["thumb_file"] = name
            dest = tdir / name
            if dest.exists() or not r.get("thumb"):
                continue
            try:
                req = urllib.request.Request(r["thumb"], headers={"User-Agent": UA})
                with urllib.request.urlopen(req, timeout=60, context=CTX) as resp:
                    dest.write_bytes(resp.read())
            except Exception as e:
                print(f"  thumb failed {r['title']}: {e!r}", file=sys.stderr)
            time.sleep(1.0)
        (OUT / "candidates-big.json").write_text(json.dumps(big, indent=1, ensure_ascii=False), encoding="utf-8")
        print(f"thumbs in {tdir}")


if __name__ == "__main__":
    main()
