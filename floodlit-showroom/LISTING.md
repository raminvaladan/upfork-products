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

## Checked locally

- The site's importer, `planImport` from `frontend/src/lib/project-import.ts`, run by `scripts/qa/import-check.mjs`: codeRoot `registry/`, 18 files and 3 demo-only, 205,506 characters in all (the largest file 38,083), 3 demos laid out as their `@upfork` comments say, 44 assets, **no warnings**.
- The code scan, `builder/scan.mjs`, on a job listing all 21 files: **ok**. Two notes, both the engine fetching the picture and wall addresses it is given.
- The preview build, `builder/build.mjs`: see `docs/PROGRESS.md`, P6.
