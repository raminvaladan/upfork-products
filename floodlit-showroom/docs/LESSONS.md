# Lessons: Floodlit

What I did not know before building this, written down as it happened, first attempts that failed included. Each entry names what was assumed, what happened, and what to do instead. `kind: design` marks design experience; the rest are tools or process. Pacewall's P0 lessons (`pacewall-shoe-wall/docs/LESSONS.md`) were read first and are not repeated here.

## P0: photographs

The brief began as real photographs only. During this phase Ramin allowed AI-generated images that he supplies himself, so the entries below speak of photographs up to number 16 and of both from there on.

### 1. "The VPN is on" goes stale: one line tells the truth (kind: tools)

- **Assumed:** the brief said the VPN was on, so the photo sites would answer.
- **Happened:** at 14:31 and 14:34, three rounds of `curl` gave status 000 in about 2.2 s for Pexels, Unsplash, Pixabay and Shopify, and the browser pane refused them too. Four VPN clients' processes were running, so the process list looked fine. The Cloudflare trace said `loc=IR`, and the system proxy setting was off with nothing listening on its port.
- **Do:** before any download, read `loc=` from `https://www.cloudflare.com/cdn-cgi/trace`. A running VPN process proves nothing. `loc` is the only one-second answer to whether the tunnel is carrying this machine's traffic.

### 2. Stock licences did not fit, and a CC0 scan library did (kind: design)

- **Assumed:** the wall would come from the same stock sites as the shoes.
- **Happened:** this product ships its wall in an MIT package. Pexels forbids redistributing on other stock platforms and Burst forbids compiling photos into a like service, which is awkward for a texture that sits in a public install. Commons search turned up Poly Haven's plaster scans under CC0, and Poly Haven's live licence page says they may be redistributed "or even in a product you sell". Its FAQ says its textures come from photogrammetry and photometric stereo, and "We do not make textures procedurally, or using generative AI."
- **Do:** for a surface that ships with the product, look for CC0 first. Commons indexes Poly Haven by name (`Poly Haven plaster diff`), and `api.polyhaven.com` answers without a VPN, though `dl.polyhaven.org` did not.
- **Note:** a scan is not one snapshot. It is built from many real photographs, and the lighting has been taken out. Ramin should know that when he judges "a real photograph", so `PHOTOS.md` says so and a single-shot candidate sits beside it.

### 3. An albedo map has no relief to derive (kind: design)

- **Assumed:** derive the normal map from the wall photograph, as the plan says.
- **Happened:** Poly Haven's FAQ says its diffuse maps are albedo, with the shading removed on purpose. Bumps read from such a picture would be stains, not relief, and the torch would rake across stains as if they were pits.
- **Do:** where the source has a measured height map, derive the normal from that. It is only a few MB. Use the luminance route only for a real single-shot photograph, where shading is still in the picture, and record in the output which route was used.

### 4. A 16K PNG's "small" preview is not small (kind: tools)

- **Assumed:** a 900 px preview from Commons would be about 200 KB.
- **Happened:** previews of PNG originals stay PNG, and each came to 4 to 5 MB. A 3840 px one would be near 80 MB. JPEG originals gave 150 to 300 KB at the same width. At about 120 KB/s each preview took a minute.
- **Do:** for look-only previews prefer files whose original is JPEG, or go to the source's own JPEG. Poly Haven's 4K JPEG is 12 MB, smaller than a Commons 3840 px PNG preview would be.

### 5. Measure a cut-out at focus size: the shelf-size sheet hid a lost outsole (kind: design)

- **Assumed:** a cut-out that passed Pacewall's 200% sheet needed only a closer look at its edge.
- **Happened:** at 100% of 2000 px the white trainer's forefoot edge was chipped, a sliver of the box stuck out at the toe, and the heel's bottom layer was simply gone. Looking at the source at full size showed why: the outsole is a separate layer under a seam, and the hand-drawn polygon had run along the seam. At 300 px wide it looks like a shoe. At 2000 px it looks torn.
- **Do:** look at the source beside the cut at 100% along the whole sole, not only at the fringe numbers. A cut can be perfectly clean and still be the wrong shape.

### 6. Fringe numbers can pass a shoe the eye rejects, and the reverse (kind: design)

- **First attempt:** a measure comparing the outline with the material just inside, as the percentage of outline pixels more than 36 levels off. It flagged what I expected on the Pixabay previews (dark 41 to 51%).
- **Happened:** it gave black-lace low numbers (under 3%), yet its sole edge visibly wobbled against the day wall. Black-on-black has no difference to measure, and the wobble is shape, not colour.
- **Do:** use the numbers to find fringes, and judge shape only by eye at 100%. On the day wall a black sole's outline is at its most exposed, so that is where to look.

### 7. Trace the sole, do not key it (kind: design)

- **First attempt:** the matte from Pacewall, made with a graph cut at 1500 px wide and upscaled.
- **Happened:** at 2000 px the sole's line wandered by several pixels, in steps as long as the hand polygon's segments.
- **Do:** give each column one edge height and find it by a shortest path over the vertical brightness step, at source size. Then compute the anti-aliasing from the sub-pixel height instead of inheriting it. A sole's outline is single-valued and smooth, which is what makes this work. It moved the outline on average by 2.7 to 5.3 source px and removed the chips.

### 8. A guide for what the first cut never saw (kind: my-mistake)

