"""Filmstrips from motion-sweep.mjs: every still of one move, side by side, each labelled with its time since the move
began.
    python scripts/qa/sweep_sheet.py <sweep-dir> [case ...]
"""
import sys
from collections import defaultdict
from pathlib import Path

import cv2
import numpy as np

folder = Path(sys.argv[1])
cases = set(sys.argv[2:])
moves = defaultdict(list)
for f in sorted(folder.glob("*~*~*.jpg")):
    case, move, t = f.stem.split("~")
    if not cases or case in cases:
        moves[(case, move)].append((int(t), f))
for (case, move), stills in sorted(moves.items()):
    stills.sort()
    # At most 9, spread over the move.
    pick = [stills[round(i)] for i in np.linspace(0, len(stills) - 1, min(9, len(stills)))]
    tiles = []
    for t, f in pick:
        img = cv2.imread(str(f))
        scale = 360 / img.shape[0]
        img = cv2.resize(img, (int(img.shape[1] * scale), 360), interpolation=cv2.INTER_AREA)
        cv2.putText(img, f"+{t}ms", (6, 18), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 255), 1, cv2.LINE_AA)
        tiles.append(img)
    out = folder / f"sheet-{case}-{move}.jpg"
    cv2.imwrite(str(out), np.hstack(tiles), [cv2.IMWRITE_JPEG_QUALITY, 82])
    print(out, len(stills), "stills")
