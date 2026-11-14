# Lessons: Drape

What I did not know before building this, written down as it happened, first attempts that failed included. Each entry names what was assumed, what happened, why where it is known, what to do instead, and the evidence. `kind: design` marks design experience; `tools`, `my-mistake` and `process` mark the rest. Pacewall's and Floodlit's lessons (`pacewall-shoe-wall/docs/LESSONS.md`, `floodlit-showroom/docs/LESSONS.md`) were read first and are not repeated here.

## P0: photographs, wall and tray

### 1. WebFetch leaves from this machine, so the filter blocks it too (kind: tools)

- **Assumed:** with Pexels, Unsplash and Pixabay refused by `curl` here (`loc=IR` in the Cloudflare trace, no VPN), a web-fetch subagent would read Unsplash's JSON search from outside, the way the web search tool does.
- **Happened:** all six requests failed with `connect ECONNREFUSED 10.10.34.35:443`. That private address is the national filter's block page, the same place `curl` ends up. The search tool answered normally in the same minute.
- **Why:** in this desktop setup the search runs on the provider's side, but the fetch runs on this machine and goes through its network.
- **Do:** treat the fetch tool like `curl` here. When a site is filtered, it needs the VPN; only search results (titles and addresses) get through without one.
- **Evidence:** the subagent's report, 2026-11-06, six addresses, one error.

### 2. Python refused Commons with "certificate has expired" while curl was fine (kind: tools)

- **Assumed:** the survey script could use `urllib` with the default SSL context, since `curl` reached `commons.wikimedia.org` at once.
- **Happened:** `urllib.error.URLError: <urlopen error [SSL: CERTIFICATE_VERIFY_FAILED] certificate verify failed: certificate has expired (_ssl.c:1018)>`. The server's own certificate was valid (`CN=*.wikipedia.org`, Let's Encrypt `YE2`, 2026-10-04 to 2027-01-02, read with verification off).
- **Why (likely, not proven):** Python on Windows builds the chain from the system store, which seems to offer an expired cross-signed root for Let's Encrypt's newer chain; `curl` here carries its own bundle.
- **Do:** pass `ssl.create_default_context(cafile=certifi.where())` to `urlopen`. `search_lessons` with the exact error text found nothing (total 0).
- **Evidence:** the same request: status 200 with certifi 2025.10.05.

### 3. Commons answers a quick run of searches with 429 (kind: tools)

- **First attempt:** 20 searches of 100 files each with image metadata, half a second apart, a generic user agent, and four quick retries.
- **Happened:** `HTTP Error 429: Too Many Requests` after the fourth search, and the quick retries ran straight into it again.
- **Do:** a user agent with a URL in it, 50 files a search, 4 s between searches, and on 429 wait for `Retry-After` (or 20 s, growing). The second run went through all 20 without one 429.
- **Evidence:** `photos-work/commons-survey.log`.

### 4. "Drape" is already taken, in exactly this market (kind: design)

- **Assumed:** a plain English word for how cloth hangs would be a fresh product name for a clothing component.
- **Happened:** a web search on 2026-11-06 found a **DRAPE** Framer template for fashion brands that runs on Shopify (Framer Marketplace, by Kelvin Ohemeng, live example published 2026-04-17), a **Drape** preset of the Galleria Shopify theme (Mile High Themes), and two Shopify apps, **Drape Virtual Try-On** and **Drape AI**. All four sell to the same shops this component is for. A fifth find matters for design rather than the name: 21st.dev lists a "Product Rail Gallery", a fashion store hero where garment photos hang on a rail and turn towards the shopper on hover.
- **Do:** search a name together with the product's own market words ("template", "Shopify", "fashion") before using it, not the bare word. A common word is the most likely to be taken. "Ellund", by contrast, found no fashion brand: it is a village in Schleswig-Holstein.
- **Evidence:** the searches and their results, listed in `docs/PROGRESS.md` (P0, names).

### 5. A CC0 library's "travertine" can be procedural: read how each one was made (kind: design)