- **First attempt:** starting the trace from the old edge, searching 56 px down. It found the seam, not the sole, because the seam is the strongest step, and the lost bottom layer stayed lost.
- **Second attempt:** a guide I read by hand from a labelled grid over the source, starting at x=100. That start was above the toe's real outline, and it painted black backdrop and a blue block into the shoe.
- **Do:** read coordinates from a labelled grid at source scale, and start a guide where the outline is already below the toe's curve. Where the floor is as bright as the sole (the lit box under the heel), let the guide decide alone with `trust`, and round it, because no brightness step can be trusted there.

### 9. A dark backdrop leaves a dark fringe that only the day wall shows (kind: design)

- **Happened:** Pacewall's `clean_edge` caps rim pixels brighter than the shoe, because a pale halo was its fear. Red-high's fuzzy laces were shot on near black, and their dark rim shows on a pale wall. A catalogue's dark wall never shows it. Floodlit's day theme does.
- **Do:** clamp the rim both ways (`rim_allow` and `rim_floor`), and take the rim's chroma from inside as well, not only its lightness. This also removed the brown fringe on the mesh runner's heel, which had come from the wooden floor.
- **Second part:** clamping was not enough on the laces. The matte had counted the dark gaps between the fibres as solid shoe, so they lay deeper than any rim. Near the outline and inside a box around the laces, anything darker than the backdrop now reads as backdrop (`edge_key`).

### 10. A long side proves nothing: count the bytes too (kind: design)

- **Assumed:** a 3840 px source clears the 3000 px rule.
- **Happened:** both Burst photographs are 3840×2560 but only about 530 KB, near 0.4 bits per pixel, because the CDN re-encodes them. At 100% their detail ratio (fine detail against half-size detail, inside the shoe) is 0.20 and 0.22. The Pexels sources, at 1.4 to 1.8 MB, score 0.34 to 0.42. They hold up at focus size and would turn visibly soft at the 1.8× zoom. I asked the CDN for a better copy and got 403 from `curl`. The page's "High resolution" appears to be this same address.
- **Do:** look at file size per pixel when choosing a source, and write the zoom limit per shoe from a measure rather than one zoom for all.

### 11. Removing a printed mark: the last letters hide at the panel's edge (kind: design)

- **Happened:** the Pacewall clone looked clean at 200% of shelf size. At focus size the first letters of the word were still there, right on the tongue's edge, along with two smudges and a visible patch outline, because the polygons stayed well clear of the backdrop. The first sample also carried a stitch across.
- **First fix:** polygons up to 8 px from the edge. That removed the device, and it showed that a strip of letters still lay outside them.
- **Do:** clone the mark nearest the clean leather first, so later clones can sample from it, and keep every sample off stitch lines. Then a small last polygon right against the edge, where the rim cleaning takes care of any orange it picks up. Check at source size with the shoe's real colour treatment applied. A cached mask does not need redoing for this, because the outline does not move.

### 12. A very wide Gaussian on a full-size picture stopped the job (kind: my-mistake)

- **Happened:** the wall job ran past 6 minutes on each of two tries, on a laptop shared with two other builds. I first blamed the WebP encoder and lowered its settings, which did not help. The cause was `cv2.GaussianBlur` with sigma 819 on a 4096 px picture, whose kernel is thousands of pixels long. `search_lessons` had no entry for it.
- **Do:** blur a small copy and scale it back. At that width nothing fine survives anyway. The job went from over 6 minutes to 21 seconds.

### 13. Two relief mistakes that a number caught (kind: my-mistake)

- **First attempt:** normal strength as a guess scaled by the image width. The 99th percentile tilt came out at 0.997, meaning almost every pixel faced sideways, and the file was 3.1 MB because it was all noise.
- **Do:** set the strength from the data: the steepest 1% of the surface leans by 0.35. That gave a tilt of 0.056 and 100 KB.
- **Second:** the tile's seam measure read exactly 0.0, which is too good to be true. `cv2.Sobel`'s default border reflects, which zeroes the slope in the outermost row, so both edges were flat and identical, and that would be a visible grid of flat lines in the shader. Wrap the border before differentiating. A real seam measure then read 0.90 to 1.16 times an ordinary neighbouring pair, which is what a seamless tile should read.

### 14. AVIF was not the cost the plan feared, on this measure (kind: tools)

- **Happened:** at 960 px AVIF was 26 to 36% smaller than WebP, and with Pillow it decoded at about the same speed, from 0.7× to 1.5×. So the rule "keep only WebP if AVIF costs more than twice as much" does not rule AVIF out.
- **Not settled:** Pillow is not Chrome, and the machine was under load. The room ships WebP for now, and the real measure belongs in P5, in installed Chrome.

### 15. `ledColor` by histogram gives two reds (kind: design)

- **Happened:** the coral shoe's peak hue is 5°, the same bin as the red high-top, so both strips came out `#FF3624`. A coral upper with a navy heel reads to the eye as coral, not red.
- **Do:** if the coral shoe enters the room, set its colour by hand. The automatic value is a default, not a decision.

### 16. A contact range from the lowest pixels leaves only the heel (kind: my-mistake)

- **Happened:** red-high's `contact` came out as 0.71 to 0.89. The shoe is levelled on its two lowest studs, and any stud slightly higher falls outside a 1% band of the height, so the contact shadow would sit under the heel alone.
- **Do:** count anything within 1.2% of the shoe's width above the lowest point. It now reads 0.33 to 0.92.

