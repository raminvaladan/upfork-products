# Progress

## P0: photographs and images

**State:** closed. 17 shoes: 7 real photographs of 6 models, approved by Ramin ("بله، با همین ۷ تا"), and 10 AI-generated images he made himself after lifting the rule for the shoes still missing. The two Pixabay shoes stay at 1280 px by his decision and are no longer provisional. Component code started after his approval.

**The last search round was incomplete.** What ran: Unsplash, Pexels, Pixabay, Burst and Wikimedia, as counted below. What did not: Burst's `/shoes` and `/run` tag pages, because the connection dropped; most of Kaboompics, where I read 27 captions and opened nothing; Openverse, which answered once and was not searched. No new shoe came from that round. Ramin ended it before it finished, so these gaps were not closed and the count of 888 is not a full survey of those sites.

**The rule change.** At about 14:55 Ramin wrote: "ببین وی پی ان افتضاحه چندتا عکس باقیمانده برای همشون سریع پرامپت بنویس بده که بدوم به گروک تا بسازتشون". "Never AI" is lifted only for the files he supplied. I generated none. He made eleven: eight from Grok at 1168×784 and three from ChatGPT at 1536×1024 ("اره png ها خروجی gpt هست"). `PHOTOS.md` labels each one. **The terms of both tools for shipping images in an MIT product are not verified.** Ramin approved listing and the public repo knowing that ("اره اوکیه برای لیست شدن آمادش کن در ریپوی عمومی هم منتشرش کن"). Every document now tells the reader to check them or replace the pictures.

**The eleven he supplied, checked by eye at about 250% of a medium slot, on mid-grey, the dark wall and magenta.** No readable mark, letter or device on any of them. All are side views within the angle rule. All backdrop smudges went with the cut-out.

| # | Shoe | Result |
|---|---|---|
| 01 | cobalt-runner | Pass. Seed for the white sole, floor shadow traced by hand at both ends |
| 02 | neon-racer | Pass. Seed for the white sole |
| 03 | crimson-daily | Pass |
| 04 | olive-trail | Pass. Floor shadow as dark as the lugs, so the lug line is traced by hand. At full size the lug tips look a little cut |
| 05 | teal-trail | Pass. Seed for the grey midsole, lug line traced by hand |
| 06 | violet-mid | Pass on marks. The closest of the set to a well-known basketball silhouette, in its collar and panels. Ramin saw the sheet and it stays |
| 07 | lagoon-low | Pass. The teal marks are a thin sliver past the back edge of the heel and do not read as a device. I left them out of the cut-out with a hand seed, which paints nothing. The edge there is a little less clean than the rest at full size |
| 08 | pine-court | **Removed by Ramin** ("حذفش کن"). No mark, but it read more classic than the rest, and green heel plus perforated side sat close to a well-known tennis shoe. Out of the data, the assets, the demos and `PHOTOS.md` |
| 09 | slate-gym | Pass. Floor shadow traced by hand at both ends |
| 10 | sand-knit | Pass. Pull loop kept open |
| 11 | lilac-chunky | Pass. Pull loop kept open, grey lugs on a grey backdrop traced by hand |

**Preflight:** run once at the start, with a sentence about cutting out shoe photographs. No `package.json` exists yet, so the second preflight comes with P1.

**Lessons read and used:**

- L-9VVE (a rim light keyed onto a dark page shows as a halo): the edge step caps outline brightness against the material just inside (`rim_allow`).
- L-7GKR (white on grey keys away): the reason for checking white soles by eye on every wall, and for not keying the white-on-white sole in the end.
- L-BHR3 (growing a contact shadow eats the subject): read after the floor shadow problem. I did not use its grow method; hand seeds and a dark gate did the job here.

**`search_lessons` on surprises, done after the fact, not at the moment each one happened:**

- "cf_laplacian got multiple values for keyword argument is_known": no lesson fits.
- "CRYPT_E_REVOCATION_OFFLINE schannel curl revocation": no lesson fits.
- "cut out product photo background shadow clone retouch ghost": no full match; L-7GKR, L-BHR3, L-105V came up as near.

