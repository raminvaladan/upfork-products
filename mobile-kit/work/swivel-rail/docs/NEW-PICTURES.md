# When new pictures land

Ramin's pictures land in `C:\Ramin\irinlayer\Temp\garments\`, named as in `prompt/component/clothing-image-prompts.txt` (`g05-front.png`, `g05b-side.png`…). That folder is only read, never written. Steps 1–4 were run on 2026-11-07 against a scratch copy of the folder, with g02's pictures renamed g06, g01 and g01b renamed g05 and g05b, g03's front alone as g09, and g02's front enlarged 1.5× (PROGRESS, P7, "Dry run"). Steps 5–7 were run on that day's set, and step 9 is how P7's ZIP was made. On 2026-11-11 every step ran on Ramin's real pictures for all fourteen pieces (PROGRESS, P8).

## What switches by itself

- **A slot turns real when its `gNN-front` picture is in the folder** (`build_set.py`, `slots.json`). It then takes **its own** catalogue entry (`scripts/photos/catalogue.json`): name, kind, category, price, colour names and swatches, sizes with stock, description, material, care, fit, size chart, and its length (`garments.json`). Until then it shows its look's source with that source's data, marked `standIn`.
- **g05 gets its own pair**, g05 (Washed sage) and g05b (Washed black), as soon as their fronts land. A colourway whose front is missing is left out; it does not fall back to g01's.
- **A front without a side** hangs with the front-only turn (it rests at 70°), as g09 did in the dry run.
- **Gallery views** (back, worn, close) join the detail when present; a missing one is left out.
- **Ramin's enlarged fronts** replace files of the same name, and the next build uses them. The see-through gate scales with the picture's size (LESSONS 57).

Swivel has no accessories: `a05`–`a07` belong to Drape (Hangline) and are not read here.

## The commands, in order

From `mobile-kit/work/swivel-rail/scripts/photos/`, unless a step says otherwise.

1. **Look at what came:** `python -I check_incoming.py`, then read `review/incoming-report.md` and look at `review/incoming-sheet.jpg`. It lists:
   - **Remake**: what breaks the turn (no hook, a piece cut by the frame, under 800 px of garment);
   - **Usable**: each picture's 3× ratio (“enlarged 1.41x in the detail on a 3x phone”), the backdrop and the fill;
   - **Missing** files and **Unknown** names (a typo in a name means its slot stays a stand-in).
2. **Build the set into the product:** `python -I build_set.py --dest ../../../../products/swivel-rail/assets/garments`. It cuts out, matches colours, runs the see-through gate (it **stops** on a fault: look at the named picture), reports the pairs, exports every size, and ends with each slot real or stand-in:
   ```
   slots: 14, real 5 (g01, g02, g03, g04, g05), stand-ins 9
     g05: real | g05 front+side+back+worn+close; g05b front+side+back+worn+close
   ```
   The pairs lines (`width_ratio` at least 0.33, `delta_e`, `shoulder_2x`) are for the eye: P1 judged the joins in the turn strips.
3. **Write the demo's data:** `python -I make_data.py`, which writes `products/swivel-rail/lib/demo-garments.ts`. Then run `python -I ../qa/check_data.py` (sizes in order, none chosen).
4. **Rows for PHOTOS.md:** `python -I photos_rows.py --write` (one row per view, from the shipped files and the catalogue). Then update the page's "Pieces" and "Made on" rows by hand.
5. **The kit's check, with the two test screens in:** from `mobile-kit/`:
   ```
   cp work/swivel-rail/demos-qa/turn-strips.tsx work/swivel-rail/demos-qa/cases.tsx products/swivel-rail/demos/
   npm run check -- swivel-rail
   cp -r .kit/web/swivel-rail/. work/swivel-rail/review/serve/
   rm products/swivel-rail/demos/turn-strips.tsx products/swivel-rail/demos/cases.tsx
   node scripts/index.mjs
   ```
   Serve it: `node work/swivel-rail/scripts/qa/gzserve.mjs work/swivel-rail/review/serve 4817` (in the background).
   Then the screens: `node screens.mjs "http://127.0.0.1:4817/?demo=swivel-rail/store&chrome=0&theme=light" ../../review/new/screens 320x568,360x800,375x812,390x844,430x932`, and the same with `&embed=1` for `844x390,820x1180,1024x1366`: at 640 px and wider the kit draws its phone frame, and the check sees no text inside it. Then `node contrast.mjs <the store's address> ../../review/new/contrast-light` (and dark).
