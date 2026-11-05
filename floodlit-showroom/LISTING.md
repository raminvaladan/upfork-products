# Floodlit on UpFork

What goes into Admin → New product for Floodlit, and where its files come from. Approved for listing on 2026-11-05, after a look at the review server on :6800.

| Field | Value |
| --- | --- |
| Kind | Component |
| ZIP | `../dist/floodlit-1.0.0.zip`, from committed HEAD (see `dist/floodlit-listing.md` for its size and sha256) |
| Title | Floodlit — 3D Sneaker & Shoe Showroom for React with a WebGL Product Gallery (76 of 120) |
| URL name | `3d-shoe-showroom-webgl-react` (`https://upfork.dev/products/3d-shoe-showroom-webgl-react` answered 404 on 2026-11-05) |
| Summary | A 3D night showroom for sneaker and shoe stores in React and raw WebGL2: pairs stand on lit acrylic shelves, the camera walks up to the shoe you click, and sizes, add to bag and the bag live in the room. No three.js. |
| Description | `docs/listing-description.md`, pasted as it is: it has no code fences |
| Categories | Galleries, Shaders, Heroes (in that order: the first shows on the card) |
| Tags | ecommerce, shoe-store, sneakers, 3d, webgl, product-gallery, showroom, nextjs |
| License | MIT for the code. The pictures are not MIT (see below) |
| Plan | Free (your 2026-10-26 decision: every UpFork product free and MIT) |
| Files | drop the whole folder (or a ZIP of it): with `registry/` there, only it is listed. 18 files, plus 3 that only the demos use |
| Demos | `registry/demos/`: `default` (the full store: header, light switch, room, buying, bag; follows the site's theme until the switch is used), `in-a-page` (a section between ordinary content), `six-pairs` (a smaller range, one light colour, the day room) |
| Assets | 44 files, 3.07 MB, in `public/shoes/` and `public/wall/` |
| Packages | `@fontsource-variable/archivo`, in the demos only. The component itself has none beyond React |

## Said plainly to buyers

- 5 of the 10 shoes are AI-generated (Grok, ChatGPT). Their terms for this use are not verified: the README, `PHOTOS.md` and the LICENSE ask readers to check them themselves, or replace the pictures. Nothing claims all the pictures are real.
- No frame-rate figure is claimed: frame times were never measured on a quiet machine.
- Six of the first model names were taken or too close to a real name, and were changed; the table is in `docs/PROGRESS.md`.

## Checked locally, on the ZIP itself

`../dist/floodlit-1.0.0.zip`, remade on 2026-11-06 from commit 6fc7667 (the phone-preview fix) with `git -c core.autocrlf=false -c core.eol=lf archive`: 105 files, 3,441,870 bytes inside, 3,199,919 bytes as a ZIP, sha256 `8e89e1e0461781cfcbe6bf1a643084f3f457d87ce51242e6a93d7286864fb5f7`, no CR in any file. Against the first ZIP (949380e, sha256 `ba6f57a4…55fca9`), exactly six files changed: `README.md` and five in `registry/floodlit/`. On this laptop `core.autocrlf` is on, and `core.eol=lf` alone gave 57 files with CR: turn `autocrlf` off for the archive. Extracted to a scratch folder and checked there:

- The site's importer, `planImport`, run by `scripts/qa/import-check.mjs`: codeRoot `registry/`, 18 files and 3 that only the demos use, 205,871 characters (the largest file 39,576), demos `default`, `in-a-page`, `six-pairs` laid out as their `@upfork` comments say, 44 assets, 3.07 MB, **no warnings**.
- The code scan, `builder/scan.mjs`, on all 21 files: **ok**, with the same two notes: the engine fetches the picture addresses it is given.
- The preview build, `builder/build.mjs`: **ok**, 670,067 bytes, four posters, in 33 s.
- The built preview in a sandboxed frame (`scripts/qa/frames.mjs`): catalog card 1280 and 960, modal 1100, full page 1440, tablet 753, phone 390, the section and the six pairs. All 8 pass: WebGL running, every picture in, no sideways scroll, console clean. On the card and the phone a shoe opens, a pair goes in the bag, and Esc closes it.
- The site's preview as a computer shows it (`scripts/qa/site-frame.mjs`): a desktop window, the frame at 390 and 768 px, the preview's own policy, real scrollbars, and one frame resized in mid-walk. 34 of 34 pass: the panel comes in at 0.45 to 0.97 s, the width holds, a pair goes in the bag, Esc closes. The first ZIP fails here, as Ramin saw: at 390 the panel never comes.
- **Not proved locally: the builder's own posters with the pictures in.** Its poster page is https and these local pictures are http, so Chrome blocks them as mixed content (lesson 71). On the site the pictures are https.