**Lessons recorded this phase:** 22 entries in `docs/LESSONS.md` (1 to 17, 26 to 30).

**Search, honest count.** "Seen" excludes thumbnails that failed to load.

| Source | Seen by eye | Passed every rule |
|---|---|---|
| Unsplash (free licence filter) | 103 | 0 |
| Pexels | 358 | 3 |
| Pixabay | 268 | 2 (same model, two colours) |
| Burst | 26 | 2 |
| Wikimedia Commons | 133 | 0 |
| **Total** | **888** | **7 photographs of 6 models** |

Target was 18. The rules were not lowered to reach it. Kaboompics: I only read 27 captions, opened no image. Openverse answered once, and I did not search it. Burst's `/shoes` and `/run` tag pages could not be read, because the connection dropped.

Rejections were almost all for one of three reasons: a visible maker's mark, more than about 20° off profile, or a foot or a second shoe in the way. At this rate, about one usable photograph per 130 seen, 11 more would mean about 1,400 more images, and the same photographs were already coming back.

**The seven:**

| Id | Type | Note |
|---|---|---|
| white-trainer | Training | Sole edge is a little rough in the source's texture at full size |
| red-high | Basketball-style court | Mirrored, 94% scale |
| court-panel | Court | Shot in the air on orange: levelled 9.2°, colour bounce removed, printed word and device cloned off the tongue |
| coral-runner | Running | **Preview resolution only** |
| blue-runner | Running | **Preview resolution only.** Same model as coral-runner in another colour. Six lugs marked by hand |
| black-lace | Training | For the black-on-dark test |
| mesh-runner | Running | Black mesh, white sole |

**Near misses, not counted.** Picture: `photos-work/near-misses.jpg`, on this machine only.

| Photo | Why it did not pass |
|---|---|
| Burst `navy-blue-and-white-left-shoe` | Clean and in profile, but a canvas lace-up: not clearly a sports shoe |
| Pixabay `sports-4875286`, purple runner | Leans on its pair, needs about 25° of rotation, small metal plate on the side |
| Pexels `30641951`, black strap trainer | About 25–30° off profile, reads as a school shoe |
| Pexels `19537610`, grey knit runner | About 25–30° off profile, and its pair overlaps it |
| Pixabay `sneakers-3105120`, black mesh trainer | Its pair stands behind it, black on black, faint round device on the side |
| Wikimedia `SOUL PURPOSE 1-1049`, purple high-top | Fashion sneaker; CC BY-SA 4.0 would need share-alike. Seen only as a thumbnail |

**Not met or not verified:**

- `coral-runner` and `blue-runner` are from Pixabay's 1280 px preview (sole about 930 px). The rule asks for at least 2,400 px in the source, and it no longer holds for this set. Ramin decided they stay.
- Edges were inspected by eye at 100% of the master on mid-grey and on the dark wall, and at 200% on the sheets. No halo was measured with numbers.
- The black-on-dark separation (≥ 1.6:1) is a P1 measurement, with the downlight. Without it `black-lace` is barely visible on the dark wall, as expected.
- BiRefNet was not used, see lesson 9. No result here depends on it.
- The Unsplash licence page rendered only its navigation. No Unsplash photo is used.
- AVIF's decode time was measured with Pillow (0.68× WebP), not yet in Chrome.

## How these numbers were taken

Installed Chrome on a production build, on this laptop: 7.7 GB of memory, with Karvan and Floodlit building on it at the same time. During the last budget run the processor stood at 100% and 640 MB of memory was free. **I could not measure on a quiet machine**, so the frame numbers below are what a busy laptop gives. Scripts are in `scripts/qa/`.

## P1: the still wall

**Preflight:** run with `package.json`. **Lessons used:** L-WN64 (variables on the children of the container), L-5XZP (server markup stable, density restored after hydration), L-5TKJ (`@source not` for docs and scripts), L-3J9K (hidden layers at 0.001), L-KBV5, L-DDAQ (`@media (scripting)`), L-BKW2 (first-screen pictures ready from the server), L-PJSV (Git Bash paths).

