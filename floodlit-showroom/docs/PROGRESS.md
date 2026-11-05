# Progress

## After listing: the phone preview froze (2026-11-06)

**Reported by Ramin**, relayed by the supervising session: on the product page, with the live preview at its phone width on a computer, a click on a shoe walked the camera up, then the sheet stayed an empty dark block with its own scrollbar and nothing answered until a reload. He also found the phone and tablet behaviour rough in general.

**Cause:** locking the page's scroll in focus (`overflow: hidden` on `<html>`) took away the frame's classic 15 px scrollbar, so the wall grew from 373 to 388 px at the moment of the click. The new size laid the room out again, and `setLayout` threw away the walk before its mark at u = 0.55, the panel's only cue. The camera still arrived on its springs; the panel never came. Every check had passed because headless Chrome hides scrollbars (lessons 73 to 75).

**Fixed:**

- The scroll lock keeps the scrollbar's gutter where there was one, and sets `overscroll-behavior: none` (lesson 74).
- A path cut short runs its unrun mark, and the page shows the panel anyway after 1.8 s of the page being visible (lessons 75 and 81).
- On a phone the sheet rises with its words instead of waiting empty under the walking camera (lesson 76).
- Walking back, the wall's words wait for the room's new `home` cue, with a 1.5 s safety net, instead of landing on the wrong shoes (lesson 77).
- Swipes are timed with the events' own `timeStamp` (lesson 78). In focus the canvas takes `touch-action: none` and the sheet `pan-y` (lesson 79, found by reading). The sheet's scrollbar is thin.

**New checks:** `scripts/qa/site-frame.mjs` (the site's preview as a computer shows it: a desktop window, the built preview in a sandboxed frame at 390 and 768, the preview's policy, real scrollbars, and a resize in mid-walk) and `scripts/qa/motion-sweep.mjs` with `sweep_sheet.py` (seven phone and tablet sizes, mouse and touch, stills from the middle of every move). `import-check.mjs --prepare` writes the build folder without running the builder (lesson 72).

**Lessons recorded:** 10 (numbers 73 to 82). Total 82.

**ZIP remade** from 6fc7667: sha256 `8e89e1e0461781cfcbe6bf1a643084f3f457d87ce51242e6a93d7286864fb5f7`, 105 files, no CR. On its own copy: importer no warnings, scan ok, builder ok, 8 of 8 sandboxed frames, 34 of 34 in the site-like frame, 67 of 67 in the motion sweep. Regression on the working tree: everywhere 335 of 337 in one run at 96% load, the two failures (panel zone, widest day views) 16 of 16 on a re-run; buying 31 of 31; hidden tab 7 of 7; hydration 21 of 21; Vite host 4 of 4. The public copy, fresh from `free-components/floodlit`: installs, type-checks, builds, and passes 7 of 7.

**Not tested:** a real phone, a real tablet, Safari, Firefox, a real Android pull-to-refresh. Frame times still not measured on a quiet machine: the laptop ran at about 80% load with under 1 GB free throughout.

## P6: finish (2026-11-05 and 06)

**Approved for listing** on 2026-11-05 after a look at :6800, relayed by the supervising session in Ramin's words: "اوکی floodlite رو روی پورت 6800 دیدم اوکیه آمادش کن برای لیست شدن".

**Lessons recorded in this phase:** 5 (numbers 68 to 72): 4 tools, 1 my-mistake. Total 72.

**Names, searched on the web on 2026-11-05** (a web search, not a trademark search):

| First draft | What the search found | Now |
|---|---|---|
| Varsa (the store) | nothing in footwear; Vasa Shoes (Vietnam) and Valsport (Italy) are close but different | kept |
| Velaro race shoe | Velaro, a real small sneaker brand (Delaware) | **Quenra race shoe**: nothing found |
| Sentra court trainer | no shoe, but a very well-known car | **Presk court trainer**: nothing found |
| Tavik high-top | TAVIK, a real Southern California beachwear brand | **Korvel high-top**: nothing found |
| Oskana road runner | nothing | kept |
| Ardane road runner | Skechers sells a running shoe called Ardena | **Selvane road runner**: nothing found |
| Brevik training shoe | nothing | kept |
| Harrow trail shoe | Harrow Sports, a real maker of court footwear | **Tarnell trail shoe**: nothing found |
| Noctane everyday trainer | too close to NOCTA, Nike and Drake's label | **Duskel everyday trainer**: nothing found |
| Lumeo low court | nothing | kept |
| Hollen gym shoe | nothing | kept |

