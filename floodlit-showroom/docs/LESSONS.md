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
