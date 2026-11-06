"""Checks the flight to the bag in a detail.mjs record (§9.2, V22): the copy appears exactly over the
picture it leaves from (within 1.5 pt), opaque, and ends inside the bag button that shows the count.

python bag_check.py <prefix>-samples.json
"""
import json
import sys


def centre(r):
    return (r[0] + r[2] / 2, r[1] + r[3] / 2)


def main(path):
    s = json.load(open(path, encoding="utf8"))["samples"]
    seen = lambda x: x is not None and x["o"] > 0.5 and x["r"][0] > -5000
    flights, fails = [], []
    k = 0
    while k < len(s):
        if seen(s[k]["copy"]) and (k == 0 or not seen(s[k - 1]["copy"])):
            a = k
            while k < len(s) and seen(s[k]["copy"]):
                k += 1
            b = k - 1
            first = s[a]["copy"]["r"]
            before = s[a - 1] if a > 0 else s[a]
            # The picture it leaves from: the hero when the detail is up, else the rail front.
            src = before["hero"] if before["d"]["rise"] >= 0.999 and before["hero"] else before["front"]
            off = max(abs(first[i] - src["r"][i]) for i in range(4)) if src else None
            last = s[b]["copy"]["r"]
            bags = [x for x in s[b]["bags"] if x["o"] > 0.5 and x["r"][2] > 0]
            lc = centre(last)
            near = min((((centre(x["r"])[0] - lc[0]) ** 2 + (centre(x["r"])[1] - lc[1]) ** 2) ** 0.5, x["label"]) for x in bags) if bags else (None, None)
            opaque = min(s[j]["copy"]["o"] for j in range(a, b + 1))
            frames = b - a + 1
            f = {"from": a, "frames": frames, "ms": round(s[b]["t"] - s[a]["t"]), "startOffPt": None if off is None else round(off, 2),
                 "endSize": round(max(last[2], last[3]), 1), "endFromButton": None if near[0] is None else round(near[0], 1), "button": near[1], "minOpacity": round(opaque, 3)}
            flights.append(f)
            if off is None or off > 1.5:
                fails.append({"flight": a, "why": f"starts {off} pt off its picture"})
            if near[0] is None or near[0] > 12:
                fails.append({"flight": a, "why": f"ends {near[0]} pt from a bag button"})
            if opaque < 0.999:
                fails.append({"flight": a, "why": "copy not opaque"})
        k += 1
    print(json.dumps({"ok": not fails and bool(flights), "flights": flights, "fails": fails}, indent=1))
    return 0 if not fails else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