### 17. Upscaling a generated shoe: the model reads JPEG noise as cracked leather (kind: design)

- **Assumed:** Real-ESRGAN, set as the Maple build set it (`realesr-general-x4v3` half blended with its light version), would sharpen a 976 px shoe to focus size.
- **Happened:** edges and stitches came out crisp, and the blue mesh upper turned into cracked leather. Full strength was no better. Softening the input by 0.8 px removed most of the cracks, but also the fabric, leaving a smooth plastic with a few veins.
- **Do:** soften the input by 0.8 px, run the strong model, and mix 55% of the result with 45% plain bicubic. The stitches and the outline keep the model's edge, and the material stays what it was. Compare on a small crop first: five settings took one minute against about 70 s for one whole shoe on this CPU.
- **Note:** even then a 976 px picture holds no more real detail than it had. The zoom limit must read the true width (`trueWidth` in `src/data/photos.ts`), not the upscaled one.

### 18. A message can describe a state that has passed (kind: tools)

- **Happened:** a message saying "the VPN is back, get the wall now", with a measure from 14:42, reached me at 16:24, more than an hour after those downloads were done. Two later messages then replaced the rule on AI images and arrived together while I was working.
- **Do:** read the time inside a relayed message and compare it with the files before acting on it. Read every queued message before starting on the first. The newest one may undo it.

## P1: the room, still

### 19. Headless Chrome can use the real GPU, and a plain bundle keeps the laptop free (kind: tools)

- **Assumed:** headless meant the software renderer, so stills would be slow and would not prove anything about this laptop.
- **Happened:** installed Chrome through `playwright-core` with `channel: "chrome"` and `--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist` reported `Intel Iris Plus ... Direct3D11`. One still at 1× takes 3 to 5 s, and at 2× with 16 jittered frames about 25 s.
- **Do:** for stills and shader work, bundle with esbuild and serve from a tiny Node server. A rebuild takes about a second, there is no `next dev` eating memory, and the script closes its own browser and server. Log the renderer string with every run, so a software fallback can never pass unnoticed.

### 20. One camera moves the captions too (kind: design)

- **First attempt:** captions placed at the slab's world x and y. At the row's ends they sat up to 25 px inside the slab, because the slab's front edge stands 48 px off the wall and perspective pushes it outwards.
- **Do:** place anything that must line up with geometry by projecting that geometry through the same camera. A page that keeps its own coordinates will disagree with the room at every edge.

### 21. Where the eye sits decides whether the shelves agree (kind: design)

- **First attempt:** the camera centred on the page. The top row sat only 50 px above the eye, so its slabs looked nearly edge-on while the bottom row showed its whole top face. They looked like two different shelves, which is the very fault this product must close.
- **Do:** put the eye level with the middle of the shelves, and use a lens shift to keep the page where it belongs. Now the top row is seen from below and the bottom row from above by the same amount.

### 22. Moving the shoe off centre must not turn it (kind: design)

- **Assumed:** to leave room for the panel, move the camera sideways.
- **Worked out before drawing:** that would view the shoe from about 9° off, past the ±6° limit, and a flat photograph would show it.
- **Do:** a lens shift. The camera stays directly in front of the shoe and the picture slides over. The wall and slab still shift behind it in a walk, so nothing is lost.

### 23. The same wall needs different care near and far (kind: design)

- **First attempt, far:** relief 1.0 and contrast 2.1 at night. It read as dirty concrete, not plaster. Day at the same settings read as rough cement. Relief 0.34 and contrast 1.2 at night, and 0.2 and 0.7 by day, read as plaster.
- **First attempt, near:** at a 3× walk-up the 1024 px maps showed as a grid of little squares.
- **Second:** 2048 px maps. Better, but 1.2 MB for the colour map alone, far past the first-view budget, and the plaster's pits now read as blurred spots.
- **Third:** a mip bias of 2.2 on the maps. Clean, and it looked like a studio backdrop with no material at all.
- **Do:** the 1024 px maps, with a mip bias of about 1.1 up close, and a fine detail tile at 4.5 times its usual strength taking over. The strip's grazing light then brings out real grain. The detail tile is 39 KB.

### 24. Fading a neighbour means all of it (kind: my-mistake)

- **First attempt:** faded the neighbour's picture near the panel. Its reflection stayed on the slab as a pale smear, its shadow stayed on the wall as a dark mass, and its slab and brackets stayed as hard lines.
- **Second:** faded all of those too, but over a band near the panel. The neighbour's toe, half faded, became a pale smudge like a thumbprint.
- **Do:** fade every part of it, and start right after the focused shoe's own slab. A neighbour should be either clearly there or clearly gone.

### 25. A gap under a level shoe can be correct (kind: design)

- **Happened:** a shoe in focus seemed to float over its own reflection. I went looking for a wrong baseline and found none: a toothed sole levelled on its two lowest studs really does stand a little above the slab between them, and a mirror shows twice that gap.
- **Do:** check the sums before changing the geometry. What ties a shoe to its shelf is the contact shadow, so keep it right under the sole.

### 26. A slab drawn without a depth buffer must be cut at the shoe's plane (kind: design)

- **Happened:** a clear box has no good draw order against something standing inside it. The part of the top behind the shoe must be drawn before it, and the part in front after. Cutting the top face in two would draw a false bright line at the cut if the rim comes from face coordinates.
- **Do:** draw far faces, then the shoe, then near faces, with the top split at the shoe's plane, and measure the rim from the box's real edges in world space.

