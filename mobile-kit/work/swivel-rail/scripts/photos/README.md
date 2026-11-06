# Swivel's photo scripts

Working tools, outside the product folder. Python 3.13 with Pillow, NumPy, SciPy and OpenCV (all installed on this laptop). No matting library: the backdrop is one known mid grey, so alpha comes from it directly. Run each with `python -I` from this folder.

| Step | Script | In | Out (all in `work/swivel-rail/review/`, git-ignored) |
|---|---|---|---|
| **Everything** | `build_set.py --dest ../../../../products/swivel-rail/assets/garments`, then `make_data.py` | Ramin's folder, `slots.json`, `catalogue.json` | the steps below in order, the gallery's worn and close-up photos, every slot resolved (real or stand-in), then the demo's data `lib/demo-garments.ts`; stops on the V10 gate |
| Check Ramin's pictures | `check_incoming.py [folder]` | `C:\Ramin\irinlayer\Temp\garments\` | `incoming-report.md` (Remake: only what breaks Swivel; Off the prompt, usable as is; typos; missing), `incoming-sheet.jpg` for the eye |
| Cut out | `pipeline.py <pictures…>` | the pictures | `masters/<name>.png` (RGBA, hook removed, levelled, trimmed), `-shadow.png`, `.json` (hook point 0..1, lengths, average colour, backdrop) |
| Match colour | `match.py [masters]` | masters | a view of a one-colour piece whose colour drifted (ΔE ≥ 6) moved onto its front's; recorded as `colour_matched` |
| Gate V10 | `seethrough.py <masters…>` | masters | deep (partly clear pixels inside) and specks (clear holes that are not a gap) per master; both must be 0. Gaps are listed: look at each |
| Pairs | `pairs.py` | masters | front/side and colourway joins: scale, shoulder at 2×, width ratio (≥ ⅓), colour ΔE, IoU |
| Sizes | `export.py` | masters, `garments.json` | detail@1x, detail@2x, rail@2x WebP (≤ 120 KB at 2×), shadows, `manifest.json` |
| P0 sheets | `photos_sheet.py [export]` | the export | `photos-sheet-light.png`, `-dark.png` (the P0 gate) |
| Look | `review_sheet.py` | masters | `masters-sheet.png`: each master on the light and dark surfaces, 100% crops of the hook cut and an edge |
| Test | `standins.py` | — | `standins/*.jpg`: synthetic hard cases, including planted faults (sG, sBx) the checks must catch |
| Survey | `commons-survey.py`, `contact-sheet.py` | Commons | P0's count |

`garments.json` holds each garment's real length (cm, hanger top to hem), because every picture fills 85% of its height and carries no size of its own (LESSONS 11). At P1 the export's destination becomes `products/swivel-rail/assets/garments/` and it writes `demos/data/garments.ts`.

Colour between views is `pipeline.colour_de`: the median colour for a one-colour piece, matched palettes for a piece of several colours (LESSONS 16). Masters of Ramin's pictures go to `review/real/masters/` (`pipeline.py --out`), apart from the stand-ins.
