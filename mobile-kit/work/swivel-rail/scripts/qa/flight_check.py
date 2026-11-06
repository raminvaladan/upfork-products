"""Checks a detail.mjs record frame by frame (§8.1, V14, V15).

python flight_check.py <prefix>-samples.json

In every frame the piece is drawn exactly once: on its hook, as the flying copy, or as the hero.
Where the copy appears or goes, it sits on the picture it replaces (within 1.5 px), and the sheet
is never see-through. Prints one JSON summary and exits 1 on a failure.
"""
import json
import sys

VIS = 0.5


def seen(x):
    return x is not None and x["o"] > VIS


def far(a, b):
    """Largest difference between two boxes [x, y, w, h], in points."""
    return max(abs(a[k] - b[k]) for k in range(4))


def main(path):
    data = json.load(open(path, encoding="utf8"))
    s = data["samples"]
    fails = []
    counts = {"frames": len(s), "flying": 0, "opening": 0, "closing": 0}
    worst_hand = 0.0
    hands = []
    for k, f in enumerate(s):
        d = f["d"]
        fl = seen(f["flyer"])
        he = seen(f["hero"]) and f["sheet"] is not None and f["sheet"]["r"][1] < 2000
        # The hero is drawn only once its sheet is at least partly on the screen.
        if he and f["sheet"]["r"][1] >= 844:
            he = False
        on_rail = seen(f["front"]) and (d["hide"] < 0 or f["i"] == d["hide"])
        # Under the opaque sheet a piece on the rail cannot be seen: only a part above its top counts.
        if on_rail and f["sheet"] is not None and f["front"]["r"][1] >= f["sheet"]["r"][1]:
            on_rail = False
        if d["flight"] != 0:
            counts["opening" if d["flight"] > 0 else "closing"] += 1
        if fl:
            counts["flying"] += 1
        drawn = int(fl) + int(he and d["flyer"] == 1 and (d["flight"] != 0 or d["hide"] >= 0)) + int(on_rail and d["hide"] >= 0)
        if d["hide"] >= 0 and drawn != 1:
            fails.append({"frame": k, "why": f"piece drawn {drawn} times", "flyer": fl, "hero": he, "rail": on_rail, "d": d})
        if fl and f["flyer"]["o"] < 0.999:
            fails.append({"frame": k, "why": "copy not opaque", "o": f["flyer"]["o"]})
        if f["sheet"] is not None and f["sheet"]["o"] < 0.999:
            fails.append({"frame": k, "why": "sheet faded", "o": f["sheet"]["o"]})
        # Hand-overs: the copy appears over, or goes into, the picture beside it in time.
        if k > 0:
            a, b = s[k - 1], f
            if not seen(a["flyer"]) and seen(b["flyer"]):
                # Appears: over the rail front of the frame before (opening) or the hero (closing).
                src = a["front"] if b["d"]["flight"] > 0 else a["hero"]
                if src:
                    e = far(src["r"], b["flyer"]["r"])
                    hands.append({"frame": k, "kind": "leaves " + ("rail" if b["d"]["flight"] > 0 else "hero"), "px": round(e, 2)})
            if seen(a["flyer"]) and not seen(b["flyer"]):
                dst = b["hero"] if a["d"]["flight"] > 0 else b["front"]
                if dst:
                    e = far(a["flyer"]["r"], dst["r"])
                    hands.append({"frame": k, "kind": "lands on " + ("hero" if a["d"]["flight"] > 0 else "rail"), "px": round(e, 2)})
    for hnd in hands:
        worst_hand = max(worst_hand, hnd["px"])
    # The copy appears over an exact picture in the same frame, so the first copy frame is the
    # picture's place; it lands within the last frame's step, which is small at the end of an ease.
    for hnd in hands:
        if hnd["px"] > 1.5:
            fails.append({"frame": hnd["frame"], "why": f"{hnd['kind']} off by {hnd['px']} pt"})
    print(json.dumps({"ok": not fails, **counts, "handovers": hands, "fails": fails[:12], "failCount": len(fails)}, indent=1))
    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