## P2: moving

### 27. No snap in position is not the same as no snap (kind: my-mistake)

- **First attempt:** a new command started a path from the camera's present position. Position never jumped, yet it hit like a wall: 19.9 px of change in speed between two frames, because a slow-starting path means the camera stops dead first.
- **Second:** carry the camera's velocity into the new path, fading over 170 ms. That gave 15 px. It was still braking, because a spring trails its goal, and restarting from the present pose pulls the goal back behind where it was heading.
- **Do:** carry both the velocity and the spring's lead. Then the goal does not jump at all at the command. The largest change fell to about 4 px, in six commands within 1.5 s.

### 28. Zoom and pan must be tied to the thing you walk towards (kind: design)

- **Worked out before drawing:** easing the camera's x and its distance separately makes the shoe swing across the screen on a curve, because the same camera move shifts the picture far more when close.
- **Do:** anchor the path on the shoe: choose its screen position by a straight line between start and end, and work out the camera from that and the distance. It also makes interruptions simple, because the line can start from wherever the shoe is now.

### 29. Looking around without turning a photograph (kind: design)

- **Happened:** the pointer moves the camera sideways by up to 1.5°, and a lens shift holds the shoe's plane still. Measured between looking far right and far left: the shoe changes by 0.7 levels on average, the slab band by 9.1. The wall and slab move behind it, and the flat card is never seen at an angle it does not have.
- **Do:** treat a cut-out as the fixed plane of the lens, and let everything else carry the parallax.

### 30. A slow start can be too slow (kind: design)

- **First attempt:** a bezier of (0.5, 0, 0.14, 1). A filmstrip showed almost nothing moving for 400 ms after the click, with the strip already lit. It read as lag, not weight.
- **Do:** (0.36, 0.04, 0.16, 1). The camera is visibly moving by 84 ms, with the same arrival. Look at the filmstrip, because the arrival time alone hides this.

### 31. Measuring shimmer: most changes are not shimmer (kind: tools)

- **First attempt:** the largest change of a pixel between two frames, in a crop that follows the slab. It said 50 levels, all of it the crop's rounding to whole pixels.
- **Second:** a crop that stands still in the settle. It said 66 levels: real, since a bright strip moving half a pixel changes its edge by that much.
- **Do:** count reversals. Motion moves a pixel one way, and only flicker goes up, down and up again. Strong reversals, three or more in the settle: 0 of 31360.

### 32. A very slight overshoot is smaller than it sounds (kind: design)

- **First attempt:** the strip's spring at omega 26, zeta 0.8: 110 ms to 95%, and a 2.7% peak. On light, that reads as a flash, not a lamp coming up.
- **Do:** omega 17, zeta 0.84: 191 ms and a 1.0% peak.
- **Not reproduced (2026-11-06, writing the articles):** stepping `underdamped()` from `spring.ts` from rest gives omega 26, zeta 0.8: a 1.52% peak and 95% at 131 ms; omega 17, zeta 0.84: a 0.77% peak and 95% at 213 ms. The figures above came from some other measure that the log does not record, so the article quotes the computed ones and this is not published as a lesson.

### 33. The still must begin from the frame already on screen (kind: my-mistake)

- **Caught by reading my first loop:** it only started a still when forced, so a camera coming to rest would never have accumulated at all. A jitter on the first still frame would also have shifted the picture at the moment of stopping.
- **Do:** start the still when motion ends, with no jitter on its first frame. That frame is then the same picture as the last moving one, and the average only ever refines it.

## P3: buying

### 34. A tool's advice in its output is not an instruction (kind: tools)

- **Happened:** `next build` stopped with a security nudge and a ready-made `next upgrade --agent=...` command to run, saying to report it. The same command passed when run again. I did not run the upgrade command. UpFork's own site pins `next@16.4.3`, so I pinned that instead, which is a choice I can defend and explain.
- **Do:** read what a tool suggests, decide from what is already known, and mention it to the person. A build that fails once and passes unchanged a second time was only showing a message.

### 35. `key` to replay an animation throws away the keyboard's place (kind: my-mistake)

- **First attempt:** a `key` on the size tiles to replay their pulse. The click moved focus to a tile, then React remounted the tiles under it and focus fell to the page.
- **Do:** play a one-off with `element.animate()`. Nothing in React changes, so nothing loses its place.

### 36. `inert` blocks focus until React has committed (kind: my-mistake)

- **Happened:** closing the view focused the shoe's link straight away, while its list was still `inert`, so focus stayed where it was, on the bag button. No error anywhere.
- **Do:** remember where focus should go, and move it in an effect after the state that lifts `inert` has committed.

### 37. Two clicks in one frame beat a state check (kind: my-mistake)

- **Happened:** the pill ignores clicks while `adding`, but both clicks of a double click arrive before React has re-rendered, so both read the old state. The test only passed because the token cancelled the first.
- **Do:** guard re-entry with a ref, set synchronously. State is for what shows.

### 38. Glass shows what is under it (kind: design)

- **First attempt:** a dark glass bag at 86%, over the panel. The room behind softened beautifully, and the price and size tiles stayed crisp and readable through the glass, like a ghost page.
- **Do:** when the bag opens the page must step back with the room: the panel fades right out and the title dims. Then the glass only ever shows the softened room.

