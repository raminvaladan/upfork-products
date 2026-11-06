# Progress: Swivel

Working notes for `mobile-kit/products/swivel-rail/`. They live outside the product folder because everything in it ships.

## P0: photographs (started 2026-11-06)

**Lessons read first:** `preflight` with the task sentence (10 lessons: L-ENTT, L-X0AC, L-YPAV, L-N221, L-78XY, L-H8MN, L-KW6J, L-NK3G, L-PAFH, L-G4HZ); `get_lesson` L-1D5M, L-46AG, L-1ZTV, L-9VVE, L-7GKR. Floodlit's P0 note in the shared notes folder. The product's `package.json` does not exist yet, so the second `preflight` comes at P1.

**Read:** the prompt whole; the kit README whole; Drape's prompt §0–§6; reference sheets 01 and 08.

### Sources from this laptop (2026-11-06, about 14:30, `loc=IR`, no VPN)

| Source | Answer |
|---|---|
| Pexels, Unsplash, Pixabay, Burst, StockSnap, their CDNs and APIs | 000 after about 2.2 s |
| Freepik, publicdomainpictures.net, Openverse API | 000 after 12 s |
| openverse.org, rawpixel | 403 |
| commons.wikimedia.org, upload.wikimedia.org | 200 |

### The count

**Usable garments with a matched front and side view on a hanger, at 1200 px or more: 0 found.**

- **Wikimedia Commons (measured):** 19 searches (`scripts/photos/commons-survey.py`), 432 unique photographs, all seen as contact sheets (`review/v1–v3.jpg`, git-ignored). About 60 show a garment at all. 4 show a single garment on a hanger on a plain background, front only: a blank shirt (CC BY-SA 4.0), a T-shirt template (CC BY 2.0), a samue on a wall (CC0), a waistcoat (CC BY-SA 3.0). None has a side view. The only matched series are museum records on stands (an army coat, front/side/back, with insignia; a gown), which do not hang like a garment on a hanger (LESSONS 7). Share-alike licences would also sit awkwardly in an MIT package.
- **Pexels, Unsplash, Pixabay, Burst (not measured):** blocked here without the VPN. Web search, which runs outside, found plain-background "jacket on a wooden hanger" photos mostly on paid sites (Adobe Stock, Pixel-shot), front only, and no free matched side views. That is a hint, not a count; a real count needs the VPN.
- **Drape's own survey** (`drape-rail/docs/LESSONS.md`) hit the same blocks: its web fetch leaves from this machine and is refused too.

**Choices for Ramin:** (1) turn the VPN on so the stock sites can be counted, expecting the front-only fallback for most pieces; or (2) images he generates himself, as for Floodlit, from one shared set with Drape (`IMAGE-PLAN.md`).

### Names

- **Ferne** (the store): a real women's clothing boutique has it, Ferne Boutique in Ann Arbor (ferneboutique.com). Per §5 it must change.
- **Swivel** (the product): FaceCake's "Swivel" was a virtual fitting-room app for clothing shops (2011), and "Swivel Selfie" a mobile shopping app (CES 2016); a "Swivel Girl" clothing trademark exists. A fashion-shopping product with the same name.
- Searched and found no exact match (near names in brackets): store Ostrel (Ostrya), Arnsel (ARNE), Tovel (TOVE), Wendle (Wendell); product Turnrail, Hookturn.

### Drape

`drape-rail/` appeared during P0 with a shared shot list, `drape-rail/docs/SHOT-LIST.md` (14 garments, 85 pictures, side views counted for Swivel). It has no `PROGRESS.md` or image-prompt file yet. Swivel takes 12 of its 14 garments; its only own pictures are 15 side views (`IMAGE-PLAN.md`). Two notes for the merged job: a mid-grey backdrop instead of pale grey, for the five light pieces, and the side-view angle.

### Decisions put to Ramin at the P0 stop

1. Real photographs (VPN on, count the stock sites, mostly front-only) or images he generates.
2. The side view: true profile (90°) or near profile (about 65–70°, recommended); three garments in both for P1's strips.
3. The store's name: Ferne is taken; Ostrel or Arnsel, or his own.
4. The product's name: Swivel was a fashion-shopping app (FaceCake); keep it, or Turnrail, Hookturn, or his own.

