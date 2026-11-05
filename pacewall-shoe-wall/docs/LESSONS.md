# Lessons: Pacewall

What I did not know before building this, written down as it happened, first attempts that failed included. Each entry names what was assumed, what happened, and what to do instead. `kind: design` marks design experience; the rest are tools or process.

## P0: photographs

### 1. A blocked photo site can be a passing network state, not a block (kind: tools)

- **Assumed:** Unsplash, Pexels and Pixabay were blocked from this laptop, as the brief recorded the same morning, so the VPN stop would be the first thing to do.
- **Happened:** the first `curl` round gave status 000 in about 2 s for all of them. Minutes later the same hosts answered 307, 200 and 403. The Cloudflare trace showed the traffic leaving through Spain.
- **Do:** read the error and repeat the test once before stopping for a VPN. Status 000 with a 2 s time and status 403 mean very different things: the first is the connection, the second is a bot wall that a real browser usually passes.

### 2. `curl` sees a bot wall where a browser sees the site (kind: tools)

- **Assumed:** a 401 or 403 from `curl` meant the site was closed to me.
- **Happened:** Unsplash answered `curl` with a "Checking your browser" page (HTTP 401). The browser pane passed it alone in about 6 s with no input. Pexels and Pixabay behaved the same way, and Pixabay's check also cleared on a later load with no input.
- **Do:** search in a real browser and leave the check to run by itself; do not script around it. The image CDNs (`images.unsplash.com`, `images.pexels.com`, `cdn.pixabay.com`) answer plain `curl` for thumbnails, so contact sheets can be built outside the browser.

### 3. A hidden browser pane does not load lazy images (kind: tools)

- **Assumed:** scrolling with script loads every result on Pixabay's page.
- **Happened:** with the pane hidden and narrow, only 16 to 19 of 96 cards had a real `src`; the rest stayed on `blank.gif`. The narrow pane also made the page 83,000 px tall.
- **First fix:** show the pane, set the viewport to 1800×1200 so the grid has many columns, then sweep 600 to 700 px every 170 to 200 ms. That loaded 94 of 94, but it stops working as soon as the window is hidden.
- **Do:** read `document.documentElement.outerHTML` instead. Pixabay's small inline scripts already hold the image address of all 100 cards, with no scrolling and one page load per search.

### 4. Pixabay rate-limits a search sweep (kind: tools)

- **Happened:** about 25 search pages in roughly ten minutes ended in HTTP 503 and one script timed out at 45 s. It had recovered by itself about eleven minutes later (13:16 to 13:27).
- **Do:** one search at a time, with other work in between. Do not retry a 503 in a loop.

### 5. Unsplash's "Load more" gives nothing here (kind: tools)

- **Happened:** clicking it left the page at 20 results, visible pane or not. Each query is 20 results at most.
- **Do:** many narrow queries (colour plus type), and add `?license=free` so paid Unsplash+ images never enter the list. One search without it returned 9 paid images out of 9; with it, no paid image appeared.

### 6. Most searchable sports shoes carry a mark you only see large (kind: design)

- **Assumed:** a filter on the caption words would remove branded shoes.
- **Happened:** captions rarely name the brand. At 250 px thumbnails looked clean and at 1400 px showed a printed BROXX on the quarter, a G on a heel tab and a small metal plate on the side of a shoe.
- **Do:** judge marks only at 1400 px or more, and expect to reject far more than you keep.

### 7. The inner side of a shoe is where the unmarked photograph is (kind: design)

- **Happened:** Pixabay's `edwintop` shot the same trainer on both sides. The outer side (`shoe-1215384`, `shoe-1215388`) has a printed device. The inner side (`shoe-1215385`, `shoe-1215389`) has none. Those two inner sides are among the very few pure-profile, unmarked photographs found.
- **Do:** when one side of a shoe is rejected for a mark, open the neighbouring IDs of the same upload. They are often the other side.

### 8. Look for a studio series, not for single photographs (kind: design)