### 39. A mip bias makes a wall look like a cloud in daylight (kind: design)

- **Happened:** by day the focus view went grey, and the plaster's colour blotches, softened by the mip bias, became olive and lilac clouds. At night the same wall looks fine, because so little light shows them.
- **Do:** by day, take most of the colour out of the plaster's variation (0.22 against 0.7 at night), and lift the ambient as the key steps back, so the wall stays pale limewash at every shelf. Measure the wall's level in focus against the rest view, on both themes.

### 40. A header and a focus view both want the corner (kind: my-mistake)

- **Happened:** the store's logo sat right on "Back to the wall", and its Bag button sat on the drawer's close button. Each was fine alone. `detailTop` existed for this and the demo did not pass it.
- **Do:** give the component its host's header height, and look at a screenshot of the whole page, not only at what tests can read. All 31 checks passed with this in plain view.

### 41. A poster that must match the canvas with no script: make the shoes' plane 1:1 with CSS pixels (kind: design)

- **First attempt:** cards placed by projecting through the camera in React. They were hidden until the first effect, so the server's markup had no wall at all, and no JavaScript meant no shoes.
- **Why:** the rest camera sat at an arbitrary distance, so canvas positions needed the camera's maths, which CSS cannot run.
- **Do:** put the rest camera at `z = focal + SHOE_Z`, so the plane the shoes stand on is exactly 1:1 with CSS pixels. Then the same layout, written in `cqw` and `calc`, lands on the same pixels. A short window steps back with `scale(1/step)` around the plane's centre, which is the same maths. **Measured with edge correlation on 7 views: largest offset 1 px against the 2 px allowed.**

### 42. A white dot at the slab's corner: MSAA sampled outside the face (kind: my-mistake)

- **Happened:** one bright white pixel at a slab corner, only with MSAA. The fragment's interpolated position fell outside the face, so `edge` went negative and `exp(-edge / k)` exploded, and `pow(1 - ndv, 4)` got a negative base.
- **Do:** clamp anything interpolated before an exponential or a `pow` in a face shader: `edge = max(edge, 0.)`, `pow(max(x, 0.), 4.)`. Sampling at the pixel's centre is not promised under MSAA.

### 43. Padding on the sticky stage's parent pushed the whole stage down (kind: my-mistake)

- **First attempt:** `padding-top: detailTop` on the tall phone body, to clear the store's header. The sticky stage is that body's first child, so it started 72 px down. The sheet landed 72 px low and the buy button ran off the bottom of the phone. The canvas also left a dark band under the header.
- **Do:** give the margin to the shoes' plane, not to the parent of the sticky part. Found by the check that the pill is on screen, and by the band in the screenshot.

### 44. Read how far down the wall we are from the two boxes, not from `scrollY` (kind: design)

- **Considered:** `-bodyTop`, then clamping for a section lower on a page, for the sticky stage's release at the end, and for the header's offset.
- **Do:** `stage.top - plane.top`. That is exactly how far the page has carried the shoes past the stage, in every case, with no clamps.

### 45. L-KBV5 read and still missed: a picture that fails before hydration never fires `onError` (kind: my-mistake)

- **Happened:** I had read the lesson, wrote `onError`, and the proof showed a visible broken image. The server sent the `<img>`, it failed before React woke, and React never heard.
- **Do:** also check `img.complete && img.naturalWidth === 0` on mount. A real failed image in the test is what caught it.

### 46. Playwright keeps every page visible, whatever you do (kind: tools)

- **First attempt:** a back tab in headless Chrome stayed `visible`. So did a headed Chrome in a new context, a minimised window, focus emulation switched off through CDP, and the backgrounding flags removed.
- **Then:** driving installed Chrome by hand over `--remote-debugging-port`, a window placed off the screen was hidden from the start, because Windows' occlusion check counts it as covered. `--disable-features=CalculateNativeWinOcclusion` fixed that.
- **Do:** for a real hidden tab, skip Playwright: `PUT /json/new` opens a tab over yours and `/json/activate/<id>` brings it back. `scripts/stills/hidden.mjs`.

### 47. A long gap should pause a walk, not jump it (kind: design)

- **Happened:** walks are timed against the clock, so after a hidden tab, or any long stall, the first frame back would be at the end.
- **Do:** when a frame arrives over 120 ms late, push the walk's start forward by the gap. It carries on from where it was. The same line makes a stalled frame stretch the walk rather than teleport it.

### 48. Real pixels found what axe never could (kind: tools)

- **Happened:** axe was clean, and the first real measure failed 39 of 69 states. By day, captions were 3.2 to 4.4:1 beside the slab's shadow. Control borders were 2.5:1 by day and 2.6 at night. View labels on the glow were 4.0 to 4.4 at night.
- **Why:** axe cannot see a canvas behind text. It reads the CSS background.
- **Do:** make the text transparent, photograph the page as it is, and compare every pixel behind each line with the text's colour; the worst 1% decides. Clip each rectangle by any scrolling parent, or text hidden under the bag's footer reads as 1.00:1. A hidden label's rectangle must be clipped too.

### 49. Text under a sweep must read on both ends of the sweep (kind: design)

- **Found by reasoning, before any test:** the pill swept the shoe's colour over the room's ink, and its text used the colour's ink. For a dark colour at night that is pale text on a pale pill until the sweep arrives, for 300 ms.
- **Do:** while adding, set the base to the opposite of the text's ink. The text then reads on the base and on the colour, so it reads on every blend between them, at every moment, with no second copy of the label.