Also rejected while searching: Talvora (a TALVORIA trademark for shoes, filed 2024) and Ombrine (close to Ombeline, a sneaker from Van Bommel).

**Built:** `registry/` as UpFork's importer reads it: the component, three demos (`default`, the full store; `in-a-page`, a section between ordinary content; `six-pairs`, one light colour, the day room) and their data in a `demo/` folder. GLSL sources in `gl/`. `README.md`, `LICENSE`, `LISTING.md`, `docs/listing-description.md` (no code fences), `docs/REFERENCE-FAULTS.md`, `scripts/check-words.mjs`.

**Checked:**

| What | Result |
|---|---|
| The site's own `planImport`, run by `scripts/qa/import-check.mjs` | codeRoot `registry/`; 18 files and 3 that only the demos use; 205,506 characters, the largest file 38,083 (limit 100,000); 3 demos laid out as their `@upfork` comments say; 44 assets, 3.07 MB; **no warnings** |
| `builder/scan.mjs` on a job listing all 21 files | **ok**; two notes, both the engine fetching the picture addresses it is given |
| `builder/build.mjs` on the ZIP's own copy | **ok**, 668,590 bytes, four posters, in 37 s. The posters show no shoes: the poster page is https and the local pictures were http (lesson 71). In a sandboxed frame over http, all 8 sizes pass with every picture in and WebGL running |
| The site's real hosted assets | `https://upfork.dev/assets/…` answers `access-control-allow-origin: *`, so the room can fetch them from its worker or from a sandboxed preview |
| `check-words` | none found, 72 files |
| In a Vite app, in StrictMode (`scripts/qa/vite-host.mjs`) | the room runs in a worker; a pair goes in the bag; console clean |
| Side by side with the reference frames | the same idea, a 5×2 wall of shoes on clear shelves and a focus view with the name on the left and buying on the right, which §2 keeps. The look is not the same: a lit plaster wall, a strip of light in each shoe's colour, captions under the shelves, other type, other words, and a camera that walks rather than scales |

## P5: performance (2026-11-05, figures waiting)

**Preflight and lessons:** L-8VEA (the worker), L-N7RB (stills in an animation frame), L-RYNX (size by static imports), L-7JHY (the worker never imports the module that starts it). `search_lessons` at each surprise. Lessons 62 to 67 are new.

**Built:** the room in a Web Worker on an `OffscreenCanvas`, with a fallback on the page's own thread that loads only when needed. A hand-shake before the canvas is handed over, because it cannot be taken back. The page tells the room when the tab is hidden. Larger pictures fetched on hover or focus, uploaded a step a frame and never during a walk, crossfaded, and let go when far. Poster and texture share one file. Pixel count capped at 6 MP, MSAA by size.

| Budget | Result | Load beside it |
|---|---|---|
| Component JavaScript, gzip, without React | **26.5 KB**: the page's part 11.6, the worker 14.8 (budget 30) | not load-dependent |
| Images for the first view, 1440×900 | **863 KB** in 24 files (budget 900) | not load-dependent |
| GPU texture memory, desktop 1440×900 | **79 MB** with four larger pictures held; 143 MB with render targets (budget 220) | not load-dependent |
| GPU texture memory, phone-sized view at 2× | **29 MB**; 74 MB with render targets (budget 90). Chrome's emulation, not a phone | not load-dependent |
| Idle draw calls | **0**, in the worker, at rest and in focus | not load-dependent |
| Tab hidden | **0 draws** in 1.5 s, the walk paused and then finished | — |
| Frame p95, long tasks, LCP, GPU time | **waiting for a quiet machine.** Under load: the room's frames were not read; the page's thread showed long tasks of 58 to 190 ms, and a profile of the click found about 15 ms of JavaScript in a 180 ms task | 66 to 100% CPU in use by other work, 300 to 1700 MB free |

## P4: everywhere (2026-11-05)

