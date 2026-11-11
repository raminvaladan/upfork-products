# When new pictures land

The demo has 14 garment places and 6 accessory places, and since 2026-11-10 (P8) every one has pictures of its own: no place is a stand-in. Each place's data is in `scripts/photos/catalogue.json`: name, price, colours and swatches, words, material, care and size chart, matched to what its pictures show. The seventh accessory (a07, the beanie) was removed on Ramin's word, data and tray place and all, because its pictures were never made (`docs/PROGRESS.md`, P8).

The stand-in mechanism is still in `export.py`: if a place's front picture is missing, it shows another place's pictures and words until its own exist, with no code change (proved on a copy, twice, in P7). This page is now for the next pictures: a remake of a weak file, the enlarged fronts, or a new place.

Pictures go in `C:\Ramin\irinlayer\Temp\garments\`, under the names in the prompts file (`g06-front`, `g06-back`, `g06-worn`, `g06-close`; `g05b-front` for a second colour; `a05-top`, `a05-close`), as jpg or png. The pipeline only reads that folder, and never writes into it.

A picture the default key cannot cut cleanly gets its own settings in `scripts/photos/set.json` (`light`, `dark`, `chroma`, `drop`, `crop`, `not_backdrop`, `keep`, `clear_holes`): `docs/LESSONS.md` 68 to 73 say which fault each one answers.

## The commands, in order

From `upfork-products/drape-rail`, in Git Bash.

1. **The photo pipeline** (about 4 minutes): it cuts out every picture, finds the hook points, aligns colours and backs, and writes `public/hangline/` and `registry/ellund/`.

       photos-work/.venv/Scripts/python.exe scripts/photos/pipeline.py
       photos-work/.venv/Scripts/python.exe scripts/photos/export.py

2. **Look at the pictures** (see the checks below), then the stills of every state, at DPR 1 and 2, light and dark, desktop and phone, in `.review/p1/`:

       node scripts/stills/run.mjs --p1

3. **The flows and the other checks:**

       node scripts/stills/flows.mjs --theme light
       node scripts/stills/flows.mjs --theme dark
       node scripts/stills/everywhere.mjs
       node scripts/stills/contrast.mjs && python scripts/stills/contrast.py
       node scripts/check-words.mjs

4. **Commit** `public/hangline/`, `registry/ellund/`, `PHOTOS.md` and `docs/` by explicit path.

5. **Rebuild the ZIP from that commit, and check it**, from `upfork-products`:

       git -c core.autocrlf=false -c core.eol=lf archive --format=zip --prefix=drape-rail/ -o drape-rail/drape-rail.zip HEAD:drape-rail
       sha256sum drape-rail/drape-rail.zip

   Then extract it to a scratch folder, and from `drape-rail` run:

       node --experimental-strip-types scripts/import-check.mjs <scratch>/work --project=<scratch>/drape-rail --scan --prepare

   Finally run `node build.mjs <scratch>/work/job.json` in `irinlayer/builder`, with `PREVIEW_CACHE_DIR` outside the builder. Write the new commit, sizes and sha256 in `LISTING.md`.

   **Why the ZIP comes last:** it is made from a commit, so it must come after the checks and the commit, never before.

## What to check

**At the pipeline:**
- **The export's last line:** "garments 14 of which stand-ins 0 | accessories 6 of which stand-ins 0". A number above 0 means a front is missing.
- **Every new picture, in full:** each new front has its hook found. The pipeline prints `hook [x, y]`, and `photos-work/check/` has the cut-outs to look at full size: no halo, no fringe, and the whole hanger in the frame.
- **The five enlarged fronts (g01, g01b, g02, g03, g04):** they keep their size on the rail (`size` is measured against the source's own resolution). Note their new pixel ratio in `docs/PROGRESS.md`.
- **A second colour** (`g05b`): the export prints how it was aligned onto the first. The hook should move under about 2 px at 1600 px. The swatch appears only once that colour's front exists.

**In the stills and flows:**
- **Each new place shows its own name, price, colours and words**, not its source's: for example g06 becomes "Pilka half-zip fleece", cream and chocolate, €89.
- **g01's "wear it with" leads to the Brimo cap and the Tolva sunglasses** (it led to a07 until P8). `flows.mjs` clicks the sunglasses and checks the tray opens on them.
- **Slugs:** each place's slug is its own name (`pilka-half-zip-fleece`). If a place ever falls back to a stand-in, it takes a numbered copy of its source's slug (`lofta-cropped-puffer-2`), and a deep link to it changes when its own pictures return.
- **`registry/ellund/garments.ts` stays under 100,000 characters.** That is the importer's limit per file; it is 55,661 since P8.
- **`PHOTOS.md` gets a row for every new file, labelled AI-generated, with the marks found in it.**
- **The photo sheets:** `scripts/photos/make_sheets.py` writes `docs/photos-sheet-day.png` and `-night.png` from the catalogue, every view of every place on the wall's light and dark tones.