- **Assumed:** ambientCG, CC0 like Poly Haven, would have a real travertine scan for the tray, since it lists 15 travertines.
- **Happened:** its API gives every asset a `creationMethod`, and all 15 are `PBRProcedural`: made by a program, not photographed. Poly Haven has no travertine at all. Of ambientCG's 39 plasters, 31 are procedural; of its fabrics, 37 of 60 sampled.
- **Do:** filter on `creationMethod` (`PBRPhotogrammetry`, `PBRMultiAngle` and `PBRApproximated` start from photographs). The brief asks for a real photograph, so travertine is out from these two libraries; oak is in (Poly Haven's veneers are scans, and its FAQ says it makes nothing procedurally or with generative AI).
- **Evidence:** `https://ambientcg.com/api/v2/full_json?q=travertine`, 2026-11-06.

### 6. A host's root page failing says nothing about its files (kind: tools)

- **Assumed:** Floodlit's lesson 2 said `dl.polyhaven.org` did not answer without a VPN, and a quick check here gave HTTP 521 for its root.
- **Happened:** the file addresses that `api.polyhaven.com/files/<id>` gives, under the same host, answered 200 at once: 18 previews in a minute.
- **Do:** test the exact file URL you need, not the host's front page, before asking for the VPN.
- **Evidence:** `photos-work/surfaces/ph-*-1k.jpg`, 18 files, 2026-11-06.

### 7. Pick the backdrop against the palette, then check the palette against the backdrop (kind: design)

- **First attempt:** the shared shot list asked for a pale grey backdrop, like a studio's default.
- **Happened:** Swivel's session pointed out that five of the fourteen pieces are white, cream or near it, and that shaded white on pale grey lands exactly on the backdrop's value (L-5MHR, L-S3AR). It proposed mid grey, about #8C8C8C. Taking that, the list's own grey flannel trousers became the one piece that would now sit on its backdrop's value.
- **Do:** choose the backdrop's value outside every garment's range, then go back through the list once more for anything the new backdrop matches. Changing the backdrop moves the problem to whichever garment shares its new value.
- **Evidence:** `docs/SHOT-LIST.md` (trousers now charcoal); `mobile-kit/work/swivel-rail/docs/IMAGE-PLAN.md`.

### 8. A wall scan tiled at its real size repeats; one tile stretched does not (kind: design)

- **First attempt:** tile each candidate at its real size (Poly Haven's `dimensions`: 1 to 2 m) over 3 m of wall across a 1440 px window, the way a texture is normally laid.
- **Happened:** every one repeated where the eye catches it: clay_plaster's pale blot twice in a row, plaster_grey_04's clouds side by side, white_plaster_02 as a grid of three. Floodlit's painted plaster, the calmest, still showed its drips twice.
- **Do:** for a wall seen whole and flat, stretch one tile across all of it. Limewash's variation is low-frequency, so 1.5 to 2 times its real scale still reads as a wall, and nothing repeats. Keep a 4K source so the grain stays sharp after the stretch.
- **Evidence:** `docs/sourcing-sheet-wall-room.png`, rows A to D (tiled) against A2 and B2 (one tile).

### 9. Openverse is a window onto filtered sources, but not onto all of them (kind: tools)

- **Assumed:** Openverse's thumbnail address (`api.openverse.org/v1/images/<id>/thumb/`) would show any result, since it fetches from the source on its own side.
- **Happened:** it showed rawpixel, StockSnap and museum images that this network cannot reach directly (rawpixel answers 403 here), and answered `424 Failed Dependency` for all 50 Wikimedia files. The anonymous budget is 20 requests a minute and 200 a day, and thumbnails count against it.
- **Do:** use Openverse for a first look at sources the filter blocks, and take Wikimedia files from Commons itself. Keep the day's budget for thumbnails: one search page of 20 per query, thumbnails only for files at 1400 px or more.
- **Evidence:** `photos-work/openverse-survey.log` (47 failures, all Wikimedia; 39 thumbnails).

### 10. Free libraries hold clothes on rails, not product shots of one garment (kind: design)

- **Assumed:** like shoes for Pacewall, garments on hangers would be rare but findable one by one, and a series might turn up through one good shot (L-46AG).
- **Happened:** of about 290 large free photographs, most showing clothes, nearly all are rails seen edge-on, shop interiors, museum pieces on stands, or empty hangers. Four were one garment straight on, each from a different shoot, and none came with its back, a worn photo or a close-up.
- **Why:** one garment straight on with its back, worn and close-up is the format a shop shoots for its own product pages. Those shoots carry the shop's brand and are not given away; what photographers give away is the atmosphere of a rail.
- **Do:** for a product page set (several views of the same piece, one light), plan from the start on images made for the product, and measure the free supply only to show the owner the number.
- **Evidence:** `docs/PROGRESS.md` (P0, the count), `docs/sourcing-sheet-garments.png`.

## P0, second part: the pipeline on Ramin's pictures (2026-11-06)

### 11. Pillow on this machine cannot write AVIF; a private Pillow 13 can (kind: tools)

- **Assumed:** Pacewall's and Floodlit's export scripts call `image.save(..., "AVIF")`, so the machine's Python would write AVIF.
- **Happened:** the global Python 3.13 has Pillow 11.1.0, and `features.check("avif")` gives `Unknown feature 'avif'`. There is no `avifenc`, `cwebp` or `ffmpeg` on the PATH either.
- **Do:** a venv in `photos-work/.venv` (gitignored) with `pillow>=11.3`: it installed Pillow 13.0.0 with AVIF built in, and nothing global changed. Every `scripts/photos/` command runs with `photos-work/.venv/Scripts/python.exe`.
- **Evidence:** `13.0.0 True` from the venv's Python, 2026-11-06.

### 12. Projected alpha on noise pixels, then blurred, drew a dark fuzz round a pale collar (kind: my-mistake)

- **First attempt:** in the edge band, alpha was the projection of each pixel between the backdrop and the material just inside, then a 3×3 Gaussian.
- **Happened:** on the evening wall the yellow puffer's collar had a dark fuzz three pixels wide. The pixels there were the backdrop exactly (L 70 to 73 against 70), but the projection gave each 1 to 10%, and the blur spread them by another pixel.
- **Do:** a pixel within 7 RGB levels of the fitted backdrop is backdrop, whatever the projection says. Smooth the outline only inwards (`min(alpha, blur(alpha))`), so it loses its stair steps without growing a fringe. Clamp the edge colour both ways against the material inside: brighter would be a halo on the evening wall, and darker a line on the day wall.
- **Evidence:** `photos-work/check/_edges.jpg` before and after. The column through the collar went from alpha 3, 14, 25, 82 over backdrop pixels to 0.

### 13. Which holes to fill: by size left highlights open, by mean filled the inside of a chain (kind: my-mistake)

- **First attempt:** fill holes in the key under 400 px only, because the gap between a hanging sleeve and the body is backdrop.
- **Happened:** big highlights on the leather of `g03-worn` and on the nylon of `g01b-worn` stayed as holes, since their lightness landed on the backdrop's.
- **Second attempt:** fill a hole if its lightness or colour differs from the backdrop by more than 2.5 on the median. That filled the inside of the chain loop (`a02-top`) and of the sling bag's strap (`a03-top`), because a soft shadow inside a ring shifts the mean.
- **Do:** fill by texture. Take what is left after a 3 px blur: a backdrop seen through a ring is smooth (median below 0.9), and material is not. Also fill a hole that is clearly tinted (median chroma above 4), or one under 400 px.
- **Evidence:** `photos-work/check/_sheet3.jpg`, three runs.

### 14. One pass with the final limits took a vignette's corners for the piece (kind: my-mistake)

- **Happened:** the worn photos have strong vignettes, and the accessories have soft baked shadows. The first key took the dark corners and the shadows as part of the piece. That kept them out of the backdrop refit, so the refit could not follow them either.
- **Do:** key twice. The first pass uses strict limits (12 lighter, 25 darker, 10 colour) to find only the core of the piece. The backdrop is refitted through everything away from that core, with its holes filled, and the final key uses the real limits. An accessory with a baked shadow also takes a higher darker limit (22 to 32): a shadow only darkens and has no colour (L-5MHR).
- **Evidence:** `set.json` and `_sheet3.jpg`: the corner blobs of `g02-worn`, `g04-worn` and the hat's, bag's and cap's shadows are gone.

### 15. The backdrop cannot be the grey card: every picture came back with its own grey (kind: design)

- **Assumed:** with every prompt asking for #8C8C8C (L about 58.6), the backdrop could serve as a grey card to even out exposure across the set.
- **Happened:** the backdrops measure L 43 (`g04-front`, also vignetted) to L 71 (`g01b-front`), and the garments do not follow them. The light denim front is about 10 L darker than its own back, while the puffers sit on the lightest backdrops without looking over-exposed.
- **Do:** match within a garment, not to the backdrop. Each back's colour is moved onto its front's (mean and spread in LAB inside the garment). The fronts stay as made, because the rail shows them side by side, and they read as one light. `g01-back` went from b* 51.4 to 34.3 (front 34.9), and `g04-back` from L 68.0 to 57.5 (front 57.6).
- **Evidence:** `photos-work/export-report.json`, "colour".

### 16. A colourway pair needs its hook locked, not just its silhouette overlaid (kind: design)

- **First attempt:** register each extra colour onto the first by the scale and shift that best overlay the two silhouettes (IoU, phase correlation).
- **Happened:** `g01b-front` on `g01-front` overlaid at IoU 0.958, but the hook points were still 2 px apart at source size, about 4 px at 1600: the swap would make the piece hop on its hook. The search range of ±6% was also too narrow for a back: `g01b-back` is 8% smaller than its front and hit the range's edge.
- **Do:** search 0.85 to 1.15, then shift so the hook points coincide to a fraction of a pixel (where the apex's alpha crosses one half). After that, the hook differs by 0.0 px at 1600 and the shoulder line by 2.0 px, which is one source pixel.
- **Evidence:** `export-report.json`, "pairs".

### 17. Shaded denim on a dark backdrop keys out ragged unless the colour limit drops (kind: tools)

- **Happened:** `g04-front` has the darkest backdrop (L 43). Its sleeve's shaded inner edge is as dark as that backdrop, and about 4 in chroma, so a chroma limit of 6 cut it out ragged (L-S3AR's case, in blue).
- **Do:** for that file, a chroma limit of 3.5. The backdrop's JPEG colour noise stays under 2, and the sleeve's edge is whole.
- **Evidence:** `photos-work/check/_g04gap.png`, before and after.

### 18. The source decides the sizes: there is no 1600 px garment in this set (kind: design)

- **Happened:** the hanger photos are 784 to 832 px wide. Cut to one canvas per garment, they are 722 to 786 px wide, so the export makes 480 px and the source's own width, and never 960 or 1600. The brief's 1600 px for a colourway check is measured by scaling the residual, not by making a 1600 px file.
- **Do:** the export never resamples up: a smaller source gets fewer sizes. Whether the front piece is sharp enough at its drawn size is measured at P1, on full-size stills at 2× (desktop) and 3× (phone), and put in front of Ramin with the numbers. Upscaling or regenerating is his call.
- **Evidence:** `export-report.json`, "sizes".

### 19. A metal macro on grey does not key: the chain's own shadow and its dark reflections go with it (kind: my-mistake)

- **Tried:** cutting `a02-close` out of its backdrop, so it would sit on the one plate tone of the gallery (V19), with the backdrop fitted on the top and bottom bands, since the chain runs off both sides.
- **Happened:** the soft shadow under the links stayed as part of the piece, and the dark reflections inside the polished links went with the backdrop, leaving holes.
- **Do:** none at P0. A macro must fill its frame with the piece, as the garment close-ups do. That close-up goes to Ramin as a miss: the links cover only about half the frame, on the grey. The cut is withdrawn, and `pipeline.py` keeps the `cut` and `border` settings for a close-up that can be cut.
- **Evidence:** `photos-work/check/a02-close.jpg` at the time, removed with the setting.

## P1: the scene, still (2026-11-06)

### 20. A face-out arm drawn as one vertical strip reads as a wire (kind: design)

- **First attempt:** the arm that holds the front piece out from the rail was one thin plane along z (`rotateY(90deg)`), like the rail.
- **Happened:** it pointed almost at the camera, so on screen it was a hair-thin diagonal line from the hook down to the rail, and the front piece seemed to hang from a wire.
- **Do:** give a bar running towards the camera a second face, its underside (`rotateX(-90deg)` at the bar's bottom edge, which the camera sees because it is below the rail), and an end cap. At 2× it reads as a steel tube.
- **Evidence:** `.review/try/_z1.png` before, `_z3.png` after.

### 21. A wall shadow from a light along the view hides behind the piece that casts it (kind: design)

- **Happened:** with the light travelling mostly into the wall (x 0.11, y 0.15 per unit of depth), the front piece's shadow landed almost straight behind it. Perspective then shrank the shadow towards the vanishing point, so it hid entirely behind the jacket. The rest still showed no shadow under the one piece that needs it most (V6).
- **Do:** a steeper light (x 0.3, y 0.2): the front piece's soft shadow falls down and to the right on the wall, and the queue's stay tight, because they hang close to the wall.
- **Evidence:** `1440x900-light-rest@2x.png`, before and after.

### 22. A panel on a flat colour beside a textured, lit wall is a seam (kind: design)

- **First attempt:** the scene (wall, light, relief) was the left 60%, and the panel sat on the flat wall colour beside it.
- **Happened:** in the evening theme the textured wall stopped in a straight vertical line where the panel began: a box edge of the kind the bar forbids.
- **Do:** the scene covers the whole body, and the rail and pieces are placed in the room's own share of it (`roomBox`): the panel sits on the same wall. On the phone the card below the scene is a designed edge: a rounded top, lifted over the scene by 16 px.
- **Evidence:** `.review/try/1440x900-dark-rest@1x.png`, first and second versions.

### 23. Dimming the other tray pieces by opacity made them see-through (kind: my-mistake)

- **Happened:** with one accessory chosen, the others took `opacity: 0.72`, and the oak grain showed through the black sling bag.
- **Do:** dim by light, never by opacity: `filter: brightness(0.84) saturate(0.8)` on the image. "No garment is ever see-through" holds for every product image.
- **Evidence:** `1440x900-light-tray-chosen@1x.png`, first and second versions.

### 24. An img with width and height attributes, max sizes and no auto height sits mid-frame (kind: tools)

- **Happened:** the worn photo in the gallery frame should stand on the frame's floor, but it floated with 40 px of plate under the jeans. Its `height` attribute (1073) was clamped by `max-height: 100%`, its width by `max-width: 100%`, and `object-fit: contain` centred the picture inside that box.
- **Do:** `width: auto; height: auto` with the max sizes, so the box is the picture, and the frame's `align-items: flex-end` puts it on the floor.
- **Evidence:** `1440x900-light-detail@1x.png`.

### 25. A sticky pill on the phone covered the size tiles on the first screen (kind: my-mistake)

- **Happened:** the card's order was name, price, colours, description, sizes, pill. The pill is `position: sticky; bottom: 0`, so it stuck to the viewport's bottom and covered the size row, which was still below the fold.
- **Do:** on the phone, the first screen holds everything buying needs, in order: counter, name, price, colours, sizes, pill. The description moves below (`order: 10`), and then the sticky pill sits at its own place at rest.
- **Evidence:** `.review/probe.mjs`: sizes at y 778 under the pill at 772 before; all in view after (`390x844-light-rest@1x.png`).

### 26. Invented names collide more often than not in fashion: 16 of the first 21 were taken or too close (kind: design)

- **Happened:** a web search for each proposed name found, among others, a Sorbe Ltd. trademark for women's jackets, Jinsun's "Veyra" jacket, Jacquemus' "Ovalo" sunglasses, By Parra's cargos for "Parro", Cherry Los Angeles beanies for "Cherri", Cordera's bucket hat for "Corda", and Taavi and Tavik sling bags for "Tavvy".
- **Do:** search every name against its own product type ("name" + the garment), not just the name. Expect two or three rounds. The 21 names that passed are in `docs/PROGRESS.md` (P1).
- **Evidence:** the searches of 2026-11-06, listed there.


## P2: the rail moving (2026-11-06)

### 27. Two hangers can never share the arm: give the arm to one piece at a time by the rail position (kind: design)

- **The problem:** the front piece leaves along the arm, and the next one arrives along it. If both moved at once, two hangers would pass through each other on one bar, and their planes would cut across.
- **Do:** one number, u = index − rail position, places every piece. The arm belongs to u in [−0.25, 0.5): the outgoing piece takes it from 0 down to −0.25, and the incoming one from 0.5 down to 0. Pieces are exactly one unit of u apart, so they are never on the arm together.
  - The outgoing piece slides back along the arm and out along the rail to the frame's left edge.
  - The incoming one slides from the first slot to the arm's root, then out to the front, turning to face you.
  - For one instant in mid-step the front is empty, and it reads as a hand-over.
- **Evidence:** `scripts/stills/motion.mjs`, the hooks check on every frame of seven scenarios: 0 problems.

### 28. A rename by a quoted path missed the second address inside srcset (kind: my-mistake)

- **Happened:** after `public/drape` became `public/hangline`, a replace of `"/drape/` fixed every `src`, but each `srcSet` holds a second address after a comma, with no quote before it. The first still logged four 404s.
- **Do:** replace the bare path (`/drape/` → `/hangline/`), then grep for it. The still runner now logs the status and path of every failed response, so a 404 names itself.
- **Evidence:** `.review/try`, first and second runs.

### 29. Pieces fading into the depth still have boxes: they crossed into the panel (kind: design)

- **Happened:** the pieces at the far end of the line take the wall's tone (they are never see-through), but their boxes reached 2 to 8 px past the panel's edge during a step. The filmstrip check caught it on frames 14 and 15.
- **Do:** hide a queued piece beyond u = visible + 0.25. Check boxes against the panel's text edge (its padding), because the wall runs on under the panel's own box (LESSONS 22).
- **Evidence:** `.review/p2/light-report.json`: 0 problems after the change.

### 30. A leaving piece's soft shadow stayed on the wall after the piece had gone (kind: design)

- **Happened:** at mid-step the outgoing piece is at the frame's left edge, far from the wall, so its shadow is the wide far mask, thrown down and right into the frame. It showed as a grey patch beside the empty front.
- **Do:** a piece leaving through the left edge takes its shadow with it: the shadow fades over the last part of its way out (a shadow is not a garment, so it may fade).
- **Evidence:** `.review/p2/filmstrip-light-step.jpg`, frame 12, before and after.

### 31. A hard limit on the swing shows as a flat top when the push is big (kind: design)

- **Happened:** picking a piece four places ahead, or reversing mid-move, pushes the pendulums harder than one step does. Clamped at 3°, they rode the limit for several frames and stopped like a hand on a hanger.
- **Do:** keep the pendulum's own state free, and draw `3 · tanh(swing / 3)`. The angle approaches 3° smoothly and never flattens. One step draws about 1.2°, a chain of three 2.5°, and a big pick 2.8°.
- **Evidence:** `.review/p2/light-report.json`, `maxSwingDeg`.

### 32. Filmstrips in virtual time: stop the frame loop and advance the springs by hand (kind: tools)

- **Do:** the review page sets `__HL_REVIEW__`, and the engine is exposed as `window.__hl`. The proof script stops its animation frames (`manual = true`), then for each frame calls `frame(1/60)`, which advances and paints, reads its checks from the DOM and takes a screenshot.
- **Why this way:** real-time capture lets a slow screenshot stretch the motion. In virtual time every run gives the same 60 fps frames, and every frame is checked, not a sample.
- **Evidence:** `scripts/stills/motion.mjs`. Two runs gave identical `frames.json`.


## P3: up close and buying (2026-11-06)

### 33. The queue steps aside to the left, behind the front piece: to the right it would cross the panel (kind: design)

- **The brief's picture:** the queue slides back along the rail and out of frame at the right.
- **Here:** the wall runs under the panel (LESSONS 22), so the frame's right edge is the far side of the panel. A queue leaving to the right would pass under the detail's text and controls, which V3 forbids.
- **Do:** the queue slides the other way along the same rail, as one opaque train, behind the front piece and out through the frame's left edge. The rail line stays, and the panel has the right of the room to itself. One number (`aside`, a spring of about half a second) drives it, in the same paint as the rail.
- **Evidence:** the flows check "only the front piece is drawn" after opening, and `.review/p3/filmstrip-*-open.jpg`.

### 34. Esc never arrived after a click on a picture: listen on the document while something is open (kind: my-mistake)

- **Happened:** a click on the zoomable close-up (a plain div) left focus on the page's body. The component's own `onKeyDown` never heard Esc, so the zoom stayed and the flows test failed.
- **Do:** while anything is open (zoom, size guide, bag, detail, the tray's panel), a document listener handles Esc and closes the innermost first. Arrow keys stay on the component, which takes focus when the rail is pressed, so a host page's arrows are never taken.
- **Evidence:** `scripts/stills/flows.mjs`, "Esc: closes the zoom first, the detail stays".

### 35. The small shadow masks loaded before the photographs and showed as dark smudges (kind: my-mistake)

- **Happened:** in the first frames after load, the room showed blurred dark garment shapes: the near and far masks, about 10 KB each, decoded long before the 60 to 100 KB photographs.
- **Do:** a piece, its contact shadow and its wall shadows are drawn only once its photograph's `decode()` resolves (not `onLoad`, which a cached picture can miss before hydration, L-NK3G). The front piece and the first four in the queue get `fetchpriority="high"`, the rest `"low"`.
- **Evidence:** the flow video's first frames, before and after.

### 36. A gallery picture that fades in with its plate is a ghost over the wall (kind: design)

- **Happened:** the detail's parts rose into place with a fade. The gallery's plate fading in let the wall show through the worn photograph for a quarter of a second, the reference's fault V12 in a new form.
- **Do:** text may fade, but the gallery never does. It rises 18 px, opaque on its opaque plate, inside the panel's clip reveal, and on closing the clip takes it away whole.
- **Evidence:** `.review/p3/filmstrip-light-open.jpg`, before and after.

### 37. Filming a 3D page: captures block it, video drops frames, and a fresh browser warms up first (kind: tools)

- **Captures:** back-to-back `Page.captureScreenshot` calls took about 110 ms each on this laptop's Iris Plus. They also held the page to about 30 animation frames a second, so the filmstrip measured the camera, not the component.
- **Video:** Playwright's `recordVideo` does not block, but it drops frames under load. Frames placed by their count drift from the real time; they must be placed by their own timestamps (`CAP_PROP_POS_MSEC`). Even then, single video frames can show odd in-between states. A slow-motion capture of the same pan (16 frames at a tenth of the speed, through DevTools' `Animation.setPlaybackRate`) showed it smooth and one-way.
- **Warm-up:** the first 3D page in a fresh browser stalled for 1.3 to 4.7 s (shaders and first raster). A second page did not stall.
- **Do:** run the checks inside the page on every animation frame, with nothing capturing. Film the run as a video for the eye. Load the page once, untimed, before any timing.
- **Evidence:** `.review/probe3.mjs`, `probe4.mjs`, `probe6.mjs`; `scripts/stills/flows.mjs`.

### 38. Playwright will not click a size tile that is aria-disabled, which is focusable on purpose (kind: tools)

- **Happened:** the sold-out tile is `aria-disabled="true"`, still focusable, and explains itself when chosen, as the brief asks. Playwright's actionability checks count `aria-disabled` as disabled, and the click waited until its timeout.
- **Do:** keep the product as it is. In the test, click that tile with `{ force: true }`.
- **Evidence:** `flows.mjs`, "sold out: M explains itself".

## P4: the tray (2026-11-06)

### 39. A tag placed in viewport units lands in the wrong place inside a host's section (kind: my-mistake)

- **First attempt:** the tray's tag sat under its piece with `translate(-50%, 4.5vw)`.
- **Happened:** the offset follows the window, not the tray. In a section half a window wide, or in UpFork's 390 px frame on a desktop, the tag drifts away from its piece. The phone needed its own `15vw` override, which is a sign the rule was wrong.
- **Do:** place the tag in the tray's own percentages, from the piece's `place` (17% below its centre, never past 92%). The component's layout follows its own width, never the window's (L-WN64).
- **Evidence:** `.review/p4/1440x900-light-tray-hover@1x.png`.

## P5: everywhere (2026-11-06)

### 40. A picture's ready callback painted with the first render's closure: every piece at one point (kind: my-mistake)

- **Happened:** on a phone the scene measured 0 px tall in the stills. Each photo calls `onReady` once decoded, and that callback had been made once, holding the `paint` of the first render, whose geometry came from before the scene was measured. A late picture repainted the whole rail from that stale geometry.
- **Do:** keep the latest paint in a ref (`paintRef.current = paint` on every render) and have the stable callback call `paintRef.current`. A callback that must stay the same object for `memo` must never hold state.
- **Evidence:** `room.tsx`, `onReady`; `.review/p5/size-390x844-rest.png`.

### 41. A page lock with overflow hidden widened UpFork's 390 px frame by its scrollbar (kind: my-mistake)

- **Happened:** opening a piece set `overflow: hidden` on the root. In the preview frame, which has classic 15 px scrollbars on a desktop, the bar went away and the page grew 15 px wider under the open sheet, then shrank back on closing (L-VVST).
- **Do:** pin the body instead: `position: fixed`, `top: -scrollY`, full width, and keep `overflow-y: scroll` on the root while the page had a bar. On release, put the scroll back where it was.
- **Evidence:** `scripts/stills/everywhere.mjs`, "frame 390: a piece opens fully and the frame's width holds" (375 → 375 px, 15 px bar).

### 42. In a 3D room the world's own box sits in front of the queue and catches its pointer (kind: not-in-docs)

- **Happened:** hovering or clicking a queued piece did nothing. The pieces hang behind z = 0, and the `.hl-world` box (and the wall plane) at z = 0 is in front of them for hit testing, though it draws nothing.
- **Do:** `pointer-events: none` on the world, the wall, the piece links and the hooks, and `auto` only on the pictures. Hit testing in 3D follows depth, not DOM order.
- **Evidence:** `hangline.css`, the hit-testing block; the touch test "a tap on a queued piece brings it to the front".

### 43. The front photo's clear margin covered the queue beside it: hit test the garment's outline (kind: my-mistake)

- **Happened:** after 42, the queue still could not be hovered at 1440 px. The front piece's photo is a rectangle with a clear margin round the garment, and that margin lay over the visible edges of the next three pieces. Every point on them hit the front piece.
- **Do:** the photo pipeline writes each garment's outline (`photo.outline`): per band of rows, the leftmost and rightmost solid pixel, widened by about 1% of the width, as the points of a CSS `polygon()`. A transparent span with that `clip-path` is the only part of the photo that takes the pointer, and `clip-path` limits hit testing as well as painting. Without an outline (a shop's own photos), the whole photo answers as before.
- **Evidence:** `.review/probe12.mjs`: before, 12 of 12 points over piece 3 hit piece 0; after, the queue's visible parts hit their own pieces. `flows.mjs`, "queue: a queued piece can be pointed at".

### 44. A landscape phone (844 × 390) is a short wide screen, not a narrow one (kind: design)

- **Happened:** by width alone, 844 px took the stacked layout, and the 390 px height left the scene a strip with the panel below it, off screen.
- **Do:** a window from 560 to 1100 px wide that is at least 1.6 times as wide as tall takes the wide layout. Below 720 px tall the wide layout goes short (`data-short`): a lower top bar, a compact panel that scrolls inside itself, and `justify-content: safe center`, so a panel taller than the room never loses its top.
- **Evidence:** `.review/p5/size-844x390-rest.png`, `size-1280x630-rest.png`.

### 45. Contrast on real pixels must skip what a scrim covers, and the muted grey needed one step darker (kind: tools)

- **Happened:** the pixel measurement (L-SB37) counted the rail's text under an open sheet's scrim, which no one can read or use, as failures. Once those were out, the muted grey over the plaster's light patches still fell under 4.5:1 at its worst 1% of pixels.
- **Do:** measure only text that is topmost at its own centre (`elementFromPoint`). Darken light `--hl-muted` from `#5f5b55` to `#56524c`. The lowest now is 5.20:1 (the line under the hover tag, light, 1440 px).
- **Evidence:** `scripts/stills/contrast.mjs` and `contrast.py`, 22 states, 0 failures.

### 46. A fast flick threw the rail six pieces: cap the throw (kind: design)

- **Happened:** touch velocity from the events' own timestamps is honest, and a quick flick is fast. Thrown by speed alone, the test's flick ran the rail on by six pieces, and the shopper lost the one they were looking at.
- **Do:** the throw adds speed × 0.22 s, but never more than three pieces past where the finger let go.
- **Evidence:** `motion.ts`, `release`; `everywhere.mjs`, "touch: a sideways swipe on the scene moves the rail".

### 47. axe refuses role="dialog" on an aside (kind: tools)

- **Happened:** the tray's panel was an `<aside role="dialog">`, and axe reported `aria-allowed-role`: the role overrides the landmark.
- **Do:** a `<div role="dialog">`. The panel beside the rail that only introduces the tray stays an `aside`.
- **Evidence:** `everywhere.mjs`, the axe group, 24 states, 0 violations.

### 48. The phone's second station scrolled the page sideways: clip it, do not hide it (kind: my-mistake)

- **Happened:** on a phone the two stations sit side by side in a grid, and the tray, waiting off to the right, gave the page a full screen of sideways scroll.
- **Do:** `overflow-x: clip` on the stations' box. Unlike `hidden`, `clip` makes no scroll container, so the page's own vertical scroll and the sticky pill bar keep working.
- **Evidence:** `everywhere.mjs`, "nothing out of the screen, no sideways scroll", 14 sizes × 5 states.

### 49. A review page that waits for every image never finishes: lazy ones never load (kind: tools)

- **Happened:** the stills harness waited for every `<img>` to decode. The no-script fallback list's pictures are `loading="lazy"` and hidden, so they never load, and `__done` never came.
- **Do:** wait for the pictures that will load (not `loading="lazy"`, or in view).
- **Evidence:** `scripts/stills/harness.tsx`.

## P6: performance (2026-11-06)

### 50. A per-frame opacity on a child of a moving 3D piece re-rasters the piece: give it its own layer (kind: not-in-docs)

- **Happened:** during the rail's moves the GPU ran about 3,180 raster jobs (1.0 to 1.3 s of GPU time) for only some 230 paints. Each queued piece's tint (the wall-coloured veil that sets it back by light) changes its opacity every frame. As part of the piece's layer, every change meant a new raster of the piece, photo and all.
- **Do:** `will-change: opacity` on the tint, and `will-change: transform, opacity` on the wall shadows, which also change every frame. In an A/B on the same moves this cut raster jobs to about 336 and GPU raster to 120 to 180 ms. The hint on the pieces themselves added nothing and can pin a layer's raster scale, so it is left off. The front piece is as sharp as before (Laplacian variance 576 against 443 for a piece that travelled from the queue).
- **Evidence:** `.review/probe14.mjs`, variants A to E; `.review/p6/ab-front3-A-vs-D.png`.

### 51. Chrome frees a station that waits off screen: hint its transform to keep its layers (kind: not-in-docs)

- **Happened:** while the tray was shown, the page had 5 layers instead of 130. The rail station sat wholly off screen with a static transform, outside the area Chrome keeps painted, so its layers were freed. The pan back created and rastered 69 layers again, among them a 2805 × 1629 px wall plane, with frames up to 100 ms. The other way round, the tray could not be rastered before its pan.
- **Do:** `will-change: transform` on both stations. Chrome then keeps an away station's layers, and rasters a station that is about to come in ahead of time. The pan back went from 69 new layers to 18 repainted ones, and its longest frame from 83 to 17 ms (warm).
- **Evidence:** `.review/probe16.mjs` (LayerTree paint counts per move), before and after.

### 52. Filter and blur transitions on parts without their own layer repaint the whole tray (kind: my-mistake)

- **Happened:** choosing an accessory lifts it, blurs and moves its shadow, and dims the other six with `filter: brightness() saturate()`, all as 0.3 s transitions. None had a layer of its own, so every frame repainted the tray, oak surface and all: frames of 80 to 150 ms.
- **Do:** `will-change: transform` on each link, `will-change: transform, opacity, filter` on the shadows and `will-change: filter` on the pictures. The compositor runs the transitions.
- **Then:** one long frame (50 to 133 ms) was left in about half the runs. The tray sets back to `scale(0.96)` as a piece is chosen, and at the end of that transition Chrome rastered the tray layer again at its new scale, oak surface included. `will-change: transform` on the tray's wrapper keeps the raster it has. The same choice measured 4 of 4 clean, against 2 long frames in 4 without the hint, and the look is unchanged.
- **Evidence:** `scripts/stills/perf.mjs`, "choose an accessory"; `.review/probe22.mjs`.

### 53. A fresh browser compiles the GPU's shaders on first use: warm up every move, and report cold apart (kind: tools)

- **Happened:** the drag's first frame took 83 to 333 ms in some runs and 17 ms in others. With no CPU task over 25 ms, the trace showed the GPU process busy for up to 130 ms. The same drag in three fresh pages of one browser measured 83, 17 and 17 ms, and 17 ms every time with the hover tag hidden. The first time the tag's text and blurred shadow are drawn, the GPU compiles their shaders, and the warm-up page had never shown the tag.
- **Do:** the warm-up page runs the whole move set once, untimed, and then each budget is measured in a fresh context. `--cold` skips that warm-up and gives the first-use cost, reported beside the warm numbers. A visitor's Chrome keeps its shader cache across sites and sessions, so cold is the worst case, not the common one.
- **Evidence:** `.review/probe17.mjs`; `.review/p6/perf-warm.log` and `perf-cold.log`.

### 54. The tint's mask loaded each photo a second time, at full size; DevTools' cache switch doubled it again (kind: my-mistake)

- **Happened:** every garment front was fetched twice in the first view. The `<img>` chose its file from the srcset, and the tint's CSS mask named `photo.src`, the largest file. The measurement also had the cache turned off, which keeps a page from sharing even one in-flight download between two uses of the same file.
- **Do:** the mask is set from the decoded picture's `currentSrc`, the file the browser already chose, written straight onto the tint before the piece is first drawn. A first visit is measured in a new browser context, whose cache starts empty, never with the cache turned off.
- **Evidence:** `.review/p6/perf.json`, `images`: 30 requests and 1,495 KB before, 583 KB after all the P6 changes.

### 55. The tray's pictures were in the first view's bytes: load them on intent, and pan only once they are decoded (kind: design)

- **Happened:** the tray is off screen until the shopper asks for it, yet its seven pictures, their shadows and the 1800 px oak surface (about 216 KB) loaded with the rail.
- **Do:**
  - The tray mounts when the shopper heads for it: hover, focus or touch on the Accessories switch, or a piece's detail, where "wear it with" leads to the tray.
  - The pan waits until every tray picture and the surface are decoded, at most 700 ms, so the tray never arrives half drawn (L-KEX9).
  - The switch shows the press at once.
  - A piece whose picture is later than the wait stays hidden until it is decoded.
- **Evidence:** `hangline.tsx`, `setCategory` and `trayWait`; `tray.tsx`, `onReady`. The flows' pan checks, opaque on every frame, pass.

### 56. The wall relief at 2400 px was an upscale of a 2048 px scan (kind: my-mistake)

- **Happened:** the relief was the first view's largest file (518 KB) and its LCP element. The scan it comes from is 2048 px wide, so 2400 px only added bytes.
- **Do:** 1600 × 1000 at WebP quality 66: 193 KB. Laid over the wall with soft-light, the screen differs by at most 4 levels in 255 (mean 0.3) at DPR 2.
- **Evidence:** `.review/p6/wall-old-vs-new.png`; `scripts/photos/surfaces.py`.

### 57. A preload of the LCP background made the phone slower: it competed with the scripts (kind: tools)

- **Tried:** React's `preload()` for the wall, which is a CSS background the browser finds only once the stylesheet has applied.
- **Happened:** at 1440 px nothing changed. On a phone with a 4x slower CPU, LCP went from 1.9 to 2.4 s to 2.3 to 3.2 s. On a phone the LCP lands when the room is drawn after hydration, and a high-priority wall took bandwidth from the scripts.
- **Do:** no preload. Measure an LCP change on the slowest profile before keeping it.
- **Evidence:** the two `perf.mjs --only load --runs 5` runs, before and after.

### 58. A phone's first measurement is made in the server's wide layout: lay out the room only from a scene measured in its own layout (kind: my-mistake)

- **Happened:** on a phone with a 4x slower CPU, two full renders of the room took 342 and 319 ms. The first was drawn from the scene's size in the wide layout, the only one the server can render. It was thrown away as soon as the phone layout applied, and it also requested pictures at the wide layout's sizes.
- **Do:** the scene's size is stored with the layout it was measured in (the root's `data-mode` and `data-short`). The room is laid out only when that matches the current layout, and a layout effect measures again as soon as the new mode is in the page, before it paints. The phone then does one room render, and its first-view pictures fell from 815 to 627 KB.
- **Evidence:** `.review/probe19.mjs` (trace of the phone load); `hangline.tsx`, `layoutKey`.

### 59. The server's markup is the wide layout: a phone showed the wide top bar, and without scripts it showed nothing (kind: my-mistake)

- **Happened, with scripts:** until hydration, a phone showed the top bar in its wide layout: "Your bag" wrapped, and the lamp crowded the switch.
- **Happened, without scripts:**
  - At 390 px the component was 56 px tall, the bar alone. The demo page lets it grow with its content on narrow screens, but the never-measured wide layout places its parts absolutely.
  - At 1440 px the panel still showed swatches, sizes, the pill and the switch, none of which work without scripts.
- **Do:**
  - Until it has measured itself, the root carries `data-unmeasured`. Under `@media (max-width: 699px)` that gives the top bar its phone layout from the first paint, so nothing in it moves when the measured mode arrives (L-5XZP). The phone's layout shift went from 0.0004–0.001 to 0.
  - Without scripts, a narrow screen flows (the list, then the words), and every control that needs scripts is hidden.
- **Evidence:** `.review/probe18.mjs` (the phone load as stills); `scripts/stills/nojs.mjs`.

### 60. The switch's underline animated its width: layout on every frame (kind: my-mistake)

- **Happened:** the underline under Clothing and Accessories slid with `transform` and `width` transitions. The width ran layout on every frame of the pan, and the layer Chrome made only for the move pulled a 1440 × 837 px area into it.
- **Do:** one transform, `translateX(x) scaleX(width)` on a 1 px line, with `will-change: transform` from the start. The old `data-at` rules, which nothing set any more, are gone.
- **Evidence:** `.review/probe16.mjs`, "pan".

## P7: finish (2026-11-06)

### 61. On a tablet the pill sat below the window, and the check only looked sideways (kind: my-mistake)

- **Happened:** in the stacked layout (700 to 1099 px wide) the panel under the scene is 40% of the room, 282 px on a 1024 × 768 window. The piece's words, sizes and pill are taller. Centred in a box that clipped, they spilled both ways: the counter and the arrows went behind the scene, where the stage took their clicks, and the pill went below the window, with no scroll to reach it. On a 1024 × 768 laptop or a 768 × 1024 tablet nobody could buy. P5's "nothing out of the screen" check measured only sideways overflow, so it passed.
- **Do:**
  - The band scrolls itself: `justify-content: safe center` and `overflow-y: auto`, with the thin indicator the other panels use.
  - Its words block keeps one height there (21.2em, the tallest piece measures 21.1em), so nothing under it moves between pieces.
  - The check now reaches every control of the view on top, at every size, the way a person would: it scrolls the control into view, tries each position of its scroll box, and requires the control to be the topmost thing at its own centre.
- **Evidence:** `scripts/stills/everywhere.mjs`, "every control can be reached", 140 of 140; `.review/p7/stacked-1024.png` before.

### 62. The phone card relied on the page's scroll, which the page lock stops (kind: my-mistake)

- **Happened:** an open piece on a phone is a card from the bottom, laid out to scroll with the page. Since P5 the page behind it is locked while it is open (lesson 41), so the card's colours, sizes and pill sat below the screen: no swipe and no wheel moved them. Every earlier check missed it. The stills are not locked. The P5 touch test scrolled the window with the detail closed. The flows run at 1440 px.
- **Do:**
  - The card is `position: fixed` from under the top bar (26svh down) to the screen's bottom, and scrolls itself (`overflow-y: auto; overscroll-behavior: contain`). It sits at z-index 9, below the size guide and the bag.
  - On a phone, the stations drop P6's `will-change: transform`: a hinted transform makes the station the box a fixed child is placed in.
  - The card's grid takes its own height (`flex: none`). With the card now given a height, `flex: 1` had squeezed the gallery and the words on top of each other.
- **Evidence:** `.review/probe29.mjs` (one swipe moves the colours from 701 to 364 px); `scripts/stills/vite-host.mjs`, "the piece goes in the bag" at 390 by touch.

### 63. The bag's lines ran under its footer on a short screen (kind: my-mistake)

- **Happened:** on 320 × 568 and on a landscape phone, the bag's list (`flex: 1; min-height: 0`) had no overflow rule, so its lines were drawn under the subtotal and the checkout pill.
- **Do:** the list scrolls between the title and the footer.
- **Evidence:** `.review/p7/bag-844.png`; the reach check on "bag" at every size.

### 64. Text that never moves, measured: layout boxes summed up the chain, with 1 px of rounding allowed (kind: tools)

- **Do:** `scripts/stills/reflow.mjs` watches every animation frame of every move and compares the layout box of each visible text and control from one frame to the next. Text that changes while it is out of sight, and elements that arrive or leave, do not count.
- **Pitfall 1:** `offsetLeft/Top` are relative to the `offsetParent`, which changes while a parent animates. At first every step looked like a 300 px jump. Summing the offsets up the chain gives the position against the page, and transforms are not in it.
- **Pitfall 2:** each level of that chain is rounded to a whole pixel, so a chain that changes can flip the sum by 1. Every height above the sizes stayed exactly the same while their summed top went from 605 to 606 and back. A move of 1 px or less is that rounding.
- **Evidence:** `.review/probe33.mjs`; `reflow.mjs`, 24 of 24 at 1440 and 390.

### 65. A deep link failed hydration: the server prerenders the page without its query string (kind: my-mistake)

- **Happened:** in the dev build, in StrictMode, `/?piece=…` raised "Hydration failed because the server rendered HTML didn't match the client". The first client render read `window.location` and started open; the prerendered page could not see the query, and started on the rail.
- **Do:** the start state comes from props alone, the same on the server and the client. A layout effect then reads the address once, after hydration and before the first paint, and opens the piece (or the accessory). The engine, created in a passive effect, takes its start from a ref the layout effect sets.
- **Evidence:** `scripts/stills/hydration.mjs`, 12 of 12 (the store, a phone, deep links, a short window, a tablet); `vite-host.mjs`, "a deep link opens its piece".

### 66. UpFork's importer takes what `registry/` imports and nothing else: the stylesheet, the data and the demo's page were left behind (kind: tools)

- **Happened:** the first run of the site's own `planImport` took the component's 14 code files and left out everything the preview needed:
  - `hangline.css`, "a stylesheet nothing imports": the Next app's layout imported it, not the component;
  - the demo data in `src/data/` ("outside registry/"), and with it every garment and accessory picture ("the code doesn't use it: no import, path or url() names it");
  - the demo page's styles and fonts, which lived in `app/globals.css`, `app/layout.tsx` and the review harness.
- **Then:** with the data moved in, `garments.ts` was 106,711 characters, over the 100,000 a file may have. 35,000 of them were tiny base64 previews (`lqip`) the component never uses.
- **Do:**
  - The component imports its own stylesheet.
  - The demo store lives beside it in `registry/ellund/` (data, page styles), and its demos import it relatively, with their own `@fontsource` fonts.
  - The export lays its JSON out compactly (whatever fits in 100 characters on one line) and leaves the previews out: 62,465 characters.
  - Run the importer on a clean copy (the ZIP unpacked). On the working folder it hashes every still and video under `.review/`, and timed out.
- **Evidence:** `scripts/import-check.mjs`: 18 files, 3 demos, 78 assets (5.41 MB), no warnings; the code scan ok with no findings.

### 67. A picture that failed was still drawn: decode().catch() treated a failure as ready (kind: my-mistake)

- **Happened:** the builder's posters load the pictures over http from an https page, so Chrome blocks them as mixed content (Floodlit's lesson 71). The garments still hung on the rail, as broken-image icons with their alt text in 3D. Every "decode before showing" in the component was `img.decode().catch(() => undefined).then(show)`: a failure counted as ready.
- **Do:** `settle(img)` resolves to whether the picture really loaded.
  - `decode()` resolving means yes.
  - A rejection is checked against the picture itself, since `decode()` also rejects in a 0 × 0 window (L-G4HZ): `complete` with a `naturalWidth` means yes, `complete` without one means no, and a picture still loading is waited for.
  - A piece whose picture failed stays out of sight, and so does a tray piece. A colour whose picture failed is not swapped in.
  - Pictures rendered only in the browser (gallery, "wear it with", bag, thumbnails) get `onError` → `data-failed` → hidden, so the plate tone shows.