**Preflight** ran with the task and `package.json`. Used: L-WN64, L-5XZP, L-DDAQ, L-KBV5 (read, and still missed once: lesson 45), L-07QF, L-ZPDX, L-NCZ9 (scroll before a shot), L-FTSH (no `aria-label` over visible text). `search_lessons` at each surprise: a page that never hydrates on `next dev`, a hidden tab that stays visible, a sticky stage pushed down, a white pixel under MSAA. None fits; lessons 42, 43, 46 and 60 are new.

**Lessons recorded in this phase:** 21 (numbers 41 to 61): 8 design, 9 my-mistake, 4 tools. Total 61.

**Built:** the wall placed by CSS alone, in `cqw`, from server-rendered variables, on a 1:1 plane, so it needs no script. A sticky stage on phones whose camera follows ordinary page scrolling, read from the two boxes. A stacked focus view for phones and upright tablets, with a solid sheet. A plain slide-in with no WebGL or a lost context, and a restore. Reduced motion (no walk, no torch, crossfades, hover still answers). RTL, with the wall, panel, walking and shoes mirrored. Theme `auto`: the host's `dark` or `light` class, then the system, right in the server's markup too. The dialog keeps focus in. A long gap pauses a walk.

### Proof, production build in installed Chrome

`node scripts/stills/everywhere.mjs`: **331 of 331 pass.** `buy.mjs`: 31 of 31. `hidden.mjs`: 7 of 7. `hydration.mjs` on `next dev` in StrictMode: 21 of 21. Machine shared with Karvan QA and Pacewall throughout; 460 to 1430 MB free at the starts. None of these are performance numbers.

| What | Result | Asked |
|---|---|---|
| Sideways scroll at 320, 360, 390, 753, 1024, 1280×630, 1440×900, 1920×1080, 2560×1080, 3440×1440 | none, at rest and in focus | none |
| Poster to canvas, edge correlation on every shoe in 7 views, one scrolled on a phone | at most 1 px | at most 2 px |
| Neighbour behind the panel, all ten shoes, both themes, side-panel sizes | widest range in the panel 43 levels at night, 25 by day: no hard shape. Stacked sizes have a solid sheet | none |
| Title against the shoe's own opaque pixels, all ten, all ten sizes | 0 samples over the shoe | never overlaps |
| Text against real lit pixels, worst 1% of pixels, 67 states: both themes, all ten shoes, hover, hint, ready, in the bag, rejected add, bag, RTL, no WebGL, 390, 1280, 3440 | all ≥ 4.5 | ≥ 4.5 |
| Controls on the same pixels, including icons alone | lowest 3.28 | ≥ 3 |
| axe, 16 states: wall, focus, size chosen, bag; both themes; 1440 and 390; RTL; no WebGL | 0 violations | 0 |
| Counts 5, 8, 10, 12, 15, at 1440 and 390 | no sideways scroll, last row centred | same |
| Tab really hidden, a walk under way | 0 draws in 1.5 s, the walk paused, then finishes, then 0 draws | nothing draws, no jump |
| Hydration and shader warnings in StrictMode, 7 pages | none | none |

**Also proved:** buying end to end by mouse and by real taps, in day, night and auto, in RTL, in reduced motion, with no WebGL, and through a lost and restored context. Swipe sideways walks, swipe down steps back, and a swipe in the panel only scrolls it. Back, Esc in its order, browser back and deep links, with focus returning to the right shoe at every size. 40 tabs stay in the dialog. One failed picture: slab, caption and link stay, with no broken image. With no JavaScript the wall and all ten links are there, at both sizes and in both system themes. A section between other content scrolls past normally, and focus brings it fully into view.

**Screens looked at:** `.review/p4/*.png`. The screenshots found more than the tests did: the walking button pushed off at 320, the neighbour under the buttons at 753, the pill's pointed ends at 3440, the ghost through the phone's sheet and bag, the flat shelf through a sole, and the heading off on its own at 3440. Each now has a check, where it can have one.

**A false pass, caught:** the first hidden-tab and idle results counted nothing (lesson 58). The figures above are from the corrected counter.

**Not verified:** a real phone or tablet: touch is Chrome's emulation, with real touch events. Safari and Firefox: not on this laptop. A real screen reader: axe and the DOM's order only. Persian text uses a system font, because Archivo has no Persian: a Persian store passes its own through `--font-floodlit-*`.

**Not here yet:** the worker, texture management and all budgets (P5). Demos, importer, listing, and the fault table (P6). Model names are still drafts until each is searched (P6).

## P3: buying (2026-11-05)