| Check | Result |
|---|---|
| Sole on shelf, 108 layouts (9 sizes × 7, 17, 18, 48 shoes × 3 densities) | worst 0.45 px, 0 problems (`wall.mjs`) |
| Sideways scroll at 320 to 2560 | 0, wall and detail (`states.mjs`) |
| Black shoe against the dark wall | 1.75:1, above the 1.6 needed (`separation.py`) |
| 1440×900, small density | 6 columns, row pitch 254 px: three rows under the sticky bar |
| Side by side with the reference frames | A different page: larger shoes, alloy shelves, an expanded heading, tickets, a warm concrete wall. Seen by eye |

**Lessons this phase:** 5 (18 to 22).

## P2: the engine

**Preflight:** no run of its own: same packages as P1, and I read its lessons by number. **Lessons used:** L-99KD (px only in keyframes), L-RCHQ (`will-change` only while flying), L-9471 (measuring through a transform), L-E8JH, L-K1WB and L-FWC2 (no animated shadow), L-JWFC (judge motion on production builds), L-X6NA and L-PX71 (React Compiler lint), L-9506 (decode before showing).

| Check | Result |
|---|---|
| Below the shelf at landing, per frame, all moves | 0 px (`motion.mjs`, "deepest") |
| Clipping ancestors of anything that moves | none |
| Six shuffles in one second | 18 shoes, 18 unique, none moving after, nothing stray |
| React commits to the wall | one per move, none during flight |
| Whole move, one shuffle | 949 to 983 ms across runs, against a limit of 980. One run was 3 ms over |
| Logic | 9 tests pass (`pnpm test`): derangement, seed, category spacing, sorts, your size, Shopify |

**Lessons this phase:** 3 (23 to 25).

## P3: the detail view

**Preflight:** run again with the task. **Lessons used:** L-ZPDX (own state and `popstate`), L-E8JH, L-9506, L-P24X (take-once values in effects).

| Check | Result |
|---|---|
| First frame after the click | 2 to 13 ms |
| Shoe travel | 633 to 733 ms, at least 500 needed |
| Close | 533 to 566 ms, with its slot empty until landing |
| Wall strength while the shoe is over 70% of full size | at most 0.04 on close, 0 on open |
| Wall strength at landing | 0.99 |
| Layout shift, whole journey | 0 |
| Deep link, reload, Esc, browser back and forward, previous and next, Ctrl+click | all work, focus back on the right shoe, every time |
| 1280×630 | the whole shoe fits, sole and rail on the same pixel |
| Back, previous and next, and the views while the wall can be seen | **Found by the session filming the reel, after my report:** they sat at full strength over the wall. Fixed in 03a4ce3. Strongest of them over the wall now: 0, on two opens and two closes |

**Sharpness (`journey.mjs`), in image pixels per screen dot.** Views: 1.25 on a plain screen, 0.75 on a 2× screen, which is 1.5 per CSS pixel. Zoom: 1.0 to 1.19 on a plain screen, 0.75 on a 2× screen. The 960 px shoes have no zoom on a 2× screen, and their cursor does not offer it. The zoom cursor is on the shoe's own bounds and not on the stage. Esc closes the zoom first and the dialog second. Seven shoes were measured on the plain screen and three on the 2× one, after a run of all of them hit the time limit on this busy laptop. I looked at the crops by eye: Toe, Laces and Heel on four of the five shoes with views, and zoom on the others.

**Lessons this phase:** 8 (31 to 38).

## P4: size and bag

**Preflight:** covered by P3's, same packages. **Lessons used:** L-BKW2.

