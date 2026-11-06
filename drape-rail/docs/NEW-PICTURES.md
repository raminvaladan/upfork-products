# When new pictures land

The demo has 14 garment places and 7 accessory places. Today 4 garments and 4 accessories have pictures of their own; every other place is a stand-in that shows another place's pictures and words. Each place already has its own planned data in `scripts/photos/catalogue.json`: name, price, colours and swatches, words, material, care and size chart, matched to its image prompt (`prompt/component/clothing-image-prompts.txt`). When a place's front picture exists, the export switches it to its own pictures and its own data, with no code change. This was proved on a copy, twice (`docs/PROGRESS.md`, P7).

Pictures go in `C:\Ramin\irinlayer\Temp\garments\`, under the names in the prompts file (`g06-front`, `g06-back`, `g06-worn`, `g06-close`; `g05b-front` for a second colour; `a07-top`, `a07-close`), as jpg or png. The pipeline only reads that folder.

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
- **The export's last line:** "garments 14 of which stand-ins N". N drops by the places whose front arrived; for accessories, the same.
- **Every new picture, in full:** each new front has its hook found. The pipeline prints `hook [x, y]`, and `photos-work/check/` has the cut-outs to look at full size: no halo, no fringe, and the whole hanger in the frame.
- **The five enlarged fronts (g01, g01b, g02, g03, g04):** they keep their size on the rail (`size` is measured against the source's own resolution). Note their new pixel ratio in `docs/PROGRESS.md`.
- **A second colour** (`g05b`): the export prints how it was aligned onto the first. The hook should move under about 2 px at 1600 px. The swatch appears only once that colour's front exists.

**In the stills and flows:**
- **Each new place shows its own name, price, colours and words**, not its source's: for example g06 becomes "Pilka half-zip fleece", cream and chocolate, €89.
- **g01's "wear it with" leads to a07.** Today a07 is a stand-in that shows the Linko chain, so the tray says "7 / 7" over the chain. Once `a07-top` lands, the same link must open the Kipi ribbed beanie, cherry red, €25.
- **The remaining stand-ins renumber their slugs** (`lofta-cropped-puffer-3` becomes `-2`, and so on). A deep link to a stand-in changes when its place gets pictures.
- **`registry/ellund/garments.ts` stays under 100,000 characters.** That is the importer's limit per file; it is 62,465 today.
- **`PHOTOS.md` gets a row for every new file, labelled AI-generated.** Move the place out of the stand-in list there.