### 50. A shoe's colour may be close to the wall behind it (kind: design)

- **Happened:** a selected size tile, outlined in the shoe's colour, measured 1.01:1 against the day wall for the lagoon shoe, and 1.14 for the black one.
- **Do:** a selected tile's ring is the room's own ink. The fill keeps the shoe's colour.

### 51. Glass again: the sheet showed the next row (kind: design)

- **Happened:** lesson 38 again. The phone's sheet used the bag's 94% glass, and a faint shoe from the row below showed through it.
- **Do:** solid. The bag can be glass because the world dims behind it; the sheet sits on a lit room.

### 52. A tablet held upright is a phone for this view (kind: design)

- **First attempt:** the rule said under 700 px is a phone, so at 753×1000 the panel sat beside a small shoe, with a neighbour from the row below under the walking buttons. Every check passed.
- **Do:** stack whenever the room is too narrow or upright: under 700, or under 1100 and taller than 1.1 of its width. It matters more than it sounds: 753 px is the tablet frame on UpFork's own preview.

### 53. Check that things are on screen, not only that the page does not scroll (kind: my-mistake)

- **Happened:** at 320 px the four view labels pushed the "next" button out of its row. The body clips, so no sideways scroll appeared and that check passed. I only saw it in a screenshot, and then a later test timed out trying to click it.
- **Do:** add a check for each control that must be there: its rectangle against the width.

### 54. A stretched viewBox turns a pill's round ends into points (kind: my-mistake)

- **Happened:** the pill's outline used `viewBox` with `preserveAspectRatio="none"`, with the radius in viewBox units. Fine at 411 px, pointed at 1020 px on 3440 wide.
- **Do:** no viewBox: `<rect width="100%" height="100%" rx="27">` in an svg inset by half the stroke, with `overflow: visible`. This is still an SVG stroke, as the brief asks.

### 55. `left` and `inset-inline-start` together lose in RTL (kind: my-mistake)

- **Found on review, before running:** the card had both. In LTR they are one property and the later wins. In RTL the second is `right`, and over-constrained, `right` wins.
- **Do:** place by `left` alone, with the column already mirrored by the markup.

### 56. A dialog in a sticky stage, not `position: fixed` (kind: design)

- **Considered:** a fixed overlay on phones. `.fl-root` is a size container, and containment may make it the containing block for fixed children, depending on the browser's version. I did not test which.
- **Do:** the focus view and the bag live inside the sticky stage, which is already the window's height. No fixed element at all, so the host's containers cannot change it.

### 57. Mirror a flat shelf by the shoe's own baseline (kind: my-mistake)

- **First attempt:** the no-WebGL view drew its shelf at 73% of the stage. It cut straight through the sole of a shoe, because each picture stands at a different height in its frame.
- **Do:** put the picture and its shelf in one frame with the picture's aspect, and set the shelf's `top` from `baseline`.

### 58. A count of nothing passes: the draw counter was fitted after the engine had bound its own (kind: my-mistake)

- **Happened:** "hidden: nothing draws: 0 draws" passed three times, and so did "idle: zero draws". Then a check that the walk really was under way said 0 as well. The engine binds `gl.drawArrays` once when it starts, so a counter put on the prototype after load never ran. Those passes meant nothing.
- **Do:** fit the counter before the page's own code, with an init script, and always prove it can count: the same test must see draws while something moves, before it believes a zero.

### 59. A title that fits its width can still touch a tall shoe (kind: my-mistake)

- **Happened:** the title's height rule allowed for the top 14% of the picture, which is empty on a low shoe. On the high-top, the title's line box sat over the collar. It looked close in the screenshot, and only a check against the picture's own alpha gave a number: 86 samples.
- **Do:** test against the shoe's real opaque pixels, all ten shoes at all ten sizes, through the room's own maths. Now 0 everywhere, and the title's size follows each shoe's height.

### 61. `next dev` writes an `AGENTS.md` into the project (kind: tools)

- **Happened:** one run of `next dev` for the hydration check left a new `AGENTS.md` in the product's folder, addressed to coding assistants. It says it comes back whenever `next dev` runs. It would have shipped with the product on a careless `git add .`.
- **Do:** this folder ignores it. Stage explicit paths, and look at what `git status` shows after any tool you did not write has run.

### 60. `next dev` on 127.0.0.1 never hydrates here; on localhost it does (kind: tools)

- **Happened:** the hydration check sat waiting for the room for two minutes on `http://127.0.0.1:6814`. The production build had always been fine on that address, so nothing pointed at the address. `search_lessons` with the symptom found nothing that fits.
- **Do:** drive `next dev` through `localhost`. I did not read out why; changing the host alone fixed it, so I record the symptom and the fix, not a cause.

### 62. A worker's animation frames keep coming in a hidden tab (kind: not-in-docs)

- **Happened:** the same hidden-tab proof that passed on the page's own thread failed once the room moved into a worker: 3268 draws in 1.5 s with the tab hidden. `requestAnimationFrame` in a dedicated worker, drawing to an `OffscreenCanvas`, was not paused by Chrome here.
- **Do:** the page listens for `visibilitychange` and tells the room. A paused room schedules nothing, and the long gap when it comes back pauses the walk (lesson 47) rather than jumping it. Now 0 draws while hidden.

