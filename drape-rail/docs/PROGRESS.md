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

**What Drape needs** (`docs/SHOT-LIST.md`): 12 to 16 garments, each straight on, on one kind of hanger, with one light and one camera height for the set, plus a back view, a worn photo and a close-up of the same garment, and two or three aligned second colourways.

**Wikimedia Commons** (`scripts/sourcing/survey_commons.py`, 16 searches and 4 categories):

- 303 distinct image files; 254 with the long side at 1400 px or more.
- Judged by eye on contact sheets: most are empty hangers, museum objects on stands, shops, uniforms with insignia, and landscapes that a search for "hanger" pulls in.
- **5 pass the first cut** (one garment, on a hanger, straight on, a plain ground): a black T-shirt (CC BY-SA 4.0), a white T-shirt (CC BY 2.0, 1356 px wide), a samue jacket (CC0), a burgundy waistcoat (CC BY-SA 3.0), and dark trousers on a metal trouser hanger (CC BY-SA 3.0, 1537×1567).
- **Each is from a different photographer**, with a different hanger, light and ground. None has a back view, a worn photo or a close-up of the same garment.
- **Opened at 1400 px or more** (L-1D5M, `docs/sourcing-sheet-garments.png`): the trousers' hanger bar carries printed words and marks, and the samue jacket a maker's label at the neck. **3 remain:** the two T-shirts and the waistcoat. The black T-shirt's file is called "Clean blank shirt hanger" and has a window blind's shadow across a seamless ground: it may be a mock-up rather than a photograph of a shirt (not verified).
- The one real series found is a museum's army greatcoat (front, side, back, details), on a stand, not a hanger, and with regimental insignia: out.

**Openverse** (`scripts/sourcing/survey_openverse.py`, 10 searches, large only, commercial use and changes allowed):

- 449 hits in all (coat 178, dress 129, jacket 57, shirt 41, trousers 36, the rest under 5); the first 20 of each kept: 89 distinct.
- 50 of them are Wikimedia files, the same pool as above, and Openverse's thumbnail service answered `424 Failed Dependency` for every one (LESSONS 9).
- The other 39 (rawpixel 23, StockSnap 9, museums 7) judged by eye: mostly rails of shirts edge-on, shops and museum pieces on stands.
- **1 passes the first cut:** a pink coat on a hanger, straight on, on a plain warm ground (rawpixel, CC0, 4320×6480). Its full size is on rawpixel, which answers 403 here, so it has not been opened at 1400 px. A red T-shirt with a drinks brand's logo is out.

**Together:** about 290 large free photographs judged, **4 usable single garments, each from a different shoot, 0 matched series, and 0 garments with a back view, a worn photo or a close-up.** Drape needs 12 to 16 that match, each with all four. On this supply, real photographs cannot make the set.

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

Also found: 21st.dev lists a "Product Rail Gallery", a fashion store hero with garment photos hanging on a rail that turn towards the shopper on hover. Drape must look clearly unlike it as well as unlike the reference.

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