- **Also from the posters:** the preview and the card open on the first demo, and the importer puts one named `default`, `index` or `basic` first. The store demo is now `default.tsx`; as `store.tsx`, the card showed the section demo.
- **Evidence:** `scripts/stills/everywhere.mjs`, the "broken" group: with a garment's front, the picture of a back and a tray piece blocked, no visible picture is a broken one, 4 of 4.

## P8: the second batch of pictures (2026-11-10 to 11)

### 68. A clip hanger's clips stand above its bar: find the hook point under the hook, not at the highest wood (kind: my-mistake)

- **Happened:** the trousers hang on clip hangers: a flat wooden bar with a metal clip at each end, the hook in the middle. The hook point was "the top of the thick part under the thin steel", which is right for a coat hanger's apex. On a flat bar the highest thick part was a clip, so g13-back's and g14-front's hooks landed at x 0.35 and 0.36 instead of 0.5.
- **Do:** the hook is always the highest part of the key. When the apex found is further than about 60 px from it, look for the neck only in a band under the hook, and take the hook's x from the stem just above the wood. The four coat hangers checked against it, and g01 to g12 in the full run, kept exactly the hook points they had.
- **Evidence:** `photos-work/pipeline-p8.log`, before and after; `scripts/photos/cutout.py`, `hook_point`.