| Check | Result (`buy.mjs`) |
|---|---|
| needs-size | not disabled, focus moves to the sizes, one pulse, hint on the reserved line |
| ready | filled ink with wall-coloured text, "Size · EU 41" |
| adding | at least 350 ms (measured 472), a double click counted once |
| added | a drawn check, "In your bag · View bag", "Add another" after 2395 ms |
| error | a rejected promise shows "Couldn't add. Try again" and the reason, the size stays, the bag stays at 0, trying again works |
| sold out | "Sold out", `aria-disabled`, nothing chosen |
| Positions of the button, the line, the links | unchanged through every state; layout shift 0 |
| Size remembered on the next shoe | yes, when in stock |
| Bag | quantity, remove, subtotal, empty state, Esc closes the bag first |
| `fromShopifyProducts` | 3 tests |

**Lessons this phase:** 2 (39, 40).

## P5: everything else

**Preflight:** run once for P5 and P6 together, late, near the end of the work and not at the start of the phase. It turned up nothing new I had to change. **Lessons used:** L-KBV5, L-DDAQ, L-5XZP. **`search_lessons` at the moment of each surprise:** "page.waitForTimeout: Page crashed", no lesson fits. "pushState sandboxed iframe SecurityError", no lesson fits. "react-hooks/immutability This value cannot be modified", L-4M0B, a near fit.

| Check | Result (`states.mjs`) |
|---|---|
| axe | 0 violations: wall, detail, added and bag on both themes, the wall in Persian |
| Keyboard | DOM order equals visual order, also after a shuffle. Enter opens, focus stays in the dialog over 40 Tabs, comes back on close. Arrow keys in the density group |
| Empty | no shoes, and a filter that empties the wall, each with a message; the clear button brings the shoes back |
| 1 shoe, 120 shoes, very long names | hold up, ellipsis, no sideways scroll |
| A failing image | no broken icon, no alt text, shelf and ticket stay, link works, and it stays hidden through every recheck |
| A picture falsely flagged as failed | **Found by the supervising session in the built-in browser, after my report.** A hidden pane has a viewport of 0×0, a loaded picture reads 0 wide, and the flag stayed for good. Fixed by asking `decode()`, and hiding is now provisional. `image-flag.mjs`: 14 of 14 on the fix. On the old code the forced cases failed 4; on my first fix, which only retried on a timer, the real-cause case failed. In the same hidden pane, none of 17 is flagged now |
| A very slow large image | the view opens at once on the wall's picture |
| No script | 17 shoes, 17 links |
| Reduced motion | no travel on shuffle or open, no bag flight, no pointer light, everything still works |
| RTL with Persian labels and prices | wall, motion and shoes mirrored, axe 0 |
| Theme | auto follows the host's class, light stays light |
| Phone (Pixel 7 emulated) | button in view, double tap zooms, swipe down closes |
| Vite | builds and runs in a plain Vite app with no Next.js: 17 shoes, shuffle, open with `?shoe=`, close, console clean |

**Budgets (`budgets.mjs`, `load.mjs`, `size.mjs`), real window, real GPU, the sampler reads only frame times:**

| Budget | Limit | Measured | |
|---|---|---|---|
| Component JavaScript, gzip, without React | 22 KB | 19.5 KB | Met |
| First view images, 1440×900, medium | 350 KB | 209 KB | Met |
| LCP, fast 4G, local server | 2.0 s | 0.58 to 0.96 s | Met, on localhost |
| CLS, whole session | 0.01 | 0 in the session, 0.0001 on load | Met |
| INP on shuffle, density, size | 120 ms | size 32. Shuffle 96 to 128. Density 96 to 144. First open 136 | **Not met** on first use and at full load: 128 to 144 |
| Frame p95, shuffle, open, close | 17.5 ms | 16.8 to 17.2 almost everywhere. The first open of a session 33 | **Met, apart from the first open** |
| Long frames of 50 ms or more | 0 | First hover 1 (83 ms). First open 2 (66). Second open 1 (66). Six shuffles 1 (50). Density large 1 (66). Third open, size, add, close, shuffle 2: 0 | **Not met** on this machine |
| React commits during a flight | 0 | 0 | Met |
| Layout and paint during a flight | none but the height | Not none: a style pass per frame, and a few small layouts and paints in the first 600 ms of a shuffle. I moved the pointer light to the compositor and held every layer until the last landing, which took the paints out of the landings. Their count is in `trace-open.mjs` | **Not met** |

