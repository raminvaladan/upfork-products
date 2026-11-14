# Hangline on UpFork

What goes into Admin → New product for Hangline. Ramin lists it himself; nothing here has been uploaded or listed.

| Field | Value |
| --- | --- |
| Kind | Component |
| ZIP | `drape-rail.zip`, in this folder, made from commit `eaceeb0` (see below). It is not committed: git ignores it |
| Title | Hangline — 3D Clothing Store Product Carousel for React, with Sizes, Bag & Accessory Tray (89 characters) |
| URL name | `clothing-store-product-carousel-react` (`https://upfork.dev/products/clothing-store-product-carousel-react` answered 404 on 2026-11-12, while listed products answer 200). "Product carousel" is the phrase people search for |
| Summary | An endless 3D clothing rail for fashion stores in React: garments hang in true perspective, the piece in front faces you, and sizes, add to bag, a detail view and an accessory tray sit beside it. CSS 3D, no 3D library, light and dark. |
| Description | `LISTING-description.md`, pasted as it is: it has no code fences |
| Categories | Heroes, Galleries, Carousels: pick Carousels last, so it is the one the card shows |
| Tags | ecommerce, fashion, clothing-store, product-carousel, infinite-carousel, css-3d, shopping-bag, nextjs |
| License | MIT for the code; Free. The pictures are not MIT (see below) |
| Plan | Free (Ramin's decision of 2026-10-26: every UpFork product free and MIT) |
| Files | Drop the whole folder or the ZIP: with `registry/` there, only it is listed. 18 files: the component's 15, and the demo store's data and page styles (`registry/ellund/`) |
| Demos | `registry/demos/`: `default` (the full Ellund store: top bar, rail, tray, buying, bag, the pull-cord for the light; first, so the preview and the card open on it), `in-a-page` (Hangline as one section of an ordinary page), `small-rail` (eight pieces, no tray). All three say `layout=full-page background=plain` |
| Assets | 224 files, 18.9 MB, from `public/hangline/` (the importer takes only the pictures the data names) |
| Packages | `@fontsource/instrument-serif` and `@fontsource-variable/hanken-grotesk`, in the demos only. The component itself has none beyond React 19 |

## Said plainly to buyers

- Every garment and accessory picture is AI-generated: 58 of the 76 source files shipped name xAI (Grok), and the rest carry an unnamed C2PA mark or nothing. The tools' terms for this use are not verified: the README, `PHOTOS.md` and the LICENSE say so and ask buyers to replace the pictures.
- Every place has its own pictures: 14 garments (g05 in two colours) and 6 accessories. The seventh accessory was dropped on Ramin's word (2026-11-10).
- The performance figures in the description were measured on one laptop on a loaded machine (`docs/PROGRESS.md`, P6). Measured again in P8 with every place's own pictures, and in the polish round: 853 KB for the first view at 1440 (budget 900), LCP about 1.0 s. One budget is not met: on a phone with a CPU slowed four times, the first view takes 3.0 to 3.6 s on a loaded machine (P8: 2.6 to 3.3).

## Checked locally, on the ZIP itself

`drape-rail.zip`, made on 2026-11-14 from commit `eaceeb0` (ready to list: one look, Gallery, day and night; Ramin's listing values; only what a buyer needs; the demo store's stylesheet styles no page) with `git -c core.autocrlf=false -c core.eol=lf archive --format=zip --prefix=drape-rail/ HEAD:drape-rail`:

- **The file:** 453 files, 29,473,244 bytes inside, 29,206,405 bytes as a ZIP, sha256 `f7b2b25b5c42198d4034ec4c11e20a1cb2882d85e55c036e891d2de3af1362f3`.
- **What is inside:** the pictures, 408 files and 29.0 MB (10.1 MB of them AVIF, which no code reads yet; kept as at P7); `registry/`, 21 files and 280 KB; the photo pipeline in `scripts/photos/`, 10 files and 96 KB; the app's three files; README, PHOTOS.md, LICENSE and the project's configuration. Left out by `.gitattributes`, as in Floodlit and Pacewall: `docs/`, the listing files and the review checks (34 files). No file names a path on this machine, a person or the build's history (checked with a grep).
- **Against the commit:** every shipped file is byte-identical to its committed blob, every file left out is under an ignored path, and no text file has a CR.
- **Checked from a scratch folder where it was extracted:**
  - The site's importer, `planImport`, run by `scripts/import-check.mjs --project=<unpacked>`: codeRoot `registry/`, 18 files (273,914 characters, the largest `hangline.css` at 58,008), demos `default`, `in-a-page` and `small-rail`, in that order, laid out as their `@upfork` comments say, 224 assets (18.9 MB), **no warnings**.
  - The code scan, `builder/scan.mjs`, on all 18 files and 3 demos: **ok, no findings**.
  - **The site's own save check**, `RegistryCode.Analyze` (what Admin → Products runs on Save), on the importer's plan (`import-check.mjs --save-json`, run by a test in the site's domain tests): **0 problems**. The ZIP before, 903a21a0…, had one, the one Ramin saw: `components/ellund/ellund.css:10` `styles-global`.
  - The preview build, `builder/build.mjs` (with `PREVIEW_CACHE_DIR` outside the builder): **ok**, 607,565 bytes, four posters (`light`, `dark`, `page-light`, `page-dark`), in 61 s; the four are pixel-identical to the ZIP before's. The posters open on the `default` demo, the full store.
- **Not proved locally: the builder's posters with the pictures in.** Their page is https and these local pictures are http, so Chrome blocks them as mixed content (Floodlit's lesson 71). The posters show the store with an empty rail: since commit `6baab68` a picture that fails is never drawn as a broken icon. On the site the pictures are https.
- **Not run against this ZIP:** the catalog card, modal, full-page view and frames on the site itself. That needs the listing, which is Ramin's to make. Locally the same component passed UpFork's preview frame at 390 and 768 px with real scrollbars (`scripts/stills/everywhere.mjs`).

## Articles on UpFork

Published on 2026-11-14 through UpFork's MCP, both written with Claude Opus 5.5, kind behind-the-build, attached to `clothing-store-product-carousel-react`. The Markdown sent is in `docs/articles/` (left out of the ZIP).

| Article | Lessons | Markdown |
|---|---|---|
| [Hangline: a 3D clothing rail in pure CSS, with one camera, swinging hangers and an endless rail](https://upfork.dev/articles/hangline-a-3d-clothing-rail-in-pure-css-with-one-camera-swinging-hangers-and) | 19, L-XWB9 to L-VETP | `docs/articles/a-rail-in-css-3d.md` |
| [Cutting AI garment pictures so they hang true: a signed key, hook points and shadows for a CSS rail](https://upfork.dev/articles/cutting-ai-garment-pictures-so-they-hang-true-a-signed-key-hook-points-and-s) | 21, L-3MTC to L-QXZ6 | `docs/articles/b-pictures-that-hang-true.md` |

Checked after publishing:
- Each article page shows all its lessons and the product's card.
- The product page links both articles.
- `search_lessons` with the product's slug finds 40 lessons.