- **Happened:** hundreds of images gave few clean profiles, then one Burst search gave a run named by foot ("all-black-sneaker-right-foot", "navy-blue-skate-shoe-left"): one studio, one light, plain wall, side view, no marks. Burst was not on the brief's list of sites that work; I found it by trying its current address after the old one redirected.
- **Do:** when one good product shot appears, search its file name's words, its photographer and its neighbouring IDs. Shop-made series are the ones without a maker's device.

### 9. The matting model was the wrong tool on this connection (kind: tools)

- **Assumed:** rembg with BiRefNet, as planned.
- **Happened:** the model is 973 MB and this laptop measured about 38 KB/s, so seven hours. It also works at 1024 px.
- **Do:** check the download size and the real speed first. With a plain backdrop, a graph cut for the shape plus closed-form matting for the edge (PyMatting, which rembg installs anyway) works at full resolution with no model. At up to 3200 px wide it took under a minute per shoe on this CPU.

### 10. A polynomial background fit is ruined by one wrong seed (kind: my-mistake)

- **First attempt:** I passed the stone slab under the white trainer as "known background", so the fit bent toward its colour. The black backdrop then read as far from the background and stayed on the shoe.
- **Do:** for a light shoe on a dark backdrop, key on brightness alone, and keep seeds that mark a different surface out of the colour fit.

### 11. Filling holes painted the backdrop into a pull loop (kind: my-mistake)

- **First attempt:** `binary_fill_holes` on the shape, to protect dark grooves in the sole. The heel's pull loop and a lace loop became solid black, which shows on every wall.
- **Do:** close only holes below a size. At 1500 px wide, under 900 px closes grooves and leaves loops open.

### 12. A shadow under the sole breaks levelling, not only the edge (kind: my-mistake)

- **Happened:** the mesh runner levelled by 10.6° because the lowest points it found were in the floor shadow. With the shadow gone it needed 3.6°.
- **Do:** after any change to the mask, read the printed levelling angle. A large angle on a shoe photographed on a flat floor means the mask is wrong. For a pale sole on a dark floor, anything dark below the upper is shadow.

### 13. Cached masks hid a retouch mistake (kind: my-mistake)

- **Happened:** my first clone offset left the tongue and pulled orange backdrop into it. The mask was cached from that image, so after I fixed the offset a salmon patch stayed inside the shoe's outline.
- **Do:** delete a shoe's cached mask whenever its retouch changes.

### 14. A feathered clone leaves the ghost of the mark (kind: design)

- **First attempt:** copying clean leather over a printed word and device with a feathered edge. The word was gone, but its shape remained as a pale patch, because the light on the panel differs by a few levels from place to place. He would see this.
- **Do:** Poisson blending (`cv2.seamlessClone`, normal mode). It keeps the sampled grain and takes brightness from the hole's edge. Keep the polygon off the backdrop: a boundary on orange tints the patch.

### 15. A coloured backdrop turns a white shoe pink (kind: design)

- **Happened:** the court shoe on orange came out salmon, with orange reflections in its black gloss. Removing the backdrop did not remove the bounced light.
- **Do:** for a shoe that is itself black and white, keep about 10% of its colour, then raise exposure about 12%, because a desaturated white looks grey on a pale wall. Never do this to a coloured shoe.

### 16. A white sole on pure white needs two thresholds (kind: design)

- **Happened:** the Pixabay photos were already cut out onto pure white. A low threshold kept the sole but gave the upper a speckled fringe from JPEG ringing. A high one gave a clean upper and ate the sole's blown-out lugs. A graph cut gave the white lugs to the background.
- **Do:** skip the graph cut, use a higher line above the sole and a lower one below it, and mark blown-out lugs by hand. This agrees with L-7GKR: white on white cannot be keyed.

### 17. Small tool facts (kind: tools)