### 69. Grey steel on a grey backdrop keys away, and takes the bar it holds with it (kind: my-mistake)

- **Happened:** the clip hanger's rods, thin steel grey on grey, keyed away as backdrop. That left the wooden bar as a part of its own, apart from the garment, and the cleanup that drops stray parts dropped it. g13-back and both g14 views lost their bar entirely; g13-front kept it, floating above the clips with a gap.
- **Do:** a per-file `keep` box in `set.json`, over the bar, the rods and the clips' tops. Inside it a looser key (2.5 / 3.5 / 3.5) is added after the cleanup, so the open no longer erases the thin rods, and only where it joins a sizeable part (the bar, the clips, the garment), so backdrop noise stays out (L-S3AR: when a part crosses the backdrop's value, seed it).
- **Evidence:** `.review/p8/trouser-tops.png` before, `trouser-tops-fixed.png` after. The rods come back faint and broken in places, which is on Ramin's list.

### 70. A low-colour garment close to the backdrop's grey: keep it out of the backdrop fit, and key it by colour alone (kind: my-mistake)

- **Happened:** the washed sage hoodie (g05) came out full of holes, in the front, the back and the worn view. It sits at L 52–60 on a backdrop of 57.7, with a colour (a* −6, b* +5) of about 8. The fit's strict first pass, chroma 10 or more, missed it. The refit then took the hoodie for backdrop, so the fitted grey turned green, and the final key marked half the real backdrop as material and cut holes in the hoodie. Lowering the chroma limit alone made it worse: the hook point landed in the frame's top row and `steel_top` crashed on an empty strip.
- **Also:** these pictures have a soft glow behind the garment, lighter than the smooth backdrop the fit can follow. With the usual light limit it keyed as a grey halo round the figure (g05b-worn, g14-worn).
- **Do:**
  - Give such a picture a `not_backdrop` box over the garment with a margin, so the fit never sees it.
  - Key it by colour alone: light and dark limits of 25, chroma 3.5. The neutral glow then stays backdrop.
  - Check `photos-work/check/` for every new picture: the numbers in the log looked plausible while the cut-out was half missing.