### Lessons so far

7 entries in `LESSONS.md` (5 tools, 2 design).

### Files changed outside the product

None yet. (At P1 the kit's `tsconfig.json` will need `work` excluded, once TypeScript or scripts land there.)

### search_lessons

Run after the two surprises, not at the moment they happened, which missed the brief's order (my mistake). "certificate verify failed: certificate has expired (_ssl.c:1018)": total 0. "You are making too many requests to the API Wikimedia Commons": total 0, three partial hits, none the same problem. "garment on hanger front and side view photographs turn": L-1ZTV only, already read.

## P0 decision (2026-11-06, relayed by the supervisor)

Ramin makes the pictures himself with AI, as trendy youth clothes: one prompt file for Swivel and Drape, `prompt/component/clothing-image-prompts.txt` (97 pictures, written by the supervisor), saved to `C:\Ramin\irinlayer\Temp\garments\`. Near-profile sides (65–70°, front to the left) for all 14, plus side90 for g05, g09, g13 so he can choose the angle at P1. Mid grey #8C8C8C. Still open with him: the store's name and the product's.

## While waiting for the pictures: the pipeline on stand-ins

No P1 and no component code, as the supervisor said. Scripts in `scripts/photos/` (README there).

- **Stand-ins:** 15 synthetic pictures (`standins.py`), including the hard cases and planted faults.
- **Cut-out:** all 15 keyed, the hook found in all 15, levelled to 0.01–0.04° residual.
- **V10 gate:** 0 deep see-through pixels in all 15 masters (`seethrough.py`).
- **Pairs:** good pairs pass (shoulder ≤ 0.6 px at 2×, widths 0.49–0.80 of the front, ΔE ≤ 1.3, true colourway IoU 0.998); the planted bad pair (10.1 px, ΔE 10.2) and the drifted colourway (IoU 0.916) fail, as they must.
- **Sizes:** detail@2x 8–35 KB, rail@2x 6–21 KB (synthetic; real photos will be heavier, budget 120 KB).
- **Incoming check:** on a test folder with planted faults it reported each by file name: cut off, wrong shape, low resolution, colour changed between views, a typo, strong vignettes; mild ones as notes.
- **Not solved, on purpose:** where a gap between a sleeve and the body closes to under a pixel, a hair-thin seam stays; both attempts to un-mix it made fabric see-through (LESSONS 9). To be looked at on the real pictures.
- **Not available:** PyMatting (not installed; `files.pythonhosted.org` timed out), so no closed-form matting; the known-backdrop estimate replaces it.

**Lessons: 14 entries in `LESSONS.md`** (7 design, 5 tools, 2 my-mistake).

**Folder:** `C:\Ramin\irinlayer\Temp\garments\` exists and was empty at the time of this entry.

## Ramin's first pictures (33 of 97, settled 2026-11-06 16:34)

Present: g01–g04 and g01b (front, back, side, worn, close each) and Drape's a01–a04 (top, close). Missing: g05–g14, g05b, a05–a07 (64).

- **Cut-out on all 15 hanging views** (`review/real/masters/`): hook found in each; levelled (fronts −0.14 to 0°, backs −0.11 to 0.62°, sides 0.75 to 1.84°); 0 deep see-through pixels and 0 specks after the hole fix (LESSONS 15); garments 776–1017 px long.
- **Pairs** (`pairs.py`): sides are 0.38–0.52 of the front's width at real scale (V9 needs ⅓). Colour ΔE (LESSONS 16): g01-side 2.4, g01b-side 0.9, g02-side 2.9, g03-side 4.6, g04-side 7.1 (fails). The shoulder measure flags g01 (2.5 px at 2×) and g02 (6.6 px); a half-way blend at detail@2x shows the collars and cuffs joined, and the varsity's side hem rib a few points above the front's. Left for P1's turn strips to judge, not a remake. Colourway g01/g01b IoU 0.956 (the blue hem is about 3% lower); the same.
- **Remake, sent to Ramin by file name** (`review/remake-sheet.jpg`): g01-back (lemon, not butter), g01b-back (deeper blue), g04-back (lighter wash and a longer cut without the waistband), g04-side (lighter than the front).
- **Usable as is:** the lighter, vignetted backdrops; 784×1168 sizes (enough for detail@2x; Drape's 1600 is Drape's call); portrait close-ups (a centred 784 px square); g01b-worn's chin at the top edge, to be cropped.
- **By eye:** every side faces left; no logo, letter, label or face.
- **For P1:** the sides are levelled by 0.75–1.84° by the centre of mass, where the AI drew them upright. Whether that reads as a lean in the turn is for the turn strips; the alternative is not to level sides.
- **Scripts changed:** `pipeline.py` (hole rule, `palette`, `colour_de`), `seethrough.py` (`specks`, proven on planted faults), `pairs.py` and `check_incoming.py` (colour by `colour_de`; Remake against Usable; size floors from the phone's sizes).

**Lessons: 17 entries in `LESSONS.md`** (9 design, 5 tools, 3 my-mistake).

## P0 closed by Ramin's decision (2026-11-06, relayed by the supervisor)

Ramin, verbatim: «ببین عکسها زیاد بود به محدودیت خوردم C:\Ramin\irinlayer\Temp\garments تعدادی که تونستم تولید کنم رو گذاشتم تو این مسیر جایگاه ها رو نگه داری عکسها رو تکراری بزار خودت یه جور میدیریتش کن». He hit his image tool's limit; keep every slot, repeat the pictures he made.

- **Slot plan** (the supervisor's, the same in Drape): all 14 rail slots stay. Real: g01 (with colourway g01b), g02, g03, g04. Stand-ins show a look and take all their catalogue data except the id from its source, marked `standIn`: g05 B, g06 C, g07 D, g08 A, g09 E, g10 C, g11 B, g12 D, g13 E, g14 A (A = g01 yellow first, B = g01 blue first, C = g02, D = g03, E = g04). No two identical looks are neighbours, the puffer colours never touch, the nearest repeat is 4 places away. Slot g05 carries g01's two colourways, blue first, so g05b has no stand-in of its own. Swivel has no accessories. Written in `scripts/photos/slots.json`.
- **One command**, from `mobile-kit/work/swivel-rail/scripts/photos/`: `python -I build_set.py`. It resolves every slot from the folder each run: a slot whose `gNN-front` picture is present is real, so Ramin's next batch switches its slots with no code change (tested by adding g05/g05b/g09 fronts to the file list: those became real, g13 stayed a stand-in). It stops on the V10 gate and on a slot with nothing to show.
- **Colour drift fixed in the masters, not remade** (LESSONS 18): g01-back, g01b-back, g04-side, each ΔE ≤ 0.3 after. **On hold:** g04-back (another cut); g04 shows Front, Side, Worn, Up close.
- **Crops:** g01b-worn loses its top 3% (the chin); close-ups are cut to a centred square. Nothing is enlarged.
- **Sheets (the P0 gate's deliverable):** `review/photos-sheet-light.png` and `-dark.png`: every real set's side at rail size, front at detail size, front + side pair, back, worn and close-up.
- **Sides as made:** no side90 was made, so the angle question is settled by what exists. g04-side is turned less than the rest: both chest pockets show, so about 45°, where g01, g01b and g02 show only their front edge (about 70° or more) and g03 one pocket (about 60°). It is 0.52 of its front's width, the others 0.38–0.46.
- **Known gap in the demo data, not in the component (V3):** a range of fourteen reads as five looks until Ramin's next batch; the variety check in acceptance waits for real pictures.
- **Resolution:** under the 1200 px bar of L-1D5M (784×1168, some 832×1248). Enough for 2× files; the 3× question is measured at P1 (LESSONS 17, correction).
- **Detail scale is a placeholder:** `garments.json` uses 3 px/cm at 1×. §4 sets the sizes from the largest size the front is drawn at in the detail, so P1 sets it from the detail layout and reruns `build_set.py`.

**Lessons: 18 entries in `LESSONS.md`** (10 design, 5 tools, 3 my-mistake).
