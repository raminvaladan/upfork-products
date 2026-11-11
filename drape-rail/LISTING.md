# Hangline on UpFork

What goes into Admin → New product for Hangline. Ramin lists it himself; nothing here has been uploaded or listed.

| Field | Value |
| --- | --- |
| Kind | Component |
| ZIP | `drape-rail.zip`, in this folder, made from commit `8a3979c` (see below). It is not committed: git ignores it |
| Title | Hangline — 3D Clothing Rail for Fashion Stores in React, with Sizes, Bag and an Accessory Tray (94 characters) |
| URL name | `clothing-rail-fashion-store-react` (`https://upfork.dev/products/clothing-rail-fashion-store-react` answered 404 on 2026-11-07) |
| Summary | A clothing rail for fashion stores in React and CSS 3D: garments hang on a steel rail in true perspective, the piece in front faces you, and sizes, add to bag, an accessory tray and the bag live beside it. |
| Description | `LISTING-description.md`, pasted as it is: it has no code fences |
| Categories | Carousels, Heroes, Galleries: pick Galleries last, so it is the one the card shows |
| Tags | ecommerce, fashion, clothing-store, product-gallery, css-3d, carousel, react, nextjs |
| License | MIT for the code. The pictures are not MIT (see below) |
| Plan | Free (Ramin's decision of 2026-10-26: every UpFork product free and MIT) |
| Files | Drop the whole folder or the ZIP: with `registry/` there, only it is listed. 18 files: the component's 15, and the demo store's data and page styles (`registry/ellund/`) |
| Demos | `registry/demos/`: `default` (the full Ellund store: top bar, rail, tray, buying, bag, the pull-cord for the light; first, so the preview and the card open on it), `in-a-page` (Hangline as one section of an ordinary page), `small-rail` (eight pieces, no tray). All three say `layout=full-page background=plain` |
| Assets | 78 files, 5.41 MB, from `public/hangline/` (the importer takes only the pictures the data names) |
| Packages | `@fontsource/instrument-serif` and `@fontsource-variable/hanken-grotesk`, in the demos only. The component itself has none beyond React 19 |

## Said plainly to buyers

- Every garment and accessory picture is AI-generated: 66 of the 92 files name xAI (Grok), and the rest carry an unnamed C2PA mark or nothing. The tools' terms for this use are not verified: the README, `PHOTOS.md` and the LICENSE say so and ask buyers to replace the pictures.
- Every place has its own pictures: 14 garments (g05 in two colours) and 6 accessories. The seventh accessory was dropped on Ramin's word (2026-11-10).
- The performance figures in the description were measured on one laptop on a loaded machine (`docs/PROGRESS.md`, P6). Measured again in P8 with every place's own pictures: 867 KB for the first view at 1440 (budget 900), LCP about 1.0 s. One budget is not met: on a phone with a CPU slowed four times, the first view takes 2.6 to 3.3 s.

## Checked locally, on the ZIP itself

`drape-rail.zip`, made on 2026-11-07 from commit `8a3979c` with `git -c core.autocrlf=false -c core.eol=lf archive --format=zip --prefix=drape-rail/ HEAD:drape-rail`:

- **The file:** 213 files, 8,912,917 bytes inside, 8,486,659 bytes as a ZIP, sha256 `81e04e4c69adb98b6ba8e18e1f79d37aaeba4647d9fd3b06e2928f1b335dc428`.
- **Against the commit:** every file is byte-identical to its committed blob, no file is missing, and no text file has a CR.
- **Checked from a scratch folder where it was extracted:**
  - The site's importer, `planImport`, run by `scripts/import-check.mjs --project=<unpacked>`: codeRoot `registry/`, 18 files (264,342 characters, the largest `garments.ts` at 62,465), demos `default`, `in-a-page` and `small-rail`, in that order, laid out as their `@upfork` comments say, 78 assets (5.41 MB), **no warnings**.
  - The code scan, `builder/scan.mjs`, on all 18 files and 3 demos: **ok, no findings**.
  - The preview build, `builder/build.mjs` (with `PREVIEW_CACHE_DIR` outside the builder): **ok**, 606,104 bytes, four posters (`light`, `dark`, `page-light`, `page-dark`), in 32 s. The posters open on the `default` demo, the full store. It ran on the ZIP of commit `6baab68`. Since then only the docs and the planned data in `scripts/photos/catalogue.json` have changed, and `registry/` not at all, so it was not run again.
- **Not proved locally: the builder's posters with the pictures in.** Their page is https and these local pictures are http, so Chrome blocks them as mixed content (Floodlit's lesson 71). The posters show the store with an empty rail: since commit `6baab68` a picture that fails is never drawn as a broken icon. On the site the pictures are https.
- **Not run against this ZIP:** the catalog card, modal, full-page view and frames on the site itself. That needs the listing, which is Ramin's to make. Locally the same component passed UpFork's preview frame at 390 and 768 px with real scrollbars (`scripts/stills/everywhere.mjs`).