6. **Turn strips**, from `work/swivel-rail/scripts/qa/`, naming the new pieces in `ids`:
   ```
   node shot.mjs "http://127.0.0.1:4817/?demo=swivel-rail/turn-strips&chrome=0&embed=1&theme=light&strip=T&ids=g05,g06,g07" ../../review/new/strip-T.png 3000 820 2
   ```
   Then run it again with `strip=T-front`. Name **two or three pieces a shot**: ten at once asks for 2,400 pictures, and many cells came back as the failed-picture silhouette (LESSONS 60). The page is 3000 px wide, enough for 24 angles in a row, and about 60 + 252 px tall per piece. `embed=1` keeps the kit's phone frame out; without it a wide window shows the strip inside a 375 px phone. Look at every new piece at 24 angles: never see-through, never under about a third of its front, no flat or doubled frame.
7. **Filmstrips**, from `work/swivel-rail/scripts/qa/`, for each move: `chevron:next,chevron:next,chevron:next,wait:2500` (chain), `flick:-160,wait:2500` (flick), `slow:-240,wait:2500` (slow turn).
   ```
   node drive.mjs "http://127.0.0.1:4817/?demo=swivel-rail/store&chrome=0&theme=light" ../../review/new/chain chevron:next,chevron:next,chevron:next,wait:2500 --film
   python -I film_check.py ../../review/new/chain-samples.json
   node film_render.mjs "http://127.0.0.1:4817/?demo=swivel-rail/store&chrome=0&theme=light" ../../review/new/chain-samples.json ../../review/new/film-chain.png
   ```
   `film_check.py` must show the hook off the rail at 0.001 pt or less, the thinnest piece at 0.33 of its front or more, 0 tags over a piece and 0 frames with two cards. Run on today's set on 2026-11-07, the chain gave 0.001 pt, 0.355, 0 and 0, with a 3.2° swing that stopped 709 ms after the last move.
7b. **The tap walk** (more pieces mean the cards mount further out, LESSONS 66): `node walk.mjs "http://127.0.0.1:4817/?demo=swivel-rail%2Fstore" --out ../../review/new/walk.json`. Every stop must pass, in light and dark.
8. **UpFork's builder with posters:** serve the product folder with `gzserve.mjs` on 4818 (it sends UpFork's `Access-Control-Allow-Origin`, without which the font never loads, LESSONS 65), then `python -I builder-job.py <dir> http://127.0.0.1:4818` and, from `irinlayer/builder/`, `node <work>/scripts/qa/builder-run.mjs <dir>/job.json`. Both posters must show every piece in view, and Instrument Serif.
9. **Commit, then pack** (the ZIP is made from what is committed), from `mobile-kit/`:
   ```
   GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.autocrlf GIT_CONFIG_VALUE_0=false npm run pack -- swivel-rail
   ```
   Then count CR bytes in the ZIP's text files (0), write its sha256 in PROGRESS, and run UpFork's planner on the unpacked ZIP: `node --experimental-strip-types work/swivel-rail/scripts/qa/import-plan.mts <unpacked folder>`, which must show 0 problems.

## What to look at

- **The real look:** the store at 390 × 844 in light and dark, and the detail of each new piece at full resolution. This is where a remake shows.
- **Pairs:** a new side that is too narrow (`width_ratio` under 0.33) or another colour (`delta_e` over 6 after `match.py`).
- **Neighbours:** two identical looks side by side, or two colours that clash, once the real pieces replace the stand-ins.
- **The 3× ratio** from step 1: under 1.0 needs nothing, and above it the detail is enlarged on 3× phones. Write it in PROGRESS.
- **REFERENCE-FAULTS V3** closes when the fourteen slots show fourteen pieces.
- **Filters** (§7.5): with knitwear, shirts, a dress and trousers on the rail, category chips would have something to filter. They are not built; the decision is in PROGRESS under "For Ramin".
