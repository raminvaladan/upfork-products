# Swivel's photo scripts

Working tools, outside the product folder. Python 3.13 with Pillow, NumPy, SciPy and OpenCV (all installed on this laptop). No matting library: the backdrop is one known mid grey, so alpha comes from it directly. Run each with `python -I` from this folder.

| Step | Script | In | Out (all in `work/swivel-rail/review/`, git-ignored) |
|---|---|---|---|
| Check Ramin's pictures | `check_incoming.py [folder]` | `C:\Ramin\irinlayer\Temp\garments\` | `incoming-report.md` (misses by file name, notes, typos, missing), `incoming-sheet.jpg` for the eye |
| Cut out | `pipeline.py <pictures…>` | the pictures | `masters/<name>.png` (RGBA, hook removed, levelled, trimmed), `-shadow.png`, `.json` (hook point 0..1, lengths, average colour, backdrop) |
| Gate V10 | `seethrough.py <masters…>` | masters | deep see-through count per master; must be 0 |
| Pairs | `pairs.py` | masters | front/side and colourway joins: scale, shoulder at 2×, width ratio (≥ ⅓), colour ΔE, IoU |
| Sizes | `export.py` | masters, `garments.json` | detail@1x, detail@2x, rail@2x WebP (≤ 120 KB at 2×), shadows, `manifest.json` |
| Look | `review_sheet.py` | masters | `masters-sheet.png`: each master on the light and dark surfaces, 100% crops of the hook cut and an edge |
| Test | `standins.py` | — | `standins/*.jpg`: synthetic hard cases, including planted faults (sG, sBx) the checks must catch |
| Survey | `commons-survey.py`, `contact-sheet.py` | Commons | P0's count |

`garments.json` holds each garment's real length (cm, hanger top to hem), because every picture fills 85% of its height and carries no size of its own (LESSONS 11). At P1 the export's destination becomes `products/swivel-rail/assets/garments/` and it writes `demos/data/garments.ts`.