- PyMatting's `estimate_alpha_cf` builds `is_known` itself; passing it in `laplacian_kwargs` raises "got multiple values for keyword argument". `search_lessons` had no entry for this.
- `curl` on this laptop can fail with `CRYPT_E_REVOCATION_OFFLINE`; `--ssl-no-revoke` gets past it. `search_lessons` had no entry for this either.
- Pixabay's download button in the browser pane stayed on "Downloading..." and no file arrived in the folders I checked. The pane was hidden at the time; I do not know whether that or a sign-in rule is the cause. Its CDN serves 640 and 1280 to `curl` and answers 403 for 1920, and its download address answers 403 for the original.
- A Burst original comes from the CDN by name with `?exif=0&iptc=0`, 3840×2560.
- The connection to these photo sites comes and goes: status 000 after about 2.5 s at 12:20 and again at 14:25, working in between.

## P1: the still wall

### 18. A low-resolution placeholder sits on top if its CSS never finds the picture (kind: my-mistake)

- **First attempt:** `.pw-img[data-ready] + .pw-lq`. The image lives inside `<picture>`, so the placeholder is not its sibling. Every shoe stayed a blur over its sharp self.
- **Do:** put the placeholder first in the DOM, so it is behind, and hide it with `.pw-lift:has(.pw-img[data-ready]) .pw-lq`.

### 19. More downlight made the black shoe worse (kind: design)

- **Assumed:** a brighter pool behind a black shoe separates it from a dark wall.
- **Happened:** measured on a real screenshot, the shoe's edge pixels were brighter than the wall behind them, because leather has highlights: outside 0.0144, inside 0.0325, contrast 1.28:1. Light behind it brings the two closer until they match. To win by light alone the backdrop needs about 0.08 luminance, a glowing dome.
- **Do:** measure which side is brighter first. Here: a fainter downlight and a static `brightness(1.32)` on shoes with lightness under 0.2, in the dark theme only. Result 1.75:1, and it looks better lit rather than lit from behind. `scripts/qa/separation.py` does the measure.

### 20. Git Bash rewrites `/` in a script argument (kind: tools)

- **Happened:** passing `/` as a page path gave `http://localhost:6701C:/Program Files/Git/`. This is L-PJSV.
- **Do:** `export MSYS_NO_PATHCONV=1` before scripts that take a URL path.

### 21. A decorative layer can still widen the page (kind: my-mistake)

- **Happened:** 5 px of sideways scroll at 753 px wide, on the light theme where the layer is fully transparent. The downlight stuck out past the page padding.
- **Do:** check `scrollWidth` at every size, and limit overhang to half the column gap, which stays inside the padding.

### 22. Free slots can be pure CSS (kind: design)

- **Problem:** the number of empty shelves at the end of the wall depends on the column count, which depends on the container's width, which the server cannot know.
- **Do:** render the most ghost slots any column count needs, with `data-c="2 3 4"` listing the counts each one belongs to, and let the same container queries that set `--pw-cols` show them. No script, no layout shift. Checked in 108 layouts: 9 sizes × 4 counts × 3 densities.

## P2: the engine

### 23. React re-rendered every slot on every shuffle because of one prop (kind: my-mistake)

- **Happened:** `index` in the list changed for every shoe, so `memo` did nothing and the click frame carried 18 re-renders.
- **Do:** give a memoised item a fact that does not change with the order. Here, the shoe's place in the first layout, which is all the image priority needs.

### 24. A shoe going straight up looks like a shoe below its shelf (kind: tools)

- **Happened:** my first check walked back from the end while x was near 0 and reported 909 px below the shelf. Those shoes were moving straight up one column, starting from a lower row.
- **Do:** the landing is what comes after the shoe was last above its shelf line. Measure only that stretch.

### 25. A column reorder that keeps the same node needs no special case (kind: design)

- **Learned:** the shelf lives in the same list item as the shoe, and shelves look identical, so moving the item in the DOM changes nothing on screen except the shoe and its ticket. The ticket's old text is handled by a copy fading where it stood.

## P0, second round: the rule change

### 26. What the search cost, and what changing the rule bought (kind: design)

