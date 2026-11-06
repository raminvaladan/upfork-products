"""Checks a filmstrip's samples (drive.mjs --film) frame by frame, from the page's own numbers.

- Hooks on the rail: each piece's hook, from its root's on-screen transform (the rail contact point
  is the root's origin turned back by the swing), against the rail's curve at that x. Max error.
- No piece thinner than a third of its front: its reach left plus right over its front's width.
- No tag over another piece: each tag (if at least 5% visible) within its own piece's reach, and
  not under any piece drawn above it (that piece's reach either side of its hook, drop to hem).
- The swing: its largest angle, and that it stops (the frame callback inactive) after the last move.
- Cards: no frame where two cards under the rail are both showing (V8: out, then in).
- Frame times: the 95th percentile of the gaps between animation frames.
Run: python -I film_check.py <prefix>-samples.json
"""
import json
import math
import sys

d = json.load(open(sys.argv[1], encoding="utf8"))
meta, S = d["meta"], d["samples"]
shape, drop = meta["shape"], meta["drop"]


def sag(x):
    half = (shape["right"] - shape["left"]) / 2
    u = (x - shape["centre"]) / half
    return shape["y"] + shape["sag"] * (1 - min(1, u * u))


def parse(tf):
    if not tf or tf == "none":
        return None
    v = [float(x) for x in tf[tf.index("(") + 1:-1].split(",")]
    return v  # a, b, c, d, e, f


hook_err = 0.0
thin = 9.0
tag_hits = []
card_overlap = 0
psi_max = 0.0
moves = []
for k, s in enumerate(S):
    fr = s["frames"]
    for r in s["roots"]:
        m = parse(r["tf"])
        if not m:
            continue
        a, b, _, _, e, f = m
        psi = math.atan2(b, a)
        x = e + drop * math.sin(psi)
        y = f - drop * math.cos(psi)
        # the page's root is inside the rail's box, whose top is the component's top: compare in that box
        hook_err = max(hook_err, abs(y - sag(x)))
    for i, q in enumerate(fr):
        thin = min(thin, (q["e"][0] + q["e"][1]) / q["wf"])
    for t in s["tags"]:
        if t["o"] < 0.05:
            continue
        own = fr[t["i"]]
        # A tag stays within its own piece, so it lies over that piece's garment and no other...
        if t["x"] < own["x"] - own["e"][0] - 1 or t["x"] + t["w"] > own["x"] + own["e"][1] + 1:
            tag_hits.append((k, t["i"], "outside its own piece", round(t["o"], 2)))
        # ...and no piece drawn above it covers any of it.
        for j, q in enumerate(fr):
            if j == t["i"] or q["z"] <= own["z"]:
                continue
            x0, x1 = q["x"] - q["e"][0], q["x"] + q["e"][1]
            y0, y1 = q["y"] + drop, q["y"] + drop + q["hf"]
            ox = min(x1, t["x"] + t["w"]) - max(x0, t["x"])
            oy = min(y1, t["y"] + t["h"]) - max(y0, t["y"])
            if ox > 1 and oy > 1:
                tag_hits.append((k, t["i"], j, round(ox, 1), round(t["o"], 2)))
    both = [c for c in s.get("cards", []) if c["o"] > 0.01]
    if len(both) > 1:
        card_overlap += 1
    psi_max = max(psi_max, max((abs(v) for v in s["swing"]), default=0))
    moves.append(s["p"])

gaps = sorted(S[k]["t"] - S[k - 1]["t"] for k in range(1, len(S)))
p95 = gaps[int(len(gaps) * 0.95)] if gaps else 0
last_change = max((k for k in range(1, len(moves)) if abs(moves[k] - moves[k - 1]) > 1e-4), default=0)
stopped = next((k for k in range(last_change, len(S)) if not S[k]["active"]), None)
print(json.dumps({
    "frames": len(S),
    "hook_error_pt": round(hook_err, 3),
    "thinnest_share_of_front": round(thin, 3),
    "tag_overlaps": len(tag_hits), "tag_overlap_examples": tag_hits[:5],
    "frames_with_two_cards_showing": card_overlap,
    "swing_max_deg": round(psi_max, 2),
    "swing_stops_ms_after_last_move": round(S[stopped]["t"] - S[last_change]["t"]) if stopped is not None else None,
    "frame_gap_p95_ms": round(p95, 1),
}, indent=1))
