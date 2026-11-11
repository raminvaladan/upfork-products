"""Every garment's swing tag, frame by frame, from a drive.mjs record (polish §1):
- no two tags overlap (each tag's paper as drawn, its turn included);
- no tag lies on the words above or under the rail (heading, hint) or reaches the card;
- no tag is half-transparent (each is either shown or not);
- at the last frame, how many prices show (since Ramin's review only the front's at rest, plus
  a piece the mouse rests on).

python -I tags_check.py <prefix>-samples.json
"""
import json
import sys

d = json.load(open(sys.argv[1], encoding="utf8"))
fixed = d.get("fixed") or {}
texts = fixed.get("texts", [])
card = fixed.get("cardTop")
over = text_hits = card_hits = half = 0
examples = []


def overlap(a, b):
    return max(0, min(a["x"] + a["w"], b["x"] + b["w"]) - max(a["x"], b["x"])) * max(0, min(a["y"] + a["h"], b["y"] + b["h"]) - max(a["y"], b["y"]))


for n, s in enumerate(d["samples"]):
    shown = [t for t in s["tags"] if t["o"] > 0.02 and t["w"] > 3]
    half += sum(1 for t in shown if t["o"] < 0.98)
    shown = [t for t in shown if t["o"] >= 0.98]
    for a in range(len(shown)):
        for b in range(a + 1, len(shown)):
            area = overlap(shown[a], shown[b])
            if area > 0.5:
                over += 1
                if len(examples) < 5:
                    examples.append(f"frame {n}: tags {shown[a]['i']} and {shown[b]['i']}, {area:.1f} pt²")
        for t in texts:
            if overlap(shown[a], t) > 0.5:
                text_hits += 1
                if len(examples) < 5:
                    examples.append(f"frame {n}: tag {shown[a]['i']} on '{t['text']}'")
        if card is not None and shown[a]["y"] + shown[a]["h"] > card + 0.5:
            card_hits += 1
last = [t for t in d["samples"][-1]["tags"] if t["o"] >= 0.98 and t["w"] > 3]
print(json.dumps({
    "frames": len(d["samples"]),
    "tag_on_tag": over,
    "tag_on_words": text_hits,
    "tag_into_card": card_hits,
    "half_transparent": half,
    "prices_at_the_end": len({t["i"] for t in last}),
    "examples": examples,
}, indent=1))
sys.exit(1 if over or text_hits or card_hits or half else 0)