- **Evidence:** `.review/p8/cuts-night.png` before, `g05-fixed2.png` after.

### 71. Trousers the backdrop's exact grey cannot be keyed: drop them, and do not crop instead (kind: tools)

- **Happened:** in g05-worn the model's light grey sweatpants measure L 55.2, a* 0.4, b* 0.1, against a backdrop of 54.8, 0.2, 0.3: the same colour. No limit separates them (L-S3AR). A crop at the hoodie's hem was tried first, and broke the backdrop fit: the frame's bottom edge became the figure, so the fitted backdrop was dark (L 21 to 30) and the hoodie lost its middle.
- **Do:** the product in that view is the hoodie, so drop everything below its hem with a `drop` box. The cut-out is the same as a crop, but the backdrop fit still sees the whole frame.
- **Evidence:** `photos-work/pipeline-p8.log`; `.review/p8/g05b-worn.png`.

### 72. Chins at the top edge of the worn views: drop a band under them, as at P0 (kind: design)

- **Happened:** eight of the new worn views show the model's chin at the top edge, and g05-worn a sliver of lip. The brief allows no faces, and at P0 g01b-worn's chin was cut off with a 30 px crop.
- **Do:** a `drop` band from the top to just under each chin: 30 to 54 px, measured per picture. g11, g13 and g14's worn views show no face.
- **Evidence:** `.review/p8/worn-tops.png`; `set.json`.

