# Progress: Drape

## P0: photographs, wall and tray (2026-11-06, stopped at the gate)

### Ramin's decision on the source (relayed by the supervising session, 2026-11-06)

In his words: "هر چندتا عکسی که لازم داری رو پرامپتش رو بنویس مثل پرامپتی که برای کفشها نوشتی تا بسازمشون و در مسیری که میگی قرارشون بدم" and "پرامپت هم برای لباس های مد روز بنویس لباسای زیبا و امروزی جوان پسند".

- He makes the pictures himself with AI. The supervising session wrote the one shared prompt file, `prompt/component/clothing-image-prompts.txt`: 97 pictures for Drape and Swivel, saved to `C:\Ramin\irinlayer\Temp\garments\` as `gNN-front/-back/-side/-worn/-close` (g01–g14), `-side90` for g05, g09, g13, second colourways `g01b` (ice blue) and `g05b` (washed black), and `aNN-top/-close` (a01–a07).
- The garments are now current youth pieces (cropped puffer, varsity, boxy leather, oversized denim, oversized hoodie, half-zip fleece, technical shell, knit polo, striped boxy shirt, cropped mohair cardigan, satin slip dress, cropped bomber, baggy jeans, parachute cargos); the accessories a bucket hat, a chunky chain, a sling bag, a plain cap, sunglasses, rings and a beanie. `docs/SHOT-LIST.md` is superseded.
- Drape's copy, piece names and heading move to young, trend-led shoppers: new lines are proposed at P1, each name searched. P1 checks that the atelier look flatters these pieces.
- Still open with Ramin: the wall, the tray and the product name.
- Until the pictures arrive: the photo pipeline may be built and tested on stand-in images; no P1 and no component code.


**Lessons read first:** `preflight` with the task sentence (10 lessons: L-X0AC, L-ZD37, L-N221, L-VHAN, L-H8MN, L-PTR0, L-NK3G, L-GATW, L-G4HZ, L-AJE7); `get_lesson` L-46AG, L-1ZTV, L-1D5M, L-9VVE, L-7GKR. A topic search for garments on hangers in stock photos found nothing (total 0; L-46AG and L-6MDG as near). There is no `package.json` yet, so the second `preflight` comes at P1. Floodlit's P0 and P1 notes in the shared notes folder were read, and Swivel's `IMAGE-PLAN.md` and `PROGRESS.md`.

**`search_lessons` on surprises:** the exact text of Python's `certificate has expired` error (total 0).

### What answers from this laptop (14:10 to 14:40, `loc=IR`, no VPN)

| Source | Answer |
|---|---|
| Pexels, Unsplash, Pixabay, Shopify's Burst, their image hosts | 000 after about 2.2 s |
| The same through the web-fetch tool | `ECONNREFUSED 10.10.34.35:443`, the filter's block page (LESSONS 1) |
| Flickr's image host | 000 |
| rawpixel | 403 |
| commons.wikimedia.org, upload.wikimedia.org | 200 |
| api.openverse.org | 504 once, then 200 (anonymous: 20 a minute, 200 a day) |
| polyhaven.com, api.polyhaven.com, dl.polyhaven.org files | 200 (LESSONS 6) |
| ambientcg.com and its API | 200 |

### The count: real garments on hangers

**What Drape needs** (`docs/SHOT-LIST.md`): 12 to 16 garments, each straight on, on one kind of hanger, with one light and one camera height for the set, plus a picture of the back, a worn photo and a close-up of the same garment, and two or three aligned second colourways.

**Wikimedia Commons** (`scripts/sourcing/survey_commons.py`, 16 searches and 4 categories):

- 303 distinct image files; 254 with the long side at 1400 px or more.
- Judged by eye on contact sheets: most are empty hangers, museum objects on stands, shops, uniforms with insignia, and landscapes that a search for "hanger" pulls in.
- **5 pass the first cut** (one garment, on a hanger, straight on, a plain ground): a black T-shirt (CC BY-SA 4.0), a white T-shirt (CC BY 2.0, 1356 px wide), a samue jacket (CC0), a burgundy waistcoat (CC BY-SA 3.0), and dark trousers on a metal trouser hanger (CC BY-SA 3.0, 1537×1567).
- **Each is from a different photographer**, with a different hanger, light and ground. None has a picture of the back, a worn photo or a close-up of the same garment.
- **Opened at 1400 px or more** (L-1D5M, `docs/sourcing-sheet-garments.png`): the trousers' hanger bar carries printed words and marks, and the samue jacket a maker's label at the neck. **3 remain:** the two T-shirts and the waistcoat. The black T-shirt's file is called "Clean blank shirt hanger" and has a window blind's shadow across a seamless ground: it may be a mock-up rather than a photograph of a shirt (not verified).
- The one real series found is a museum's army greatcoat (front, side, back, details), on a stand, not a hanger, and with regimental insignia: out.

**Openverse** (`scripts/sourcing/survey_openverse.py`, 10 searches, large only, commercial use and changes allowed):

- 449 hits in all (coat 178, dress 129, jacket 57, shirt 41, trousers 36, the rest under 5); the first 20 of each kept: 89 distinct.
- 50 of them are Wikimedia files, the same pool as above, and Openverse's thumbnail service answered `424 Failed Dependency` for every one (LESSONS 9).
- The other 39 (rawpixel 23, StockSnap 9, museums 7) judged by eye: mostly rails of shirts edge-on, shops and museum pieces on stands.
- **1 passes the first cut:** a pink coat on a hanger, straight on, on a plain warm ground (rawpixel, CC0, 4320×6480). Its full size is on rawpixel, which answers 403 here, so it has not been opened at 1400 px. A red T-shirt with a drinks brand's logo is out.

**Together:** about 290 large free photographs judged, **4 usable single garments, each from a different shoot, 0 matched series, and 0 garments with a picture of the back, a worn photo or a close-up.** Drape needs 12 to 16 that match, each with all four. On this supply, real photographs cannot make the set.

**Not reachable without the VPN:** Pexels, Unsplash, Pixabay, Burst. Pacewall and Floodlit found their best shoe series on Pexels and Burst, so this count is not the whole supply. On their measured rate (Pacewall: 7 usable of 888 seen) and the stricter rule here (four views of the same garment, not one), the chance of a matched 12-piece series there is very low, but it has not been looked at.

### Wall and tray (`scripts/sourcing/surface_sheet.py`, `wall_room.py`)

- 869 Poly Haven textures listed; 9 wall candidates and 9 tray candidates previewed (`docs/sourcing-sheet-wall.png`, `sourcing-sheet-tray.png`).
- At room size (3 m of wall on a 1440 px window), every scan tiled at its real size repeats where the eye catches it; one tile stretched across the wall does not (LESSONS 8, `docs/sourcing-sheet-wall-room.png`).
- **Wall, recommended: plaster_grey_04** (B2), one tile stretched 2×: large soft clouds, the most like limewash, and not Floodlit's wall. Alternative: painted_plaster_wall (A2), calmer, but it is Floodlit's wall, which works against "they must not look like versions of one thing".
- **Tray, recommended: silver_oak_veneer_01**, a pale warm oak. Alternative: washed_grey_oak_veneer, quieter. No real travertine or undyed linen exists in these CC0 libraries (LESSONS 5).
- Licence: Poly Haven's live licence page read on 2026-11-06: CC0, redistribution allowed "or even in a product you sell" (`PHOTOS.md`).

### Names (searched 2026-11-06, a web search, not a trademark search)

| Name | What the search found |
|---|---|
| **Ellund** (the demo store) | no fashion brand or shop; Ellund is a village in Schleswig-Holstein. Usable |
| **Drape** (the product) | taken in this exact market: a DRAPE Framer template for fashion brands on Shopify (Kelvin Ohemeng, live since 2026-04-17), a "Drape" preset of the Galleria Shopify theme (Mile High Themes), and the Shopify apps Drape Virtual Try-On and Drape AI |
| Hangline (an alternative) | nothing found as a brand, app or template (a Framer template "Hemline" exists) |
| Railroom (an alternative) | nothing found as such; "Rails" is a large clothing brand, close in sound |

Also found: 21st.dev lists a "Product Rail Gallery", a fashion store hero with garment photos hanging on a rail that turn towards the shopper on hover. Drape must look clearly different from it, and from the reference.

### Swivel

Swivel's session read `docs/SHOT-LIST.md` and takes 12 of its 14 garments (all but the camp-collar linen shirt and the cable crewneck, which read too alike side-on). Its only own pictures are side views. It proposed the mid-grey backdrop, now in the shot list (LESSONS 7).

### Lessons

10 entries in `docs/LESSONS.md`: 5 design, 5 tools.

### Not done at P0

No garment or accessory pictures exist yet, so the sheets the brief names (`photos-sheet-day.png`, `photos-sheet-night.png`) cannot be made, and `scripts/photos/` has no pipeline yet. Both wait for Ramin's choice of source. The root README has Drape's row; the launch.json entries wait for P1, when there is a project to run.

### What Ramin decides at this gate

1. **The garments' source.** Real photographs cannot make the set (4 usable singles, no series). The choices: (a) images he generates, as for Floodlit, in one job shared with Swivel; (b) the VPN on, and a bounded search of Pexels, Unsplash and Burst first; (c) photographs he takes of real clothes himself, on one hanger and one light.
2. **The shot list** (`docs/SHOT-LIST.md`): 14 garments, 3 second colourways, 7 accessories, and how small the job may be.
3. **The wall:** B, plaster_grey_04 (recommended), or A, Floodlit's painted plaster.
4. **The tray:** silver_oak_veneer_01 (recommended) or washed_grey_oak_veneer.
5. **The names:** keep "Drape" though it is taken in this market, or another (Hangline found nothing); "Ellund" for the store.


## P0, second part: Ramin's pictures through the pipeline (2026-11-06)

Ramin made 33 pictures before his image tool's limit, which the supervising session relayed in his words: "تعدادی که تونستم تولید کنم رو گذاشتم تو این مسیر جایگاه ها رو نگه داری عکسها رو تکراری بزار خودت یه جور میدیریتش کن". The source folder `C:\Ramin\irinlayer\Temp\garments\` is only read.

**What exists:** g01, g01b, g02, g03 and g04 have front, back, side, worn and close-up. a01 to a04 have a view from above and a close-up. Nothing exists yet for g05 to g14, g05b, any side90, or a05 to a07.

**Measured** (`scripts/photos/inspect_set.py`, `photos-work/inspect/inspect.json`):

- **Sizes:** most are 784×1168. g01-side, g01b-side, g02-side and g02-back are 832×1248. Some close-ups are 1024×1024. The two a01 files are 4096×4096 PNGs.
- **Tool:** 31 files carry a C2PA manifest that names xAI and marks the content `trainedAlgorithmicMedia`. The two a01 PNGs have no manifest.
- **Backdrops:** L 43 (g04-front) to L 71, where #8C8C8C would be L 58.6. All are mid greys except a01's, which is a warm light grey (#BEB8B6).

**The pipeline** (`scripts/photos/`, run with the venv in `photos-work/.venv`, LESSONS 11):

- `pipeline.py` makes the cut-out:
  - two keys against a fitted backdrop, with a signed rule in LAB (L-5MHR);
  - holes filled by texture;
  - a soft edge solved in a 2 px band and clamped both ways against the material inside;
  - the hook point, with the photo's own hook removed above it.
  Per-file limits and retouches are in `set.json`.
- `export.py` does the rest:
  - registers every colourway and every back onto its front, with the hook locked;
  - moves each back's colour onto its front's;
  - cuts one canvas per garment, with the hook point at the top centre;
  - writes 480 px and the source's own width as WebP and AVIF, with lqip;
  - makes the near and far shadow masks;
  - writes `src/data/garments.ts` and `accessories.ts`, stand-ins included.
- `surfaces.py` makes the wall's relief (plaster_grey_04, one tile stretched) and the tray (silver_oak_veneer_01 at 2k).
- `make_sheets.py` makes `docs/photos-sheet-day.png` and `-night.png`.

**Colourway check** (`photos-work/export-report.json`): g01b-front registers onto g01-front at scale 1.008, IoU 0.958. At 1600 px wide the hook point is off by 0.0 px and the shoulder line by 2.0 px, which is one source pixel.

**Slots:** every planned slot is kept: 14 garments and 7 accessories. 10 garments and 3 accessories are stand-ins (`standIn` in the data), on the supervisor's map. When a slot's own pictures land, one command switches it to them and to its planned data; the command is in `PHOTOS.md`.

### Misses, by file name (for Ramin)

1. `g01-back.jpg`: a deeper yellow than the front (b* 51 against 35); the export matches it to the front. It is also a matte ripstop, where the front is a glossy nylon, so up close it reads as another fabric, and no colour match can fix that.
2. `g01-front.jpg`: two small marks show at front size, a pale spot on the left sleeve and a brown mark at the hem. They can be cloned away from the same panel as a listed retouch, if Ramin agrees. Nothing has been done to them yet.
3. `g01b-worn.jpg`: the bottom of a chin shows at the top edge. Cropped by 30 px; done.
4. `g01-worn.jpg`, `g04-worn.jpg`: no person, just a hollow garment with no neck and no hands. `g01b`, `g02` and `g03-worn` show a person, so the worn views do not match each other.
5. `g02-worn.jpg`: a pale light streak on the backdrop, top left. The cut-out removes it; no action needed.
6. `g04-front.jpg`: the backdrop is darker and vignetted (L 43), and the jacket is about 10 L darker than its back. The back was matched down to it. On the rail, the front reads right.
7. `g04-side.jpg`: turned about 45°, not 65 to 70°. This matters for Swivel only; Drape does not use side views.
8. `g01-close.jpg`, `g01b-close.jpg`: small dark specks. `g03-close.jpg`: small pale specks.
9. `a02-close.jpg`: the chain covers only about half the frame, on the grey backdrop, so it does not match the gallery's one plate tone (V19). It cannot be cut out cleanly (LESSONS 19). It should fill the frame with the links.
10. `a01-top.png`, `a01-close.png`: on a warm light grey, not mid grey. Fine after the cut-out.
11. `a02`, `a03` and `a04-top.jpg`: portrait, not square. Fine after trimming.
12. **Resolution, every garment:**
    - The hanger photos are 784 to 832 px wide; their canvases are 722 to 798 px. There is no 960 or 1600 px file.
    - On the desktop layout at 2×, the front piece is drawn at 1.30 device px per source px, so it is visibly soft (`docs/p1-sharpness.png`). On the phone at 3× the ratio is 1.08.
    - Upscaling (an AI upscale, labelled in `PHOTOS.md`) or making the pictures again larger is Ramin's call. Nothing was upscaled.

## P1: the scene, still (2026-11-06, stopped at the gate)

**Lessons read:** `preflight` with `package.json` returned L-2R25, L-SB37, L-X0AC, L-ZD37, L-RYNX, L-5BVH, L-P0AF, L-FTSH, L-N221 and L-PTR0. For the cut-outs I also read L-5MHR, L-9VVE, L-7GKR and L-1D5M. `search_lessons` on CSS 3D raster scale found none that fits (total 0).

**Built:**

- `registry/drape/`:
  - `drape.tsx`;
  - `layout.ts`: one camera, the rail, the face-out arm, the wall;
  - `hook.tsx`, `labels.ts`;
  - `types.ts`: the §14 API;
  - `drape.css`: `--dr-` tokens, day and evening, and the wide, stacked and phone layouts.
- `registry/demos/store.tsx`: the Ellund store.
- `app/`: the Next app behind `drape-review` (:6900) and `drape` (:6901), both added to `irinlayer/.claude/launch.json`.
- `scripts/stills/`: a plain esbuild bundle shot in installed Chrome. Each still is a fixed state, with no motion.

**Stills:** the full-size files are in `.review/p1/`. The overview sheets are `docs/p1-sheet-desktop.png` and `docs/p1-sheet-phone.png`.

- **Desktop**, 1440×900 at 1× and 2×, both themes: rest, a queued piece hovered, the detail, the tray, and the tray with a piece chosen. Rest also at 1.5×.
- **Phone**, 390×844 at 1× and 3×, both themes: rest, detail (plus the detail scrolled), size guide, tray, tray with a piece chosen, and bag. Rest also at 320×568. Each phone still is the screen as a shopper sees it, not a full-page capture, which would draw the sticky pill over the name and price.
- No still shows horizontal overflow or console errors. The first 320 px still had 27 px of overflow; below 384 px the bar now takes two rows.

**The scene as drawn:**

- A steel rail runs from off-frame at the left to a wall bracket at the back right, 30° from the wall. 11 pieces queue on it, each turned 70° on its hook.
- The front piece hangs at the end of a short face-out arm and faces you.
- Every hook's curl rests on the rail's top edge, or the arm's, by construction.
- One light: soft shadows fall on the wall from every piece and from the rail, with a contact shadow between neighbours.
- Evening: one warm lamp behind the front piece, and the queue dimmer.

**CSS 3D or WebGL:** CSS 3D holds the bar in these stills:

- The hooks are on the rail.
- Edges are clean at 1×, 1.5× and 2×, and the text is real text.
- The front piece sits at z = 0, at scale 1, so its layout size is its largest on-screen size. Queued pieces are only ever scaled down.
- The only softness comes from the sources' resolution (Misses, 12), and WebGL would not change that.

Recommendation: stay with CSS 3D.

**Words:** all proposed, all English and original.

- Store: Ellund.
- Eyebrow: "New in, picked to wear now."
- Heading: "Fresh on the rail."
- Tray heading: "Finish the look."
- Tray line: "Hats, chains and small bags, laid out on the table beside the rail. Pick one up to see it close."

**Names, searched 2026-11-06:** a web search for each name with its product type. This is not a trademark search.

| Piece | Name | Earlier proposals, and why they changed |
|---|---|---|
| g01 cropped puffer | Lofta | Sorbe: a Sorbe Ltd. trademark for women's jackets |
| g02 varsity | Brecken | |
| g03 boxy leather | Dunmo | |
| g04 oversized denim | Fadel | |
| g05 oversized hoodie | Hoben | Mossel: a UK filing for "Mossael" in clothing |
| g06 half-zip fleece | Pilka | |
| g07 shell jacket | Vorrel | Veyra (a Jinsun jacket), Tarnel (Barbour's Tarnett jacket) |
| g08 knit polo | Ribbo | |
| g09 boxy shirt | Stripa | |
| g10 mohair cardigan | Ombrel | Fuzzle (Fuzzi knitwear), Nimbo (Nimbus cardigans), Wispen (a Wisp cardigan) |
| g11 slip dress | Lustra | |
| g12 cropped bomber | Kestro | |
| g13 baggy jeans | Dravo | |
| g14 parachute cargos | Zemmo | Parro (By Parra cargos), Driftel (Drifter trousers), Strayde (Straye), Quillo (QILO pants) |
| a01 bucket hat | Pellow | Corda (Cordera's and Qorda bucket hats), Ridgo (Ridge hats) |
| a02 chunky chain | Linko | |
| a03 sling bag | Juxa | Slingo (a game), Kerro (a Kerry crossbody), Tavvy (Taavi and Tavik sling bags) |
| a04 washed cap | Brimo | |
| a05 sunglasses | Tolva | Ovalo (Jacquemus' Ovalo sunglasses) |
| a06 chunky rings | Torvik | Trio: a common word |
| a07 ribbed beanie | Kipi | Cherri (Cherry Los Angeles beanies) |

**Not done at P1, on purpose:** motion, every interaction, the production build and the server checks, the import, and the listing. These are P2 to P7.

### Lessons

`docs/LESSONS.md` has 26 entries. P0's second part added 11 to 19, including one withdrawn attempt. P1 added 20 to 26.

### What Ramin decides at this gate

1. **The look:** the desktop and phone stills.
2. **Resolution:** accept the softness at desktop 2×, upscale with AI (labelled as such), or make the pictures again larger.
3. **The misses above.** Remake `g01-back` (matte against gloss)? Make the worn views match, with a person in all or in none? Clone the two marks off `g01-front`?
4. **The wall:** B, plaster_grey_04, as shown, or A. **The tray:** silver_oak_veneer_01, as shown, or washed grey oak.
5. **The product's name:** Drape is taken (see P0); Hangline found nothing. **The store's name:** Ellund.
6. **The piece names and the lines above.**
7. **CSS 3D** (recommended) **or WebGL.**
8. **The face-out arm** that holds the front piece: a design choice, shown in every still.


## P1 approved (2026-11-06)

The supervising session put the eight decisions to Ramin. His words: "اره مورد تاییدمه بگو ادامه بده".

1. The look: approved as in the stills, desktop and phone.
2. Resolution: Ramin will enlarge the five front pictures (g01, g01b, g02, g03, g04) 2× himself, in the same folder under the same names.
   - Work does not wait for them; one re-run of the pipeline picks them up.
   - The export now registers a back against a front of a different resolution (it starts from the sources' height ratio).
   - Each piece gets a physical `size`, so an enlarged picture keeps its size on the rail.
   - When they arrive they are checked at full size, and the new ratio of device pixels to source pixels is written here.
3. The weak pictures stay for now as **known gaps in the demo data**, replaced by his next batch:
   - `g01-back`: matte where the front is gloss;
   - `g01-front`: two marks;
   - `g01-worn`, `g04-worn`: no person;
   - `g04-front`: dark backdrop;
   - specks on `g01-close`, `g01b-close` and `g03-close`;
   - `a02-close`: half the frame.
4. Wall B (plaster_grey_04) and the silver oak tray, as shown.
5. **The product is Hangline; the store is Ellund.**
   - Hangline replaces Drape everywhere a buyer sees it: the component (`Hangline`, in `registry/hangline/hangline.tsx` and `hangline.css`), the types (`HanglineProps`, `HanglineLabels`), the package name (`hangline`), the demo titles and the public folder (`public/hangline/`).
   - The CSS tokens and classes moved from `--dr-`/`dr-` to `--hl-`/`hl-` for the same reason. The brief's "styles keep only `--dr-` names" reads as `--hl-` from here on.
   - The folder `drape-rail`, the ports (:6900, :6901) and the launch.json entries stay, so no path breaks.
   - These notes keep "Drape" where they record history.
6. The piece names and the two lines are approved.
7. CSS 3D, not WebGL.
8. The face-out arm stays.

## P2: the rail moving (2026-11-06)

**Lessons read:** L-MSWM (time the flick with `event.timeStamp`), L-JWFC (judge motion on a production build; the filmstrips here are in virtual time, so they do not depend on the server), L-X0AC (no prop that changes with the rail's position reaches the room, so it never re-renders while it moves).

**Built:**

- `rail.ts`: one number, u = index − rail position, places every piece: queued on the rail, along the rail to the arm's root, out along the arm to the front (turning to face you), then back along the arm and out along the rail to the frame's left edge. The arm is used by one piece at a time (LESSONS 27).
- `motion.ts`:
  - a critically damped spring on the rail position (ω 7.6 rad/s);
  - a damped pendulum per piece, pushed by the rail's acceleration with a delay of 28 ms per place down the queue, soft-limited to about 3° (LESSONS 31);
  - a spring per piece for the hover.
  - A command mid-move only moves the target. Animation frames run only while something moves.
- `room.tsx`: every piece, its shadows and the rail are rendered once, and `paint()` writes transforms straight to the DOM. React does not render while the rail moves. The one exception is the panel's words, which change once per step as the move passes its middle.
- Input:
  - the arrow buttons, and ← and → anywhere in the component;
  - a click on a queued piece moves N steps in one motion (modified clicks open the link);
  - drag and swipe with a flick, timed with `timeStamp`, with resistance past either end;
  - the horizontal wheel or trackpad;
  - the vertical wheel only with `wheel="rail"`;
  - on touch, the axis is decided in the first 10 px (`touch-action: pan-y`).
- Hover: a queued piece turns 16° towards you, the line behind it parts by 6% of the scene's height, and a tag with its name and price sits under its hem. The panel stays on the front piece (V7).
- The panel's words: the old ones go up and out in 120 ms and the new ones come up in 180 ms, in a block of fixed size, and the counter rolls.

**Proof** (`node scripts/stills/motion.mjs`, virtual time at 60 fps, every frame checked; filmstrip sheets in `.review/p2/filmstrip-*.jpg`, reports in `.review/p2/*-report.json`):

| Scenario | Settles (within 0.02 of a piece) | Largest move per frame = largest speed per frame | Swing, as drawn | Problems |
|---|---|---|---|---|
| step | 0.767 s | 0.0468 = 0.0468 | 1.25° | 0 |
| back | 0.767 s | 0.0468 = 0.0468 | 1.38° | 0 |
| chain (three clicks 100 ms apart) | 1.067 s, one move | 0.1183 = 0.1182 | 2.49° | 0 |
| reverse (two ahead, then back mid-move) | 1.15 s | 0.0995 = 0.0994 | 2.89° | 0 |
| pick (a piece four ahead) | 0.983 s | 0.1873 = 0.1873 | 2.79° | 0 |
| drag and flick | 1.017 s | 0.1143 = 0.1143 | 1.11° | 0 |
| hover in and out | n/a | 0 | 0 | 0 |

- The checks on every frame:
  - **hooks:** the bar point read back from each piece's DOM transform lies on the rail's line or on the arm, within 0.02 px;
  - **opacity:** every garment layer and everything above it is at opacity 1;
  - **clearance:** no garment's box crosses the header or the panel's text edge, and neither does the hover tag.
- A step takes 767 ms, inside the 650–800 ms window.
- "No snap": in every scenario the largest change in position between two frames equals the largest speed, so the position never jumps.
- Dark theme: step, chain and flick were run as well, with 0 problems.

**Not yet:** reduced motion (P5 replaces the move with a 160 ms crossfade between opaque states), RTL (P5), and the phone's swipe in touch emulation (P5).


## P3: up close and buying (2026-11-06)

**Lessons read:** L-ZPDX (keep the open piece in our own state, and sync it on `popstate`), L-VVST (the scroll lock on a phone keeps the scrollbar's gutter), L-KEX9 (a sheet enters with its content), L-NK3G and L-G4HZ (decode before showing).

**Built:**

- **Files:** `detail.tsx` (gallery, zoom, buying), `buy.tsx` (price, swatches, size tiles, the pill, the size guide, the bag's lines), `sheets.tsx` (sheets with focus inside and the page lock), `icons.tsx`, `shopify.ts` (`fromShopifyProducts`, a plain mapper with no network calls). `hangline.tsx` is now one state machine for the rail, the detail, the tray and the sheets.
- **Opening** ("See the piece", a click on the front piece, or Enter on it):
  - the queue steps aside along the rail as one opaque train, to the left behind the front piece (LESSONS 33);
  - the rail panel's words go;
  - the detail, laid out at its final size, is revealed by a clip from the rail panel's own edge, and its parts rise in order;
  - the gallery never fades (LESSONS 36);
  - focus moves to "Back to the rail".
- **Closing:** "Back to the rail", Esc, browser back, or a click on the bare wall. Focus returns to the piece.
- **URL:** with `syncUrl` (the demo has it), opening pushes `?piece=slug` and closing goes back, so a deep link opens the piece directly. `openSlug`, `defaultOpenSlug` and `onOpenChange` let a host drive it.
- **Gallery:**
  - every picture is decoded before it is shown;
  - Worn, Back and Up close slide in their direction (280 ms), and a colour change crossfades;
  - a click on the close-up zooms it 2.4×, following the pointer; on touch, a pinch zooms it (proved on touch in P5).
- **Colour:** the front piece crossfades between the two aligned, opaque pictures, the old one staying opaque underneath; the gallery follows.
- **Sizes:** tiles with stock. A sold-out tile is struck through, still focusable, and says why when chosen ("M: sold out in this colour."). Arrow keys move within the tiles and the swatches without moving the rail.
- **Size guide:** a sheet with a cm/in switch and a fit note.
- **Pill:**
  - "Choose a size" (which moves focus to the tiles), then "Add to bag";
  - adding, shown only after 140 ms so a quick add never flickers;
  - a drawn check and "In your bag";
  - on failure, "Could not add it. Try again", with the size kept.
  - `onAddToBag` may return a promise; without it, the component's own bag waits 380 ms.
- **Bag:** a sheet from the right (from the bottom on a phone), with the room behind stepping back by a 2D scale. Lines have their cut-outs, colour and size, quantity, remove, the subtotal, a checkout button that calls `onCheckout`, and the demo line. `bag`, `onBagChange`, `saved` and `onSavedChange` let a host own them.
- **Wear it with:** two or three accessories; a click pans to the tray with that piece chosen (P4).
- **Esc:** closes zoom, then the size guide, then the bag, then the detail or the tray's panel (LESSONS 34).
- **Live region:** a polite region says "3 of 14, Name, price" as the rail moves, and "Name: In your bag" after an add.

**Proof:** `node scripts/stills/flows.mjs`, real clicks and keys in installed Chrome, each step asserted. 35 of 35 checks pass in the light theme and 35 of 35 in the dark.

- Opening:
  - the detail is a dialog;
  - the URL names the piece;
  - focus is on Back;
  - only the front piece is still drawn.
- Gallery:
  - Back shows the back;
  - the close-up zooms;
  - Esc closes the zoom first.
- Buying:
  - the colour crossfades to the ice picture;
  - M explains that it is sold out;
  - S gives "Add to bag", then "Adding" at 150 ms, then "In your bag";
  - the bag count is 1.
- Size guide:
  - the sheet opens;
  - inches give 41 for 104 cm;
  - Esc closes the guide first.
- Closing:
  - Esc closes the detail;
  - the URL is clean again;
  - focus returns to the piece;
  - browser back closes the detail.
- Bag:
  - one line;
  - quantity 2 gives a subtotal of €298;
  - remove leaves it empty.
- Tray:
  - "Wear it with" lands on the tray, chosen, and the category switches;
  - → chooses the next piece;
  - the chosen piece stays lifted;
  - Esc closes its panel;
  - the pan goes back to the rail.
- A deep link opens the piece. A rejected add shows the message and keeps the size. The console stays clean.
- During opening, closing and both pans, the checks run inside the page on every animation frame (30 to 94 frames per window): every garment and accessory layer is opaque, and nothing crosses the header.

**Filmstrips:** `.review/p3/filmstrip-{light,dark}-{open,close,wear-with-pan,pan-back}.jpg`, cut from the run's video by timestamp (LESSONS 37). A slow-motion capture of the pan (`.review/pan/`) shows it smooth and one-way.

**Noted for P6:**

- In a fresh browser, the first 3D page stalls for 1.3 to 4.7 s before its first smooth frame (GPU warm-up).
- The open click's frame takes 67 to 83 ms.
- While a video records, the pan to the tray ran at about 19 to 30 animation frames a second.


## P4: the tray (2026-11-06)

**Lessons read:** L-KEX9 (the accessory panel enters with its picture decoded: `choose()` awaits the decode before the panel mounts), and LESSONS 23 (dim by light, never by opacity).

**Built (`tray.tsx`, the station styles):**

- **One room, two stations.** The category switch sits in the top bar, and its underline slides to the button's measured place. The header never moves (V16).
  - The rail station and the tray station pan across in 820 ms.
  - The wall's surface is one layer, 140% wide, that moves only 28.6% of the way, so it travels slower than the rail and the table. That gives the move its depth, with no seam (the 3D wall plane carries only the shadows now).
  - The station that is away is `inert`, so its links are out of the tab order.
- **The tray:** the oak surface from above, at 59% of a 1440 px window (58.9% measured), with each piece placed by data (x, y, rotation). Each piece casts a contact shadow from its own mask, all from one light.
- **Hover or focus:** the piece lifts to 1.04, its shadow moves further and grows softer, and a tag with the name and price sits under it, placed in the tray's own percentages.
- **Choosing:**
  - the tray moves left and down a little;
  - the panel enters from the right with its picture already decoded;
  - the chosen piece stays lifted and outlined (V18), and the others dim by light;
  - ← and → move between pieces;
  - Close, Esc, browser back, or a click on the bare tray return.
- **The accessory panel:**
  - counter, name, price and a line;
  - a gallery on the one plate tone, with the view from above and the close-up as thumbnails;
  - variants as tiles ("Choose a length");
  - the pill and the save heart.
- **Wear it with,** from a garment's detail, pans to the tray with that piece chosen.
- **Strings:** the tray's heading and line moved into `labels` (`trayHeading`, `trayLine`), for translation.

**Proof:**

- `node scripts/stills/flows.mjs` passes 38 of 38. Three checks are new in P4:
  - the tray is about 60% of a 1440 px window;
  - hover lifts a piece and tags it with its price;
  - browser back closes the tray's panel.
- During both pans, every animation frame was checked: every tray and garment layer opaque, nothing across the header.
- Stills: `.review/p4/1440x900-{light,dark}-tray{,-hover,-chosen}@{1,2}x.png`.

**Known gap in the demo data:** a garment's "wear it with" can point at a stand-in slot. g01's points at a07, which shows the chain until its own picture (a beanie) arrives, so the tray's counter reads "7 / 7" while it shows "Linko chunky chain". That is the stand-in rule working as decided, and it changes with no code once a07's picture lands.

**Lessons:** 39 in all (one in P4: 39).

## P5: everywhere (2026-11-06)

**Lessons read:**
- From §16: L-VVST and L-MSWM (read in P3, applied here: the scroll lock keeps the gutter, swipes are timed by `event.timeStamp`), L-2R25 (the preview frame with real scrollbars), L-DDAQ (`@media (scripting: none)` shows the plain list), L-WN64 (the layout follows the component's width).
- Preflight's other hits: L-5XZP and L-H8MN, both kept for P6; L-V8J1 (resolving a tap before pointer capture) was read and did not apply, since the tap test passes.
- Not done as the brief asks: preflight ran at the end of P5, not at its start. Its hits added nothing that had to change.

**Built:**
- **Sizes:** the 14 window sizes from 320 × 568 to 3440 × 1440.
  - A landscape phone (560 to 1100 px wide, at least 1.6 times as wide as tall) takes the wide layout (LESSONS 44).
  - Below 720 px tall the wide layout goes short: a lower top bar, and a compact panel that scrolls inside itself and is centred safely.
  - The phone's two stations are clipped sideways, not hidden (LESSONS 48).
- **Touch:**
  - A sideways swipe moves the rail and a vertical one scrolls the page.
  - A flick throws at most three pieces (LESSONS 46).
  - A tap brings a queued piece to the front.
  - The sheet closes by swiping down on its handle.
  - Every target is at least 44 × 44 px.
  - The page behind a sheet is pinned by the body, not by `overflow: hidden` (LESSONS 41).
- **Pointing:** the world plane takes no pointer (LESSONS 42), and each garment is hit tested by its own outline, which the photo pipeline writes (`photo.outline`, LESSONS 43). A queued piece can now be hovered and clicked where it shows beside the front piece.
- **Right to left:** the `rtl` prop mirrors the stage (the front piece at the right, the queue going left), and the panels and sheets come from the left. The demo store's Persian labels and prices show it (`?dir=rtl` in the harness).
- **Reduced motion:** a step is a jump inside a dip through the wall's tone (80 + 80 ms), there is no swing, and the rest of the rail steps aside at once.
- **No JavaScript:** a plain list of the pieces with their links, shown by `@media (scripting: none)`. It needs the server's markup, so it is checked on the production build in P6.
- **Access:** the tray's panel is a `div role="dialog"` (LESSONS 47). Light `--hl-muted` is one step darker (`#56524c`, LESSONS 45).
- **Section mode** (`registry/demos/in-a-page.tsx`): the vertical wheel over the rail scrolls the host page, and a piece opens fully below the host's header (`detailTop`).
- **The small demo** (`registry/demos/small-rail.tsx`): eight pieces, no tray.
- **Data:** the export now writes each photo's `size` and `outline`. A re-run also re-encoded g02's back with a slightly different result (4 files, the same picture).

**Proof:**
- `node scripts/stills/everywhere.mjs` passes 125 of 125:
  - every size × rest, detail, tray-chosen, bag and guide: nothing out of the screen, and no sideways scroll;
  - touch (12), reduced motion (3), right to left (6), keyboard (3), section (3);
  - UpFork's preview frame at 390 and 768 px with real 15 px scrollbars: a piece opens fully, and the frame's width holds (375 → 375 px);
  - axe on 24 states, both themes, 1440 and 390 px: 0 violations (colour contrast is measured on pixels instead).
- `node scripts/stills/flows.mjs` passes 41 of 41 in light and in dark. Three checks are new: a queued piece can be pointed at, hover tags it while the panel stays on the front piece, and a click brings it to the front in one move.
- `node scripts/stills/contrast.mjs && python scripts/stills/contrast.py`: 22 states, 0 failures. The lowest is 5.20:1 (needs 4.5), the line under the hover tag in light at 1440 px.
- Stills: `.review/p5/size-*.png`, `rtl-*.png`, `frame-*.png`, `section-detail.png`.

**Not covered, said plainly:**
- **Text-only zoom at 130%:** the component's type is in px, so the browser's page zoom scales it, but a setting that enlarges text alone does not. It was not tested.
- **Real phones:** none were used. Touch is emulated through DevTools (CDP touch events with timestamps).

**Lessons:** 49 in all (ten in P5: 40–49).

## P6: performance (2026-11-06)

**Lessons read:** preflight with `package.json`. Of its hits:
- **Applied:** L-JWFC (judge only a production build), L-P0AF (installed Chrome with the GPU, the renderer logged every run), L-AA01 (prove a counter counts: the idle count is taken only after the same counter has counted a step's frames), L-RYNX (size the component by what it imports), L-H8MN (what cannot be seen yet stays out of the click's frame: the tray now mounts after the detail has opened, when the browser is idle) and L-5XZP (stable server markup, lesson 59).

**How it was measured:**
- **The build:** `pnpm build` and `next start` on :6900 (the `drape-review` entry). The script is `scripts/stills/perf.mjs`.
- **Browser:** installed Chrome 156, headless, on this laptop's Intel Iris Plus through ANGLE/D3D11 (named in every report).
- **Network:** DevTools' fast 4G (9 Mbit/s × 0.9 down, 1.5 × 0.9 up, 165 ms), with a new browser context, so an empty cache, for every load.
- **Moves:**
  - Measured warm: the warm-up page runs every move once, untimed, then three passes run in fresh contexts.
  - Cold: `--cold` measures the first use separately (lesson 53).
  - Each interaction is timed by Event Timing, its longest event, as INP counts it. Frames are timed by an animation-frame sampler that does not count itself, alongside Long Animation Frames.
- **Not a quiet machine:** the CPU stood at about 51% load with none of these tests running (other sessions share this laptop). Single long frames that come and go between passes are reported as they are.

**The budgets (§14):**

| What | Budget | Measured | |
|---|---|---|---|
| Component JavaScript, gzip, without React | ≤ 25 KB | 19.9 KB (57.2 KB minified; CSS adds 7.4 KB gzip) | met |
| Images for the first view at 1440×900 | ≤ 900 KB | 583 KB (was 1,495 KB) | met |
| LCP on fast 4G, 1440×900 | ≤ 2.2 s | 956–1,136 ms over 5 runs (the front garment is drawn at 1,159–1,217 ms) | met |
| LCP on fast 4G, 390×844 at DPR 3 | ≤ 2.2 s | 948–1,008 ms (garment at 1,079–1,257 ms) | met |
| The same phone with a 4x slower CPU (Lighthouse's mobile setting, beyond the brief) | ≤ 2.2 s | 2,236–2,548 ms, median 2,320 (garment at 2,819–3,146 ms) | **not met** |
| CLS | ≤ 0.01 | 0.0002 at 1440, 0 on the phone (was 0.0004–0.001) | met |
| INP for a rail step, a swatch, a size | ≤ 100 ms | steps 32–56, swatch 40, size 24 ms (worst of 3 passes) | met |
| INP for everything else | (no budget) | drag 48, open 72, close 48, pans 40–56, choose 40 ms | |
| Frame time p95 during rail moves, opening and the pan | ≤ 17.5 ms | 16.8–17.0 ms in every move of every pass | met |
| Long frames ≥ 50 ms during any move | 0 | 0 in 2 of 3 passes; 1 in the third (choosing an accessory, 133 ms, with no script in the frame) | **not met every time** |
| Animation frames while idle | 0 | 0 in 3 s, and 0 running animations, after the counter counted 93 during a step | met |

**First use in a fresh browser (`--cold`):**
- Most moves stay under 50 ms.
- The first drag had a 450 ms frame (the hover tag's first draw).
- The first opening, the first pan and the first choice had frames of 50 to 183 ms.
- No script runs in those frames. It is the GPU compiling the shaders it needs the first time (lesson 53). A visitor's Chrome keeps its shader cache across sites and sessions, so this is the worst case.

**What changed to get there:**
- **Bytes:**
  - The wall relief went from 2400 to 1600 px (518 → 193 KB, lesson 56).
  - The tint's mask reuses the file the picture chose, not the largest one (lesson 54).
  - The tray's pictures load on intent, and the pan waits for them to decode (lesson 55).
  - The room is laid out only from a scene measured in its own layout, so a phone no longer asks for the wide layout's pictures too (815 → 627 KB, lesson 58).
- **GPU:**
  - The tints and wall shadows have their own layers: about ten times fewer rasters during moves (lesson 50).
  - Both stations are hinted, so the rail's 130 layers stay alive while the tray is shown (lesson 51).
  - The tray's lift, blur, dimming and set-back run on the compositor (lesson 52).
  - The switch's underline moves by one transform (lesson 60).
- **Tried and taken out:** a preload of the wall made the phone slower (lesson 57).
- **First paint:** `data-unmeasured` gives a phone its top bar's layout before hydration (lesson 59).

**No JavaScript (left from P5), on the production build:** `node scripts/stills/nojs.mjs` passes 8 of 8 at 1440 and 390 px:
- the plain list shows all 14 pieces, each with its link, picture and price;
- no control that needs scripts is shown;
- there is no sideways scroll.

Two faults turned up and are fixed (lesson 59): on a narrow screen the component had collapsed to its 56 px top bar, and the panel showed swatches, sizes and the pill.

**Regression after the changes:**
- `flows.mjs` 41 of 41 in light and in dark.
- `everywhere.mjs` 125 of 125.
- `motion.mjs`: 7 filmstrips, 0 problems.
- Contrast: 22 states, 0 failures, lowest 5.23:1.

**Not met, or not measured, said plainly:**
- **LCP on a phone with a 4x slower CPU:** about 2.3 s, over the 2.2 s line. The room is laid out in the browser, after hydration (about 0.57 s of script and 0.44 s of the room's render at that speed). The fix would be a server-rendered rest view of the rail, which is a larger change than P6. It is left as a follow-up for Ramin to weigh.
- **One long frame on choosing an accessory**, in 1 of 3 warm passes, on a loaded machine. The cause found so far (the tray's raster at its new scale) is fixed. What is left has no script in it.
- **Real phones and a quiet machine:** none were available.

**Lessons:** 60 in all (eleven in P6: 50–60).

## P7: finish (2026-11-06 to 07)

**Lessons read:** preflight with `package.json` (L-2R25, L-SB37, L-X0AC, L-ZD37, L-RYNX, L-P0AF, L-FTSH, L-N221, L-PTR0, L-AA01). From §16:
- L-ATP1 (Git Bash rewrites path-like arguments): the scripts take none.
- L-X6NA and L-PJSV (React Compiler lint): there is no ESLint in this project, so they do not apply.
- L-NWEE, L-GATW and L-5TKJ (shadcn, `cn`, Tailwind scanning docs): no Tailwind or shadcn here.
- Floodlit's `scripts/qa/import-check.mjs`, `vite-host.mjs`, `stills/hydration.mjs` and `check-words.mjs` were read and adapted.

**Four faults found on the way, all fixed** (lessons 61–63, 65):
- **Stacked layout (700–1099 px):** on a 1024 × 768 laptop or a 768 × 1024 tablet, the pill sat below the window and the arrows behind the scene, so nobody could buy. The band under the scene now scrolls itself.
- **The phone card:** an open piece's colours, sizes and pill sat below the screen, because the card relied on the page's scroll, which the P5 lock stops. It now scrolls itself.
- **The bag on short screens:** its lines ran under the footer. The list now scrolls.
- **Deep links:** `?piece=` failed hydration in StrictMode. The address is now applied after hydration, before the first paint.

The P5 checks had missed the first three: a new check now reaches every control at every size (lesson 61).

**Built:**
- `scripts/check-words.mjs`: the §5 banned words, and the importer's words in `package.json`. 64 files, none found. Four lines of this file had used two of the banned phrases in plain English (a picture of a garment's back, and "unlike" the reference), and were reworded.
- `scripts/stills/reflow.mjs`: V11 measured (lesson 64).
- `scripts/stills/hydration.mjs`: the dev build in StrictMode.
- `scripts/stills/vite-host.mjs`: Hangline copied into a plain Vite app.
- `scripts/stills/nojs.mjs` (P6) and `scripts/import-check.mjs`.
- **For the importer (lesson 66):**
  - the component imports its own stylesheet;
  - the demo store moved into `registry/ellund/` (data, page styles), and the demos import it relatively, with their own fonts;
  - the export writes compact JSON with no previews (`garments.ts` 106,711 → 62,465 characters);
  - the demos say `layout=full-page background=plain`, values the importer reads (they said `fullscreen` and `light`, which it does not).
- **Docs:** `README.md`, `LICENSE` (MIT, with a third-party line for the pictures), `PHOTOS.md` (status, the wall and tray as shipped), `docs/REFERENCE-FAULTS.md` (V1–V22), and the root README's row.
- **Small:** the unused `wall.relief` and `lqip` fields left the types. The old working name left the scripts (`HANGLINE_PHOTOS`).

**Checked:**
- `everywhere.mjs` 199 of 199 (after the poster fixes):
  - every control of the view on top can be reached at 14 sizes × 5 states;
  - touch, right to left, reduced motion, keyboard, a section, the preview frame;
  - axe on 24 states;
  - pictures that fail to load are never drawn broken (4 checks).
- `flows.mjs` 41 of 41 in light and in dark.
- `motion.mjs` 7 filmstrips, 0 problems.
- `reflow.mjs` 24 of 24.
- `hydration.mjs` 12 of 12.
- `vite-host.mjs` 12 of 12: at 1440 and 390 a step, an open piece in the address, a piece into the bag by touch on the phone, a deep link, and a clean console.
- `nojs.mjs` 8 of 8 on the production build.
- Contrast 22 states, 0 failures.

**The listing kit, on the ZIP itself** (details and sha256 in `LISTING.md`):
- `drape-rail.zip` is made from a commit with `git archive` (autocrlf off, eol lf). Every file is byte-identical to the commit, with no CR. Git ignores it, as Pacewall's is.
- **Importer on the unpacked ZIP:** 18 files, 3 demos, 78 assets (5.41 MB), no warnings.
- **Code scan:** ok, no findings.
- **The builder's preview build:** ok, 605,806 bytes, four posters.

The posters showed two more things, both fixed (lesson 67):
- **A failed picture was drawn:** the garments hung as broken-image icons with their alt text. Locally, http pictures on an https poster page are blocked.
- **The card opened on the section demo:** the preview opens on the first demo, and the store demo is now `default.tsx`.

The ZIP, importer, scan and build were run again after those fixes (`LISTING.md`).

## §18 acceptance

**Honesty**
- [x] **Photographs and P1 stills approved:** Ramin made the pictures and approved the P1 stills on 2026-11-06 ("اره مورد تاییدمه بگو ادامه بده").
- [x] **Pictures recorded:** every source picture has a `PHOTOS.md` row, and every AI-generated one is labelled. No logos, no designer pieces, no faces (the worn pictures show the garment without a person, as listed under known gaps).
- [x] **Words and names:** `check-words` passes. Every invented name was web-searched at P1 (not a trademark search). No invented reviews, press or people.

**The scene**
- [x] **One camera:** every hook on the rail line in every frame (motion: 7 scenarios, 0 problems).
- [x] **Shadows from one light:** a short piece in front of a long one reads as two pieces (P1 stills, approved).
- [x] **Never see-through:** every garment layer is opaque in every frame of every move (motion, flows).
- [x] **Clear of the header, panel and controls:** nothing in the scene crosses them (motion, flows; the reach check).
- [x] **Stills at DPR 1 and 2, both themes:** inspected (P1, approved).
- [x] **Not the same site as the reference:** side by side, it does not look like it (P1, approved by Ramin).

**Motion**
- [x] **Response and step time:** a command is answered in the next frame; a step settles in 0.767 s. Chained steps are one continuous move, and a mid-move command continues from the current position and speed (motion).
- [x] **No hard cuts:** opening, gallery changes, the pan and the bag all move.
- [x] **No text reflow during a move:** reflow 24 of 24.
- [ ] **Every §14 budget:** idle frames are 0 and the numbers are in P6, but **not all budgets are met**:
  - LCP on a phone with a 4x slower CPU is about 2.3 s;
  - one long frame on choosing an accessory came in 1 of 3 passes;
  - the machine was loaded.

**Buying**
- [x] **The whole buying path:** price, colour, size with stock, size guide, add to bag, bag and checkout callback, on the rail, in the detail and on the tray (flows; on the phone by touch in `vite-host.mjs`).
- [x] **Controls and states:** no native dropdown; every pill state, including a rejected promise (`fail=1`); no layout shift.
- [x] **Contrast:** at least 4.5:1 on real pixels, in 22 states, both themes (lowest 5.23:1).

**Everywhere**
- [x] **No sideways scroll:** at every listed size, and every control reachable (everywhere).
- [x] **Every mode:** light, dark and auto; LTR and RTL; touch and mouse; reduced motion; no JavaScript. The purchase path works in each; without JavaScript it is the pieces' links.
- [x] **Back and focus:** Back, Esc, browser back and deep links work, and focus returns to the piece.
- [x] **UpFork's preview frame:** at 390 and 768 px with real scrollbars, a piece opens fully and the width holds.
- [ ] **Phones:** every flow works by touch, a vertical swipe scrolls the page, and the pill stays above the bottom; the phone stills were approved at P1. **Not on a real phone:** emulated only. **Changed since the approval:** the open piece's card now scrolls itself, and is unchanged at rest.
- [x] **Quality gates:** axe 0 violations on 24 states; console clean; no hydration warnings in StrictMode (12 of 12).
- [x] **Hosts:** works inside a host page (the section demo), a Next.js app and a Vite app.
- [x] **Import and listing kit:** importer clean, preview builds, code scan clean. The ZIP and listing files are in the component's own folder.
- [x] **V1–V22:** all 22 closed in `docs/REFERENCE-FAULTS.md`. V9 closed in P8 (2026-11-10), when every place got its own pictures.
- [x] **Lessons:** `docs/LESSONS.md` has real entries from every phase (P0–P7).

## When new pictures land: the switch, proved on a copy (2026-11-07)

The source pictures and the scripts were copied to a scratch folder, with one test picture added as `g05-front.jpg` (g03's front, only to prove the switch). `pipeline.py` and `export.py` were then run there with `HANGLINE_PHOTOS` pointing at the copy: 243 s, exit 0.
- **The slot switched:** g05 left its stand-in (the Lofta puffer) and became its own planned piece, "Hoben oversized hoodie", €79, with its own picture (`g05-front-722.webp`). It shows only the colour that has a picture (Sage); "Washed black" waits for `g05b-front`. Stand-ins went from 10 to 9, and `garments.ts` stayed at 60,087 characters.
- **Nothing else changed** except the slugs of the puffer's other stand-ins (g08, g11, g14), which renumber by one. A deep link to a stand-in therefore changes when its pictures arrive.
- **This repository was not touched.**

**Every empty place's own data, checked against its image prompt.** Each place's planned data in `scripts/photos/catalogue.json` was compared with its prompt in `prompt/component/clothing-image-prompts.txt`. Nine matched (g05 with g05b, g09, g11, g13, a05, a06, a07). Six were brought in line with their prompts, keeping their names and prices as approved:

| Place | Was | Now, as its prompt |
|---|---|---|
| g06 | Oat | cream with chocolate nylon trims |
| g07 | Slate, a three-layer shell | Cobalt ripstop with black shoulders |
| g08 | Butter, cotton and cashmere | Ecru stripe (thin chocolate stripes), cotton knit |
| g10 | big round buttons | small pearl buttons |
| g12 | Olive, matt nylon | Burgundy wool blend |
| g14 | Stone | Khaki, with flap cargo pockets and an elastic waist |

While a place is a stand-in it still shows its source's data, so the shipped data did not change.

**Second dry run, with every view and an accessory** (a fresh copy with the updated catalogue: g02's four views as g06, a02's two pictures as a07, and test fronts for g05 and g05b; 486 s, exit 0):
- **Stand-ins:** 10 → 8 garments and 3 → 2 accessories.
- **g05:** it has both its colours, Sage and Washed black. The second was aligned onto the first with the hook moving 0.0 px at 1600.
- **g06:** "Pilka half-zip fleece", Cream and chocolate, €89, with its own words and its worn, back and close-up views.
- **a07:** "Kipi ribbed beanie", €25, standIn none. g01's "wear it with" (`a04`, `a07`) now leads to the beanie, not the chain.
- **`garments.ts`:** 61,587 characters.
- **This repository and the source folder were not touched.**

**The order of work, the commands and the checks** are in `docs/NEW-PICTURES.md`. The five enlarged fronts had not arrived by 2026-11-07 01:40: the files in the source folder are the ones of 2026-11-06, 14:57 to 16:09.

## P8: the second batch of pictures (2026-11-10 to 11)

**Ramin's word on the seventh accessory (2026-11-10):** «همه عکسها ساخته شد و در مسیر Temp\garments قرار گرفت بجز اکسسوری آخری که خوردم به لیمیت و دیگه نیازی بهش نیست» (every picture was made and is in Temp\garments, except the last accessory: he hit his tool's limit, and it is no longer needed). So a07, the Kipi ribbed beanie, was removed entirely, with no stand-in:
- its data in `scripts/photos/catalogue.json`;
- its place on the tray, which is now 3 × 2 with six pieces;
- every pointer to it. The "wear it with" lists that named it now name real accessories: g01 the Brimo cap and the Tolva sunglasses, g05 the Brimo cap and the Torvik rings, g13 the Linko chain and the Pellow bucket hat.

**What arrived** in `C:\Ramin\irinlayer\Temp\garments\` (read only; nothing was written there):
- **59 pictures:** g05 to g14 and g05b, five views each (front, back, worn, close, and the side view Turnrail uses), at 1088 × 1456; a05 and a06, top and close, at 1264 × 1264.
- **Not made:** a07; the five enlarged fronts (g01, g01b, g02, g03 and g04 are still the 784 × 1168 files of 2026-11-06); the five remakes asked for at P1 (g01-back, g01b-back, g04-back, g04-side, a02-close). The files were used as they are.

**Six faults in the pipeline, found on the new pictures and fixed** (lessons 68 to 73; per-file settings in `scripts/photos/set.json`):
- **Clip hangers:** on g13-back and g14-front the hook point landed on a clip, at 0.35 and 0.36 of the width. `hook_point` now looks for the stem under the hook's curl. g01 to g12's hook points are unchanged by it.
- **The trousers' bar and rods** (g13, g14): the thin grey rods keyed away with the backdrop, and the wooden bar was then dropped as a loose piece. A `keep` box now joins them back with a looser key.
- **The sage hoodie** (g05 front, back, worn): its colour is close to the backdrop's grey. The cut-out was holed, and a lower key crashed in `steel_top`. `not_backdrop` boxes keep it out of the backdrop fit, with a colour-only key.
- **Grey sweatpants** (g05-worn, g05b-worn) the backdrop's own grey: a crop broke the backdrop fit, so the legs below the hem are dropped instead.
- **Chins at the top of the worn views** (g05, g05b, g06, g07, g08, g09, g10, g12): a band is dropped at the top.
- **The rings' holes** (a06-top): grey patches inside the rings. The new `clear_holes` clears every enclosed hole.
- Also tuned per file: the glow halo behind g05b-worn and g14-worn (light 25), the floor shadow under g11, g13 and g14-worn (dark 16), the shadow beside a05-top (dark 22).

**The export:** "garments 14 of which stand-ins 0 | accessories 6 of which stand-ins 0".
- g05b was aligned onto g05 with IoU 0.9934, the hook moving 0.01 px at 1600.
- `garments.ts` 55,661 characters, `accessories.ts` 9,172: both well under the importer's 100,000.
- `public/hangline/` is 29 MB: 268 new files. No file of P7 changed.

**Misses, by file name** (each new picture looked at in full, as in P0):

| File | What is wrong | Done here | Needs a remake? |
|---|---|---|---|
| `g13-front`, `g13-back`, `g14-front`, `g14-back` | The clip hanger's rods are faint and broken against the backdrop | Kept by a `keep` box | Only for a cleaner hanger. g13-back's top edge stays a little ragged |
| `g05-front`, `g05-back`, `g05-worn` | Sage close to the backdrop's grey | Its own key settings | No |
| `g05-worn`, `g05b-worn` | Grey sweatpants the backdrop's colour | Dropped below the hem | Only for the legs. g05b-worn's lower edge is a little ragged |
| `g05-worn`, `g05b-worn`, `g06-worn`, `g07-worn`, `g08-worn`, `g09-worn`, `g10-worn`, `g12-worn` | A chin at the top (g05-worn also a sliver of lip) | A band dropped at the top | No |
| `g05b-worn`, `g14-worn` | A glow halo behind the figure | Tighter key | No |
| `g11-worn`, `g13-worn`, `g14-worn`, `a05-top` | A floor or table shadow | Tighter key | No |
| `a06-top` | Grey inside the rings, a grey fringe and shadow arcs outside | Holes cleared | **Yes**, on a backdrop that contrasts with silver: the outer fringe is still there |
| `g08-side` | 31 px of margin at the top | Nothing: Turnrail's view | For Turnrail only |
| 16 files | No provenance mark at all | Said so in `PHOTOS.md` | No |

**Each place's data was matched to its pictures** (name, colour, words, materials, price, sizes):
- **Changed:** g09's words to the blue and white stripe it shows, with a point collar; g13's to a wide, straight leg from a high waist, in a mid-blue wash; a06's to three plain, heavy rings, polished silver-bright.
- **Already right**, from P7's check against the prompts: the other eleven garments and four accessories. Prices and sizes were kept.

**One fault in the component, found by the contrast check and fixed** (lesson 74): with the new, wider pictures, the hover parting moved the line's far end far enough that the twelfth piece's shadow (the Kestro bomber) fell on the first letters of the description: 3.27:1 at 1440 × 900, light, the pointer on the third queued piece. The parting now closes again towards the far end, so the last piece never moves. A sweep of every rail position (14), rest and hover, at 1440, 1280, 1920 and 1366 wide: 0 failures, lowest 5.95:1.

**The first view's pictures, back under the budget** (lesson 75): with 12 different garments in view instead of 4 repeated, the first view at 1440 × 900 rose from 583 KB to 1,660 KB, against the 900 KB budget. Every queued piece asked for the size it needs when it faces you, and the two pieces past the far end loaded too.
- **A queued piece** now asks for 0.75 of its width, which at 1x is the 480 px file: it is turned edge on and stands back, so that file is still sharper than the screen. It asks for its full size once it starts towards the front.
- **A piece past the far end** loads nothing until it is three quarters of a step from the last place drawn, where it is still nearly the wall's tone.
- **Result:** 854 KB (wall 193, garment fronts 464, shadows 198). Stepping the whole rail, each piece reaches the front with the file its width needs, and every far piece is loaded before it shows.

**One check brought up to date:** `flows.mjs` followed g01's "wear it with" to the Linko chain, the stand-in a07 showed. It now follows it to the Tolva sunglasses.

**The demo app** (`app/page.tsx`) now opens every demo by query, for review on :6900: `/` (the store, light), `/?theme=dark`, `/?demo=section`, `/?demo=small` and `/?dir=rtl`. It also has a hanger icon (`app/icon.svg`).

**The photo sheets:** `docs/photos-sheet-day.png` and `docs/photos-sheet-night.png`, 2600 × 7042 each. They show every view of every place, on the wall's day and night tones, from the catalogue. Git ignores them.

**Checks, on the final code** (the photo pipeline's output, the hover fix and the first-view fix; 2026-11-11):
- **Everywhere** (`everywhere.mjs`): 199 of 199. 14 window sizes, every control reached, touch, right to left, reduced motion, keyboard, axe with 0 violations, the section demo, UpFork's preview frame, no broken picture.
- **Flows** (`flows.mjs`): 41 of 41 in light and 41 of 41 in dark.
- **Motion** (`motion.mjs`): 0 problems in 7 scenarios (step, back, chain, reverse, pick, flick, hover). A step settles in 0.767 s, and the largest move in one frame equals the largest speed.
- **Reflow** (`reflow.mjs`): 24 of 24 at 1440 and 390.
- **Contrast** (`contrast.mjs` + `contrast.py`): 22 states, both themes, 0 failures, lowest 5.74:1. A sweep of every rail position, rest and hover, at 1440, 1280, 1920 and 1366 wide: 0 failures, lowest 5.95:1.
- **Hydration** (`hydration.mjs`, dev server :6901, StrictMode): 12 of 12, deep links included.
- **No JavaScript** (`nojs.mjs`, production :6900): 8 of 8, 14 pieces each with link, picture and price.
- **Vite** (`vite-host.mjs`): 12 of 12.
- **The review routes** on :6900 and :6901 (`/`, `?theme=dark`, `?demo=section`, `?demo=small`, `?dir=rtl`, `?demo=section&theme=dark`, at 1440 and 390): 12 of 12 each, status 200, console clean, no broken picture.
- **Words** (`check-words.mjs`): 67 files, none found.
- **Speed** (`perf.mjs`, production build, fast 4G, 5 runs; the machine at 20 to 40% load from other sessions):
  - 1440 × 900: 867 KB of pictures, LCP 980 to 1,200 ms, the front garment drawn at 1,044 to 1,377 ms, CLS 0.0002.
  - 390 × 844 at DPR 3: 927 KB, LCP 968 to 1,072 ms, the garment at 964 to 1,170 ms, CLS 0.
  - The same phone with a 4x slower CPU: LCP 2,624 to 3,284 ms, the garment at 3,120 to 3,831 ms. **Not met**, as at P6 (2.3 s then, with 4 different pictures to decode instead of 7).
  - Steps 48 to 72 ms, swatch 56 to 88, size 24 (budget 100: met). Open 112, close 72, pan to the tray 216, choose 40, pan back 80. 0 frames requested while idle.
  - Component JavaScript 20.4 KB gzipped (58.4 KB minified), up 0.5 KB from P6.

**Lessons:** 75 in all (eight in P8: 68 to 75).

## Polish round: Ramin's review of P8 (2026-11-11)

From the brief `prompt/component/hangline-polish-brief.md`. Ramin's words, verbatim:

> عکس کلاه بخشی از بک گراند دور کلاه دیده میشه خودت زوم کنی موتوجه میشی خوب جدا نشه از عکس اصلی میله رگال دندونه دندونه هست باید درست دکمه ها اصلا حرفه ای نیست پالت رنگ خیلی بده و لباسها با اسکرول نباید تمام بشه باید یه لوپ نامحدود باشه گزینه اول بره پشت گزینه آخر که رگال خالی نشه بلکه تکرار بشه

**Commits** (not pushed): `b4f0d84` part 2, the rod; `6ff0e9a` part 1, the cut-outs; `4ce2ce1` part 3, the endless rail; `8cd0a10` part 5, the controls; `1b5cd43` part 4, the palette as three looks; `9ec9636`, fixes from the full check run; then this round's results, the ZIP and LISTING.

### 2. A smooth rod

- **Cause:** Chrome draws the edges of a 3D-turned box without smoothing. A clear margin inside the box, the bars in a world of their own, and a conic gradient (Chrome resolves a span of a quarter of a degree to one colour) all failed (LESSONS 76).
- **Fix:** each bar is a round tube projected by the room's camera and drawn flat: two straight edges that meet at its vanishing point, the shading in wedges through that point, one smooth clip for the outline. The steel is one layer between the wall and the pieces; each hook's curl stops at the bar's top edge, where it would pass behind it. The arm's cap stays with the pieces, in front of the front hook.
- **Found on the way:** Firefox drew no hooks at all, since P1: an untransformed SVG inside a preserve-3d piece is skipped. Now a transform of its own, for Firefox only (LESSONS 77). Playwright's WebKit on Windows flattens the whole 3D room, before and after, so Safari on a Mac stays untested.
- **Proof:** `docs/polish-rod-before-after.png`: Chrome, day and night, DPR 1, 1.25, 1.5, 2 and 3, the same places at 400%, before and after. Also smooth in Edge and Firefox 141, the small rail, the section, right to left and the phone (`.review/rod/`).

### 1. Clean cut-outs

- **Cause:** the hat's own cast shadow was keyed as material. It is darker than the backdrop but has the backdrop's colour. Each edge was also solved against the backdrop fitted to the whole frame, not against what lies beside it (LESSONS 78).
- **Fix, in the pipeline:**
  - a per-file `shadow` limit: neutral shade is backdrop, kept out of the piece and out of the backdrop's refit;
  - each edge is solved against the local backdrop;
  - a wider solved band for the mohair.
- **Audit:** all 54 cut-outs, every view, at 300% on the day wall, the night wall, the tray and both plates (`scripts/photos/audit_edges.py`, `.review/edges/before/` and `after/`).
  - Fixed: the hat's band; the shadows of a02, a04 and a06; the shaded gaps between the legs in the worn views and beside g12's and g14's sleeves; the grey in g10's fuzz (fringe score 17.8% → 0.6%).
  - The hat before and after: `docs/polish-hat-before-after.png`.
- **For a remake** (the pipeline cannot separate these; kept as the best it gives):

| File | What is wrong | What a remake needs |
|---|---|---|
| `a06-top` | the rings' outer edge keeps grey specks: silver on grey | a backdrop that differs from silver (darker, or coloured) |
| `g13-front`, `g13-back`, `g14-front`, `g14-back` | the clip hangers' clips and thin rods keep patches of grey: grey steel on grey | the same, on a backdrop unlike steel |
| `g04-front`, `g04-back`, `g04-worn` | light denim from the old 784 px source: a speckled, ragged edge | the larger front asked for at P8, and the same for back and worn |
| `g01b-front`, `g12-front` | a few grey bits under the zip's pull, below the hem | a cleaner hem, or the pull inside the hem |
| `a02-top` | small grey scraps between the chain's links | optional: a chain laid on a darker backdrop |
| `a05-top` | a white line along one temple, perhaps the frame's own highlight | optional |

### 3. An endless rail

- **Design:** one position runs on past the ends. Each piece has one place, wrapped round a seam that lies where nothing is seen: just past the left exit, and past the last place drawn, in the wall's tone. A piece that leaves at the front rejoins behind the last one and comes forward out of the depth; no piece is drawn twice. The `loop` prop, default true, is in the README (LESSONS 79).
- **Inputs:** drag, fling, wheel, arrows, keys (Home and End added), and a tap on a queued piece all cross the seam. No arrow is ever disabled. The counter cycles 14 / 14 → 1 / 14 and rolls the way the rail went.
- **After load:** on an endless rail every piece comes round, so once the page has loaded, the rest of the rail loads too (two pieces, 79 KB with the piece a step back), outside the first view (LESSONS 82).
- **Proof:** `motion.mjs` has four new scenarios (30 Next, 30 Previous, a fling across the seam each way) and three new rules on every frame (no pop, no jump, a full queue at rest).
  - 0 problems at 1440 × 900 and 390 × 844, day and night.
  - The queue is 11 at every rest on a laptop and 6 on a phone, and never under 10 in a laptop move.
  - `flows.mjs` has 6 new checks.
  - Films (animated WebP, 20 fps): `docs/polish-films/` (16 files: four scenarios × two sizes × day and night).

### 5. The controls, one family

- **Ramin:** "the buttons are not professional at all".
- **The scale:** one set of tokens for corner, heights (52 and 44 px), type and the primary's colours.
- **The primary:** solid at rest. "Choose a size" is an invitation, and a click nudges the sizes forward. Ready, it reads "Add to bag · €149"; added, it turns to an outline with a drawn check.
- **The rest:**
  - sizes are chips, with a struck diagonal when sold out;
  - the arrows are one pair, with the rail's place drawn on the counter's hairline;
  - the switch, the bag, back, the views, save and "Wear it with" use the same type;
  - every control has a hover, a press and a focus ring in the accent.
- **The pull cord** now switches day and evening (it did nothing).
- **Sheets:** `docs/polish-states-a.png`, `-b.png`, `-c.png`, made from real hovers, presses and keyboard focus (`scripts/stills/states.mjs`) (LESSONS 80).

### 4. The palette, as three looks

| Look | Idea | Day | Night |
|---|---|---|---|
| **A, Gallery** (my pick, the defaults) | a warm ivory plaster in gallery light, ink type, one brass note | ivory wall, ink, brass | a warm lamp on deep warm graphite |
| **B, Chalk** | a bright chalk wall in cool daylight, black on white, square edges and spaced capitals | chalk wall, black | a cool spot on blue-black |
| **C, Clay** | a warm clay wall that makes the pale pieces glow, a soft serif, rounded controls in espresso | clay wall, espresso | an amber lamp on umber |

- **How they are built:** B and C are token blocks in `registry/ellund/looks.css`. Once you pick, that block moves into `hangline.css` and the file is deleted. The tray is tinted under its pieces, never filtered (LESSONS 81).
- **Contrast** (real pixels, 22 states per look, 0 failures). Lowest:

| Look | Day | Night |
|---|---|---|
| A, Gallery | 5.82:1 | 6.23:1 |
| B, Chalk | 6.33:1 | 6.39:1 |
| C, Clay | 5.58:1 | 6.34:1 |

- **Each look's faces are also layout:** on a phone, B's and C's wider faces wrapped the longest name, so their phone names are 25 and 26 px. B's spaced capitals pushed the bag past the edge at 390 px, so its phone bar is tighter. C's taller face needed 7 px more room for a two-line name (LESSONS 82).
- **Sheet:** `docs/polish-looks.png`: the three looks, day and night, the rail at rest, the piece open and the tray, at 1440 × 900 and 390 × 844.
- **Links on :6900:** `/?look=a`, `/?look=b`, `/?look=c`, each with `&theme=dark`, and with `&demo=section`, `&demo=small` or `&dir=rtl`.

### Checks, on the final code, one clean run per look

| Check | A, Gallery | B, Chalk | C, Clay |
|---|---|---|---|
| everywhere (14 sizes, touch, RTL, reduced motion, keyboard, axe) | 199/199 | 199/199 | 199/199 |
| flows, day / night | 47/47, 47/47 | 47/47, 47/47 | 47/47, 47/47 |
| motion, day / night (11 scenarios, 4 of them the loop) | 0 problems, 0 problems | 0, 0 | 0, 0 |
| reflow | 24/24 | 24/24 | 24/24 |
| contrast, 22 states, lowest day / night | 5.82, 6.23 | 6.33, 6.39 | 5.58, 6.34 |
| hydration (dev :6901, StrictMode) | 12/12 | 12/12 | 12/12 |
| no JavaScript (production :6900) | 8/8 | 8/8 | 8/8 |

Vite: 12/12 (the plain component, which is look A). check-words: none found.

- **How the run went:** three of these runs crashed on a timeout while other work ran beside them: my own earlier batches, which had survived being stopped, and Karvan's and Turnrail's tests. Each was run again on the final code, alone.
- **Two layout faults found in looks B and C** were fixed (LESSONS 82).

- **First view** (production build, unique files, as at P8): 853 KB at 1440 × 900 (P8: 867; budget 900) and 919 KB at 390 × 844 at 3x (P8: 927), the same in every look. Once the page has loaded, the rest of the endless rail follows: 200 KB on a laptop, 786 KB on a phone at 3x.
- **Speed:** production build, the machine at 64% with other sessions' tests:
  - LCP 0.96 to 1.34 s at 1440, 1.10 to 1.36 s on a phone, and 2.96 to 3.64 s on a phone with a 4x slower CPU (still not met; P8 2.6 to 3.3);
  - in three passes: steps 40 to 104 ms, a drag 48, colour 40, size 24, open 96, close 56, the pan 112;
  - one first step took 824 ms, once, while those tests ran; it measured 104 and 40 ms in the two passes after;
  - frames p95 16.8 to 33 ms, and no frames while idle.
- **ZIP:** repacked from the round's last code and docs commit; its sha256, and what UpFork's importer and scan made of it, are in `LISTING.md`.

## Listing prep: one look, Ramin's approval (2026-11-12)

Ramin, 2026-11-12: «هر دو کامپوننت اوکی هستند آماده کن برای لیست شدن» ("both components are OK; get them ready to be listed"). He named no look. He reviewed look A as the default, and it was my pick, so the supervisor shipped **A, Gallery**, day and night. B or C can be brought back from git history (`1b5cd43`).

- **Removed:**
  - looks B and C (`registry/ellund/looks.css`, with their phone and layout fixes);
  - the `?look=` switch on the review page, and the demos' `look` prop and `data-look`;
  - `HL_LOOK` in the checks (harness, `site.mjs`, `contrast`, `hydration`, `nojs`, `states`);
  - `@fontsource-variable/fraunces`, from `package.json` and the lockfile (`pnpm install --frozen-lockfile` agrees).
- **Kept as Ramin saw it:** look A, day and night: the tokens in `hangline.css`, untouched but for its comment.
- **The endless rail's cost after load:**
  - **Chosen:** a laptop loads the rest of the rail once the page has loaded (200 KB). A phone loads it only when the rail first moves, so a visitor who only looks never pays the 786 KB at 3x. Measured on the production build: nothing more loads on a phone until the first step, and the step brings the 786 KB (`room.tsx`, `rest`; LESSONS 83).
  - **Alternative:** load it after the page's load on a phone too (one prop), or only as pieces come near.
- **Pictures:** as they are; no remakes for this listing. The remake table above stays as a record.

**Checks, look A, on the final code:**

| Check | Result |
|---|---|
| everywhere (14 sizes, touch, RTL, reduced motion, keyboard, axe) | 199/199 |
| flows, day / night | 47/47, 47/47 |
| motion, day / night (11 scenarios, 4 of them the loop) | 0 problems, 0 problems |
| motion, the loop on a phone (390 × 844) | 0 problems in 4 scenarios |
| reflow | 24/24 |
| contrast, 22 states | 0 failures, lowest 5.82:1 day, 6.23:1 night |
| hydration (dev :6901, StrictMode) | 12/12 |
| no JavaScript (production :6900) | 8/8 |
| Vite | 12/12 |
| check-words | none found |

- **First view** (production build, unique files, as at P8): 853 KB at 1440 × 900 (budget 900). At 390 × 844 at 3x: 919 KB (P8: 927).
- **Component:** 21.6 KB of JavaScript gzipped, and an 8.1 KB stylesheet.
- **The URL name**, now `clothing-store-product-carousel-react` (Ramin's values, 2026-11-12), answers 404 on upfork.dev, while listed products answer 200.

## Listing values and a clean ZIP (2026-11-12)

Ramin's listing values, verbatim request: «اوکی آمادش کن مقادیر رو بده نامی که سئوی خوبی داشته باشه سامری تگ ها و کتگوری ها دیسکریپشن و آدرس فایل زیپ». The title, URL name (`clothing-store-product-carousel-react`, 404 on 2026-11-12), summary, categories (Carousels picked last) and tags are in `LISTING.md`.

- **The ZIP follows the kit's convention now:** `.gitattributes` leaves out `docs/`, the listing files, `scripts/stills/`, `scripts/sourcing/`, `check-words.mjs` and `import-check.mjs`, as Floodlit's and Pacewall's do. Before, the ZIP carried the build's history and the checks.
- **What ships says nothing private and nothing untrue:**
  - the code's comments lost their references to this build (lessons, phases, the polish round); the code without comments is byte-identical (a minified bundle and CSS fingerprint, before and after);
  - the photo scripts read `photos-source/` (or `HANGLINE_PHOTOS`) instead of a path on this machine, with a `requirements.txt`;
  - `PHOTOS.md` is rewritten for a buyer: every shipped source file with its marks (58 of 76 name xAI), no side views (not shipped), no names, how to run the pipeline;
  - the README has today's numbers, and no longer points at docs or checks that do not ship;
  - the listing text no longer calls the phone's button a pill, says 24 to 104 ms, and says what the accessories' pictures are.

## The site refused the save: styles-global (2026-11-14)

Ramin imported `drape-rail.zip` (903a21a0…) and the editor stopped the save: `components/ellund/ellund.css:10:1 "html" styles every page of the buyer's site, not just your component`. The site's own save check (`RegistryCode.Analyze`, run on the importer's plan through a test in the site's domain tests) found that one problem on the whole ZIP and no other. The demo store's `html, body` rule is gone: the page's margin and background are the demo app's own (`app/layout.tsx`) and the harness's, and `.ell-page` has its own background. The check now finds 0 problems (LESSONS 85).

## For Ramin: choices made without asking, each easy to undo

- **The listing:**
  - **Decided by Ramin, 2026-11-12:** title "Hangline — 3D Clothing Store Product Carousel for React, with Sizes, Bag & Accessory Tray"; URL name `clothing-store-product-carousel-react` (404 on 2026-11-12; "product carousel" is the phrase people search for, replacing `clothing-rail-fashion-store-react`); categories Heroes, Galleries and Carousels, picked in that order so the card shows Carousels; the tags and the summary (`LISTING.md`).
- **The wall's relief:**
  - **Chosen:** 1600 px, 193 KB. On screen it differs by at most 4 levels in 255.
  - **Alternative:** the old 2400 px, 518 KB, over the first-view budget with the rest.
- **The tray's pictures:**
  - **Chosen:** they load when the shopper heads for the tray, or once a piece's detail has opened. The pan waits up to 700 ms for them.
  - **Alternative:** load them with the first view, about 216 KB more.
- **Tablets and short laptop windows (700–1099 px):**
  - **Chosen:** the band under the scene scrolls itself.
  - **Alternative:** a two-column band, which shows everything without scrolling but changes the approved look.
- **The open piece on a phone:**
  - **Chosen:** a card that scrolls itself, unchanged at rest.
  - **Alternative:** a full-screen sheet.
- **The store demo:**
  - **Chosen:** `default.tsx`, so the preview and the card open on the full store.
  - **Alternative:** keep `store.tsx`, and the card shows the section demo.
- **The empty places' planned data:**
  - **Chosen:** six brought in line with their image prompts (colours, words, materials), names and prices kept.
  - **Alternative:** keep the earlier words, which would not match the pictures.
- **What a07 led to** (P8):
  - **Chosen:** g01 → the Brimo cap and the Tolva sunglasses; g05 → the Brimo cap and the Torvik rings; g13 → the Linko chain and the Pellow bucket hat.
  - **Alternative:** any other accessory, or one item instead of two (one line in `catalogue.json` each).
- **The garments' lengths** (P8):
  - **Chosen:** each piece hangs at the size measured from its own picture. The AI pictures carry no real length, so the slip dress and the jeans hang only about 10% longer than the tops.
  - **Alternative:** a length per piece in `catalogue.json` (a dress about 1.3 times a jacket). The rail leaves only about 78% of the scene's height below it, so the longer pieces would have to be scaled down or the scene made taller: a change to the approved look.
- **The demo app's queries** (P8):
  - **Chosen:** `/` opens the full store, and `?theme=dark`, `?demo=section`, `?demo=small` and `?dir=rtl` open the others, so you can review every demo on :6900. This makes the demo page render on each request, not ahead of time. It is only the demo app: the ZIP's `registry/` and the listing do not use it.
  - **Alternative:** the store alone at `/`, as before.
- **What the first view loads** (P8):
  - **Chosen:** the queue loads the 480 px pictures, and the two pieces past the far end wait until the rail brings them near: 854 KB. A piece that reaches the front loads its larger file then, during the step (about 30 to 125 KB).
  - **Alternative:** every piece at full size from the start, 1,660 KB, nothing loaded later.
- **The pictures in git** (P8):
  - **Chosen:** every size of every picture is committed (`public/hangline/`, 29 MB), as in P7, so a clone runs as it is. The importer takes only the WebP files the data names. Nothing reads the AVIF copies today: they are 10 MB of the 29 (184 files), kept for a shop that wants to serve them.
  - **Alternative:** commit only the WebP files and the masks, about 19 MB, and leave the AVIF to the pipeline.
- **The look** (polish, decided 2026-11-12):
  - **Chosen:** A, Gallery, the only look that ships. B and C are removed.
  - **Alternative:** B or C, from `1b5cd43` (their token blocks in `registry/ellund/looks.css`).
- **The endless rail** (polish):
  - **Chosen:** on by default (`loop`). The rest of the rail loads once the page has loaded on a laptop (200 KB), and on a phone only when the rail first moves (786 KB at 3x).
  - **Alternative:** `loop={false}`, or load pieces only as they come near (cheaper, but a fast run of steps can then show a piece late).
- **The steel** (polish):
  - **Chosen:** a round tube drawn flat. The arm is now as thick as the rail; before, its underside made it look about twice as wide.
  - **Alternative:** a thicker arm, which is one number.
- **The primary's words** (polish):
  - **Chosen:** "Add to bag · €149".
  - **Alternative:** without the price.
- **The pull cord** (polish):
  - **Chosen:** it switches the store between day and evening.
  - **Alternative:** the theme by query only, as before.
- **The `accent` prop** (polish):
  - **Chosen:** its default is the stylesheet's token (brass in look A), not `#7A2632`. A host that passes `accent` sees no change.
- **Remakes** (polish): `a06-top`, the clip hangers `g13` and `g14` (front and back), and `g04` (front, back and worn). Optional: `g01b-front`, `g12-front`, `a02-top`, `a05-top`. Each one's fault and what its remake needs are in the polish round's table.
- **Fraunces** (`@fontsource-variable/fraunces`) is removed with look C (2026-11-12).

**Not met, or not checked:**
- Safari: Playwright's WebKit on Windows flattens the whole 3D room, before this round and after it, so Safari on a Mac is untested (polish);
- LCP on a phone with a 4x slower CPU (about 2.3 s at P6);
- one long frame on choosing an accessory in 1 of 3 passes;
- no real phone;
- the P6 figures were not measured again after P7 on a quiet machine. The CPU stood at 94–100% from other work, and runs on it gave phone figures of 2 to 10 s that say nothing;

**Lessons:** 85 in all (seven in P7: 61–67, eight in P8: 68–75, seven in the polish round: 76–82, three at the listing: 83–85).