**Preflight** ran before P2 for this stack. **`search_lessons`:** no error text came up in this phase. A surprise: `next build` stopped once with a security nudge. I pinned `next@16.4.3`, the version UpFork's own site uses, and did not run the command it offered.

**Lessons recorded in this phase:** 7 (numbers 34 to 40): 2 design, 4 my-mistake, 1 tools. Total 40.

**Built:** `registry/floodlit/`: `floodlit.tsx`, `size-tiles.tsx`, `add-to-bag-pill.tsx`, `bag-drawer.tsx`, `shopify.ts`, `types.ts`, `floodlit.css`. `registry/demos/varsa-store.tsx` and its data. `app/` with the demo and a `/lab` page for proofs. The light switch. The world dims and softens in the shader when the bag opens.

**Proof, production build in installed Chrome: `node scripts/stills/buy.mjs`, 31 of 31 pass:** panel enters only once the path is clear (timed in the page from the click); `needs-size` moves focus to the tiles and hints; sold out is `aria-disabled` and does not select; low stock in the reserved line; a double click adds one pair; `adding`, `added`, `Add another`; a rejected promise shows the reason and keeps the size, and trying again works; nothing moves around the pill (exact boxes before and after); size carries to the next shoe with a note; the bag is sliding at 120 ms, not there in one frame; Esc closes bag, then focus; focus returns to the right link; browser back; deep link opens with no walk; layout shift 0.0000; console clean.

**Screens looked at:** `.review/p3/*.png`, rest, hover, focus, added, bag, day. All 31 passed while the logo sat on the back control, so the eye is still the check.

**Not here yet:** phone, swipe, reduced motion, no WebGL, no JavaScript, RTL, contrast measures, axe (P4). Worker and texture crossfade (P5). The names of the models are drafts until each is searched (P6). Views and zoom work in the code, but no test exercises them yet (P4).

## P2: moving (2026-11-05)

**P1 approval:** Ramin, in this session, in his own words: "Approve, go to P2".

