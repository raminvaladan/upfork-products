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

## P1: still pictures and the turn (started 2026-11-06)

- **preflight** (task + the kit's packages): L-C32K, L-ACFA, L-9DC7, L-S7AS (Gesture Handler on the web: P2), L-X0AC (memo and order), L-RK0B (worklet helpers order), L-ENTT (wrap SVG in a View on the web), L-F6P1, L-TJ1S, L-QWVT (haptics on the web).
- **§16 lessons read for P1:** L-372K (text above cut-outs: test against their alpha), L-G4HZ, L-KBV5, L-9506 (image failure and decode before showing), L-78XY (clamp easing on the web).
- **Kit's packages were missing on this laptop** (`node_modules` absent): `npm ci` from the lockfile, 563 packages in 9 min.
- **Kit files changed, and why:** `package.json` and `package-lock.json` (one line each: `expo-font`, so a demo can load its display serif; LESSONS 19); `tsconfig.json` (`work` excluded) and `metro.config.js` (`work/` blocked), as the prompt asks, so TypeScript and Metro ignore working notes.
- **Names** (an invented word plus what the piece is; each word searched twice for fashion use, 2026-11-06; seven first picks replaced after near or exact collisions): g01 Vesk puffer jacket (Butter, Ice blue), g02 Torlin varsity jacket, g03 Mirev leather jacket, g04 Pelnar denim jacket, g05 Idrel hoodie, g06 Bexal half-zip fleece, g07 Sarvo shell jacket, g08 Jorva knit polo, g09 Ommer striped shirt, g10 Kelmo mohair cardigan, g11 Aveli satin slip dress, g12 Talve bomber jacket, g13 Rasko baggy jeans, g14 Ilvan parachute cargos. Rejected on search: Cavro, Nuvik, Zeltra, Hovan (a UK clothing filing, exact), Yarel (a ba&sh product), Dosk, Marnix, Ondra (a work trouser line), Eskel. Not dictionary-checked: Talve (Estonian for "winter's"), Jorva (perhaps a Finnish place). In `scripts/photos/catalogue.json`.
- **Sizes set from the layout** (`export.py`): detail 340 × 400 pt hero box (680 × 800 px at 2×), every view of a colourway at one length, never enlarged; rail 2.6 pt per cm at 2×. Files named for Metro's densities (`g01-front.webp`, `@2x`, `-rail@2x`).

### P1 built (2026-11-06)

**The product folder** `products/swivel-rail/` (from `slide-to-confirm`):
- `components/swivel/`: `types.ts` (§14, plus `length` and `rail` on photos, and `turn`); `geometry.ts` (the rail as worklets: one function of the rail's position places every piece); `piece.tsx` (one garment at any angle); `rail.tsx` (the rail, brackets, the light pool with a tiled grain); `rail-view.tsx`; `buying-card.tsx`; `controls.tsx` (size chips, pill, bag button, close, heart); `sheets.tsx` (one sheet container; detail, size guide, bag); `swivel.tsx`; `theme.ts`.
- `demos/store.tsx` (the store, opening on piece 4 so both ends bunch) and `demos/turn-strips.tsx` (the turn, frame by frame; a review demo, not for the listing's Demos row).
- `demos/data/garments.ts`, generated by `make_data.py`; `assets/garments/` (76 pictures, 2.6 MB), `assets/fonts/` (Instrument Serif, OFL), `assets/noise.png`; `PHOTOS.md`.
- No motion yet: moves are instant. P2 adds the springs, the drag, the flick and the swing on the same shared values.

**Decided at P1, with why:**
- **How the turn is drawn:** a perspective turn of the front with a drawn edge, then a wipe to the side photo near side-on. The prompt's box composite of both photos drew two jackets side by side between 35° and 55° (LESSONS 20); the composite is kept as `draw: 1` for comparison (`strip-T-box`).
- **The front piece's tag is hidden:** the card right below shows the same price, and a tag at the shoulder of the piece in front covers the garment where the eye lands. Only the two neighbours show tags, on the outer side of their hooks.
- **The display serif:** Instrument Serif, from three tried on the surface (Newsreader too wide for long names in a narrow card; Fraunces at its default weight too heavy). Drape uses the same face: put to Ramin.
- **The rail's scale:** real lengths, at most 3 pt per cm on a phone (so three pieces have room and both ends can bunch), more on wide rails from the detail pictures.
- **The accent in dark:** the deep rust is 2.7:1 on the dark surface, under the 3:1 a control needs, so dark lifts it 32% towards white (5.7:1, with dark text on it).

**Measured:**
- Image sharpness at the size drawn (`review/p1/softness-3x.png`: the same 60 pt patch at 2× and 3×): the detail hero is drawn at 341 pt tall on a 390 × 844 phone. At 2× the file is larger than needed (drawn at 0.85 of it). At 3× it is enlarged 1.27–1.31×, and no file can fix that without enlarging: the masters themselves are 829–895 px tall against 1023 needed. On the rail, the 2× files would be enlarged 1.49× on a 3× phone; rail files at 3× are now made from the masters, with nothing enlarged.
- V18 data check (`scripts/qa/check_data.py`): every piece's sizes in order, each size chart matching its chips.

**The P1 pictures** (`review/p1/`, git-ignored; sent to Ramin):
- **Stills:** 80 PNGs in `stills/`: 5 states (the rail at rest with both ends bunching, the detail, the size guide, the bag with two lines, the empty bag) × 4 sizes (390 × 844, 320 × 568, 844 × 390 landscape, 820 × 1180 tablet) × light and dark × 2× and 3×, driven through the real controls in installed Chrome (`scripts/qa/stills.mjs`); no page errors, no broken image. Overview sheets `sheet-<size>.png`.
- **Turn strips, 24 frames at 2×:** `strip-A@2x.png` and `strip-A-front@2x.png` (model A, with photos and front-only), `strip-B@2x.png` and `strip-B-front@2x.png` (model B: the turn back as the move begins, the travel side-on, the turn as it settles). Single pieces at 24 angles: `strip-T.png`, `strip-T-front.png`, and `strip-T-box.png` (the box composite, for comparison).
- `siblings.png` (beside Drape's P1), `softness-3x.png` (the 3× numbers above), `hint-check.png`.
- **Checks:** `npm run check -- swivel-rail`: no rule problems, no type errors, web export 444 KB of JavaScript gzipped (budget 600 KB), "ready to pack". `scripts/qa/check_data.py` passes. The surface has no seam under the rail (LESSONS 22).

**Not done at P1, on purpose:** all motion (drag, flick, snap, swing, springs, flights; moves are instant), gestures beyond the controls' presses, the gallery's zoom, failure and loading states, reduced motion, screen readers beyond labels and roles, RTL, large text, section mode, the second and third demos, the listing. These are P2 to P7.

**Open with Ramin at the P1 stop:** the look; turn model A or B; the store name (Ostrel, as shown, or Arnsel); the product name (Swivel, Turnrail or Hookturn); the display serif, which Drape uses too; the 3× softness in the detail; the next batch of pictures.

**Data path:** the demo's data is `lib/demo-garments.ts` (the kit's convention; LESSONS 23). The one command is now two: `python -I build_set.py --dest ../../../../products/swivel-rail/assets/garments`, then `python -I make_data.py`.

**Lessons: 23 entries in `LESSONS.md`** (12 design, 7 tools, 4 my-mistake).

## P1 approved by Ramin (2026-11-06, relayed by the supervisor)

Ramin, verbatim: «آره، ادامه بده». Settled as recommended:
- **The look** as in the P1 stills.
- **Turn model A** (the turn at the middle), drawn the new way (perspective front with its own edge, handing over to the side photo near profile). Model B stays only in the strip demo; the `turn` prop is gone from the API.
- **Names:**
  - The product is **Turnrail** and the store is **Ostrel**.
  - The garment names are approved.
  - The font stays Instrument Serif.
- **Resolution:** Ramin enlarges the five fronts (g01, g01b, g02, g03, g04) 2× himself and replaces them under the same names. One run of the photo command picks them up; sizes still follow the layout and never exceed the source.
- **Next batch:** front and side of g05–g14 first, then a new g04-back.
- **Two faults to fix in P2, proved on filmstrips:**
  - the edge behind a turning piece reads as a flat slab; it must take the garment's own colour and shading;
  - tags fade over neighbouring garments; a tag may fade but never over another piece.

**The rename to Turnrail (what a buyer sees):**
- The component folder is `components/turnrail/`, its file `turnrail.tsx`, and the default export `Turnrail`.
- Types are `TurnrailProps`, `TurnrailColours` and `TurnrailLabels`.
- In `package.json`, `name` is `turnrail` and `upfork.title` is `Turnrail`.
- The README, PHOTOS and the code comments are renamed too.
- The internal model names are `middle` and `settle`.
- **Not renamed, as the supervisor said:** the product folder `products/swivel-rail/`, `work/swivel-rail/` and the dev server port.
- **What the folder name still decides:** only the ZIP's file name and its wrapper folder (`npm run pack` writes `dist/swivel-rail.zip` with `swivel-rail/` inside).
  - UpFork's import (`frontend/src/lib/mobile-import.ts`) takes the title from LISTING.md, then `package.json`'s `upfork.title`, and the URL name from LISTING.md, and strips the wrapper folder.
  - So a buyer never sees `swivel-rail`; Ramin does, as the ZIP's name, when he uploads it.
  - No kit script reads the product's `package.json` name.

**The ZIP keeps the old slug on purpose:** `dist/swivel-rail.zip`, with `swivel-rail/` inside, as the supervisor decided on 2026-11-06 after reading UpFork's import. The title and URL name come from LISTING.md and the wrapper is stripped, so no buyer sees it. Do not "fix" it by renaming the folder.

## P2: the rail moving (2026-11-06, resumed after the app restarted at about 21:40)

- **preflight** (task + the product's packages): L-S7AS, L-9DC7, L-ACFA (the web pan), L-X0AC, L-RK0B, L-ENTT, L-F6P1, L-QWVT, L-N221, L-YPAV. Read whole: L-JWFC (judge motion only on a production build).
- **Built (`turnrail.tsx`, `motion.ts`, `geometry.ts`):**
  - one pan, which drags 1:1 from the first pixel (from `absoluteX`, at the rail's present step width);
  - a flick measured from the drag's own samples, with a release 80 ms after the last move counted as still;
  - one critically damped spring for every snap (about 650 ms a step), which chains steps and is caught by a new drag where it is;
  - a tap on a side-on piece brings it to the front, a tap on the front piece opens it, and the chevrons step;
  - a rubber band past either end, which the far bunch takes up;
  - each piece a damped pendulum about where its hook meets the rail, pushed by the rail's acceleration a little later the further out it hangs, and damped more in a bunch. The frame callback stops itself when still;
  - the card under the rail changes as a move passes the middle: the old card out in 120 ms, then the new one in over 180 ms, from cards already mounted, so a move needs no render;
  - a light haptic tick on settling and a success tap on adding, on phones only;
  - pan offsets of 10 pt horizontal to start, 10 pt vertical to fail, so a host's vertical scroll passes through;
  - the hint goes when a drag starts.
- **The supervisor's two faults, fixed and proved (LESSONS 24):**
  - **The edge** is the front picture itself, darkened: `review/p2/edge-check.png`, the varsity, leather and puffer at six angles each, light and dark.
  - **Tags** hang over their own piece and wait for the rail to settle: 0 frames with a tag outside its piece or under another, in every film below.
- **A fault found on the way (LESSONS 25):** pieces slid but did not turn during a move, because a helper hid the frames from the styles. Fixed and proved on the DOM.
- **Filmstrips, production build** (`review/serve`, the kit check's export served by directory), driven with the browser's own mouse (`scripts/qa/drive.mjs`), checked frame by frame (`film_check.py`), redrawn from the record (`film_render.mjs`) as `review/p2/film-<move>.png`:

| Move | Frames | Hook off the rail | Thinnest piece | Tag over a piece | Two cards showing | Swing max | Still after last move |
|---|---|---|---|---|---|---|---|
| slow turn by hand | 416 | 0.001 pt | 0.401 of its front | 0 | 0 | 0.75° | 982 ms |
| flick across two | 214 | 0.001 pt | 0.364 | 0 | 0 | 2.05° | 1092 ms |
| three chevron steps, chained | 185 | 0.001 pt | 0.401 | 0 | 0 | 2.70° | 1145 ms |
| a drag catching a flick | 287 | 0.001 pt | 0.364 | 0 | 0 | 1.95° | 958 ms |
| rubber band past the first piece | 382 | 0.001 pt | 0.357 | 0 | 0 | 2.94° | 821 ms |
| slow turn, dark | 517 | 0.001 pt | 0.401 | 0 | 0 | 1.02° | 601 ms |

- **Frame gaps** were 18–39 ms (95th percentile) while the sampler read about 60 elements' styles every frame. That is the test's own load, not a measure of the product; P6 measures frame time without it.
- **Not done in P2, on purpose:**
  - **Filters (optional).** Today all 14 slots show outerwear, because a stand-in takes its source's category, so the chips would offer only "All" and "Outerwear". They come back with Ramin's next batch, which brings knitwear, shirts, a dress and trousers.
  - **Mounting only the pieces on screen** (plus two each side, and at most about eight in a bunch): the 40-piece state is measured at P5 and P6.
- **Checks:** `npm run check -- swivel-rail`: no problems, no type errors, 451 KB gzipped, ready to pack.

**Lessons: 25 entries in `LESSONS.md`** (13 design, 7 tools, 5 my-mistake).

## P3: up close (2026-11-06, finished about 23:30)

- **preflight** (task: the shared flight into a sheet, the gallery with zoom, swipe down, back and Esc, size chips; with the product's packages): L-9DC7, L-ACFA, L-S7AS, L-C32K (the web pan, mouse-driven tests), L-QKV5, L-X0AC, L-N221, L-RK0B, L-ENTT, L-F6P1. `search_lessons` for a shared element into a sheet: none fits; near: L-YPAV, L-78XY (clamp an easing's input; the flight clamps before its curve). **Run late:** the build had started before this preflight, which is noted here as it happened. L-RK0B was met again (LESSONS 30), and L-F6P1 (Space on a web Pressable) is carried to P5's keyboard pass.
- **Built:**
  - **The shared flight** (`turnrail.tsx`). A tap on the piece in front, "See the piece" or a swipe up on the buying card opens it.
    - The sheet mounts down, and rises once its hero has decoded (the gallery's `onLoad`, or after 350 ms).
    - A copy takes the piece's exact place, swing angle and the rail's step back, in the same frame the garment leaves its hook (the hook stays). It flies on a short arc to the hero, opaque all the way, drawn from the rail picture with the detail picture over it.
    - The rail screen steps back to 0.94 and the dim layer darkens it. Beside a side panel (tablet, landscape) the rail stays as it is.
    - Closing ("Back to the rail", a swipe down on the hero that the sheet follows, Esc on the web, Android's back) flies the copy from wherever the hero is drawn (scrolled, shrunk, pulled down) back to the piece's hook, as the rail now stands.
    - With another view or a zoom in the gallery, the piece is back on its hook at once, under the sheet. Under reduced motion there is no flight: the sheet steps and only the dim fades.
  - **The sheet:** content-sized sheets for the size guide and the bag, rising on their own progress (320 ms in, 260 ms out). The guide opens over the detail. Esc and back close the top sheet first. A sheet that is closing, or down and waiting to unmount, takes no touches.
  - **The gallery** (`gallery.tsx`): Front, Side, Back, Worn and Up close pages placed by transforms from one position.
    - The tabs under it name the view and mark the current one.
    - Hanging views hang from a drawn rod.
    - Double-tap or double-click zooms 2.5× about that point and back; pinch zooms about its focus; a zoomed picture is dragged to look around.
    - Arrow keys page on the web.
    - The hero shrinks a little as the sheet scrolls; the pill stays fixed above the bottom inset.
  - **The counter** inside the detail moves to the next or previous piece at once, and the rail moves behind the sheet to match, so a close lands on that piece. The change is a reveal of the new piece under the old (LESSONS 32).
  - **Swatches:** a colourway is a reveal between opaque pictures, on the hero and on the rail (LESSONS 32).
  - **Size chips:** one chosen mark that slides from chip to chip, its label light only where it covers (LESSONS 29). "2 left" stays under a low size, and a sold-out size is struck through. A press of "Choose a size" lights the chips, scrolls them into view in the detail, and gives a warning haptic on phones.
  - **The size guide:** cm or in, with the chosen size highlighted.
  - **The pill:** while `onAddToBag` runs, an arc goes round inside it, at the same size and colour; then "✓ In your bag", then "Add another". The store demo stands in for a store's request with a 600 ms promise (`demos/store.tsx`).
  - **Save:** the heart toggles.
- **Faults found and fixed on the way:**
  - **Chevron presses went to a hidden card** mid-move, so two presses moved one piece (LESSONS 28). Each card now takes touches as soon as it is shown, and the chevrons step from where the rail is heading.
  - **The chip mark never left the first chip,** and labels turned light ahead of it (LESSONS 29).
  - **React rebuilt the whole rail** on every detail state change, 150–240 ms in the frame a close began (LESSONS 31). Fixed with memoisation.
  - **Chrome drew the scaled rail again every frame** of the step back, p95 33–69 ms (LESSONS 27). Fixed with `willChange: 'transform'` on the web.
  - **Hand-overs were a frame late, or short of the hero** (LESSONS 26).
- **Proofs, production build** (`review/serve`), driven with the browser's own mouse and keys (`scripts/qa/detail.mjs`), checked every animation frame (`flight_check.py`, `swap_check.py`):

| Run | Frames | Hand-overs | Worst hand-over | Piece drawn twice or not at all | Sheet faded |
|---|---|---|---|---|---|
| open and close ×3 (Back, swipe down, Esc), light | 460 | 12 | 0.02 pt | 0 | 0 |
| the same, dark | 457 | 12 | 0.02 pt | 0 | 0 |
| colourway on the rail, open, colourway, next and previous piece, close | 545 | 4 | 0.03 pt | 0 | 0 |
| tablet 820 × 1180, side panel, Back and Esc | 323 | 8 | 0.02 pt | 0 | 0 |
| phone landscape 844 × 390, side panel, Back and Esc | 331 | 8 | 0.02 pt | 0 | 0 |

  - **Swaps:** 5 on the hero and 1 on the rail. In none was a new picture bare in the frame its source changed, nor a wipe moving before its new picture decoded, nor an undecoded picture with nothing over it.
  - **Frame time during the flights** (`detail.mjs --light`, four opens and four closes): p95 17.7 ms and worst 30.3 ms in light; p95 17.0 ms and worst 18.7 ms in dark; median 16.6 ms in both. Before LESSONS 27 the p95 was 33–69 ms.
  - **Rail flicks** run at p95 25–26 ms, worst 56–105 ms, the same with or without the layer hint. That predates P3 and is P6's to bring under 17.5 ms.
  - **Strips:** `review/p3/flight-<n>.png` and `flight-dark-<n>.png`, 24 frames per flight, redrawn from the record through the hook (`flight_render.mjs`). Other stills: `review/p3/swap-stills.png` (rail colourway, detail colourway, next piece, guide in cm and in), `fn-stills.png` (swipe up, nudge, added, zoom, side view, back), `chip-slide.png`, `add-pill.png`, `side-panels.png`.
- **Not done in P3, and why:**
  - **Android's back button** is wired (`BackHandler`) but not pressed: there is no device or emulator here. Esc, the same path, is proved on the web.
  - **Pinch** is written but not driven: a mouse cannot pinch. Double-click zoom is proved.
  - **Reduced motion, large text, right-to-left and screen readers** for the detail are P5's, with every other screen.
  - **The "Details" row** is not collapsed: no piece's text is long enough for it yet.
- **Files changed outside the product:** none.
- **Checks:** `npm run check -- swivel-rail`: no problems, no type errors, 465 KB gzipped, ready to pack.

**Lessons: 33 entries in `LESSONS.md`** (15 design, 8 tools, 9 my-mistake, 1 not-in-docs).

## P4: the bag (2026-11-07, from about 00:00)

- **preflight:** the same packages as P3, and the same lessons apply (L-78XY clamped easings, L-RK0B helpers first, L-S7AS the pull measured from `absoluteY`, L-N221 state kept per piece). `search_lessons` for an add-to-cart flight or an undo toast: none fits.
- **At P3's end, `Temp\garments`:** unchanged, 35 entries, the five fronts still 784 × 1168. Ramin's enlarged fronts have not arrived, so there is nothing to rebuild yet.
- **Built:**
  - **The flight to the bag** (LESSONS 35):
    - a copy from exactly over the picture on screen (the hero page in view, or the piece in front);
    - 640 ms on a short arc into the bag button that is showing, shrinking and turning, opaque;
    - the button bumps once (1.12×) and its count rolls;
    - the bag never opens by itself.
  - **Bag buttons register** where they are, so the flight lands in the detail's head while the detail is up, in the top bar otherwise, or in a host's own `<BagButton>` with `chrome="none"`.
  - **"View bag"** appears inside the pill's right end for 4 s after an add. The label slides over by half its width, so nothing around the pill moves.
  - **The bag sheet** (LESSONS 36):
    - lines with a cut-out, colour and size;
    - a stepper that stops at that size's stock;
    - Remove with a five-second Undo row of the line's own height, which then folds;
    - the subtotal in tabular figures, the taxes line, "Checkout" calling `onCheckout`, and the demo line;
    - sale lines with the old price struck through;
    - the empty bag with "Back to the rail";
    - closed by a pull on its handle or head, a tap on the dimmed rail, Esc or back.
  - **The store demo** (`demos/store.tsx`):
    - stands in for the store's request (600 ms);
    - answers "Checkout" with a short note that this is where the store's own checkout opens;
    - takes the phone's scheme when none is passed (§10).
- **A fault found and fixed (LESSONS 34):** the 1.6 s "In your bag" timer overwrote a size chosen after it, so the pill said "Add another" for a size never added.
- **Proofs, production build:**

| Run | Flights | Start off its picture | End from the button's centre | Lowest opacity |
|---|---|---|---|---|
| add on the rail, add in the detail, light | 2 | 0.02 pt, 0.00 pt | 0.0 pt, 0.0 pt | 1 |
| the same, dark | 2 | 0.02 pt, 0.00 pt | 0.0 pt, 0.0 pt | 1 |
| two sizes of the sale puffer on the rail | 2 | 0.02 pt, 0.02 pt | 0.0 pt, 0.1 pt | 1 |

  - **The button, sampled each frame:**
    - the scale went 1 → 1.12 → 1.00, lowest 0.997 (at the first spring setting it fell to 0.968);
    - the count rolled 1 → 2 over 260 ms;
    - the landing frame took 16 ms (56 ms while the count was released from Turnrail's state).
  - **The bag, driven on the dev server and checked again on production:**
    - two lines;
    - quantity up to the stock cap;
    - Remove, then Undo back in place;
    - Remove, then the fold after five seconds;
    - Remove of the last line, with Undo over the empty bag;
    - Esc;
    - the pull down;
    - Checkout and the demo's note.
    - Stills: `review/p4/bag-stills.png`, `prod-stills.png`, `sale-crop.png`, `dev-stills.png`.
  - **Strips:** `review/p4/bag-rail.png` and `bag-detail-dark.png`, the copy held at 24 moments of its flight through the hook (`scripts/qa/bag_render.mjs`).
  - **Frame time during four bag flights** (`--light`): median 16.6 ms, p95 24.7–30.5 ms, with frames of 45–92 ms at the start, mid-way and the landing inside the detail.
    - Karvan's test run held the CPU at 100% through these runs: clicks were lost and its headless Chromes were running.
    - The long frames go to P6, to be traced (React or paint) and brought under the budget.
- **Not done in P4:**
  - **A host's own `<BagButton>` with `chrome="none"`** is written (the registry) but not driven: P7's section demo puts one in a host header and proves it.
  - **The bag under reduced motion** (no flight, the count changes, no bump) is P5's, with every other reduced-motion path.
- **Files changed outside the product:** none.
- **Checks:** `npm run check -- swivel-rail`: no problems, no type errors, 469 KB gzipped, ready to pack.

**Lessons: 36 entries in `LESSONS.md`** (17 design, 8 tools, 10 my-mistake, 1 not-in-docs).

## P5: everywhere (2026-11-07)

- **preflight:** the same packages, and the lessons for the web build's accessibility and gestures: L-F6P1 (Space on a web Pressable with a radio or switch role, now answered by `spaceKey`), L-C32K (drive Gesture Handler with the browser's own mouse and touch), L-S7AS, L-RK0B. `search_lessons` for right-to-left React Native Web and for `touch-action`: none fits.
- **Built:**
  - **Screens (§11):** a card short of room drops its description first (under 380 pt), then the swatch names (under 300 pt). Names wrap to two lines, then shrink to no less than 70%, and are never cut off: worked out from the width, since web text cannot shrink to fit (`direction.ts`, `nameSize`).
  - **Side panels:** the rail stays live beside them (LESSONS 41).
  - **Section mode:** `demos/in-a-page.tsx`, a store's page with Turnrail as one 640 pt section, its own header and bag button (`chrome="none"`). It is also the section demo P7 lists.
  - **New props:** `bagOpen` and `onBagOpenChange`, so a host's own bag button opens Turnrail's bag. The README will document them in P7.
  - **Right to left (LESSONS 39, 40):** the layout direction is set on the root and shared through a context.
  - **Reduced motion:**
    - the sheets' timings keep their length (`ReduceMotion.Never`), while the sheet itself steps and only the dim fades;
    - no swing, no flight, no flight to the bag, no bump or roll, and the rail snaps (Reanimated finishes the other timings at once);
    - the Undo window and the pill's pause are timers and keep their length.
  - **Screen readers (§12):**
    - the rail is an adjustable named "Garment rail", with increment, decrement and activate, and the value "4 of 14, Pelnar denim jacket, €98";
    - on the web it is focusable: arrows step (mirrored right to left), Home and End go to the ends, Enter or Space opens;
    - focus moves into a sheet (its close control) and back to the rail or the bag button on close;
    - adding announces "In your bag" on phones (the pill's live region speaks on the web), and a failure announces its reason;
    - sizes are spoken in words ("Medium, 2 left", "Extra large, sold out"), and the heart is a switch.
  - **States (§13):**
    - a picture that fails keeps its piece's place as a soft shape in its average colour with its name, and a gallery page as a calm card;
    - one piece: no counter and no movement;
    - 40 pieces: only the front's neighbours and about eight per bunch are mounted (27 of 40), and the window moves at rest (LESSONS 45);
    - long names, as above.
  - **Test cases:** `demos/cases.tsx` (`?case=rtl`, `many`, `one`, `long`, `broken`). A test screen: P7 decides whether it ships.
- **Faults found and fixed:** a tag's price wrapping (LESSONS 43); tags placed wrongly right to left (LESSONS 39); the right-to-left spacing (LESSONS 40); the slide-over moving the whole screen (LESSONS 41); the dim taking taps after a close (LESSONS 38); the web dropping the rail's value and the sheet's modal flag (LESSONS 37); the mount window moving mid-flick (LESSONS 45).
- **Proofs:**

| Check | Where | Result |
|---|---|---|
| Overlaps and cut-off text, rail and open detail (`screens.mjs`) | 320 × 568, 375 × 812, 390 × 844, 430 × 932, 844 × 390, 820 × 1180, 1024 × 1366 | 0 and 0 on every screen |
| The same at 1.15× and 1.3× text (CSS zoom stand-in) | 320 × 568, 390 × 844, 430 × 932, 844 × 390 | 0 overlaps; only the hint, an artefact of the stand-in (LESSONS 42) |
| The same right to left, in Persian | 390 × 844, 844 × 390, 820 × 1180 | 0 and 0 |
| The flight into the side panel, right to left (tablet) | 820 × 1180 | 4 hand-overs, worst 0.02 pt |
| Contrast of every visible text against its pixels (`contrast.mjs`) | rail, detail, size guide and bag, light and dark | lowest 5.58:1 (light), 5.78:1 (dark) |
| Reduced motion | store, on production | 0 flight and 0 bag-copy frames, swing 0, the sheet steps in one frame while the dim fades, the Undo row folds after 5 s |
| Screen reader and keyboard (`a11y.mjs`) | store | as listed above; 0 controls without a name |
| Section mode (`section.mjs`, touch and wheel) | in-a-page | a sideways touch swipe moves the rail; a vertical one is handed to the page (`pointercancel`); the wheel over the rail scrolls the page 240 pt |
| A host's own bag button | in-a-page | the copy lands in it (0.02 pt off its picture, 0.0 pt from the button's centre); it opens the bag |
| At rest (`idle.mjs`) | store, 40 pieces, in-a-page dark, production | 0 changes in 3 s, the swing stopped |
| 40 pieces mounted | cases?case=many | 27 mounted; 0 frames with a piece within 3 of the front missing during long flicks |
| Regression of P3 and P4, production | store, light and dark | 12 hand-overs, worst 0.02 pt; 6 swaps clean; 2 bag flights at 0.02 pt and 0.0 pt |

- **Frame times on production** (`--light`): flicks with 14 pieces run at a median of 16.7 ms, p95 20.6 ms, worst 30 ms (p95 25 ms before P5's memoisation). With 40 pieces: median 25.6 ms, p95 42.6 ms. P6.
- **Controls at 3:1:** the parts that identify a control or its state clear it (the pill's fill, the chosen mark, accent rings, icons in ink). The hairline borders around unchosen chips and the stepper do not, and are treated as decoration. Said here so the final report can name it.
- **Not done in P5, and why:**
  - **Android's back button and VoiceOver or TalkBack themselves:** no device or emulator here. The paths are wired (`BackHandler`, the accessibility actions, `announceForAccessibility`, `setAccessibilityFocus`), and the web's equivalents are proved.
  - **A finger scroll of a page past the rail:** headless Chrome could not synthesise one (LESSONS 44).
  - **The phone's real text size:** the web build cannot read it, so a CSS stand-in was used. The tags' cap (`maxFontSizeMultiplier`) acts only on a phone.
  - **Loading order (§13):** React Native Web shows a picture only once it has loaded, so none is shown half drawn. The front's neighbours are not fetched first; with the rail pictures at 20–40 KB each this was not worth the code.
- **Files changed outside the product:** none.
- **Checks:** `npm run check -- swivel-rail`: no problems, no type errors, 476 KB gzipped, ready to pack.

**Lessons: 45 entries in `LESSONS.md`** (20 design, 10 tools, 11 my-mistake, 4 not-in-docs).

## P6: performance (2026-11-07)

- **preflight and lessons:** L-JWFC read whole (judge and measure motion only on a production build). `search_lessons` for Reanimated web frame time with many animated styles: only L-78XY, already applied. Nothing on layerization: it is LESSONS 46.
- **Conditions, said plainly:**
  - Every number below is from the production export in installed Chrome (headless, `--use-angle=d3d11`) on this laptop, at 390 × 844 @2×.
  - The machine was not quiet: Karvan's Playwright suite held the CPU at 40–50% throughout.
  - Nothing was measured on a real phone.
- **Built (LESSONS 46-49):**
  - moving boxes on their own layers;
  - stacking by rank;
  - per-piece settled numbers, so far pieces' styles stop running;
  - the front and two each side mounted first;
  - the other gallery views mounted once the sheet is up;
  - the "moved" flag set once;
  - a card's height causing a render only when it changes the tallest;
  - the mount window at front ±10 (±12 on a tablet);
  - tags waiting for the swing to calm.
- **The budgets (§14), last measurements (`perf.mjs`, two runs and a third after the last change; `netperf.mjs`, four runs):**

| Budget | Target | Measured | Met |
|---|---|---|---|
| JavaScript, gzip, without CanvasKit (`npm run check`) | ≤ 600 KB | 477 KB | yes |
| Pictures for the first view at 390 × 844 @2× | ≤ 1.2 MB | 112 KB (and 69 KB of font) | yes |
| First piece shown, fast 4G, cold cache | ≤ 2 s | 1.9–2.4 s, median about 2.15 s (local server with gzip, busy machine) | no, by about 0.15 s |
| Frame p95, slow drag (a turn by hand) | ≤ 17.5 ms | 19.0–20.4 ms | no |
| Frame p95, flick | ≤ 17.5 ms | 17.4–18.9 ms | at the line |
| Frame p95, chevron step (a turn) | ≤ 17.5 ms | 17.6–19.5 ms | no, by 0.1–2 ms |
| Frame p95, the flight back (close) | ≤ 17.5 ms | 16.8–17.6 ms | yes |
| Frame p95, the flight to the bag | ≤ 17.5 ms | 17.8–19.3 ms | no, by 0.3–1.8 ms |
| Frame p95, the opening flight | ≤ 17.5 ms | about 17 ms for the flight's own frames; the tap before it mounts the sheet in 88–125 ms | the flight yes; the tap no |
| The same at 4× CPU slowdown (reported) | — | medians 23–65 ms, p95 53–122 ms | no |
| Long frames ≥ 50 ms during a move | 0 | 0–2 a move, 50–81 ms, not where they fall in each run; 0 in the close and most flights | no |
| React renders during a drag or a turn | 0 | Turnrail 0 during a drag; 1 per spring move, in its last frame (the settle); card slots 2 per piece passed (which card takes touches, LESSONS 28) | Turnrail yes, the slots no |
| Animation frames while idle | 0 | 0 animation frames and 0 DOM changes in 4 s, in every run | yes |

- **40 pieces** (`cases?case=many`, front ±10 mounted): drag p95 20.9 ms, flick 18.1 ms, step 18.5 ms, the same as with 14.
- **Before P6, for comparison** (the first harness run): drag p95 55.8 ms, flick 24.9, step 23.1, opening 26.9, close 16.9, bag 19.7; 40 pieces flick median 34.7 ms.
- **Correctness after the changes, production:**
  - P2's checks: chain, rubber band and slow drag, light and dark: hooks 0.001 pt, thinnest piece 0.355 of its front, 0 tag faults, 0 frames with two cards.
  - P3 and P4's: 18 hand-overs, worst 0.03 pt; 6 swaps clean; 2 bag flights at 0.02 and 0.0 pt.
  - Screens: 320 × 568, 390 × 844 and 844 × 390 with 0 overlaps and nothing cut off.
- **Not met, and what is left:**
  - The p95 targets are missed by 0.1–3 ms on the drag, the step and the bag flight, on a machine at 40–50% load from another test suite. A quiet machine or a real phone may meet them; that is not measured here.
  - What remains in a frame is the browser's own work: `Layerize`, about 3 ms a frame with about 180 layers. Fewer layers would mean drawing the turn differently, which is P1's approved look.
  - The opening's tap mounts the detail sheet in about 115 ms before the flight starts. Keeping one sheet mounted and only changing its piece would remove that, at the cost of memory while closed; not done.
  - The 4× slowdown figures are 2–4 times over: a low-end phone's web view would run the rail at 25–40 fps.
- **Files changed outside the product:** none.
- **Checks:** `npm run check -- swivel-rail`: no problems, no type errors, 477 KB gzipped, ready to pack.

**Lessons: 49 entries in `LESSONS.md`** (22 design, 11 tools, 11 my-mistake, 5 not-in-docs).

## P7: demos, docs, listing and the checks (2026-11-07)

- **preflight, run late:** it was run at the end of P7, not at its start, and is noted here as it happened. The task was packaging and listing (the import planner, the builder's posters, the install check, `git archive`), with the product's packages. Nothing about packaging came back. The lessons were the motion ones already applied, plus L-H8MN (mount what cannot be seen yet one frame after the click), a lead for the opening tap's 88–125 ms (P6), not tried. `search_lessons` for the install check's error ("Two different types with this name exist … VoidOrUndefinedOnly") and for Chrome's loopback refusal: none fits (LESSONS 52, 56).
- **Built:**
  - **Demos (§17):** `store` (the poster), `in-a-page` (a section in a scrolling page with its own bag button) and `front-only` (no side photos). LISTING names them in that order, with no note after them. The test screens (`turn-strips`, `cases`) moved to `work/swivel-rail/demos-qa/` and do not ship.
  - **`fromShopifyProducts`** for Storefront API products, with no network calls. `scripts/qa/shopify-test.mts`: 8 of 8 checks pass (colourways in variant order, swatches, sizes with stock, a missing quantity, front-only, a colour's own picture, gallery order, length).
  - **README** in full; **PHOTOS.md**, one row per view (24) and the grain's own seeded script (LESSONS 53); **LISTING.md** and `LISTING-description.md` (no fences).
  - **Removed:** the `filters` prop, which did nothing (LESSONS 54), and 16 unused back-view rail and shadow files.
  - **Added after the first checks:** `labels.count` for the badge and quantities (LESSONS 55). The close controls' ref is typed as a ref object (LESSONS 56).
- **Names kept on purpose:** the product folder and the ZIP keep the slug `swivel-rail`. The kit's pack and check take nothing a buyer sees from it: the title, URL name and words come from `LISTING.md` and `package.json`. `check-words` allows "swivel" only in that folder name.
- **Files changed outside the product and `work/`:** none. `irinlayer/` is untouched; the builder and the install check were run as they are.
- **Checks:**

| Check | Result |
|---|---|
| `npm run check -- swivel-rail` | no problems, no type errors, web export in 51.7 s, 474 KB of JavaScript gzipped (budget 600), 2.79 MB of fonts and pictures; ready to pack |
| `check-words` | 25 files, no banned words; "swivel" only in the folder's own name |
| UpFork's import planner on the folder (`import-plan.mts`) | 0 problems, 0 warnings; title "Turnrail — Clothing Rail & Product Detail for React Native & Expo", URL name `turnrail-clothing-rail-react-native`, categories Commerce, Carousels, Gestures; demos store, in-a-page, front-only; 17 files, 46 assets, 9 packages. The 44 @2x and @3x pictures are dropped (LESSONS 50) |
| The same on the ZIP | the same: 115 entries, 0 problems, 0 warnings, the same title, URL name, categories and demo order, 17 files, 46 assets, 9 packages |
| UpFork's mobile builder (`build.mjs`, run by `builder-run.mjs`, LESSONS 52) | ok, 1.88 MB page, the store demo; phone posters 375 × 812 @2× in light and dark with every garment in view drawn (`review/p7/posters-builder.png`) |
| UpFork's install check (`check.mjs`, a fresh Expo app, strict `tsc`, web export) | first run: stopped at `controls.tsx:348`, two copies of React's types (LESSONS 56). After the fix: ok in 175.1 s, the seven packages at the SDK's versions (Gesture Handler 2.32.0, Reanimated 4.5.1, Worklets 0.10.1, SVG 15.15.4, safe area 5.7.0, expo-haptics 57.0.3, expo-font 57.0.4), no type packages to add |
| The ZIP (`npm run pack`, LESSONS 51) | `mobile-kit/dist/swivel-rail.zip` (git-ignored, kept locally), from 1ba58ca: 115 files, 3,001,815 bytes, sha256 `788f104ebb9a4dc51ae5113d662752909b9d02b2a5710d2998bddfe180168881`; 0 of its 25 text files has a CR |

- **Proofs added in P7:**
  - **A rejected promise:** the pill shows the reason in place, with the sizes as they were (`review/p7/fail-pill.png`).
  - **The purchase right to left in Persian:** `review/p7/rtlbuy.png`; after `labels.count`, the same purchase on a fresh build shows the bag badge and the quantity in Persian digits, like the prices (`review/p7/rtlbuy2.png`, 361 samples, no errors).
  - **360 × 800:** rail and open detail, 0 overlaps and nothing cut off (`review/p7/screens/`).
- **Ready for tomorrow's pictures** (Ramin, relayed 2026-11-07: «بگو کارشون رو کامل تمام کنند هر دو سشن بقیه عکسها رو فردا میدم که توی جای خالی قرار بدن»):
  - **Each empty slot's own data, matched to its prompt.** `catalogue.json` already held all fourteen, but seven had been written before the prompts were final. Brought in line with `clothing-image-prompts.txt`:
    - g05 is Washed sage (was "Washed stone"), with a lined hood and flat drawcords;
    - g06 is Cream and brown, with brown nylon at the collar, chest pocket and cuffs;
    - g07 is Cobalt ripstop with black shoulder panels (was a graphite three-layer shell);
    - g08 has an open collar with no buttons and is Ecru stripe (was a three-button collar);
    - g09 has a blue and white candy stripe and a point collar (was navy, with a camp collar);
    - g10 has a round neck and small pearl buttons (was a V neck);
    - g12 is a Burgundy wool blend with welt pockets (was olive nylon);
    - g14 is Khaki, with an elastic waist and toggle cords at the hems.
    
    g11 and g13 already matched. Names, prices and sizes are unchanged. Today's demo data is unchanged too: a stand-in shows its source's data until its own pictures land (`make_data.py` on today's set gives the shipped file byte for byte).
  - **g05's own pair:** g05 Washed sage and g05b Washed black replace g01's two colourways as soon as their fronts land.
  - **Dry run** on a scratch copy of `Temp\garments` (never written): g02's five views renamed g06, g01 and g01b renamed g05 and g05b, g03's front alone as g09, and g02's front enlarged 1.5×.
    - The first run found three faults: a crash in `check_incoming.py`, the build ignoring that crash, and the see-through gate stopping on the enlarged front's soft edge (LESSONS 57). All three are fixed.
    - The rerun: 14 slots, 7 real (g01–g06, g09) and 7 stand-ins. g05 hangs with its own pair and sizes, g06 as the Bexal fleece, g09 front-only as the Ommer shirt, and the enlarged g02 front exports at the same detail size as before. It has 1,332 px of garment, above the 1,200 a 3× phone needs, so its 3× note is gone; at its own size it was 1.35×. `photos_rows.py` wrote 40 PHOTOS rows from it, and reproduces today's 24 exactly.
  - **The steps for when they land:** `docs/NEW-PICTURES.md`, every command in order and what to look at.
  - **a05–a07** are Drape's (Hangline's) accessories; Swivel's slot plan has none.
- **Pictures:** Ramin's enlarged fronts (g01, g01b, g02, g03, g04) have not arrived. `Temp\garments` still holds 33 files, the newest from 2026-11-06 16:27. So the 3× ratio stays as P1 measured it: the detail hero is drawn at 1.27–1.31× its file on a 3× phone (`review/p1/softness-3x.png`), and nothing can fix that without bigger masters. When the fronts come, `docs/NEW-PICTURES.md` has the steps. `check_incoming.py` now prints each picture's 3× ratio against the detail's 400 pt box: today's fronts are 1.35–1.46×, and the sides and backs 1.18–1.49×.

### Acceptance (§18)

**Honesty**
- [x] Ramin approved the photographs (P0 decision, 2026-11-06), the P1 stills and turn model A («آره، ادامه بده»).
- [x] Every picture has a `PHOTOS.md` row, each labelled AI-generated; no logo, print, designer piece or face (P0 inspection, V1).
- [x] `check-words` passes. The store and product names were searched in P0 (Ostrel, Turnrail: no exact match). Each garment name's words were searched twice for fashion use on 2026-11-06, and seven first picks were replaced after collisions (P0, "Names"). No reviews, press or people anywhere.

**The rail**
- [x] Every hook on the rail in every frame: 0.001 pt (P2, P6 films).
- [x] Never see-through, doubled or thinner than about a third: thinnest 0.355 of its front; drawn once in every flight; swaps clean (P2–P6).
- [x] Shadows from one light; short in front of long reads as two; real bunches: P1 stills, approved by Ramin.
- [x] Tags never overlap: 0 tag faults (P6, LESSONS 49).
- [~] Not the reference's store: V1–V24. Beside Drape: `review/p1/siblings.png`, against Drape's P1 stills only, not against Drape's finished product.

**Motion**
- [x] Drag from the first pixel, flicks land, chained steps one move, a new drag continues (P2).
- [x] Turn and centring one motion; neighbours make room in it (V11, V12).
- [x] No hard cut or dissolve: every hand-over within 0.03 pt, the sheet never faded (P3–P6).
- [x] No text reflow or overlap: 0 frames with two cards (V8).
- [ ] Idle 0 animation frames (yes) and the builder's posters settle (yes); **not all §14 budgets are met**: frame p95 on the drag (19.0–20.4 ms), the step (17.6–19.5) and the bag flight (17.8–19.3) against 17.5; the opening tap's 88–125 ms mount; the first piece on fast 4G at about 2.15 s against 2 s; 0–2 long frames a move; card-slot renders during moves. All measured on a machine at 40–50% load, none on a phone (P6).

**Buying**
- [x] Price, colour, size with stock, size guide, add, the flight, quantity, remove and undo, checkout callback (P3, P4).
- [x] No size chosen by default, sizes in order, one chosen chip in every frame (V17–V19).
- [x] Every pill state, a rejected promise included (`review/p7/fail-pill.png`).
- [x] Text at least 4.5:1 against real pixels: lowest 5.58:1 (P5).

**Everywhere**
- [x] 320 × 568, 360 × 800, 375 × 812, 390 × 844, 430 × 932, 844 × 390, 820 × 1180, 1024 × 1366: 0 overlaps, nothing cut off (P5, P7).
- [~] Mouse and touch, light and dark, LTR and RTL, reduced motion: the purchase driven in each (P3–P5, P7). Text at 1.3× only through a CSS stand-in on the screens, and the purchase was not driven at 1.3×. The phone's own text size cannot be read on the web.
- [~] Labels and actions on the web's accessibility tree, and Esc in the right order: yes (P5). Android's back button, VoiceOver and TalkBack: wired, not run on a device.
- [x] A section in a host's scrolling page, `chrome="none"` and a host `BagButton` (P5).
- [x] `npm run check` passes; the import plan has 0 problems on the folder and on the ZIP; UpFork's mobile build and both posters show every garment (run with `builder-run.mjs`, LESSONS 52); the install check passes
- [ ] V1–V24: all closed except **V3** (five real pieces across fourteen slots), open until Ramin's next batch of pictures.
- [x] `LESSONS.md` has real entries from every phase, design ones included: 57 entries (23 design, 14 my-mistake, 12 tools, 8 not-in-docs).

**Also not built or not done:** filters (§7.5, optional; one category); 2× pictures in a listing until the planner keeps them (LESSONS 50); the enlarged fronts.

### For Ramin

Each choice I took so as not to stop, with the alternative. All can be undone.

1. **Sharp pictures in a listing.** UpFork's importer keeps only the 1x pictures and drops the 44 @2x and @3x files (LESSONS 50), so a listed Turnrail would be soft on every 2× and 3× phone.
   - Taken: nothing changed. The ZIP still carries every density file. The change belongs in irinlayer's `planMobileImport`, outside this job.
   - Recommended: the planner keeps a density file next to its base file.
   - Alternative: ship the 2x pictures as the base files (sharp everywhere, about 2.5 times the bytes on 1x screens).
2. **UpFork's install check and two copies of React's types** (LESSONS 56).
   - Taken: Turnrail no longer uses `Ref`, and the check passes.
   - Recommended for UpFork: install a product's packages where the app's own `@types/react` is seen, so other products with Gesture Handler and a `Ref` prop do not fail where a buyer would not.
   - Alternative: leave it.
3. **Filters (§7.5, optional).**
   - Taken: not built. The rail has one category until tomorrow's pictures.
   - Alternative: category chips above the rail once the pictures bring Knitwear, Shirts, Dresses and Trousers.
4. **The opening tap** (88–125 ms before the flight starts, P6).
   - Taken: left as it is.
   - Alternative: keep one detail sheet mounted and only change its piece (it costs memory while closed), or mount the part of the sheet still below the screen a frame later (L-H8MN).
5. **The slots' own words, matched to the prompts** (above).
   - Taken, as asked.
   - Alternative: the earlier colour names and details, which no longer describe the pictures.
6. **The folder and ZIP keep the slug `swivel-rail`.** Nothing a buyer sees comes from it (the import plan takes the title and URL name from LISTING).
   - Taken: kept, as the brief said.
   - Alternative: rename both to `turnrail-rail`, a folder rename and a new ZIP name.

**Waiting on pictures:** g05–g14 and g05b (58 pictures in the prompt file); the five enlarged fronts; V3; the filters decision; a new g04-back (on hold); and, after they land, `docs/NEW-PICTURES.md` from step 1, a new ZIP and its sha256.

**Commits in P7:** aa2a601 (demos, README, listing, Shopify mapper), 1ba58ca (the checks pass; slots ready for new pictures), and this note.

**Lessons: 57 entries in `LESSONS.md`** (23 design, 14 my-mistake, 12 tools, 8 not-in-docs).

## P8: Ramin's pictures for every piece (2026-11-11)

Ramin, relayed by the supervisor: «سلام عزیزم همه عکسها ساخته شد و در مسیر Temp\garments قرار گرفت بجز اکسسوری آخری که خوردم به لیمیت و دیگه نیازی بهش نیست با همینا هر دو کامپوننت رو آماده کن و روی لوکال بهم لینک بده ببینمشون که اگر تایید بود آماده کنیم برای لیست شدن».

- **preflight** (switching the rail to the new pictures, narrow trouser and dress sides, filter chips): the motion lessons already applied. Nothing about cut-outs or hangers. `search_lessons` for holes between a hanger's clips: none fits (LESSONS 58).
- **What came** (`check_incoming.py`): 92 of 97. The 59 new pictures are g05–g14 and g05b, five views each at 1088 × 1456, plus Drape's a05 and a06. Missing: g05/g09/g13-side90 (not needed: P1 settled on the near-profile side) and a07 (Ramin: no longer needed). Not made: the five enlarged fronts and the remakes of g01-back, g01b-back, g04-back and g04-side.
- **Built** (NEW-PICTURES steps 1–9, all on the real set):
  - The see-through gate stopped on the trousers' clip hangers; fixed in the gate, with planted faults still caught (LESSONS 58).
  - **14 of 14 slots real, 0 stand-ins**: 198 new picture files. The existing g01–g04 files came out byte for byte the same.
  - The data from the catalogue, the swatches from the pictures (LESSONS 62); `check_data.py`: all 14 in order, each chart matching. PHOTOS.md: 79 views, with the pieces and dates.
  - REFERENCE-FAULTS V3 closed: fourteen pieces in sixteen colourways.
- **Checks:**

| Check | Result |
|---|---|
| The turn, every new piece at 24 angles (`review/p8/strip-T-*.png`) | every cell drawn, two pieces a shot (LESSONS 60); the hand-over from side photo to front at 86°→82° keeps the outline, hem and hanger for all ten, the four with large shoulder reports looked at in 4× crops (LESSONS 63) |
| Filmstrips, production build (`film_check.py`) | chain 245 frames, flick 253, slow 414, and a run through all fourteen to the far end and back 591: hooks 0.001 pt, thinnest piece 0.338 of its front, 0 tags over a piece, 0 frames with two cards, swing at most 3.2°, still 624–782 ms after the last move (`review/p8/film-far.png`) |
| Screens (`screens.mjs`) | 320 × 568, 360 × 800, 375 × 812, 390 × 844, 430 × 932, 844 × 390, 820 × 1180, 1024 × 1366: 0 overlaps and nothing cut off, rail and open detail |
| Contrast (`contrast.mjs`) | lowest 5.58:1 light, 5.78:1 dark, in rail, detail, size guide and bag (after LESSONS 61) |
| `npm run check -- swivel-rail` | no problems, no type errors, 480 KB of JavaScript gzipped (budget 600); 288 fonts and pictures, 9.00 MB |
| The ZIP (`npm run pack`, from 91977d9) | 313 files, 9,546,036 bytes, sha256 `8a02357ac6548ebc4231b9f6b66482580ac8fbe3dd252b0a2a282797741ecf6c`; 0 of 25 text files with a CR; 143 density copies |
| UpFork's planner on the unpacked ZIP (irinlayer 346068d) | 0 problems, 0 warnings, title, URL name, categories and demos as before; 17 files and **288 assets: 145 base, 111 @2x, 32 @3x**. No density copy skipped; skipped only OFL.txt, LISTING.md, package.json, PHOTOS.md, README.md |
| UpFork's builder with posters (`builder-run.mjs`) | ok, a 1.92 MB page in 54.9 s; both posters show every piece in view, in Instrument Serif once the local asset server sent UpFork's CORS header (LESSONS 65; `review/p8/posters-builder.png`) |

- **Misses, by file:**
  - `g08-side`: 0.329 of its front's width, just under a third. Kept: it is the real knit polo side-on, and the drawn edge brings the thinnest frame to 0.338.
  - `g01-back` (ΔE 17.5), `g01b-back` (ΔE 8.4), `g04-side` (ΔE 7.1): the colour is brought back to the front by `match.py`, as at P1. A remake would do it at the source.
  - `g01b-back`: 776 px of garment, under the 800 the detail needs at 2×; shown slightly enlarged. Needs a remake.
  - `g04-back`: still another jacket's cut, still held out of the gallery. Needs a remake.
  - `g01-front`, `g01b-front`, `g02-front`, `g03-front`, `g04-front`: not enlarged; on a 3× phone the detail draws them 1.35–1.46× (the new pieces 1.00–1.06×). Needs the enlarged fronts.
  - The new pictures are 3:4, not 2:3; `g14-*` fills 94% of the height (asked 85%); `g05b-side`, `g06-back` and `g06-side` have a darker backdrop. All usable as they are; the pipeline handles each.
- **For Ramin, updated:**
  1. ~~Sharp pictures in a listing~~: done in irinlayer 346068d, live since 2026-11-07. The plan keeps all 143 copies.
  2. UpFork's install check and two copies of React's types: unchanged (P7, item 2).
  3. **Filters (§7.5):** not built (LESSONS 64).
     - Recommended: "push aside". The matching pieces close up in order, the others slide outward behind them into the end bunches, and the counter counts the match.
     - Alternative: chips that only scroll the rail to a category's first piece (no pieces leave).
  4. **The rail is as tall as its longest piece** (LESSONS 59).
     - Taken: real lengths, so the 118 cm dress makes a jacket in front about 14% shorter than with stand-ins (385 → 331 px on the 2× poster).
     - Alternative: scale for the front piece and let long hems pass behind the card.
  5. The opening tap (88–125 ms): unchanged.
  6. The folder and ZIP keep `swivel-rail`: unchanged.
- **For Ramin to look at:** the review build is `work/swivel-rail/review/serve` (no test screens). Served on :4817:
  - `http://127.0.0.1:4817/?demo=swivel-rail/store` opens the store. A desktop browser shows it inside the kit's 375 × 812 phone frame, so no narrowing is needed; a window narrower than 640 px shows it full size.
  - The kit's "‹ Demos" and theme chips sit over the store's top bar; `&chrome=0` hides them, and `&theme=dark` or `&theme=light` picks the scheme.
  - The other demos are `swivel-rail/in-a-page` and `swivel-rail/front-only`.
- **Files changed outside the product and `work/`:** none.
- **Commits:** 91977d9 (the pictures, data and scripts), then this note. Not pushed: the push goes with the listing after Ramin's yes.

**Lessons: 65 entries in `LESSONS.md`** (26 design, 17 tools, 14 my-mistake, 8 not-in-docs).

### P8 fix: a hidden card took the taps (2026-11-11, found by the supervisor)

- **The fault:** the "Next piece" arrow did nothing from 11/14 on (phone touch, 390 × 844). The hidden last card's disabled arrow sat above the card shown and took the tap (LESSONS 66). Fixed at the root with `inert` for hidden cards and closing sheets on the web (da8ecad).
- **The walk** (`scripts/qa/walk.mjs`, new): with phone touch emulation, it taps the arrows 4→1, 1→14 and 14→1, light and dark, plus a stop after an add with the bag opened and closed. At every stop each control of the card shown must take its own tap: 9–11 per stop (arrows, See the piece, sizes, colours, the pill), plus the bag button.
  - Old build: 32 failures, starting at 11/14.
  - Fixed build: **62 of 62 stops**, every count right.
- **Also shown by the walk:** with the kit's chips on (no `chrome=0`), the kit's own "Auto" theme chip lies over the store's bag button, so the bag cannot be tapped there. This is the kit's shell, not Turnrail; UpFork's preview has no chips. Ramin should open the store with `&chrome=0`.
- **Re-run after the fix:**
  - filmstrips: chain and the long run, hooks 0.001 pt, thinnest 0.338, 0 tags, 0 frames with two cards;
  - `a11y.mjs` as before: the rail is a slider, no control unnamed, focus into the detail and back, into the bag and back;
  - `npm run check`: no problems, no type errors, 480 KB gzipped.
- **The export** is in `review/serve` again, for the supervisor's server.
- **The ZIP**, from da8ecad: 313 files, 9,546,511 bytes, sha256 `35e094ddb7d694777d9195cafb427f785a5855b263c671a4a38e0c621114fa42`, 0 CRs. The planner on it: 0 problems, 288 assets (145 + 111 @2x + 32 @3x).
- **Commits:** da8ecad (the fix and the walk), then this note. Not pushed.

**Lessons: 66 entries in `LESSONS.md`** (26 design, 17 tools, 14 my-mistake, 9 not-in-docs).

## Polish round (2026-11-11)

Ramin, after looking at the store on :4817, relayed by the supervisor: «لیبل قیمت روی همه لباس ها نیست و اسکرولشون روی رگال روان و نرم نیست رنگ پس زمینه خیلی یکنواخت و بده دکمه ها اصلا زیبا نیست پالت رنگی که اصلا زیبا نیست». The brief: `prompt/component/turnrail-polish-brief.md`.

- **preflight:** the motion and web lessons already applied, plus L-H8MN (mount what is unseen a frame later), a lead for the opening tap. `search_lessons` for cut-out holes between hanger clips (P8), Chrome's local network and the install check's types (P7): none fit.
- **Commits, one per part:**
  - 9d819f6 palette (5);
  - c6fc084 wall (3);
  - 04b904b controls (4);
  - fdda8e5 tags (1);
  - a22aa93 motion (2);
  - c1b7ef9 tag fixes;
  - a4fcfc6 contrast, web states, docs.
  
  None pushed.

### The three looks (lib/looks.ts, `?look=` on the web; "a" the default and the component's own)

| | Idea | Light wall | Accent | Controls |
|---|---|---|---|---|
| **a Gallery** (recommended) | A quiet limewashed wall and small, sharp graphite controls, so the clothes carry all the colour | limewash `#E9E5DE` | graphite, ivory in dark | 4 pt corners, labels as written, round swatches |
| b Linen | Warm natural linen and soft rounded controls in deep espresso, like a small boutique's fitting room | linen `#E3D9CB` | espresso, latte in dark | fully rounded |
| c Concrete | Cool pale plaster, square black controls and small capitals: the strict look of a concept store | plaster `#E0E0DD` | black, near-white in dark | square, tracked capitals, square swatches |

- **Links (the supervisor's server, :4817):**
  - `http://localhost:4817/?demo=swivel-rail%2Fstore&chrome=0&look=a&theme=light` and `&theme=dark`;
  - the same with `look=b` and `look=c`.
  
  A desktop browser shows the store in the kit's phone frame. `chrome=0` keeps the kit's own chips off the store's bag button.
- **Sheets** (git-ignored, `work/swivel-rail/review/polish/`):
  - `looks-sheet.png`: the three looks, light and dark, the rail at rest and the detail open, 390 × 844;
  - `states-a.png`, `states-b.png`, `states-c.png`: rest, a size chosen, pressed, added, keyboard focus, and a disabled arrow with a sold-out size;
  - `position-over-time.png`, `rtl-390.png`.

### Before and after

| At 390 × 844 @3x, production web export, installed Chrome | Before (P8, :4817) | After |
|---|---|---|
| 1× CPU, drag p95 (median of paired runs) | 21.05 ms | 19.5 ms |
| 1× flick p95 | 21.15 ms | 18–19.5 ms |
| 1× arrow step p95 | 21.65 ms | 17.5–18.1 ms |
| 1× fling to the end / back p95 | 23.5 / 20.4 ms | 18.2–18.5 / 18.6–20.3 ms |
| 1× closing flight / flight to the bag p95 | 19 / 27 ms | 17 / 17 ms |
| 1× opening flight p95 (the tap that mounts the sheet) | 167 ms | 198–266 ms (worse) |
| 4× CPU (the brief's budget: p95 ≤ 16.7 ms, none over 33 ms) | drag 94–191, flick 88–298, step 82–178 ms | drag 84–114, flick 179, step 252 ms: **not met** |
| First view's pictures / fonts / scripts | 352.5 / 68.7 / 479.5 KB | 371.3 / 163.6 / 486.4 KB (picture budget 1,200) |
| At rest | 0 animation frames, 0 DOM changes | the same |

- **Load:** Karvan's Playwright suite ran throughout, with the machine 42–63% busy. Single 4× runs swung from 82 to 484 ms for the same move (LESSONS 75), so the 4× rows are ranges, not a verdict on small changes.
- **Where a 4× frame goes** (trace): Layerize 18.3 ms, script 13.3, commit 6.3, style 5.0 (LESSONS 73). The script share was cut (direct writes, the old tag code gone). Layerize grows with the layer count, and the turning photos need their layers (taking them away doubled it).
- **The front's position over time** (`position-over-time.png`, chain, flick, far end and back): eased landings, no snap and no overshoot. The largest sample-to-sample change is 0.27–0.57 steps, in ordinary frame intervals. The P6 and P8 films show the same (0.36 and 0.49), so it is most likely the sampler and Reanimated sharing frames on a loaded machine; not seen as a step in the films.

### Proofs

- **Tags:**
  - 16 films after the last fix: chain, flick and far end and back, plus flicks past both ends in both directions, at 390 × 844 and 320 × 568, light and dark, LTR and Persian RTL;
  - **0** tags on tags, on words or in the card, **0** half-transparent, **14 of 14** prices at rest in every one;
  - tapping a tag brings its garment to the front: 5 of 5 (`tagtap.mjs`).
- **The films' own checks** (12 runs): hooks 0.001 pt, thinnest piece 0.338 of its front, 0 frames with two cards, swing at most 2.6°, still 675–966 ms after the last move.
- **The walk** (`walk.mjs`, 4→1→14→1 plus the bag, light and dark):
  - look a 62 of 62;
  - looks b and c 61 of 62 before the walk's last fix, each failure the "View bag" segment fading out of the button, which takes no taps on purpose, now skipped by the walk.
- **Contrast, from the pixels** (rail, detail, size guide, bag), lowest: a 4.81 / 5.49, b 4.81 / 5.68, c 4.79 / 5.52 (light / dark).
  - Palette pairs all pass (`palette.mts`).
  - Every garment is at least ΔE 10 from its wall (`garment-wall.py`).
- **`npm run check`:** no problems, no type errors, 487 KB of JavaScript gzipped; 303 fonts and pictures, 9.61 MB.
- **The ZIP** (from a4fcfc6): 332 files, 10,152,771 bytes, sha256 `1aaf9a05e9503d13b32782ef6119f0dfcb89d536d4ceabbfe2f80f3445a42b4b`, 0 CRs.
- **The planner on it:** 0 problems, and **1 warning: 303 assets, at most 300**. Each look's wall adds four files; with one look left after the pick, it is 295.

### For Ramin

1. **Pick a look** (a, b or c, light and dark each). The other two go before listing. That also brings the assets under UpFork's 300.
2. **The 4× CPU budget (16.7 ms) is not met** on the web, and was not met before. At 1× every rail move is now under 20.5 ms, and better than before.
   - Recommended next: move the rail's own motion to the compositor on the web, with keyframes for the settle once the finger lifts, so a throttled main thread cannot drop frames. That is a larger piece of work.
   - Alternative: judge motion on a phone, where Reanimated runs it on the UI thread.
3. **The opening tap** mounts the detail in about 200 ms at 1× before the flight starts. L-H8MN suggests mounting the parts still off screen a frame later. Not done in this round.
4. **Still open from P8:** filters, the remakes (g01b-back, g04-back), the enlarged fronts, and UpFork's install check (Gesture Handler with `Ref`).

**Lessons: 78 entries in `LESSONS.md`** (31 design, 20 tools, 15 my-mistake, 12 not-in-docs).

## Ramin's review of the tags: hover only (2026-11-11)

Ramin, on the polish round, relayed by the supervisor: «همه لیبل ها رو نیاز نیست نمایش بدی هر زمان موس اومد روی اون لباس اونوقت لیبل قیمتش هم نمایش داده بشه». He has not picked a look yet, so this is in all three, light and dark.

- **preflight:** the tag and web lessons of the polish round. `search_lessons` after the fact found L-RK0B (a worklet helper above its definition: a blank page), which I hit (LESSONS 83). Nothing on an image's load event losing its target (LESSONS 82).
- **What changed:**
  - **At rest** only the front piece shows a tag: the full one (price, old price, badge), as before.
  - **A mouse** on any other piece unfurls its price on its thread under its hook. The tag is opaque all the way: its height grows from the hole in 170 ms with a 9° swing in. One tag at a time; moving to the next piece hands it over in the same frame; it rolls up 220 ms after the mouse leaves; nothing shows while the rail moves.
  - **Which piece:** on the web, by the pictures' own outlines (alpha read once as each loads, 64 × 96, `outline.ts`). Elsewhere, and where a picture cannot be read, by the box (LESSONS 80).
  - **A tap** brings forward the piece under it by the same test, so it is always the piece whose price showed. Before this a tap used the old column rule, and in the touch check two of five taps brought the wrong piece forward.
  - **Tags keep apart as drawn:** the layout allows for each tag's tilt (its swing, and the swing in), after one film showed tilted corners touching (LESSONS 85).
  - **Keyboard:** the arrows move the rail and the front piece always shows its tag. The pieces are not separate stops.
  - **Screen readers:** each piece's price is still in the rail's value as it comes to the front (`labels.onRail`: place, name, price, badge).
  - **The old ladder** of columns at the rail's end is gone.
  - **README:** the "Tags" section is rewritten.
- **Not done:** the optional lift or highlight of the pointed-at piece. The tag alone reads clearly, and a lift would move a picture under the mouse.

### Proofs (production export, `review/wip` on my own :4819, then re-exported into `review/serve`)

- **Hover** (`hover_check.mjs`): looks a, b and c, at 390 × 844 and 320 × 568, light and dark (12 runs), plus Persian RTL at both sizes, light and dark (4 runs). In every run:
  - at rest, one tag (the front's);
  - 14 of 14 pieces show their own tag under the mouse;
  - 0 tags on tags, on words or in the card, 0 half-transparent;
  - 0 hand-over faults (two pointed-at tags at once, or a frame with none, between neighbours);
  - after the mouse leaves, only the front's tag again; no page errors.
- **Pointing accuracy** (`hit_check.mjs`: hide one piece and diff the screen, shadows and self-changing pixels left out). Of the garment you see, the mouse names:
  - at 390 × 844: the right piece 96%, another piece 3.0% (light and dark);
  - at 320 × 568: the right piece 94%, another piece 3.3–3.9%.
  
  The misses lie on slivers 2–3 pt wide deep in the right bunch (pieces 10, 12, 14); the rest names none (soft edges, no tag). With boxes it was 89%, and five pieces could not be pointed at.
  - Until a picture has loaded, its piece answers by its box. One RTL run started before the pictures were in and failed 4 checks; the check now waits for them, and that run passes.
- **Touch** (`tagtap.mjs`, puppeteer touch phone, pieces 11, 14, 7, 1, 3): hidden at rest, shown under the finger, and the tap brings that piece to the front: 5 of 5.
- **Walk** (`walk.mjs`): 62 of 62 stops in looks a, b and c.
- **Films** (`drive.mjs`, 16 runs: chain, flick, far end and back, plus Persian RTL flicks, at both sizes, light and dark):
  - `tags_check.py`: 0 tags on tags, on words or in the card, 0 half-transparent, 1 price at the end (the front's), in every run;
  - `film_check.py`: hooks 0.001 pt, thinnest piece 0.338 of its front, 0 frames with two cards, swing at most 2.6°, still 458–916 ms after the last move.
  
  `film_check.py`'s "tag over a piece" count is the rule from before the polish round, when each tag hung over its own piece. Since then the front's tag sits beside the neck, over its neighbour, by design, so the count is not used.
- **Pictures:** `review/hover/hover-sheet.png` (git-ignored): look a, light and dark, at rest and with the mouse on piece 2 and on piece 14 (a sliver under the hoodie's hem: hiding piece 14 alone changes that pixel).
- **`npm run check`:** no problems, no type errors, 489 KB of JavaScript gzipped (budget 600); 303 fonts and pictures, 9.61 MB. Exported into `review/serve`; on :4817 the hover check passes (look a, 390 light).
- **Commit:** this section's commit, not pushed. The ZIP waits for the pick of a look.

### For Ramin

1. **Touch (my choice):** a finger resting on a bunched piece shows its price, and lifting it as a tap brings that piece to the front. A drag hides it. Alternative: no price on touch at all, the tap alone.
2. **On a phone there is no hover:** the other prices show only under a resting finger, as in 1. The request names the mouse, so that is how I read it for touch.
3. **No lift or highlight** of the pointed-at piece (optional in the brief): say if you want one.
4. **Still open:** pick a look (a, b or c), which also brings the assets under UpFork's 300; the 4× CPU budget; the opening tap.

**Lessons: 85 entries in `LESSONS.md`** (34 design, 21 tools, 17 my-mistake, 13 not-in-docs); this round's are 79–85.

## Ready for listing: look a only (2026-11-12)

Ramin, relayed by the supervisor: «هر دو کامپوننت اوکی هستند آماده کن برای لیست شدن». He named no look; he reviewed look a as the default link, and the supervisor's decision is **look a (Gallery), light and dark**. His approval also settles, as they are: touch (a resting finger shows the price, a tap brings the piece forward), no lift on hover, the finite rail, the motion, and the pictures (no remakes).

- **preflight:** the motion and web lessons already applied; for the importer, L-TJJJ (it keeps only the assets the code names: every picture here is a `require`) and L-1ATB (400,000 characters at most: see the plan below). `search_lessons` for the ZIP, the importer's asset cap and the install check: nothing else fits.
- **Removed (looks b, Linen, and c, Concrete):**
  - `lib/looks.ts` and the `?look=` switch; `lib/use-look.ts` became `lib/use-demo-fonts.ts` (the demos' fonts only). The demos now use Turnrail's own `COLOURS` and `SKIN`, which were look a's, so look a is drawn exactly as before.
  - The `wall` option of `skin` and the 8 linen and plaster wall pictures (`assets/walls/linen-*`, `plaster-*`, 1x and 2x). Only limewash is left.
  - In the docs: the README's `skin` row and PHOTOS.md's walls line. Nothing a buyer reads mentions three looks. LISTING.md never did.
  - QA: `looks-sheet.mjs` and `looks_sheet.py` deleted; `palette.mts` and `garment-wall.py` now read the theme.
- **Fonts and pictures: 295**, under UpFork's 300 (303 before), 9.22 MB.

### My picks on what was left open (each can be undone)

1. **The `skin` prop keeps** `radius` (points or `'pill'`), `swatch` (`'circle'` or `'square'`) and `labelCase`. They are a buyer's styling options, not looks, and cost no assets. Alternative: remove them too.
2. **The 4× CPU budget** (not met on the web): left as it is. The motion is approved as committed; the compositor rewrite stays a possible later round.
3. **The opening tap** (about 200 ms at 1× before the flight): left as it is.
4. **Filters:** not built. The listing describes no filters. Alternative later: "push aside" chips (P8, item 3).
5. **The rail's height** follows the longest piece (real lengths, P8, item 4): kept.
6. **UpFork's install check and two copies of React's types:** Turnrail uses no `Ref`, and the check passes. Changing the check in irinlayer stays a separate decision (P7, item 2).
7. **The folder and ZIP keep `swivel-rail`:** kept.
8. **A small text addition:** the listing's description now has a line on the price tags (the front's, and any piece pointed at). It was written before the tags existed. LISTING.md and `work/swivel-rail/LISTING-description.md` (paste-ready, no fences) say the same, checked by script.

### Checks (look a, light and dark)

| Check | Result |
|---|---|
| `npm run check -- swivel-rail` (no test screens) | no problems, no type errors, 488 KB of JavaScript gzipped (budget 600); **295 fonts and pictures**, 9.22 MB; exported into `review/serve` |
| The tap walk (`walk.mjs`, 4→1→14→1 and the bag, light and dark) | 62 of 62 stops |
| Hover (`hover_check.mjs`), 390 × 844 and 320 × 568, light and dark | the store and the Persian RTL case, 8 runs: one tag at rest, 14 of 14 pieces show their own tag under the mouse, 0 overlaps, 0 half-transparent, 0 hand-over faults |
| Touch (`tagtap.mjs`) | 5 of 5: hidden at rest, shown under the finger, the tap brings that piece forward |
| Films (`drive.mjs` + `tags_check.py` + `film_check.py`), 16 runs | 0 tags on tags, on words or in the card, 0 half-transparent, 1 price at the end; hooks 0.001 pt, thinnest 0.338, 0 frames with two cards, swing at most 2.6°, still 588–879 ms after the last move |
| Contrast from the pixels (`contrast.mjs`: rail, detail, size guide, bag) | lowest 4.81:1 light ("2 left" on the rail), 5.49:1 dark; palette pairs all pass (`palette.mts`); every garment at least ΔE 10 from the wall (`garment-wall.py`) |
| UpFork's install check (`builder/check.mjs`, a fresh Expo app, strict `tsc`, web export) | ok in 251.8 s; the seven packages at the SDK's versions (expo-font 57.0.4, expo-haptics 57.0.3, Gesture Handler 2.32.0, Reanimated 4.5.1, safe area 5.7.0, SVG 15.15.4, Worklets 0.10.1); no type packages; no malware; one note: npm could not be asked about Reanimated's facts this time |
| UpFork's preview build (`builder/build.mjs` through `builder-run.mjs`, posters) | ok, a 1.94 MB page in 64 s, 295 assets; both posters show every piece in view, in Instrument Serif, light and dark, the front's tag only |

### The ZIP and the listing

| | |
|---|---|
| The ZIP | `mobile-kit/dist/swivel-rail.zip` from `24bce7c`: 324 files, 9,748,155 bytes, sha256 `b34fd19ffc23722bdeaedf26f1afb683812d46035304232b08f3d61bd5d6d694`; 0 of 29 text files with a CR; no `looks.ts`, no linen or plaster file |
| UpFork's planner on the unpacked ZIP | 0 problems, 0 warnings; title, URL name, categories and demos as LISTING.md; 21 files; **295 assets (150 base with 4 fonts, 113 @2x, 32 @3x), under 300**; 9 packages |
| Code size | 24 files, 284,035 characters, under UpFork's 400,000 (L-1ATB) |
| URL name | `turnrail-clothing-rail-react-native`: free (upfork.dev answers 404 for it; a listed product answers 200) |
| Paste-ready text | `work/swivel-rail/LISTING-description.md`, no fences, the same words as LISTING.md's description (checked by script) |
| LISTING.md | the ZIP's record (date, commit, counts, sha256) added in the commit after `24bce7c`, which pushes both. The planner on the folder with it: the same title, URL name, categories, demos, 21 files and 295 assets, 0 problems (after LESSONS 88) |

**Left for Ramin:** to list it on UpFork (Admin → New product, the ZIP or the folder), and nothing else from this step. Nothing was listed, posted or published.

**Lessons: 88 entries in `LESSONS.md`** (35 design, 22 tools, 18 my-mistake, 13 not-in-docs); this step's are 86–88.

### The listing values, fixed by the supervisor (2026-11-12, later)

Ramin, relayed: «اوکی آمادش کن مقادیر رو بده نامی که سئوی خوبی داشته باشه سامری تگ ها و کتگوری ها دیسکریپشن و آدرس فایل زیپ». He lists it himself in Admin → New product.

- **LISTING.md now has:**
  - Title "Turnrail — Fashion Shop Product Carousel & Detail Sheet for React Native and Expo";
  - URL name `fashion-shop-product-carousel-react-native` (404 on upfork.dev, so free), replacing `turnrail-clothing-rail-react-native`;
  - a 254-character summary (the form takes 280; the old one had 345);
  - categories Carousels, Gestures, Commerce, with Commerce picked last;
  - tags react-native, expo, reanimated, ecommerce, clothing-store, product-detail, shopping-bag, shared-element;
  - MIT, free.
- **The description has no fence now**, so it copies as it is; the planner reads it either way. It is the same as `work/swivel-rail/LISTING-description.md`.
- **A note in a row is part of the value:** "Commerce (pick Commerce last…)" became a category's name; the note moved above the table (LESSONS 88).
- **The ZIP again, from `db5551c`:** 324 files, 9,748,824 bytes, sha256 `f23fdb70932c4493504f8469906585b83d443026afa057825c0cba85bd1eab11`, 0 CRs. The planner on it gives 0 problems, the new title, URL name and categories, 21 files and 295 assets (150 base, 113 @2x, 32 @3x). It replaces the ZIP from `24bce7c` (`b34fd19f…`).

### The public copy in free-components, and the final ZIP (2026-11-12, later)

Ramin, relayed: «در ریپو عمومی هم منتشرشون کن هر چی کامیت و پوش هم لازم هست بزن چیزی باقی نمونه». The supervisor commits and pushes free-components itself, under UpFork's name; I commit nothing there.

- **First, the shipped files were cleaned in the product** (they are public through the listing too):
  - `d93b88d`: four comments named Ramin's choices and reviews; one cited the supervisor; three pointed at `work/` scripts. PHOTOS.md named the person who made the pictures; it now says UpFork, as the public repo does.
  - `5c06d51`: 92 comment lines pointed at the build's own notes ("LESSONS 20", "§8.1", "V15", "polish §2"), which no reader can open. The pointers went and the words stayed; links to UpFork's public lessons (L-YPAV, L-KEX9) stayed. Comments only; the kit check passes.
- **The final ZIP, from `5c06d51`:** 324 files, 9,748,209 bytes, sha256 `563218a160c7b065f424f4c7fcc396917c14b09c7527f534df95ef58319c5ae2`, 0 CRs, no private word or note pointer in any shipped file. The planner gives 0 problems, the listing values, 21 files and 295 assets.
- **`free-components/turnrail/`** (not committed; the supervisor checks and commits it):
  - **Contents:** 329 files, 10,266,193 bytes. A small Expo app: App.tsx (the three demos and the theme a tap apart, in a phone-sized card on a wide screen), app.json, index.ts, tsconfig (strict), package.json and package-lock.json (571 packages, all from registry.npmjs.org).
  - **The product's own files:** components/, lib/, demos/, assets/ and PHOTOS.md, byte for byte the same as the product's.
  - **Docs:** README.md (the product's, with the live preview and how to run it), and LICENSE (MIT, UpFork, with the pictures and the fonts set apart).
  - **Private words:** a grep for C:\, the name, Temp, NARSIS, laptop, VPN, Gmail, Karvan, Hangline, supervisor, `work/` and note pointers finds nothing. The one hit is "network/" in a lockfile address.
- **Proof, from a clean copy** (no node_modules):
  - `npm ci` from registry.npmjs.org: 1 min 28 s;
  - `tsc --noEmit` (strict): no errors;
  - `expo export --platform web`: ok;
  - in Chrome at 1×, 2× and 3×: 142 of 142 pictures load, every demo tab shows 14 pieces, 0 page errors, 0 failed requests. The one console line is Chrome's own `/favicon.ico` (the export has none, like the other React Native folders).
  - **The first export lost 58 pictures to 404s;** an export with `--clear` fixed it (LESSONS 89).
- **free-components README:** Turnrail's row after Confirm Button's, and its section after Confirm Button's section: the picture, what it is (and that the pictures are AI-generated, not under MIT), the install line, the live preview and the source. The intro's counts are left to the supervisor. Previews: `.github/previews/turnrail-light.webp` and `turnrail-dark.webp`, 750 × 1624 like the other mobile ones (UpFork's builder's posters).

**Lessons: 90 entries in `LESSONS.md`** (35 design, 23 tools, 19 my-mistake, 13 not-in-docs); this step's are 86–90.

### The site's save checks on the ZIP (2026-11-14)

After Hangline's ZIP was refused at the save (a server-side style check the local tools never run), the supervisor asked for the backend's whole save path to be run on Turnrail's ZIP.

- **The path for a mobile product:** `ManagedProductsController.SaveSource`, then `SourceCodeService.SaveAsync`:
  - the assets: uploaded, and the kind named matching the content;
  - `MobileCode.Analyze`: files, demos, Styles (none for mobile), the assets' paths, count (300) and size (100 MB), imports, and the kit's rules;
  - the preview font.

  Before the save, every asset's upload runs `RegistryAssets.Inspect` (and a malware scan, server only).
- **Run locally** (`scripts/qa/save-plan.mts` and a temporary test, `scripts/qa/save-check.md`) on `dist/swivel-rail.zip`, sha256 `563218a160c7b065f424f4c7fcc396917c14b09c7527f534df95ef58319c5ae2`: 21 files, 3 demos, 295 of 295 assets inspected, **no problems**. Nothing changed; that ZIP is the one to import.
- **Noted, not changed:** the planner counts `lib/demo-garments.ts` and `lib/use-demo-fonts.ts` as installed files (a demo-only helper must sit in the demos' folder), so `expo-font` is among the buyer's packages. It has been so since P7, and the install check passes with it.

**Lessons: 91 entries in `LESSONS.md`** (35 design, 24 tools, 19 my-mistake, 13 not-in-docs).

### The two articles, published (2026-11-14)

Ramin asked for an instructive article on each half of Turnrail, published with their lessons. Both are live on upfork.dev, of the kind "behind the build", attached to the listed product and naming Claude Opus 5.5. The ids, the lesson numbers, the checks and the site's notes are in `docs/articles/PUBLISHED.md`.

- **(a) The turning rail, 18 lessons:** https://upfork.dev/articles/a-garment-rail-in-react-native-where-each-piece-turns-on-its-hook-perspectiv
- **(b) Swing tags and the flights, 20 lessons:** https://upfork.dev/articles/swing-tags-and-a-flight-off-the-hook-in-react-native-outline-hit-tests-share
- **Changed while publishing:**
  - (a): three Applies to lines;
  - (b): the title, 104 to 99 characters; the density file names, which the site read as e-mail addresses; one Applies to entry over 100 characters (LESSONS 92).

  The files in `docs/articles/` are the published text.
- **Checked:**
  - `search_lessons`: 18 and 20 by article, 38 by product, and three phrases each find their lesson;
  - the live pages show every lesson and the product card;
  - the product page lists both articles.
- **Not applied:** 55 advisory notes from the site's own reviewer (13 on (a), 42 on (b)), kept in `PUBLISHED.md`. Many say a design lesson is "not a surprise", or that a Rule could name what the assistant sees.

**Lessons: 92 entries in `LESSONS.md`** (35 design, 25 tools, 19 my-mistake, 13 not-in-docs).