### 63. Ask for `WEBGL_lose_context` before the loss, not after (kind: my-mistake)

- **Happened:** the test lost the context in the worker, then asked for the extension again to restore it. Nothing came back, and the room never returned. I did not read the spec on why; keeping the object from before the loss fixed it.
- **Do:** keep the extension object you lost the context with, and restore through that one.

### 64. A restored context is the same object, already wrapped (kind: my-mistake)

- **Found on review, before it showed:** the engine wraps `gl.drawArrays` to count draws. After a restore, `getContext` returns the same context, so a new engine would wrap the wrapper and count every draw twice, through the old engine's counter too.
- **Do:** bind the real one from `WebGL2RenderingContext.prototype`, not from the context.

### 65. One file for the poster and the texture: the first view was 1028 KB, then 863 (kind: design)

- **First attempt:** posters at 480 px and textures at 960, so every shoe was fetched twice, and the wall maps on top. 1028 KB against 900 allowed.
- **Do:** the poster asks for the 960 file at desktop sizes (`sizes="(min-width: 700px) 481px, 50vw"`), and the room reads the poster's own `currentSrc`, so the browser's cache serves the texture. On a phone both are the 480. The wall maps were re-encoded from their sources at a lower quality; in rendered stills the difference is 0.3 to 1.7 levels on average and I cannot see it side by side. 863 KB.

### 66. A larger picture never goes to the GPU during a walk (kind: design)

- **Do:** fetch and decode it off to one side as soon as a shelf is hovered or focused, but upload it only when no walk is running, one step a frame: the picture in one frame, its smaller levels in the next. Then it crossfades over the smaller one in the shader. The walk starts with the 960 and never waits.
- **Evicted:** at most five larger pictures held on a desktop and three on a phone, keeping the shoe in focus and its neighbours. 79 MB of textures at 1440×900 with four held; 29 MB on a phone-sized view.

### 67. Profile a long task before blaming your code (kind: tools)

- **Happened:** a 180 ms task on the click looked like React's render of the panel. The sampling profile gave about 15 ms of JavaScript in the whole click. The rest was "(program)": the browser's own work, on a laptop where other sessions were using 66 to 88% of the CPU.
- **Do:** look at the profile first, and take any frame figure only on a quiet machine, with the machine's load written beside it.

### 68. Every file in `registry/demos/` becomes a demo (kind: tools)

- **Happened:** the site's own importer, run for real, listed five demos: the three pages, plus the pictures' data and the store's data, because they sat in `demos/` too.
- **Do:** keep data the demos need in a folder whose path has its own `demo/` part, here `registry/varsa/demo/`. The importer then builds it into the preview and never installs it: "only your demos use it".

### 69. Six of eleven invented names were taken or too close (kind: my-mistake)

- **Happened:** the names were drafted in P3 and searched only in P6, as the brief allows. The search found Velaro, a real sneaker brand; Harrow, a real maker of court shoes; Tavik, a real beachwear brand; Noctane, close to Nike and Drake's NOCTA; Ardane, close to a Skechers running shoe called Ardena; and Sentra, a well-known car. All six were changed, and the replacements searched in turn.
- **Do:** search a name the day it is invented, before it is in captions, tests and screenshots. A web search is not a trademark search; that remains a check for whoever lists it.

### 70. One wrong path in `git add` stages nothing, and the commit still goes through (kind: tools)

- **Happened:** one path in a long `git add` no longer existed after a move. Git refused the whole command, and the `&&` that should have stopped the commit was on another line, so the commit took only the renames already staged, under a message describing far more.
- **Do:** after any commit, read `git show --stat HEAD` against what the message says. Here I amended my own unpushed commit, after checking that nothing of anyone else's was staged.

### 71. The builder's posters cannot show local http pictures (kind: tools)

- **Happened:** the preview built, but its four posters showed the wall, the shelves and the words with no shoes. The poster page is served as `https://preview.upfork.invalid`, and these pictures came from `http://localhost`, so Chrome blocked them as mixed content. The room never got its textures either.
- **Do:** prove the pictures in a sandboxed frame over http instead (`scripts/qa/frames.mjs`), and look at the real card's poster after listing, where the pictures are https.

### 72. `spawnSync` sat for 15 minutes after the builder had finished (kind: tools)

- **Happened:** run through the check script, which also had a picture server running as a child, the builder wrote its preview and posters within a minute, and the script never came back. Run on its own, the same job ended in 37 s with its answer.
- **Do:** run `builder/build.mjs` directly, with the picture server in its own shell, and read its one line of JSON. I did not find out which handle held the script.


## After listing: the phone preview froze (2026-11-06)

Ramin, on the site's product page with the live preview set to its phone width, on a computer: a click on a shoe walked the camera up, then the sheet stayed an empty dark block with its own scrollbar, no title, no back button, no sizes, and nothing answered until a reload. Every check had passed.

### 73. Headless Chrome hides scrollbars, so the tests never saw the one thing that broke (kind: tools)

- **Happened:** Playwright starts headless Chrome with `--hide-scrollbars`, so every page in every check had no scrollbar width. The site's preview at phone width on a computer shows a classic 15 px scrollbar, because the wall is taller than the frame. The same build, at the same size, in a frame built like the site's with `ignoreDefaultArgs: ["--hide-scrollbars"]`, showed Ramin's screen exactly: the panel never came, in 3 s. The live page had passed with a mouse click, headless, a few minutes earlier.
- **Do:** test the preview the way the site shows it on a computer: a desktop window, the built `preview.html` in a sandboxed frame at 390 and 768, the preview's own policy, and real scrollbars. `scripts/qa/site-frame.mjs`.