**Lessons this phase:** 2 (41, 42).

## P6: finish

**Preflight:** the run noted under P5. **Lessons used:** L-5TKJ.

| Check | Result |
|---|---|
| `planImport`, the site's own code | 17 files, 6 demo files, 3 demos, each laid out by its `@upfork` comment, no Styles, 84 assets of 4.78 MB, no warnings. Largest file 35.7 KB, total 205 KB |
| `builder/build.mjs`, real | builds, 404 KB, all four posters taken, with `PREVIEW_CACHE_DIR` outside the builder |
| `builder/scan.mjs`, a job that really lists 23 files and 3 demos | 1 finding: a note that it reads `localStorage`, which is the density choice, inside try/catch |
| Sandboxed frames at 1280, 1100, 960, 753, 390, in both themes, all three demos | 0 sideways scroll, console clean, opens and closes. A later check: `pushState` does not throw there, so the guard around it is only a precaution, and its comment in `ShoeWall.tsx` overstates it. `localStorage` does throw, and is caught |
| `pnpm words` | clean |
| Names | Kinra, Ondel, Vensa, Halder, Tarnel, Brask, Korrel, Pacewall, Telso, Tolvern, Ostrin searched: no footwear brand or model has them. Kinra's nearest is Kinera, Telso's Telic, Ostrin's a big maker's Oztral: none the same word. Rejected: Noctra, Skarn, Fenlo |

**Lessons this phase:** 3 (43 to 45).

## Not met or not verified

1. **The terms of Grok and ChatGPT for shipping their images in an MIT product: not verified.** Ramin went ahead knowing that. The README, licence, `PHOTOS.md` and listing say so to the reader.
2. **Long frames, some INP, layout and paint during a flight:** see the budget table. Measured under load only.
3. **The posters from the local build have no shoes,** because the poster page cannot load pictures from a local address. The preview itself shows them in a sandboxed frame. On the site the pictures are hosted, and this is unchecked until it is listed.
4. **Views and zoom are limited by the sources:** views on 5 of the 17 shoes. The rest come from sources too small for a sharp crop.
5. **On a real phone and a real touch screen:** only emulated. **On a real 2× screen:** only emulated with a device scale factor.
6. **Hydration in StrictMode:** clean. `hydration.mjs` on the dev server, 0 console lines on all pages, a deep link, 48 shoes, Persian, a shuffle, an open and a close.
7. **Works in a Next.js app:** this project is one. **In a host page:** `/guest`. No third-party store was tried.
8. **AVIF's decode cost:** 0.68× WebP by Pillow. Not measured in Chrome by itself; the traces show image decode off the main thread.
9. The tips of the lugs on `olive-trail` and the back of the heel on `lagoon-low` are a little less clean at full size than the rest.
10. **I pushed nothing myself.** The repo's `main` is shared, and other sessions push it, so these commits are on `origin/main` of the private repo. Nothing went to the public `upfork-dev/free-components`.

## The acceptance list, with its wording changed where Ramin changed the rule

`[x]` true with the evidence named. `[ ]` not met, or not shown.

**Pictures and honesty**

- [x] Ramin approved the seven photographs, and looked at the sheets of the AI images. He removed 08 and kept 06.
- [x] Every shoe has a row in `PHOTOS.md`: 7 real photographs, 10 AI-generated images, each labelled. No logos that can be read, no repeats. `coral-runner` and `blue-runner` are one model in two colours, as he accepted.
- [x] No edge halo at about 250% on the dark wall, the light wall and magenta, by eye. Not measured with numbers.
- [x] `pnpm words` passes. Every invented name searched.
- [x] No invented reviews, ratings, press or people.
- [ ] **The terms of both image tools for an MIT product: not verified.** Ramin went ahead knowing that, and the reader is told.

**The wall**