- **The search:** from about noon to 14:30, through a VPN that kept dropping within minutes. 888 images seen by eye, 7 usable, about one in 130. Two of the seven at 1280 px only, and three things left unread when the connection fell (Burst's tag pages, most of Kaboompics, Openverse).
- **The rule change:** Ramin lifted "real only" for the shoes still missing, at about 14:55, and wrote his own images from 11 prompts. All 11 were there by 15:24, one of them a remake. That is half an hour for what two and a half hours had not found.
- **What it bought:** colours and kinds the search never reached. Neon, cobalt, purple; two trail shoes; three basketball and tennis shoes. The category filter and the colour sort have real work to do for the first time.
- **What it cost:** 1168 and 1536 px sources, so no 2000 px export and little zoom. A sentence in every document had to change: nothing may say all of them are real. The tools' terms for an MIT product are unverified. Reference fault R2 is now only partly closed.
- **Afterwards:** Ramin looked at the sheet and removed one (08): no mark, but it read classic and sat close to a known tennis shoe. A remake or a removal costs almost nothing, which is a real gain over hunting for photographs. The wall is 17.
- **Do:** the moment a rule's real cost is measured (about 1,400 more images for 11 more shoes), put that number in front of the person who owns the rule. I had reported it, and that report is what let him decide.

### 27. A graph cut gives a white midsole to a light grey backdrop (kind: my-mistake)

- **First attempt:** the same graph cut as the photographs. On cobalt-runner the whole white midsole went with the background. Distance from the backdrop was only about 10 levels of lightness, and the colour model saw two near-neutral areas.
- **Do:** for a plain studio backdrop, skip the graph cut and ask a signed question. Lighter than the backdrop, much darker than it, or more colourful than it means shoe. A soft shadow only darkens and has no colour of its own, so it stays out by itself. That is the new `plain` setting in the pipeline.

### 28. The shaded part of a white sole has exactly the backdrop's brightness (kind: design)

- **Happened:** even the signed rule left neon-racer, violet-mid and lagoon-low with holes through their white soles, because somewhere a white surface turning away from the light passes through the backdrop's grey. No threshold fixes that: both sides of it are the same number.
- **Do:** a hand seed inside the sole. Five of the eleven shoes needed one. Better still, ask the image tool for a backdrop that no shoe colour crosses: the three ChatGPT images on a darker grey needed no seed for the sole, and the Grok ones on light grey with white or grey soles did.

### 29. "Keep small holes open" punches holes through mesh (kind: my-mistake)

- **First attempt:** `fill_below: 60` on every shoe, to keep lace gaps and pull loops open. On slate-gym and lilac-chunky the mesh cells have the backdrop's grey, and the wall showed through the shoe in patches.
- **Do:** close every hole by default, and mark a real hole with a seed inside it. A hole holding a `bg` seed stays open, whatever its size. The first version only removed the seed's own pixels and left a ring of backdrop around it.

### 30. Search every new name, even the ones that sound like nothing (kind: tools)

- **Happened:** "Skarn" sounded like a plain geology word for a trail shoe. It is a model name of a well-known maker from 1997. "Fenlo" sits close to a budget trail label. Both went; Tolvern, Telso and Ostrin found nothing near them.
- **Do:** search `<name> <kind of shoe> footwear` before writing the name anywhere.

## P3: the detail view

### 31. Reading and animating in turn made a 178 ms click (kind: my-mistake)

- **First attempt:** one loop over the wall's parts: read a position, start its animation, read the next. Each read after an `animate()` made the browser recalculate styles.
- **Found by:** a Chrome trace (`scripts/qa/trace-open.mjs`). The click's handler took 178 ms, with long layout and style phases inside it.
- **Do:** read every position first, write everything after. With the two changes below, the handler came down to 75 ms under the same trace.

### 32. Locking the page's scroll with overflow lays out the whole page (kind: design)

- **First attempt:** `overflow: hidden` on `<html>` plus `scrollbar-gutter: stable`, in the click's own frame. Nothing shifted, and the frame paid for a full layout.
- **Do:** stop the scroll's events (`wheel`, `touchmove`, the scroll keys) outside the areas that scroll, with `overscroll-behavior: contain` on those. The scrollbar stays where it is, so nothing can shift, and no layout happens at all.

### 33. `inert` restyles everything under it (kind: design)

- **Happened:** setting `inert` on the wall at the moment of the click added a style pass over all of it.
- **Do:** set it after the landing. Until then the dialog's focus trap holds the keyboard and its backdrop holds the pointer.

### 34. What cannot be seen yet need not be in the first frame (kind: design)

- **Learned:** the panel is invisible for its first 260 ms, and its layout was half of what was left of the click. Mounting it one frame later moves that work off the click, and by then the flight is on the compositor and does not wait for the page.

### 35. A probe that reads positions per frame measures itself (kind: tools)

- **Happened:** `journey.mjs` reads every slot's computed style in each frame, which is right for proving where things are and wrong for frame times. It reported worst frames of 333 ms where a sampler that only reads timestamps saw 83 ms. Headless Chrome also composites in software: the GPU thread alone showed a 338 ms task.
- **Do:** two tools. One proves positions, and does not report timing. `budgets.mjs` reads only frame times, in a real window with real GPU compositing, parked off the screen so it takes nobody's desk.

### 36. "Page crashed" was the laptop, not the page (kind: tools)

- **Happened:** a long run through 2000 px pictures ended in `page.waitForTimeout: Page crashed`. `search_lessons` had nothing on it. Free memory was 1 GB of 7.7, with two other builds running.
- **Do:** test the leak before believing it. Twelve round trips in `leak.mjs` showed the heap steady at 5.2 MB and the node count steady at 628. Then give each case its own page load.

### 37. A zoom limit has to know the screen (kind: design)

- **First attempt:** a floor of 1.3× whatever the source. On a 960 px shoe that went past its own pixels.
- **Do:** one image pixel per screen dot on a plain screen, and 1.5 per CSS pixel on a dense one, which is still crisp, with no floor. Below 1.15× the zoom is not offered and the cursor does not promise it. Views get the same rule, so a shoe from a small source has none rather than a soft crop.

### 38. A one-line `for` swallowed an `else` (kind: my-mistake)

- **Happened:** `if (reduced) for (...) if (...) x(); else y();` binds the `else` to the inner `if`. The type checker and the linter both passed it, and I saw it in the output of a grep.
- **Do:** braces on any statement with more than one level.

## P4: size and bag

### 39. A reserved line grew by 2 px, and layout shift said 0 (kind: my-mistake)

- **Happened:** the line under the button had a `min-height` of 26 px. An inline button with its own padding made it 28 px when "View bag" appeared, and moved the link below it. The browser's layout-shift score still read 0, because 2 px of a small element rounds away.
- **Do:** compare the positions themselves before and after each state. Give the inline button no padding, and set the line's height from its own line height.

### 40. The button's state followed the shopper to the next shoe (kind: my-mistake)

- **Happened:** "In your bag" stayed on after moving to the next shoe, because size and button survive the move.
- **Do:** key the button by the shoe. The chosen size is remembered one level up, where it belongs.

## P5: everything else

### 41. A hand-written link name fails when it differs from the words on screen (kind: my-mistake)

- **Happened:** `aria-label="Name, $139, was $169"` over a ticket reading "$169 $139". axe: `label-content-name-mismatch`, serious, on the sale shoes. In Persian it failed on all 17.
- **Do:** let the content be the name. Show the ticket to assistive tech, with hidden words for "New" and "was". This also keeps the name right in any language.

### 42. A picture that fails before hydration never reaches `onError` (kind: my-mistake)

- **Happened:** blocking one image left a broken icon and its alt text on the wall. The check for a picture that loaded before hydration existed, and the check for one that failed did not. L-KBV5 warned of the look, not this timing.
- **Do:** in the same layout effect, `complete` with `naturalWidth` 0 means it failed. Hide its contact shadow too, or a shadow sits on the shelf with nothing above it.

## P6: finish

### 43. I wrote that a sandboxed frame refuses `pushState`, and I had not seen it (kind: my-mistake)

- **Assumed:** a frame with only `allow-scripts` has a null origin, so rewriting the address with a different query would throw, and I guarded every address write and wrote that down as fact.
- **What a check showed, when I went to quote the error for an article:** it does not throw. Chrome 156, a frame with `sandbox="allow-scripts"`, `self.origin` reads `"null"`, both from a `src` and from `srcdoc`: `history.pushState(null, "", url)` and `replaceState` with a new query both succeed. What does throw there is `localStorage`: `SecurityError: Failed to read the 'localStorage' property from 'Window': The document is sandboxed and lacks the 'allow-same-origin' flag.` The density choice is already inside try/catch.
- **Do:** read the error before you record it as a lesson. The guard is harmless and stays, but the comment above it in `ShoeWall.tsx` says more than is true, and my frames test had only ever run with the guard in place, so it could not have shown this.

### 44. A theme switch's first effect fought the page that frames it (kind: my-mistake)

- **Happened:** the demo's switch started on "system" and set the theme on mount. In a frame asked for dark, on a laptop set to light, it took the dark away. `guest` and `small-shop` have no switch, and only they came out right, which is how it showed.
- **Do:** start with no choice at all. Inside a frame, leave the theme to the frame until someone presses the switch.

### 45. Closing a server's window left the server running, and the new one quietly failed (kind: tools)

- **Happened:** after the last rebuild every page answered 200, and a stylesheet answered 500. The page named a CSS file that no longer existed. I had closed the `cmd` window, but its `node` child lived on with the old build in memory, and the new server died on the taken port in a window nobody was reading. `Get-NetTCPConnection` also reported the port free while it was in use. `search_lessons` had no entry for this.
- **Do:** after any restart, ask each stylesheet the page names for a 200, not only the page. Stop the process by its command line, not by its window.

### 46. `complete` with `naturalWidth` 0 is not a failure: a hidden pane has no size (kind: my-mistake)

- **Happened:** the supervising session opened the wall in the app's built-in browser, pane hidden, cold cache, and saw empty shelves: eight pictures with `data-ready="now"` and `data-error` together, 200 on every request, `naturalWidth` 337, `visibility: hidden`. A reload showed them all. Six loads in installed Chrome flagged nothing, and neither did my own cold-load check, so my proofs had said all was well. `search_lessons` had no entry; L-KBV5 teaches `onError` plus `data-error`, and says nothing about clearing it.
- **Why:** a hidden pane has a viewport of 0×0. `sizes` then works out to nothing, so a picture fetched with a 200 reads `complete: true`, `naturalWidth: 0`, and `decode()` resolves. My fix in lesson 42 took that for a failure. When the pane is shown the picture reads 337 wide, and no load event comes. `onLoad` also returned early on `data-ready`, so nothing ever cleared the flag.
- **My first fix was wrong too:** it asked `naturalWidth` again on a timer. In the same pane, nine seconds later, all eight were still flagged with 0, and the timer would have run out before anyone showed the pane. I found that by looking in the browser where it happened, after my own proof had already passed 11 of 11. That proof forced the state with patched getters and could not know the cause.
- **Do:** ask `decode()`, which resolves for a real picture and rejects for a broken one, and ask again when the window changes size or the page is shown. Treat hiding as provisional. A failed picture stays hidden, because `decode()` keeps rejecting.
- **Do, for the proof:** a rare bug cannot be proved gone by loading the page many times, and a forced state only proves what you already understood. Go to the browser where it was seen, and read the numbers there first. `image-flag.mjs` now does both: a real window of almost no size, and a forced passing state.

### 47. Count everything on the stage when something fades (kind: my-mistake)

- **Happened:** the session filming the reel, reading a frame-by-frame capture, saw the view's thumbnails, arrows and back link at full strength over the wall, about 40 ms after the click and for the last 200 ms of a close. The thumbnails covered a shoe and the back link overlapped the eyebrow. I faded the backdrop, the line and the panel's items, and nothing faded these three.
- **Why I missed it:** my per-frame proof measured the shoe's size against the wall's strength, which is what the brief named. It never asked what else was on screen, and I looked at stills from before and after the journey, not during it.
- **Do:** at the start of a journey, list every element of the view and say when each arrives. Measure what sits over the wall per frame (`journey.mjs` now reports `controlsOverWall`), and look at frames from the middle of a move, not only its ends.