**Preflight:** run with the task and `package.json`. Used: L-Y6KM (one spring over a whole motion), L-HQ1T (clamp progress at zero, since a frame's time can come before the command), L-R5Y4 (the favicon 404 in a console check). **`search_lessons`:** run at the start on stopping a loop when idle: only those near hits. No error text came up.

**Lessons recorded in this phase:** 7 (numbers 27 to 33): 4 design, 2 my-mistake, 1 tools. Total 33.

### Built

`registry/floodlit/spring.ts` and `room.ts`: one camera pose on a spring, paths for walking up, along and back, a spring per shelf for strip, exposure, softness and fade, the torch, the look-around, and a loop that stops. `engine.frame()` draws a moving frame with multisampling, or one step of a still.

### Measured, in installed Chrome on Iris Plus (1440×900, 1×), minified bundle, machine shared

| What | Result | Asked |
|---|---|---|
| Click to strip at full | same task as the click (level 1 at once) | within one frame |
| Walk up, arrival within 0.5% | 1150 ms | 1100 to 1300 |
| Camera visibly moving | 84 ms after the click | from 60 ms |
| Settle past the target | 0.45% | at most 1.5% |
| Walk along | 730 ms; 773 ms across rows and a wrap | about 700 |
| Step back | 866 ms | about 900 |
| Hover up, to 95% | 191 ms, 1.0% overshoot | about 180, very slight |
| Hover down, to 5% | 439 ms | about 420 |
| Frames drawn in 1 s at rest | 0 | 0 |
| Still after arriving | 16 frames, then nothing | about 16 |
| Frame time during motion | median 16.7 ms, p95 16.8 ms | p95 at most 17.5 |
| Six commands in 1.5 s: largest change of speed between frames | about 4 px at 60 Hz (one 10.9 beside a late frame) | no snap |
| Shimmer: pixels reversing strongly 3+ times in the settle, slab edge at 2× | 0 of 31360 | none |
| Look around in focus: mean change on the shoe, on the slab | 0.7, 9.1 levels | wall and slab move, shoe does not |

These timings use `requestAnimationFrame` in headless Chrome with other sessions running. They prove the pacing. They are not the budget figures, which P5 takes on a quiet machine.

**Not settled:** one late frame of 50 to 150 ms appeared near the first walk in several runs. It may be the machine, or a first use of something on the GPU. The budget allows none, so P5 must find it.

**Not here yet:** the panel, buying, zoom and views (P3); the real links, touch, swipe, reduced motion and the worker (P4, P5). Larger textures swap with no crossfade yet (P5).

## P1: the room, still (2026-11-05) — approved

Nothing moved at this stop. There was no walking, no React component and no Next.js app. This phase was the engine's still frame and a small page that draws it.

**P0 approval, from Ramin through the supervising session:** "اره 10 کفش تاییده". His words name only the shoes. **Wall A and the upscaled mix on the 4 Grok shoes are accepted by default, on the supervisor's recommendation,** and he did not object. `pine-court` is gone from the reserves ("حذفش کن", said for Pacewall because it reads classic). `slate-gym` stays not upscaled. Zoom on the Grok shoes stays off or very low.

**Preflight:** run with `package.json`. Nothing in it applied to the renderer beyond L-07QF (no `loseContext()`) and L-5TKJ, both for later. §15 lessons read for this phase: L-8VEA and L-N7RB (the engine touches no DOM and draws in `requestAnimationFrame`, so it can move to a worker in P5), L-JWFC (no motion is judged here), L-07QF. **`search_lessons`:** no error or surprise came up in the sense of an error text in this phase, so I did not run it. Design surprises are in `docs/LESSONS.md`.

**Lessons recorded:** 26 so far: 16 design, 5 my-mistake, 5 tools. 8 of them are from this phase: 6 design, 1 my-mistake, 1 tools. See `docs/LESSONS.md`.

### Built

- `registry/floodlit/`: `layout.ts` (shared with the page), `camera.ts` (one pose, lens shift), `lighting.ts` (night and day as numbers), `engine.ts`, and `gl/*.glsl` built into `gl/shaders.ts` by `scripts/glsl.mjs`.
- Raw WebGL2, no 3D library. Linear light in a 16-bit float target. Sixteen jittered frames averaged into each still. Blue-noise dither in the last step, static.
- `scripts/stills/`: a plain bundle and a small server (no Next, no `next dev`), and `measure.py`. Run: `node scripts/stills/run.mjs --all --out .review/p1 --dpr 2 --frames 16`.

### Stills

24 PNGs at 2880×1800 in `.review/p1/`, git-ignored: rest, hover and all ten focus views, on both themes. `overview-*.jpg` beside them are small copies. Captions and prices on them are placeholders, not the demo's final names. Every name still has to be searched.

**Renderer, logged with every still:** installed Chrome, `ANGLE (Intel, Intel(R) Iris(R) Plus Graphics (0x00008A52) Direct3D11 vs_5_0 ps_5_0, D3D11)`.

### Measured from the stills' pixels

| Check | Result | Rule |
|---|---|---|
| Largest step between neighbouring pixels across the strip's glow | 4 levels | under 20 |
| Largest step along the glow | 3 levels | under 20 |
| Largest step in a long dim tail | 1 level | no banding |
| Wall at a far corner, median luma over the ten focus views, night | 17.2 to 26.9 | one wall |
| The same, day | 176.7 to 188.7 | one wall |

The first pass had this night range at about 18 to 44, which is the fault V5 describes. In focus the key light now nearly goes out and the strip is the only key. What difference remains is the strip's own colour reaching that corner and the wall's real blotches.

**Not measured or not done yet:** text contrast against the lit wall (P4); no shimmer on slab edges in motion (P2); 1280×630, 21:9 and 32:9 (P4); GPU time and memory (P5, when the machine is quiet); idle draws (P2). Nothing here is a performance number.

### Real shoes beside AI shoes, honestly

- **At rest they sit together.** At shelf size, on both themes, I do not think most people would pick out which are generated.
- **There is a difference you can learn to see.** The AI shoes are lit flat and evenly, with very clean colour. The real ones have a direction to their light: `white-trainer` has a darker patch across its side, and `red-high` has real highlights on its leather. Under the room's light the real ones look more like objects, and the AI ones a little like very good renders.
- **Up close they are never side by side,** because focus shows one shoe with its neighbours dimmed and cropped, which hides most of this. The Grok shoes read clean at focus size, a little painted when you look at 100%. `neon-racer` holds best and `cobalt-runner` is the weakest, because of the faint crazing on its upper.
- **Wall A works,** and the upscaled mix does not look wrong in any still. Both were accepted only by default, so he should look at them.

### Machine load during P1

Shared with the other sessions. Free memory 1000 to 2600 MB. All image and browser jobs ran one at a time, and each closed its own browser and server.

## P0: photographs and wall (2026-11-05) — approved

No room code existed at this stop.

**The rule changed during this phase.** It began as real photographs only, and at about 15:00 Ramin allowed AI-generated images that he supplies himself, because the search for real logo-free shoes had stopped at 7 and the VPN kept dropping. His words reached me through the supervising session: "ببین وی پی ان افتضاحه چندتا عکس باقیمانده برای همشون سریع پرامپت بنویس بده که بدوم به گروک تا بسازتشون". I generated nothing.

**Preflight:** called with the task sentence. Lessons used: L-9VVE (rim allowance, now both ways), L-7GKR (white on white cannot be keyed: the white trainer's sole is traced instead), L-5TKJ noted for later. `preflight` with `package.json` waits for P1, because no `package.json` exists yet.

**`search_lessons`:** run on three surprises: the wide blur, the tile seam, and Burst's 403. **None fits (total 0 each).** I ran these after the work on each, not at the moment of the surprise, which is what the brief asked for. From here on I run them at the moment.

**Lessons recorded:** 18 (10 design, 4 my-mistake, 4 tools). See `docs/LESSONS.md`.

**Network:** at 14:31 to 14:34 the VPN was off (`loc=IR`), and Commons and `polyhaven.com` still answered. At about 15:06 it came back (`loc=JP`). Downloads finished and "VPN no longer needed" went to the supervisor at about 15:10, before the instruction not to send it reached me. One more small file, the height map, was fetched right after, with the VPN still on.

### The 10 pairs, chosen from 18

Real photographs were re-cut from Pacewall's source files with Pacewall's matte as a starting point. AI images start from Pacewall's cut-outs. All checked at 100% on `#141316` and `#DEDAD1`.

| Shoe | What it is | Kind | Source | Exports 480 / 960 / largest KB | Detail ratio at focus size | Coloured |
|---|---|---|---|---|---|---|
| red-high | high-top | **real** | 4887×3757 | 28.6 / 65.1 / 234.6 | 0.41 | **yes** |
| court-panel | court | **real** | 6208×4480 | 17.4 / 59.5 / 224.6 | 0.42 | no |
| white-trainer | training | **real** | 5086×3752 | 19.4 / 59.3 / 277.6 | 0.34 | no |
| mesh-runner | road | **real** | 3840×2560, 0.5 MB | 21.3 / 58.5 / 206.3 | 0.20 | no |
| black-lace | everyday | **real** | 3840×2560, 0.5 MB | 20.6 / 67.7 / 199.6 | 0.22 | no |
| cobalt-runner | road | AI, Grok, prompt 1 | 1168×784 | 18.3 / 54.9 / 140.6 | 0.21 upscaled | **yes** |
| neon-racer | race | AI, Grok, prompt 2 | 1168×784 | 20.1 / 56.3 / 139.3 | 0.21 upscaled | **yes** |
| olive-trail | trail | AI, Grok, prompt 4 | 1168×784 | 19.6 / 56.5 / 144.2 | 0.16 upscaled | **yes** |
| lagoon-low | low basketball | AI, Grok, prompt 7 | 1168×784 | 21.7 / 63.1 / 152.5 | 0.17 upscaled | **yes** |
| slate-gym | gym | AI, ChatGPT, prompt 9 | 1536×1024 | 23.3 / 67.1 / 205.9 at 1571 px | 0.33 at 1571 px | heel only |

Detail ratio means fine detail against half-size detail, inside the shoe. On a shoe smaller than focus size it is not comparable, so read the slate-gym figure with its width in mind.

**The honest count against §4:** 10 pairs, as the brief asked, and 5 or 6 strongly coloured against 4 asked. But only **5 of the 10 are real**, and only those 5 meet the 3000 px rule. Three of those 5 are truly sharp at focus size. Variety: road, race, trail, court, high-top, low basketball, training, gym, everyday.

**Not chosen:** `coral-runner` and `blue-runner` (real, previews, fail the rule unless their originals arrive); `crimson-daily`, `teal-trail`, `violet-mid`, `pine-court`, `sand-knit`, `lilac-chunky` (AI). All eight are on both sheets, small, under "Not chosen". `pine-court` (08) reads a little classic, so it stayed out. `violet-mid`'s white side panel is a little too close to a known basketball look for my taste, which is why it was not picked over the others.

**Ramin's `wall.jpg` is AI-generated and not used,** because real walls passed.

**Checks the supervisor asked for:**
- `lagoon-low` (07): the teal marks on the back edge of the heel went with the cut-out. Nothing was cloned or painted.
- `cobalt-runner` (01, the new version), `neon-racer` (02), `olive-trail` (04): the grey smudges on the background went with the cut-out. `teal-trail` (05) too, in its reserve thumbnail.

### How soft the 1168 px images look at focus size

Measured on four Grok images, each about 1000 px wide as a cut-out, shown at about 2000 px:

- **Without upscaling:** plainly soft. Edges and stitches are blurred, and laces look out of focus. The material still reads as fabric. On a 1× screen at 1440 px wide the shoe is about 900 px across, so it is close to its true size and looks fine. On a 2× screen, or in focus at a larger size, it is the softest thing in the room.
- **With Real-ESRGAN alone:** edges crisp, but the blue mesh turned into cracked leather. Rejected.
- **With the mix used (input softened 0.8 px, 55% model, 45% plain scaling):** outline and stitches clearly better, and the material mostly stays fabric, with some faint crazing left on `cobalt-runner`'s heel. Detail ratio 0.16 to 0.21, the same range as the two soft real Burst photographs (0.20, 0.22). The sharp real ones are at 0.34 to 0.42.
- **In practice:** Grok shoes hold up at focus size, are visibly softer than the three sharp real ones, and must have zoom off or very low. `trueWidth` in `src/data/photos.ts` carries the real width for that.

`slate-gym` (ChatGPT, 1571 px) is not upscaled: the permission covered Grok images only. It holds well at its true size. If the ChatGPT images should be upscaled too, that needs saying.

**Budgets:** every 960 px export is at most 70 KB and every largest export at most 280 KB. The ten at 480 px total 210 KB.

### Wall candidates

| Candidate | Source | Licence read live | Albedo / normal / detail KB | Low-frequency variation (std) | Relief from |
|---|---|---|---|---|---|
| A, painted-plaster (recommended) | 4096 px scan | CC0, Poly Haven licence page and FAQ | 240 / 100 / 10 | 2.6% | measured height map |
| B, plastered-wall | 4096 px scan | CC0, same pages | 168 / 112 / 8 | 0.8% | luminance of an albedo map: weak |
| C, stained-coat | 3024 px single photograph | CC0, Commons page source, `{{self|cc-zero}}` | 115 / 129 / 11 | 4.8%, mostly the stain along its top | luminance |

Maps for all three are in `photos-work/wall/`, not in `public/`, until a choice is made.

### Machine load during P0

7.7 GB of RAM, shared with the Karvan QA and Pacewall sessions. Free memory ranged from 675 MB to 2642 MB. One image job at a time. No performance number in this phase counts as a product measure. Decode times in `photos-work/export.json` were taken under that load, with Pillow, and are only a rough guide.

### Not verified

- **Grok's and ChatGPT's terms for shipping their images in an MIT product.** Recorded as not verified in `PHOTOS.md`. It has to be settled before this product is listed.
- AVIF against WebP decode in installed Chrome: P5.
- That no shoe here is a recognisable model: I judged by eye and cannot prove it. `black-lace` is the one I would ask Ramin to look at closely.
- Whether `court-panel`'s side panel is a maker's signature device. I could not identify the maker from the name printed on its tongue.
- Pexels and Burst licence wording is Pacewall's reading, not mine.
- How real and AI shoes look side by side under the room's light: they are lit differently at source. P1 will show it.

### Files

- `docs/photos-sheet-night.png` and `docs/photos-sheet-day.png`, 2460×17511 px, about 23 and 24 MB. `docs/photos-sheet-night-half.png` and `-day-half.png`, 1110×7900 px, small enough to reach a phone. **None of these is committed, because of their size** (see `.gitignore`). They stay on disk.
- `public/shoes/`, `src/data/photos.ts` (10 shoes, each with `kind` and `trueWidth`), `scripts/photos/`, `PHOTOS.md`.
- `photos-source/` and `photos-work/` stay on this machine.