### 73. Light thrown through a ring keys as material inside the hole: fit a circle to the hole and clear it (kind: tools)

- **Happened:** the three silver rings (a06-top) light the backdrop inside each ring, so patches of it, lighter than the fit, keyed as material and hung inside the holes as grey blobs. A higher dark limit took off the soft shadows but not these.
- **Do:** a per-file `clear_holes`. Every part of the backdrop that the piece encloses is a hole; fit the smallest circle round it and clear everything inside, 3 px short of the ring's inner edge. The ring keeps its own pixels.
- **Evidence:** `.review/p8/cuts-fixed4.png` before, `a06-fixed.png` after. The rings' outer edge still shows some grey, on Ramin's list.

### 74. Wider pieces moved the line's far end into the panel's words: a parting must close again before the end (kind: design)

- **Assumed:** the hover parting (each piece behind a hovered one moves back along the rail by 6% of the scene's height) was safe, because P5 and P7 checked it against the panel with the first batch of pictures.
- **Happened:** with the new pictures, the contrast check failed on one state of 22: 1440 × 900, light, the pointer on the third queued piece, with the store on its first piece. The twelfth piece, the Kestro bomber, is one of the widest fronts (1016 px of 1088). Moved back, its wall shadow fell over the first letters of the description, 3.27:1 against the 4.5 needed. At rest the same words measured 6.01:1, and a sweep of all 14 rail positions at rest passed.
- **Why:** the far end of the line is what comes near the panel, and its reach depends on the widest piece that happens to be there. Moving the whole tail back by a fixed amount spends the margin the layout left at rest.
- **Do:** let the parting close again towards the far end: the piece just behind the hovered one moves back fully, and the shift shrinks to nothing at the last drawn place (`room.tsx`). The line still opens where the pointer is, and its end never moves. Check contrast at every rail position, not only the first: a different piece is last each time.
- **Evidence:** `.review/contrast/1440x900-light-hover-bg.png` (before, shadow at the words), `.review/sweep2/1440x900-light-hover-i0-bg.png` (after). The sweep, a scratch copy of `contrast.mjs` over every index (`.review/sweep-contrast.mjs`): 1440, 1280, 1920 and 1366 wide, all 14 positions, rest and hover, light, 0 failures, lowest 5.95:1.

### 75. Fourteen different pieces cost three times the first view of four repeated ones: size the queue by what it shows (kind: design)

- **Assumed:** the first view's pictures would stay near P6's 583 KB when the stand-ins were replaced, since each place still shows one picture.
- **Happened:** 1,660 KB at 1440 × 900, against the 900 KB budget. While 10 of 14 places were stand-ins, the browser fetched each of the 4 real pictures once. Now 12 different garments are in view, and every one asked for its picture at the width it has when it faces you (`sizes` = its full width, 469 to 548 px), which at 1x picks the 946 to 1050 px file. The two pieces past the far end of the line, not drawn at all, were loaded too.
- **Why:** a queued piece is turned 70 degrees and stands back, about 0.7 of its size at the first place. The 480 px file already gives it more than one pixel of picture per pixel of screen, top to bottom.
- **Do:** a queued piece asks for 0.75 of its width (the 480 px file at 1x), and for its full size once it starts towards the front. A piece more than three quarters of a step past the last place drawn loads nothing, its shadows included, until the rail brings it that close. At that point it is still nearly the wall's tone. Each switch only turns on, so nothing loads twice (`room.tsx`). Measure the first view by kind of file, not only in total: the fronts were the 1,216 KB.
- **Evidence:** 1,660 KB before, 1,100 KB with the smaller queue, 854 KB with the far pieces waiting (`.review/firstview2.mjs`: wall 193, fronts 464, near shadows 75, far shadows 123). Stepping the whole rail (`.review/browse.mjs`): each piece reaches the front with the file its width needs (760 to 960 px, or 480 where that is enough), every far piece is loaded before it shows, no picture broken, console clean.

## Polish round (Ramin's review of P8, 2026-11-11)

### 76. Chrome draws a 3D-turned box's edges without smoothing: draw thin steel flat, as a projected tube (kind: not-in-docs)

- **Assumed:** a thin bar turned with `rotateY` would be anti-aliased like any other drawing, or at least once it stood in its own 3D world or carried a clear margin inside its box.
- **Happened:** Ramin saw the rod as stair steps on his monitor. At 400% the rail and the arm stepped along both edges at device pixel ratios 1 to 1.5 (2 and 3 hide it). Three tries changed nothing that mattered:
  - a 3 px clear margin with the steel painted in the content box, so the painted edge lay inside the box's picture: slightly softer at 1.25x, the arm unchanged, and dark specks where the arm's two faces now overlapped;
  - the bars in a world of their own, so no hook plane could split them: the same steps;
  - a conic gradient centred on the bar's vanishing point, to shade a flat tube: Chrome resolves a span of a quarter of a degree to one flat colour.
- **Why:** the steps are the edge of the turned box itself, which the compositor draws unsmoothed. Smoothing applies where a shape is painted, not where a turned layer is placed.
- **Do:** draw the steel flat, from the geometry: each bar is a round tube projected by the same camera (`room.tsx`, `Tube`). Its two edges are straight lines that meet at the bar's vanishing point, so each band of its shading is a wedge through that point. The bands are stacked from the shaded side to the lit side, each spilling past the tube, and one `clip-path` cuts the outline. Stacked bands with a shared edge would harden it (each adds its own partial pixel), and bands that only touch leave a seam of wall between them. The flat steel is one layer between the wall and the pieces, so every hook is in front of it: the hook's curl now stops at the bar's top edge, where it would pass behind (`hook.tsx`).
- **Evidence:** `docs/polish-rod-before-after.png` (Chrome, light and dark, DPR 1, 1.25, 1.5, 2 and 3, the same places before and after at 400%). Also smooth in Edge, Firefox 141, the small rail, the section, right to left and the phone (`.review/rod/`). `motion.mjs`: 0 problems in 7 scenarios, every hook on the rail line.

### 77. Firefox drew no hooks at all: an untransformed SVG inside a preserve-3d piece is skipped (kind: not-in-docs)

- **Assumed:** the rail looked the same in Firefox, since every check ran in Chrome and nothing failed.
- **Happened:** checking the rod in Firefox showed no hook on any hanger, front or queue, and the same on the committed P8 code. The hook's SVG was there, visible, 7 × 45 px, with its stroke resolved. A flat stroke in place of the gradient did not bring it back.
- **Do:** give the hook a transform of its own (`translateZ(0)`). Firefox then draws it. The rule sits under `@supports (-moz-appearance: none)`, so Chrome does not make a layer for each of the 28 hooks.
- **Also found:** Playwright's WebKit on Windows flattens the whole 3D room, before and after (the pieces face front in a row and the hooks stand above the rail). It cannot stand in for Safari on a Mac, which keeps `preserve-3d`, so Safari stays untested here.
- **Evidence:** `.review/rod/_ff-tries.png` (with and without the transform), `.review/rod/firefox/` after.

### 78. A cast shadow keyed as the hat: shade is neither the piece nor the backdrop, and the edge's backdrop is the one beside it (kind: my-mistake)

- **Happened:** Ramin zoomed into the Pellow bucket hat (a01) and saw its source backdrop round the brim. At 300% it was a grey band about 25 source pixels wide along the left of the brim: the hat's own cast shadow, L* 37 to 40 against a backdrop of 62 to 75. The key counts anything 22 darker than the fitted backdrop as material, so the shadow went with the hat. An audit of all 54 cut-outs found the same fault elsewhere: the shadows of a02, a04 and a06, the shaded gaps between the legs in six worn views and beside the sleeves of g12 and g14, and grey backdrop held in the mohair's fuzz (g10).
- **Why:** a shadow is darker than the backdrop but has the backdrop's own colour, while the hat, even in its shaded creases, is warmer (a chroma step of 12 against 1 to 4). And the edge was solved against the smooth surface fitted to the whole frame, never against what actually lies beside the outline: a shadow, a gap in shade, a vignette.
- **Do** (`cutout.py`, `pipeline.py`):
  - a `shadow` limit per file: a darker pixel whose chroma step is under it, and not deeper than `shadow_depth`, is backdrop in shade. Black trousers stay material: neutral too, but far deeper than any shadow;
  - keep those shadow pixels out of the backdrop's refit as well. The first run left them in: the fitted backdrop sank beside the hat, the plain backdrop further out then read as lighter material, and a grey blob joined the hat;
  - solve the edge against the local backdrop, averaged from pixels clearly outside, with the fitted surface only where none is near;
  - a wider solved band (`band`) for a soft material, so the mohair's fuzz becomes lilac at partial alpha, not grey;
  - a shadow can carry a little of the piece's colour (bounce light): the hat's measured 4.5, so its limit is 7.
- **Evidence:** `scripts/photos/audit_edges.py` (edge crops at 300% on the day and night walls, the tray and both plates, and a score per file): `.review/edges/before/` and `.review/edges/after/`; g10-worn's fringe score 17.8% → 0.6%, a02 4.6% → 0.9%, a04 6.7% → 3.4%. The hat before and after: `docs/polish-hat-before-after.png`. What the pipeline cannot clean is listed for a remake in PROGRESS.

### 79. An endless rail without copies: wrap each piece's place round a seam that lies where nothing is seen (kind: design)

- **Asked:** the rail must never run out; the first piece goes behind the last one, the queue is always full, and no piece ever pops in, jumps or shows twice.
- **Do:** keep one position that runs on past the ends, and give each piece one place on the rail, its index minus the position wrapped onto one turn: `[-0.55, count - 0.55)` (`motion.ts`, `wrapU`). The seam's near side is just past the left exit, where a leaving piece is already gone (u < -0.5); its far side lies past the last place drawn, where a piece has taken the wall's tone. A piece that leaves at the front therefore rejoins the rail in the depth behind the last one and comes forward out of the wall's tone, with the rail's own perspective, and no frame can draw a piece twice.
- **What has to follow the wrap:**
  - the hover parting walks the pieces in rail order, sorted by place, not by index;
  - each pendulum's delay down the queue uses the wrapped place;
  - a tap brings a piece forward by its place (`bring`); Home, End, a deep link and Back take the shorter way round (`goTo`): End from the first piece is one step back;
  - the counter rolls the way the rail went: 14 to 1 is a step on;
  - the piece a step back is the last one, at the far end: it loads once the page has loaded, so it is ready when Previous brings it in from the left, and it is not in the first view's bytes;
  - a rail of few pieces draws two fewer places than it has (the small rail: 6 of 8), so the piece that rejoins is still in the wall's tone.
- **The check's own mistake:** the first "no pop" rule judged a piece by its last drawn place. In a fast move a piece crosses the exit between two frames (from u -0.43 to -0.53), which is no pop. A piece may appear only from past an edge, and vanish only past one.
- **Evidence:** `motion.mjs`, four new scenarios (30 Next taps, 30 Previous taps, a fling across the seam each way) with three more rules on every frame (no pop, no jump, a full queue at rest): 0 problems in 11 scenarios at 1440 × 900; the counter cycles 13, 0, 1 and 0, 13, 12; the queue is 11 at every rest and never under 10 in a move. `flows.mjs`: 6 new checks (no disabled arrow at either end, Previous from 1 is 14, Next from 14 is 1, End and Home). Films: `docs/polish-films/`.

### 80. One family of controls: a scale of tokens, a solid primary at rest, and the weight the component's reset demands (kind: design)

- **Ramin's words:** the buttons are not professional at all. The "Choose a size" pill was grey (`--hl-line`) until a size was chosen, so the one button that asks for a decision read as disabled.
- **Do:** one scale every control reads: `--hl-r` (corner), `--hl-ctl-h` and `--hl-chip-h` (52 and 44 px), the controls' size, weight, tracking and case, and the primary's own colours (`--hl-cta`, `--hl-cta-hover`, `--hl-cta-ink`). The primary is solid from the start; "Choose a size" is an invitation, and a click brings the sizes forward with a small nudge and focuses the first. Ready, it says "Add to bag · €149", the price in tabular numerals. Added, the button itself turns to an outline with a drawn check. The arrows are one pair in one frame, the counter has the rail's place drawn on its hairline, sizes are chips with a struck diagonal when sold out, and every control has a hover, a press and a focus ring in the accent. A look changes the tokens, not the rules.
- **Found on the way:** the primary's label vanished, black on black. `.hl button { color: inherit }` outweighs a single-class `.hl-pill`, so the button's own text colour needs `.hl .hl-pill`. The old pill hid this because its grey fill happened to suit the inherited ink.
- **And:** the accent is no longer a prop default (`#7A2632`, which drew a maroon ring on the tray). It is the stylesheet's token, so a look sets it; a host's `accent` still wins.
- **Evidence:** the states sheet, made from real hovers, presses and keyboard focus (`scripts/stills/states.mjs`, `states_sheet.py`): `docs/polish-states-a.png`. `flows.mjs` 47/47.

### 81. Three looks as tokens on an ancestor, one of them the defaults, so the pick deletes code instead of rewriting it (kind: design)

- **Asked:** a new palette, offered as three complete looks (wall, accent, controls, day and night), switched by `?look=` on the review page only; after Ramin's pick the other two are removed.
- **Do:** look A (Gallery) is the component's own defaults in `hangline.css`. Looks B (Chalk) and C (Clay) live in the demo's `registry/ellund/looks.css`, set on any ancestor with `data-look`, overriding tokens only: the wall and its light (`--hl-pool`, `--hl-fall`, `--hl-lamp-hi`, `--hl-lamp-lo`), ink and lines, the accent, the primary's colours, the control scale (corner, case, tracking, weight), the tray's tint and the display face. Picking B or C means moving its token block into `hangline.css` and deleting `looks.css`; no rule changes.
- **The tray suits the wall without touching the pieces:** a tint layer under the pieces (`.hl-tray::before`, its colour and blend mode from the look), not a filter on the tray, which would recolour every accessory on it.
- **The night of each look is its own room,** not an inverted day: A a warm lamp on a deep warm graphite, B a cool spot on blue-black, C an amber lamp on umber.
- **A strike drawn in its own colour fooled the contrast check:** the measure hides the text and reads what is left behind it, so a sold-out size's diagonal in `--hl-line-strong` counted as background, 2.2 to 3.0:1. Drawn in the label's own colour (`currentColor`, at 60%), it belongs to the label, and every look passes.
- **Checks per look:** `HL_LOOK=b` runs any harness-based check in that look (`site.mjs` passes it to the page); `contrast.mjs` then writes `.review/contrast-b/`.
- **Evidence:** contrast on real pixels, 22 states per look, 0 failures; lowest A 5.82:1 day and 6.23:1 night, B 6.33 and 6.39, C 5.58 and 6.34. The looks sheet: `docs/polish-looks.png`.

### 82. Three faults the full run found: pictures that came late in a fast run, a wider face that wrapped, and checks that were too strict (kind: process)

- **Pictures late in a fast run:** with the rail endless, a piece entering from either end found its picture still loading in a fast run of steps, and appeared mid-rail when it decoded (motion.mjs in virtual time, screenshots only every 60 frames, so frames ran faster than the network). On an endless rail every piece comes round, so once the page has loaded, the rest of the rail loads too: two pieces, outside the first view's bytes (`room.tsx`). The check now waits for every piece before it starts, as a shopper's first run of steps would.
- **A wider face wrapped:** on a phone the card takes its words' own height. Look B's sans-serif and look C's Fraunces at the phone's 32 px wrapped the longest name, "Fadel oversized denim jacket", so the card changed height between pieces, and the demo line jumped 33 px (`reflow.mjs`, 19 of 24). B's phone name is 25 px and C's 26 px; measured, the widest name is then 301 and 333 px of the card's 358.
- **A look is also a layout:** two more faults came from the looks' faces, not from their colours. B's spaced capitals pushed the bag past the screen's edge at 390 px (its phone bar now uses 11 px and 0.06em, measured at 16 widths from 320 to 1100). C's Fraunces made a two-line name's words block 361 px against the 354 reserved, so the centred panel moved 3 to 4 px in a step (C reserves 24.2em). Run the layout checks in every look, not only the colour checks.
- **Checks that were too strict:** `motion.mjs`'s panel rule was written for the wide layout, where the panel stands beside the room; on a phone the card is below the scene, and the rule flagged every frame. It now applies only in the wide layout.
- **And a run is evidence only if nothing else runs:** checks started while my own stills, films and the production build were running timed out on a tap or a screenshot. Worse, stopping a background batch stopped only its wrapper: each batch script went on looping, so three batches ran at once until their process trees were ended by hand (`taskkill /T`). The proof is one clean run per look, with no batch of mine beside it.

### 83. The rest of an endless rail on a phone: load it on the first move, not after load; and pnpm rewrites package.json as it removes (kind: design)

- **Happened:** the polish round loaded the rest of the endless rail once the page had loaded, so a fast run of steps never met a piece still loading. On a laptop that is 200 KB. On a phone at 3x it is 786 KB, paid by every visitor, including the ones who only look.
- **Do:** a laptop still loads it after the page's load. A phone loads it when the rail first moves: a drag, a step or a tap (`room.tsx`, `rest="move"`, set by `hangline.tsx` for the phone layout). The first step still has its own reach (0.75 of a step past the last place drawn) to cover its first frames. Review pages load it at once, as if the shopper had moved, so the motion check starts from a loaded rail.
- **Evidence:** on the production build at 390 × 844 at 3x, nothing more loads in 3.5 s untouched; the first step brings the 786 KB. The motion check of the loop on a phone: 0 problems in 4 scenarios.
- **And a tool:** `pnpm remove` takes the package out of the lockfile, but also rewrites `package.json`: the keywords on one line each, the devDependencies sorted. To keep the diff to the one line, put the old `package.json` back without that line, and check that the lockfile still agrees with `pnpm install --frozen-lockfile` (offline it failed on a missing metadata file, so online).

### 84. What a buyer gets is not what the build keeps: export-ignore the history, and prove a comment cleanup changed no code (kind: process)

- **Happened:** at the listing step, a grep of the ZIP's files for private words found the build's history in it: `docs/` (progress, lessons, picture plans with this machine's paths), the review checks, and code comments that cite lessons, phases and the polish round. Hangline had no `.gitattributes`, so `git archive` took everything committed; Floodlit and Pacewall leave `docs/`, the listing files and their QA scripts out.
- **Do:** a `.gitattributes` with `export-ignore` for what does not ship. Rewrite the shipped comments without the build's references, and prove it changed no code: a minified bundle of every entry and the minified CSS, hashed before and after, came out byte-identical. The photo scripts' default source moved from a path on this machine to `photos-source/`; that one was a real code change.
- **And:** a buyer's `PHOTOS.md` lists what ships and how to make more, not who made what in which phase; the record stays in git history.

### 85. The local importer passing is not the site saving it: run the server's own save check, RegistryCode.Analyze (kind: tools)

- **Happened:** Ramin imported the ZIP in Admin → Products and the editor refused to save: `components/ellund/ellund.css:10:1 "html" styles every page of the buyer's site, not just your component` (`styles-global`). The rule was the demo store's `html, body { margin: 0; background }`. Every local check had passed: the site's planner (`planImport`, through `import-check.mjs`), the code scan (`builder/scan.mjs`) and the preview build (`builder/build.mjs`). None of them runs the save's validation.
- **Why:** the save (`SourceCodeService.SaveAsync`) runs `RegistryCode.Analyze` on every file, demo-only ones included, and its stylesheet check (`RegistryStyles`, `CheckScope`) refuses any selector without a class, id or attribute of the product's own, unless the rule holds only custom properties (so `:root { --hl-… }` passed).
- **Do:** `import-check.mjs --save-json=<file>` writes the plan as the editor saves it. A test, `scripts/ProductSaveCheck.cs`, copied into the site's `backend/tests/Upfork.Domain.Tests/` for the run (a no-op without `SAVE_CHECK_JSON`; not committed to the site), runs `RegistryCode.Analyze` on it and writes every problem: `SAVE_CHECK_JSON=<file> dotnet test tests/Upfork.Domain.Tests --filter ProductSaveCheck`. On the shipped ZIP it found that one problem and no other. The page's margin and background now live on the demo app's own `<body>` (`app/layout.tsx`, the app's shell, which the importer leaves out) and in the stills harness; `.ell-page` carries its own background. After the fix: 0 problems; the preview build's posters before and after compared.
- **And:** the scratchpad had lost half of yesterday's unpacked ZIP, so the planner found no code and the check passed on nothing. Unpack the ZIP afresh for every check.