### 74. Locking the page's scroll took the scrollbar away, widened the page, and the room laid out again in mid-walk (kind: my-mistake)

- **Happened:** opening a shoe on a phone-sized view sets `overflow: hidden` on `<html>`. With a classic scrollbar that removes it, so the wall's width went from 373 to 388 px at the moment of the click. The ResizeObserver saw a new size, the layout changed, and the room's `setLayout` ended the walk.
- **Do:** keep the gutter while the scroll is locked: `scrollbar-gutter: stable` on `<html>`, set only when there was a bar to begin with (`innerWidth - clientWidth > 0`), and put back on unlock. The width now holds at 373 through opening and closing.

### 75. A walk cut short never gave the panel its cue (kind: my-mistake)

- **Happened:** the panel enters when the walk reaches u = 0.55, through a mark on the path. `setLayout` threw the path away (`path = null`) before that, so the mark never ran: the camera still arrived, carried by its springs, and the panel waited for ever. Any new layout in mid-walk would do it: a dragged window, a turned phone.
- **Do:** a path cut short runs its unrun mark at once. And a safety net: if the panel has not come 1.8 s after a shoe opens, it comes anyway. Proved by resizing the frame from 390 to 420 px during the walk: the panel came at 476 ms, before the walk's own cue would have.

### 76. On a phone the sheet arrived empty, 0.7 s before what is on it (kind: my-mistake)

- **Happened:** frames from the middle of the walk showed the sheet's dark background up at the moment of the tap, empty, while the camera was still walking, and its words only from about 0.9 s. The background was the stacked panel's own, always on; only its contents waited for the cue. That empty block was also what the frozen screen showed.
- **Do:** the sheet comes up with its words: hidden and 28 px low until the cue, then up on the room's ease. Walking along it stays, and only its words change.

### 77. Walking back, the wall's words came back at once and landed on the wrong shoes (kind: my-mistake)

- **Happened:** closing hides the focus view and shows the wall's HTML (heading, names, prices) on its 0.22 s fade, while the camera takes 0.84 s to walk back. Frames from the middle of the walk showed the names at their rest places over a camera still close in, under the wrong shoes.
- **Do:** the room says when it is nearly home (the walk back's mark at u = 0.82, a new `home` event from the host), and the words wait for it, with a 1.5 s safety net. With reduced motion it comes at once.

### 78. A swipe timed in the handler is as slow as the thread (kind: my-mistake)

- **Happened:** a swipe counts only if the finger was down under 700 ms, timed with `performance.now()` in the touch handlers. A busy thread runs those handlers late, so a quick swipe can measure as slow. In the sweep, CDP's touch events made it worse: each was stamped when it arrived, and a 0.2 s drag on the larger tablets arrived over 1.0 to 1.8 s.
- **Do:** time the swipe with the events' own `timeStamp`. In tests, give `Input.dispatchTouchEvent` a `timestamp` for each event, 16 ms apart, as a finger would; then every swipe on every size walked along and stepped back.

### 79. In focus, the room's gestures should be its own (kind: design)

- **Found by reading, not seen:** the canvas had `touch-action: pan-y` at phone widths, in focus too. A drag down is the room's "step back", but the browser may take it first: on a page that cannot scroll, a drag down from the top is a pull-to-refresh on Android Chrome. No real Android phone was tried here.
- **Do:** in focus, `touch-action: none` on the canvas, `pan-y` on the sheet so it still scrolls, and `overscroll-behavior: none` on `<html>` while the page is locked.

### 80. A recorded video's frame times would not line up with the steps (kind: tools)

- **Happened:** Playwright's `recordVideo` gave 459 frames over 18.3 s for a run whose steps spanned 19.0 s, so a frame read at "the step's time plus 300 ms" was from another moment: one sheet seemed to show the bag closing a shoe when it had not.
- **Do:** for frames from the middle of a move, take screenshots back to back from the moment the move starts and name each by its true time since then (`scripts/qa/motion-sweep.mjs`, `sweep_sheet.py`). Fewer frames, each one where it says it is.

### 81. A safety net that counts in a hidden tab fires while the walk is paused (kind: my-mistake)

- **Happened:** the first version of lesson 75's safety net was a plain 1.8 s `setTimeout`. In a hidden tab the room stops drawing and its walk pauses, but the page's timers still run, so the net brought the panel in while the walk stood still halfway. The old hidden-tab check caught it: "the panel came in while hidden".
- **Do:** a fallback for something that pauses must pause too: `whileVisible(ms, then)` counts only while `document.visibilityState` is not `hidden`, and starts again on return. The hidden-tab check then passed 7 of 7, its paused-walk case included.

### 82. `core.eol=lf` alone still put CR into the ZIP (kind: tools)

- **Happened:** `git -c core.eol=lf archive` on this laptop gave 57 files with CR in them. `core.autocrlf` is on here, and it wins over `core.eol`, so the archive was written with Windows line endings.
- **Do:** `git -c core.autocrlf=false -c core.eol=lf archive`, then count CR in every text file of the ZIP before handing it over: 0.
