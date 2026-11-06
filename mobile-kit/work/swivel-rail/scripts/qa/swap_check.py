"""Checks the colour and piece swaps in a detail.mjs record (§9): in every frame the picture is
drawn, and a new picture never shows bare: the old one is laid over it in the same frame its source
changes, and is wiped away only once the new one has decoded.

python swap_check.py <prefix>-samples.json
"""
import json
import sys


def check(s, pic_key, cover_key, where, live):
    fails, swaps = [], 0
    for k in range(1, len(s)):
        a, b = s[k - 1], s[k]
        if not live(b):
            continue
        pa, pb = a[pic_key], b[pic_key]
        if not pb:
            continue
        if pa and pa["src"] != pb["src"] and (where != "rail" or a["railI"] == b["railI"]):
            swaps += 1
            if b[cover_key] is None:
                fails.append({"frame": k, "where": where, "why": "new picture shown bare in the frame its source changed"})
        if b[cover_key] is not None and abs(b[cover_key]) > 0.01 and not pb["ok"]:
            fails.append({"frame": k, "where": where, "why": "wipe moving before the new picture decoded"})
        if b[cover_key] is None and not pb["ok"]:
            fails.append({"frame": k, "where": where, "why": "picture not decoded and nothing over it"})
    return swaps, fails


def main(path):
    s = json.load(open(path, encoding="utf8"))["samples"]
    up = lambda f: f["d"]["rise"] >= 0.999 and f["d"]["flight"] == 0 and f["sheet"] is not None
    rail = lambda f: f["d"]["rise"] <= 0.001 and f["d"]["flight"] == 0
    hs, hf = check(s, "heroPic", "reveal", "hero", up)
    rs, rf = check(s, "railPic", "wipe", "rail", rail)
    fails = hf + rf
    print(json.dumps({"ok": not fails, "heroSwaps": hs, "railSwaps": rs, "fails": fails[:10], "failCount": len(fails)}, indent=1))
    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
