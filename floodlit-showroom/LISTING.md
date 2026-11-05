# Floodlit on UpFork

What goes into Admin → New product for Floodlit, and where its files come from. **Not listed yet: listing it is Ramin's call, after he has seen it.** Nothing has been pushed to `upfork-dev/free-components`.

| Field | Value |
| --- | --- |
| Kind | Component |
| Title | Floodlit — 3D Shoe Showroom for React with a WebGL Product Gallery (68 of 120) |
| URL name | `webgl-shoe-showroom-react` (`https://upfork.dev/products/webgl-shoe-showroom-react` answered 404 on 2026-11-05) |
| Summary | A night showroom for sports shoes in React and raw WebGL2: pairs on lit acrylic shelves, a camera that walks up to the one you click, and size tiles, an add-to-bag pill and a bag built into the room. |
| Description | `docs/listing-description.md`, pasted as it is: it has no code fences |
| Categories | Galleries, Shaders (in that order: the first shows on the card) |
| Tags | webgl, product-gallery, ecommerce, shoe-store, 3d, shopify, react, nextjs |
| License | MIT for the code. The pictures are not MIT (see below) |
| Plan | Free (your 2026-10-26 decision: every UpFork product free and MIT) |
| Files | drop the whole folder (or a ZIP of it): with `registry/` there, only it is listed. 18 files, plus 3 that only the demos use |
| Demos | `registry/demos/`: `varsa-store` (the full store: header, light switch, room, buying, bag; follows the site's theme until the switch is used), `in-a-page` (a section between ordinary content), `six-pairs` (a smaller range, one light colour, the day room) |
| Assets | 44 files, 3.07 MB, in `public/shoes/` and `public/wall/` |
| Packages | `@fontsource-variable/archivo`, in the demos only. The component itself has none beyond React |

## Before listing: decisions that are yours

- **The AI images.** 5 of the 10 shoes are AI-generated (Grok, ChatGPT). Their terms for shipping in an MIT product have not been verified. The README and `PHOTOS.md` say so, and nothing claims all the photographs are real.
- **The brief asked for real photographs only.** You changed that on 2026-11-05. The acceptance list still says it, so it is reported as not met.
- **Model names.** Six of the first drafts were taken or too close to a real name and were changed; the table is in `docs/PROGRESS.md`.

## Checked locally

- The site's importer, `planImport` from `frontend/src/lib/project-import.ts`, run by `scripts/qa/import-check.mjs`: codeRoot `registry/`, 18 files and 3 demo-only, 205,506 characters in all (the largest file 38,083), 3 demos laid out as their `@upfork` comments say, 44 assets, **no warnings**.
- The code scan, `builder/scan.mjs`, on a job listing all 21 files: **ok**. Two notes, both the engine fetching the picture and wall addresses it is given.
- The preview build, `builder/build.mjs`: see `docs/PROGRESS.md`, P6.