- [x] Every sole on its shelf: worst 0.45 px across 108 layouts.
- [x] Price visible without hover at every density and on every device.
- [x] No lonely shoe and no half-empty view at 7, 17, 18 and 48 shoes.
- [x] Black shoe against the dark wall: 1.75:1, above 1.6.
- [x] Side by side with the reference it does not look like the same page, by eye.

**Motion**

- [x] Per-frame sample: no shoe below its shelf on landing, 0 px on every move.
- [x] No clipping ancestor on anything that moves.
- [x] Six shuffles in one second: no lost shoe, input not blocked. Smooth by p95, 16.8 ms, with 1 frame of 50 ms.
- [x] Open starts within one frame of the click, travels 633 to 733 ms, and close mirrors it.
- [x] No frame has a full-size shoe over a full-strength wall: at most 0.04 of the wall's strength while the shoe is large.
- [ ] **All §14 budgets: not all.** Met: JavaScript, first view images, LCP on localhost, CLS, React commits. Not met on this busy laptop: long frames, some INP on first use, layout and paint during a flight. Numbers under P5.

**Detail and bag**

- [x] Every view is sharp on 1× and on an emulated 2× screen, and zoom stops at the picture's own pixels. Views exist on 5 of the 17 shoes, because the other sources are too small. Seven shoes measured on 1×, three on 2×.
- [x] All five button states work, with a rejected promise.
- [x] Layout shift from the whole add-to-bag flow is 0, and positions compared directly.
- [x] Deep link, browser back and Esc all work; focus returns to the right shoe.

**Everywhere**

- [x] No sideways scroll at 320, 360, 390, 753, 1024, 1280×630, 1440×900, 1920×1080, 2560×1440.
- [x] Light, dark and auto; LTR and RTL; mouse and emulated touch; reduced motion; no JavaScript. No real touch device.
- [x] axe 0 violations, so text passes on both themes. Console clean. No hydration warnings in StrictMode.
- [x] Works inside a host page (`/guest`), a Next.js app (this one) and a plain Vite app.
- [x] Importer clean, preview builds, code scan has one note about `localStorage`.
- [x] R1 to R21 in `docs/REFERENCE-FAULTS.md`: 19 closed, R16 and R17 closed where the source allows, R2 partly closed by Ramin's decision.
- [x] `docs/LESSONS.md` has real entries from each phase: 47 in all. P0 22, P1 5, P2 3, P3 8, P4 2, P5 2, P6 3, and 2 after the finish.

## Publishing, after Ramin approved it

Ramin's words: "اره اوکیه برای لیست شدن آمادش کن در ریپوی عمومی هم منتشرش کن". The form's values are in `LISTING.md`, chosen by the supervising session.

| Check | Result |
|---|---|
| The ZIP, `dist/pacewall-1.0.0.zip`, `git archive` of 03a4ce3 with LF line endings | 163 files, 5,004,289 bytes, 0 CR in text files, sha256 9c831f2b. No `docs/`, `LISTING*`, `scripts/qa`, `src/app/qa` |
| Unpacked, through `planImport` | 17 files, 6 demo files, 3 demos, 84 assets, no warnings |
| Unpacked, through `builder/scan.mjs` and `builder/build.mjs` | one note about `localStorage`; builds, 405 KB, posters taken |
| `free-components/pacewall`, a fresh copy outside the repo, installed from the public registry | `pnpm build` and `pnpm start` work. In installed Chrome: 17 shoes, 17 loaded, 0 hidden, shuffle, a shoe opens with `?shoe=`, add to bag, close, `/guest` 12, `/small` 7, console clean |

Not committed or pushed in `free-components`, and `upfork-products` not pushed, by instruction: the supervising session checks and pushes both.

## Articles

Two drafts on the site, saved with `problems` empty and not published: the flight engine (18 lessons) and the cut-out pipeline (14 lessons). Lesson 41 stayed out, because L-FTSH already says it. Lesson 43 stayed out, because a check while writing showed it was false. Lesson 14 and any how-to on removing a mark stayed out, by instruction.
