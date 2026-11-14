# Lessons: Swivel

What I did not know before building this, written down as it happened, first attempts that failed included. Each entry says what was assumed, what happened, why where it is known, what to do instead, and the evidence. `kind: design` marks design experience; the others are `tools`, `not-in-docs` or `my-mistake`.

Read first and not repeated here: the kit README's "Found while building the samples", Floodlit's and Pacewall's P0 lessons, and L-1D5M, L-46AG, L-1ZTV, L-9VVE, L-7GKR from UpFork.

## P0: photographs

### 1. From this laptop without a VPN, only Wikimedia answers (kind: tools)

- **Assumed:** at least one of the usual free photo sites would answer, so the count for Ramin could cover them.
- **Happened (2026-11-06, about 14:30):** the Cloudflare trace said `loc=IR`. `curl` gave status 000 after about 2.2 s for Pexels, Unsplash, Pixabay, Burst and StockSnap, for their image CDNs (`images.pexels.com`, `images.unsplash.com`, `cdn.pixabay.com`) and for the Pexels and Unsplash APIs; Freepik, publicdomainpictures.net and the Openverse API timed out at 12 s. `openverse.org` and rawpixel answered 403. `commons.wikimedia.org` and `upload.wikimedia.org` answered at once.
- **Do:** test every source in one loop before planning a search, and write the list down: it decides what can be measured at all and what must wait for the VPN. Floodlit's lesson 1 (read `loc=` first) still comes before this.
- **Evidence:** the loop's output in this session; `docs/PROGRESS.md`, P0.

### 2. Python's own certificates fail on Wikimedia where curl works (kind: tools)

- **Assumed:** `urllib` in Python 3.13 would read the Commons API like any HTTPS page.
- **Happened:** `ssl.SSLCertVerificationError: certificate verify failed: certificate has expired` on `commons.wikimedia.org`, while `curl` (Windows' schannel and the Windows certificate store) got `200 OK` for the same URL. Python here verifies against `certifi` 2025.10.05, not the Windows store.
- **Why (not proven):** the chain the server sent was judged against a bundle that differs from the system's. Only the difference was measured, not which certificate.
- **Do:** on this laptop, fetch from scripts through `curl` (`subprocess`), or give Python the system store. Never turn verification off.

### 3. The Commons API answers a burst with plain text, not JSON (kind: tools)

- **Assumed:** ten searches in a row, half a second apart, were polite enough for an anonymous client.
- **Happened:** after about ten calls in thirty seconds, every call, even a tiny one, returned the text "You are making too many requests to the API." with status 200 and no JSON, so `json.loads` failed with `Expecting value: line 1 column 1`. It answered again after about a minute, with a `User-Agent` that names the project and its site, at one call every four seconds.
- **Do:** pace Commons at one call every few seconds, send a descriptive `User-Agent`, and check the first byte (`{`) before parsing, waiting and retrying when it is not.

### 4. In a two-photo turn the narrowest frame is always an end: the side photo decides the "one third" rule (kind: design)

- **Assumed:** "never thinner than about a third of its front width" (V9) would be a rule about the animation, met by easing the turn well.
- **Happened:** drawn as the prompt says, the front photo revealed by cos θ and the side photo by sin θ, the visible width is `W cos θ + D sin θ` for a front width W and a side width D. That is `√(W² + D²) · cos(θ − φ)`, which over 0–90° is smallest at one of its ends: W at the front, D side-on. In between it is wider than both, up to `√(W² + D²)`. Easing only changes when each width is shown, never which widths are shown, so no easing can make the turn thinner than the side view. The rule holds exactly when D ≥ W/3, which is a rule about the photographs.
- **Measured on the reference (sheet 08, f229 against f238):** a hoodie side-on is about 0.4 of its front width (about 62 px against 136 px on a 2× crop), because the hood and the hanging sleeve give it depth. A flat shirt or a slip dress in true profile is far thinner (my estimate, from the hanger's thickness and a hanging shirt's drape: about 0.15–0.25), which brings back V9's sliver at rest.
- **The reference's own sliver** comes from the other route: one photo scaled by cos θ, which goes to zero at 90°.
- **Do:** settle the side view's angle and the garments' bulk at P0, before any image is made: either garments with depth only, or a near-profile view (about 65–70°) that keeps every piece above a third and shows enough of its front to recognise it (V3). Put it to Ramin; it is his choice.

### 5. Commons search returns scanned books for "hanger": filter to bitmaps first (kind: tools)

- **Assumed:** a file search on Commons for `"on hanger" filew:>1199` and similar would return photographs of clothes.
- **Happened:** of 429 unique hits from ten such searches, 251 were PDFs and 15 DjVu files, scanned books, patents and newspapers whose full text mentions a hanger. The first contact sheet of 58 had no garment at all, only book covers, carpets, metal trouser clips and patent drawings.
- **Do:** add `filetype:bitmap` to every Commons search for photographs, and drop non-image extensions before downloading a single thumbnail: it cut the list from 429 to 163 before anything was fetched.

### 6. "Hanger" is also a sword and a tube station (kind: tools)

- **Assumed:** with documents filtered out, `hanger` would mean clothes hangers.
- **Happened:** the bitmap searches brought back hunting hangers (short swords) and daggers by the dozen, Hanger Lane station in London, wartime uniforms, and many empty wooden hangers with shop names burnt in. Of 432 photographs, about 60 showed a garment at all.
- **Do:** search for the garment and the way it is shown (`"on a hanger" shirt`, `coat "white background"`), never the bare object word, and exclude the other senses (`-sword -dagger -station`).

### 7. Matched views exist only on museum stands, not on hangers (kind: design)

- **Assumed:** somewhere among free photographs a shop or a photographer would have shot one garment on a hanger from the front and from the side.
- **Happened:** on Commons, the only matched front, side and back series of one garment are museum records shot on dress forms and stands (an army coat in four views, a gown in five), with collection numbers and insignia. A garment on a form stands with its shoulders filled out; on a hanger it falls from two points. Its side view is wider and its hem hangs differently, so a form photograph cannot pass for a hanging piece on a rail. Single front views on hangers were 4 of 432, none with a side view.
- **Do:** count matched series, not single photographs, for a turn between two views. Shops that sell on hangers photograph the front only; museums photograph every side, but on forms. A product that needs a garment turning on its hook needs pictures made for it.

## P0, waiting for the pictures: the photo pipeline on stand-ins

Floodlit's and Pacewall's pipelines matte with PyMatting. It is not installed in any Python on this laptop, and `files.pythonhosted.org` timed out at 11 s (pypi.org itself answered), so no wheel can be fetched without the VPN. The backdrop here is known everywhere (one mid grey), so Swivel's pipeline estimates alpha from it directly. The stand-ins are synthetic (`scripts/photos/standins.py`): sage and khaki at the backdrop's own lightness, near black, butter yellow, fuzzy mohair, a slip dress with gaps under its straps, a steel hook nearly the backdrop's grey, a 1.5° tilt, a vignette.

### 8. A gap between a sleeve and the body was filled in opaque grey (kind: my-mistake)

- **First attempt:** fill holes in the key smaller than 0.2% of the picture, on the idea that small holes are folds that came close to the backdrop's colour and large ones are openings under straps.
- **Happened:** on the review sheet, a thin grey line ran down both sides of the sage hoodie, opaque on the light surface and the dark. Where the gap between the sleeve and the body narrows to 1–2 px, the key bridges it; the closed-off part becomes a small hole; the hole was filled, so the backdrop's grey became fabric.
- **Why:** size does not separate fabric from backdrop. A sleeve gap is small and long; a strap opening is large; a fold the colour of the backdrop can be either.
- **Fix:** shape and texture decide. A hole with no pixel 3 px or more from its edge (thinner than about 5 px) is a gap and stays open. A thicker hole is filled only when its core has a weave: a 5×5 standard deviation of lightness more than twice the backdrop's. Fabric is textured; the backdrop is smooth.
- **Evidence:** sage hoodie, 9 holes kept, 0 filled; the lower, open part of the gap now shows the surface through it. Review sheet `review/masters-sheet.png`.

### 9. Two attempts to un-mix a gap narrower than a pixel made a garment see-through (kind: my-mistake)

- **Assumed:** where the gap closes to under a pixel, the mask is solid, and those pixels are a blend of fabric and backdrop. A pixel on the straight line between the backdrop and the fabric beside it, inside a thin valley of "how much fabric", could take its share as alpha, and a shadow in a fold, darker than both, would lie off that line and stay opaque.
- **Happened:** 109,143 of 408,528 interior pixels of the sage hoodie went below full alpha. A garment close to the backdrop's colour has whole shaded areas on that line. The second attempt allowed only thin chains joined to the real backdrop. It never reached the closing apex of the gap, and it left see-through specks beside the gap (880 pixels).
- **Fix:** none, on purpose. The rule is removed. A hair-thin seam where a sleeve meets the body is a lesser fault than any see-through pixel (V10: no garment may be see-through in any frame). Whether the AI pictures have such gaps at all is checked when they arrive.
- **Do:** never let colour alone make interior pixels transparent on a garment near the backdrop's colour; count what a rule changes inside the garment before looking at what it fixes at the edge.

### 10. A see-through rim and a haze, both invisible on the sheet, found by counting (kind: design)

- **Assumed:** with the edge estimated in a band 4 px either side of the key, the rim would be a clean antialiased edge.
- **Happened:** a count of partial-alpha pixels more than 3 px from any clear pixel found 945–10,372 per master. Two causes. Inside the key, the weave projected to alpha around 0.9 up to 4 px in: a faintly see-through rim on every garment. Outside it, backdrop noise projected onto the fabric's colour gave alpha 0.02–0.2 up to 4 px out: a haze. On a 300 px thumbnail neither shows.
- **Fix:** fabric more than 2 px inside the key is opaque; outside it only the 2 px next to it can be partial, and alpha under 0.08 there is zero. The rim count fell to 0–1,141, all of it where a gap closes to under a pixel, in mohair fibres, or in a real 4 px gap the stand-in drew between a clip bar and a waistband.
- **The gate that came out of it** (`scripts/photos/seethrough.py`): partial pixels more than 6 px inside the 50% contour, gaps included, can only be see-through fabric; that count must be 0, and it is 0 on all ten stand-ins. The rim count is listed for a look, not as a gate, because a closing gap and mohair are rightly partial.

### 11. "Fill 85% of the height" erases every garment's real length (kind: design)

- **Assumed:** the pictures' own scale would carry the garments' sizes onto the rail.
- **Happened:** every prompt asks for the garment and its hanger to fill about 85% of the picture's height, as catalogue photographs do. So a cropped mohair cardigan (about 48 cm on its hanger) and a midi slip dress (about 118 cm) arrive the same height. Drawn as they come, the rail would show every piece at one length, which is half of V3 ("fifteen pieces read as five") all over again.
- **Fix:** `scripts/photos/garments.json` holds a length in cm per garment, from the hanger's top to the hem, and `export.py` scales each picture from it (detail 3.0 pt per cm, rail 4.8 px per cm at 2×). The front and side of one piece get one scale from the same length, so they also join.
- **Note:** the lengths are nominal (size M as it hangs) and are Ramin's to correct.

### 12. Join a turn's two photos at the hook and the hem; check the shoulders, and make the check fail on purpose (kind: design)

- **Assumed:** front and side would be aligned by "the hook point and the shoulder line", as the brief says.
- **Happened:** the hook is a point both views share, and a garment turned on its hook hangs to the same hem, so the hook places a pair and the length scales it. The stand-ins' sides were drawn at 0.96–1.02 of their fronts and came back at 1.019–1.041 (each within 0.4% of the inverse). The shoulder line is view-dependent. Measured against the front's width, a near profile's narrower top reached the mark lower (5.6–7.5 px "off" at 2×), and a clip hanger's bar counted as shoulders (16.8 px). Measured in each view as where the outline spreads past twice that view's hanger neck, the good pairs agree within 0.6 px. Trousers skip it: only the hook and the hem join there.
- **Do:** a check that only ever passes proves nothing. Planted faults: a side with shoulders 25 px lower and a shifted colour (caught: 10.1 px, Delta E 10.2), and a colourway whose outline drifted (caught: IoU 0.916 against 0.998 for a true one). `scripts/photos/pairs.py`.

### 13. Hang the piece by physics: its centre of mass straight below the hook (kind: design)

- **Assumed:** levelling a cut-out means making its hanger horizontal.
- **Happened:** a hanger is mostly hidden inside the garment, and a side view's hanger is edge-on, so there is often no horizontal line to measure. But a hanging garment at rest has its centre of mass directly below the pivot, in any view. The pipeline turns each picture about its hook until the alpha-weighted centroid is straight below it. The stand-in drawn 1.5° off measured 1.64–1.71° (its drawn shape is not quite symmetric) and was turned back; measured again on the master, 0.01° and −0.02° remain.
- **Why it matters beyond levelling:** the component's pendulum swings about the same hook. A cut-out whose centre of mass is not below its hook would hang crooked at rest and swing about a wrong axis.

### 14. A picture checker should fail only what breaks the product (kind: design)

- **Assumed:** every rule in the prompt file is a reason to remake a picture.
- **Happened:** the first checker called any backdrop that varied by more than 4 L "uneven, remake". The pipeline fits the backdrop as a smooth surface, and the stand-in with a 13 L vignette cut out cleanly (no see-through pixel, no halo). Each needless remake costs Ramin a generation and a chance of a new fault in the garment.
- **Fix:** `check_incoming.py` sorts its findings into misses (name, shape, resolution under 1200 px, cut off, no hook, a backdrop far off or strongly uneven, a colour that changed between views, a side under a third of the front) and notes (Drape's 1600 px, the 85% fill, a mild gradient). It says plainly what it cannot see: logos, letters, faces, the side's facing, whether it is the same garment. Those come from the contact sheet, by eye.

## P0: Ramin's first pictures (33 of 97, 2026-11-06 16:34)

### 15. The thin-hole rule opened denim and a zip, and the see-through gate could not see it (kind: my-mistake)

- **Assumed:** a hole in the key thinner than about 5 px is a sleeve gap the key bridged at its mouth, never fabric (LESSONS 8), and a gate that counts partly clear pixels deep inside the outline catches any see-through fabric (LESSONS 10).
- **Happened:** on the first real pictures every cut-out "passed" (deep 0), yet the outline overlay showed fragments inside the garments. Counting enclosed clear holes: g04-front 1043 holes (6353 px), g04-side 770, g04-back 184, g01b-front 83 along its zip. Faded threads and seams in light denim, and a pale zip tape, came within 6 ΔE of the light grey backdrop; the thin-hole rule kept every one open. The gate's `deep` count cannot see a hole that is wholly clear: its own outline surrounds it.
- **Why:** the stand-ins had no grey detail inside a garment, so the rule never met one. And the gate measured the soft edge of an outline, not the outline's topology.
- **Fix:** in `pipeline.key`, a hole stays open only as an *opening* (4% of the garment's height long, a core 3 px from its edge, the backdrop's own colour within its noise: under a strap, between legs) or a *mouth* (1.5% long and within 6 px of the backdrop outside: a gap the key bridged). Everything else is filled. `seethrough.py` gains `specks`: enclosed clear holes that are neither, outside the outline's 3 px antialiased ramp, counted against an eight-connected outside (a corner notch is not a hole). Must be 0.
- **Failed on the way:** (a) a length-only rule filled the stand-in's armpit gap and still let a planted 40×1 seam pass as an "opening"; (b) measuring a hole's width on its tight crop found no edge, so a 1 px seam read as wide. Padding the crop by one pixel fixed it.
- **Evidence:** real holes 1043 → 0 specks on all 15 masters; three planted faults in a copy of g04-front (a 3×3 hole, a 40×1 seam deep inside, a 30×30 haze at alpha 140) all fail the gate (exit 1); stand-ins unchanged except as below. Dark-surface crops of the denim and the zip at 100%: solid.
- **Known cost:** the sage stand-in's 1–2 px sleeve gap deep inside is filled again, so its thin grey line (LESSONS 8) returns on that synthetic picture. None of Ramin's first 15 has such a gap; the hoodie (g05) and the trousers are where it may appear. Look there first.
- **Do:** test a cut-out rule on a picture with grey details inside the garment (a zip, faded denim, white stitching), and count enclosed holes, not only partial pixels.

### 16. One colour measure cannot compare every garment's views (kind: design)

- **Assumed:** the median Lab colour of two views, ΔE under 6, says whether they show the same dye.
- **Happened:** the varsity jacket's side read ΔE 52 against its front: the side is mostly its cream sleeve, the front mostly green wool. Same jacket, and by eye the same colours. A palette measure (4 Lab clusters per view, each matched to the nearest in the other, weighted by share) read the varsity at 2.9, but read shiny leather's side at 7.3 and back at 6.2, where the eye and the median see 4.6 and 2.7: the clusters split on highlights, which move between views.
- **Fix:** `pipeline.colour_de` picks by the front's palette. Two clusters of 15% or more over ΔE 40 apart (green and cream, stripes) means a piece of several colours: compare palettes. Otherwise the median. Both checks use it.
- **Evidence (ΔE against the front; my eye in brackets):** g01-back 17.4 (lemon instead of butter: remake), g01b-back 8.5 (deeper blue: remake), g04-back 9.9 (lighter wash, and a longer cut without the waistband: remake), g04-side 7.1 (lighter than the front: remake), g04 front palette widest pair 12.4, g02 72.3. Passes: g01-side 2.4, g01b-side 0.9, g02-back 0.5, g02-side 2.9 (palette), g03-back 2.7, g03-side 4.6.

### 17. What the AI pictures came as, and which of it matters (kind: design)

- **Assumed:** misses at 1200 px, a backdrop away from #8C8C8C and a close-up that is not square would need remaking.
- **Happened:** most pictures are 784×1168, some sides 832×1248 (the generator's own sizes), close-ups 784×1168 or 1024×1024. Every backdrop is lighter than asked (L 70–76 instead of 58.6; g04-front 49.8) with a vignette of 9–22 L. The pipeline cut all 15 hanging views cleanly anyway: hook found in each, 0 see-through pixels, outlines aligned at the hook.
- **Fix:** the checker's "Remake" list holds only what breaks Swivel; the rest goes under "Off the prompt, usable as is". Size floors come from what the phone shows: a hanging view must hold the garment at detail@2x (length in cm × 6 px) without enlarging, and the largest asks 708 px (the dress) of masters that are 820–1017 px long; a close-up's centred square must cover the gallery at 2× on a 390 pt phone (780 px), and 784 does. Drape's 1600 px is noted for Drape.
- **Evidence:** the first checker listed 36 misses on 33 pictures; the new one lists 4, all colour, each confirmed by eye on `review/remake-sheet.jpg`.
- **Also seen by eye:** all five sides face left; no logo, letter or label; g01b-worn shows the chin at its top edge (about 25 px), cropped in the pipeline instead of remade.
- **Correction (same day):** "784 is enough" holds at 2×, the largest size the prompt ships (§4: 1× and 2× of the front in the detail). On a 3× phone the 2× file is enlarged 1.5× by the device. Whether that reads soft is measured at P1 on full-resolution stills at the size actually drawn, and reported with the numbers; upscaling or regenerating is Ramin's call.

### 18. A view in another shade can be brought back; a view of another cut cannot (kind: design)

- **Assumed:** a view whose colour drifted from its front has to be remade.
- **Happened:** Ramin hit his image tool's limit, so nothing can be remade for now. Moving each drifted master's median colour onto its front's in LCh (lightness shifted, chroma scaled, hue turned; the folds keep their own contrast) brought g01-back from ΔE 17.4 to 0.3, g01b-back 8.5 → 0.1, g04-side 7.1 → 0.1. By eye on the light surface, beside their fronts and their originals, they read as the same dye. g04-back matched too (9.8 → 0.1) but still reads as another jacket: longer, with a plain hem where the front has a waistband with tabs.
- **Fix:** `match.py` runs after the cut-out on one-colour pieces whose `colour_de` is 6 or more, and records `colour_matched` (before and after) in the master's JSON; a piece of several colours is reported, not matched. A view that differs in cut goes on hold (`slots.json` "hold"): it is not cut out or shipped, and the gallery shows the views the piece has. The source pictures are never changed.
- **Do:** check a matched view by eye beside its front before trusting the number: a match in median colour says nothing about the cut, the pockets or the length.

## P1: still pictures and the turn

### 19. A kit demo can load a font for React Native Text on UpFork: expo-font is already there, the kit's own check was the only gate (kind: tools)

- **Assumed (the prompt's worry):** `expo-font` is not in UpFork's `builder/mobile-project/package.json`, so a demo cannot register a font for `Text`; only Skia text has used a bundled font (Focus Scroll).
- **Happened:** `expo-font` 57.0.4 is installed in the kit's `node_modules` as a dependency of `expo` itself, and listed in `expo/bundledNativeModules.json`. UpFork's builder (`builder/mobile.mjs`, the `provided` check beside line 90) treats "the SDK modules Expo itself brought into it (expo-font, expo-asset…)" as provided, so it installs nothing for them, and it serves `.ttf`/`.otf` from the export. What refused it was the kit's own `unknown-package` rule: an import must be in the product's `package.json` and in the kit's.
- **Fix:** `npm install expo-font@~57.0.4` in the kit (one line in `package.json` and one in the lockfile, nothing downloaded), and the same line in the product's `package.json`. Fonts from `github.com/google/fonts` (OFL) download from here: Instrument Serif (static, 70 KB), Newsreader and Fraunces (variable only, 451 and 360 KB).
- **Still to prove:** the font in UpFork's builder itself, at P7 (the install check), not assumed from reading its code.
- **Do:** before deciding a package is missing, look in `node_modules` and the builder's `provided` rule, not only in `package.json`.

### 20. Two photos of a whole garment are not the two faces of a box: turn the front, then hand over (kind: design)

- **Assumed (the prompt's drawing):** with front and side photos, the turn is a box on its hook: the front photo foreshortened by cos θ on the leading side, the side photo by sin θ on the trailing side, a shading band at the fold, both opaque.
- **Happened, on 24-angle strips of four real pieces (`review/p1/strip-T-box.png`):**
  1. Near each end one face is a sliver, and the two outlines do not meet along a straight fold (sleeves, hems and collars differ), so the sliver floated beside the other face as a stray line.
  2. Sliding the thinner face under the other, and swapping which is on top at 45° where they do not overlap, removed most slivers. It also showed the real fault: between 35° and 55° the composite drew **two jackets side by side**, because each photo is a full view of the garment (front panel, sleeve and all), not a face of a box.
  3. A perspective turn of the front picture with a drawn edge, handing over to the side photo through a short wipe near side-on, drew one silhouette at a time. Its first edge was the front picture squeezed into a strip, which read as a second, thin jacket. The perspective also turned the wrong way, so the leading edge came forward and stood out past the side photo at the wipe.
- **Fix (`geometry.ts` `perspectiveTurn`, `piece.tsx`):**
  - The front turns with `rotateY(-φ)`: a front turning to face left brings its right edge towards you.
  - The edge is the front's own outline pushed back by 4.5% of its width, filled with its own colour darkened 30%, behind it. It follows the outline everywhere and hides behind the front at 0°.
  - φ runs from 0 until front and edge are 88% as wide as the side photo (never under a third of the front: V9).
  - Between 81° and 89° a wipe (two clipping boxes sliding with their pictures counter-moved, no animated width) hands over to the side photo.
  - Every picture is opaque in every frame. The front-only turn is the same path without the wipe, resting at 70°.
- **Evidence:** `review/p1/strip-T.png` (perspective), `strip-T-front.png` (front-only) and `strip-T-box.png` (the composite, kept as `draw: 1` for comparison). Varsity, leather, puffer and denim, each at 24 angles, 2× crops checked for detached lines.
- **Left:** at 86° a hair of the front's sleeve can still show beside the side photo for a frame. It is to be judged at speed on P2's filmstrips.
- **Do:** judge a turn on single-piece strips at 2× before the rail; a full strip of five pieces hid the two-jackets frames among the moving neighbours.

### 21. The rail's first stills: limits from outlines, tags from distance, scale from what hangs (kind: design)

- **Assumed:** pieces bunch by their hooks, every piece's tag fades as it enters the bunch, and the rail takes 45% of the height at up to 2.6 pt per cm.
- **Happened (390×844, 320×568, 844×390, 820×1180, light and dark):**
  - The hooks stayed inside the brackets but the bodies did not: side-on pieces in a bunch hung past the bracket and off the screen.
  - A neighbour standing at the bunch's edge showed its tag half faded, which read as a glitch.
  - At 320 pt a tag lay half under the sleeve of the piece in front ("Last size").
  - Today's slots are all jackets (70 cm at most), so a rail sized for a 118 cm dress left a band of empty surface under the hems, and the card an empty band below.
  - The tablet drew phone-sized pieces.
  - "Last sizes" wrapped one word per line, because a tag sat in its piece's zero-width root.
- **Fix:**
  - The bunch limit is each piece's own outline at its angle (`bunchPlace` with its reach).
  - Only the front's neighbours show a tag, on the outer side of their hook, and a tag with no room before the rail's end stays hidden.
  - The rail ends under the longest hem in the data, at up to 3 pt per cm, more on a wide rail, from the detail pictures above 3, so nothing is enlarged.
  - The card carries the description, which small phones drop first.
  - Tags get their own box.
- **Do:** test a rail's limits with the widest side-on piece at the end, and its tags on the smallest phone.

### 22. The light pool lived in the rail's box, and its foot was a seam (kind: my-mistake)

- **Assumed:** the warm pool of light and its grain belong to the rail, so they can be drawn inside the rail's own view.
- **Happened:** on a crop of the 320 pt still, a straight line ran across the screen where the rail's view ended. Above it, the grain and the last of the pool; below it, bare surface. The gradient's reach was a share of that box, so the shorter the box, the brighter its foot.
- **Fix:** Swivel draws one pool under the whole component, with its reach in points (`Pool reach`); the rail's view draws none (`pool={false}`). The strips keep their own.
- **Evidence:** the largest row-to-row step in mean brightness down the left edge, below the rail, is now 2.5 levels in all four stills (light and dark, 390 and 320), the size of the grain itself.
- **Do:** draw anything that should fade into the surface in a box that covers the whole surface, and measure the foot of every box for a step.

### 23. Metro finds a picture's density files; the kit's check wants the base file, and demos/ holds only screens (kind: tools)

- **Assumed:** a 2× and a 3× rail picture with no 1× file are enough: `require('x-rail.webp')` resolves to `x-rail@2x.webp` in Metro, and the web export built.
- **Happened:** `npm run check -- swivel-rail` reported `missing-file` on every rail picture. The kit's rule (and UpFork's import, which says the same codes) checks that the named file exists. Requiring the `@2x` name directly fails in Metro instead (`UnableToResolveError`). A second report, `demo-export`, was on the generated data in `demos/data/`: the rule reads every file under `demos/` as a screen.
- **Fix:** the export writes `-rail.webp` at 1× beside the 2× and 3× files (also right for 1× screens). The data moved to `lib/demo-garments.ts`, where the kit's products keep demo data (Filmstrip's scenes), not `demos/data/` as the prompt first named it.
- **Evidence:** `swivel-rail: ready to pack`: no problems from the rules, no type errors, web export 444 KB of JavaScript gzipped (budget 600), 90 fonts and pictures, 2.79 MB.

## P2: the rail moving

### 24. A tag may fade, but never over another piece; an edge must be cloth, not card (kind: design)

- **Assumed (P1):** a tag hanging on the outer side of its hook, fading as its piece neared the front, kept clear of other pieces. The turned front's edge filled with its darkened average colour would read as the garment's thickness.
- **Happened (the supervisor, on the P1 strips):** strip A frames 13–15 and strip B 9–11 showed "€189 New" half transparent over the yellow puffer and "€249 Last sizes" over the denim: a tag beside its hook lies over the next piece whenever the gap closes. In strip A frames 13–16 the edge behind the turning varsity read as a flat grey slab beside the cream sleeve, like cardboard.
- **Fixes, each checked frame by frame (`scripts/qa/film_check.py`):**
  1. The tag hangs centred on its own piece's reach (not its hook: a side photo's hook is off its middle), below the hanger. It is never wider than the piece at rest beside the front, and its mark wraps rather than stand out. "Last sizes" stood out past the leather's 61 pt side view until the width was capped.
  2. A neighbour's tag shows in full at rest. A rule that faded tags by depth in the bunch left one half faded at the bunch's edge.
  3. The tag waits for the rail to settle. Moving with its piece was not enough: a wider front piece leaving the middle passed 2.7 pt over its neighbour's tag mid-drag.
  4. The edge is the front picture itself, pushed back by 4.5% of its width and darkened 40% by a tinted copy, so a cream sleeve has a darker cream edge and a green body a darker green.
- **Evidence:** on the production build, five moves (a slow turn by hand, a flick across two, three chevron steps chained, a drag catching a moving rail, the rubber band past the first piece). In every animation frame, no tag at least 5% visible lay outside its own piece or under a piece drawn above it (0 hits).

### 25. Pieces slid but did not turn: a helper hid the frames from Reanimated (kind: my-mistake)

- **Assumed:** a small worklet helper, `angle()`, that read `frames.value[index]`, could be called from each of a piece's animated styles.
- **Happened:** a filmstrip of a slow drag showed the denim still facing front while it moved off to the left. Setting the rail to 3, 3.5 and 4 through the test hook moved every piece's root, but the front picture's transform stayed exactly the same at all three. Only the root style, which read `frames.value` itself, followed. The turn only caught up when React rendered after the move settled. Reanimated re-runs a style for the shared values it can see in that style's own closure. A value read inside a called helper is invisible to it, the same trap as L-YPAV (shared values hidden inside a function passed as a prop).
- **Fix:** every style reads `frames.value[index]` itself and passes the angle to helpers that capture no shared value (`thetaOf(f)`, `liftOf(f)`, `wipeAt(th)`).
- **Two traps on the way to the proof:**
  - A DevTools screencast was tried first: its frames arrive late and in bursts (a 1.2 s drag appeared to start 2.5 s in), so it cannot show when anything happened. The filmstrips now redraw recorded frames through the hook and photograph each only once the page shows that frame.
  - The kit's check failed silently to rebuild the export (`EBUSY` on `rmdir`) while a file server ran with that folder as its working directory: Windows locks a process's current folder. Films were taken from the stale export until the server served a copy by `--directory`.
- **Do:** read every shared value a style needs inside that style; prove motion on the frame itself (the DOM transform), never on the numbers that should have produced it.

## P3: up close

### 26. A shared element is drawn once only if the hand-over waits for the flight's own end (kind: design)

- **Assumed:** the copy could fly on the sheet's own `rise` (0 to 1), and the hero could take over when `rise` passed 0.9999.
- **Happened, frame by frame on the production build (`scripts/qa/flight_check.py`):**
  1. Opening was exact where the copy appeared (0.02 pt from the rail picture), but it landed 1.6–2.5 pt short. With the sheet's ease (out-cubic), `rise` is within 0.05% of the end while the time still has 8% to run, so the copy, eased on the same time, still had 1.7% of its way to go when the threshold handed over.
  2. Closing started 16.9 pt off. In the first closing frame `rise` was still 1, so the copy stayed hidden; it appeared a frame later, already 12% along.
  3. With the hand-over moved to the timing's end callback, landings were still up to 4.2 pt short on a busy machine. The callback runs in the frame that ends the timing, so the copy was never drawn at its end: the hero took over from where the copy had been a frame earlier.
  4. On the sheet's own ease the copy jumped 12% of its way in its first frame. On smoothstep it was only half way when the sheet was up, and grew in a second step (strip `review/p3/flight-1.png`, first version).
- **Fixes:**
  - The copy is shown from the first frame of a close, and until one frame after an opening's timing ends (`requestAnimationFrame` in the callback). The frame that ends the timing draws the copy exactly on its target, and the next frame swaps them in place.
  - The copy has its own ease on the same time, the standard curve (0.4, 0, 0.2, 1): a gentle start that keeps up with the sheet.
  - Only the garment leaves the rail. Its hook stays, so the rail reads as a rail with a piece taken off it.
  - Its start is the piece's own frame (place, swing angle, the rail's step back), worked out on the UI thread. That is the same number `measure()` would give, without a layout read.
- **Evidence:** 12 hand-overs per run, all within 0.02 pt, in light and dark, on a tablet's side panel and on a phone in landscape; 0 frames in which the piece was drawn twice or not at all.
- **Do:** hand a shared element over in the frame after its animation ends, never at a threshold of an eased value; give the copy its own curve.

### 27. Chrome draws a scaled layer again every frame unless it is told the transform will change (kind: not-in-docs)

- **Assumed:** scaling the rail screen to 0.94 behind the sheet (§8.1) was a cheap transform.
- **Happened:** with a sampler that reads nothing from the page, flight frames ran at a median of 34.5 ms in dark, p95 33–69 ms, worst 98–333 ms. With the step back set to 0 they ran at a median of 16.7 ms, p95 17.2 ms, worst 29.6 ms. Reanimated on the web writes the transform each frame, and Chrome drew the rail screen (14 pieces, each a stack of 3D-turned pictures) again at each new scale.
- **Fix:** `willChange: 'transform'` on the rail screen, on the web only. React Native Web passes it through (computed style `transform`), and the compositor scales the layer it already has.
- **Evidence:** flight p95 17.0 ms dark, 17.7 ms light, worst 18.7 and 30.3 ms. Rail flicks were unchanged by it (p95 26.2 ms with it, 25.4 ms without).
- **Do:** give any view whose scale or rotation is animated from JavaScript on the web `willChange: 'transform'`, and measure with and without.

### 28. The card shown and the card that took touches were two different cards mid-move (kind: my-mistake)

- **Assumed:** `pointerEvents` following the settled index was enough, because only one card is shown at a time.
- **Happened:** a script pressing "Previous" four times, 1.1 s apart, moved the rail two pieces. The card shown changes when the rail passes the middle; the card taking touches changed only when the spring settled. A press in between went to the old card hidden under the new one, which aimed the rail where it already was.
- **Fix:** each card slot takes touches as soon as it is shown, from its own reaction (only that slot renders, and its children are the same elements). The chevrons step from where the rail is heading, not from the card's own number, so quick presses chain.
- **Evidence:** two presses 300 ms apart went 3 → 1; three presses 200 ms apart went 0 → 3.

### 29. A sliding mark measured each chip inside its column, and lit labels ahead of itself (kind: my-mistake)

- **Assumed:** a chip's `onLayout` gives its place in the row, and the chosen chip's label can turn light at once.
- **Happened:** each chip sits in a column with its stock line under it, so `onLayout` gave x 0 for every chip: the mark would never have left the first. And a label turned light the moment it was chosen, while the mark was still on its way, light on the pale chip for 200 ms.
- **Fix:** the box is the column's place plus the chip's place in it. The mark is a window onto a second row of labels in the on-accent colour, slid back by as much as the mark moves, so a label is light exactly where the mark covers it.
- **Evidence:** `review/p3/chip-slide.png`, seven frames of XS to L.

### 30. The same closure trap a second time: a worklet called a callback declared below it (kind: my-mistake)

- **Happened:** the demo came up blank on the dev server: "Cannot access 'detailClosed' before initialization". The close worklet named `detailClosed`, declared further down the component. A worklet takes its closure when it is made, as L-RK0B says, and P2 had already met it with `openDetail` and `stopSwing`.
- **Fix:** every callback a worklet calls is declared before it, with a comment saying so.
- **Do:** declare every callback a worklet calls before the worklet, every time.

### 31. A new tag object per render rebuilt the whole rail whenever the detail opened or closed (kind: my-mistake)

- **Assumed:** `Piece` was memoised, so a Turnrail render cost little.
- **Happened:** the first frame of a close took 150–200 ms, and the frame an opening landed took 50–240 ms. Both were React renders from the detail's open and closed states. `RailView` passed each piece a tag made inline (`tag={{ price, was, mark }}`), a new object every render, so all 14 pieces and their fifteen animated styles each rendered again. The seven mounted cards were rebuilt too, and the gallery as well, its `box` and `hooks` made new each render.
- **Fix:** `RailView` is memoised and makes its tags once. The cards are built in a memo of what they show, with handlers that read the latest state through a ref. The detail keeps its layout and hooks as the same objects, and its callbacks are stable.
- **Evidence:** with the step back on a layer (Lesson 27), no flight frame over 30.3 ms, hand-overs included.

### 32. A colourway or the next piece is a reveal between two opaque pictures, worked out during render (kind: design)

- **Assumed (first version):** keying the gallery by colourway, so a change remounts it.
- **Why not:** that is a hard cut, and on the web a new picture can be blank for frames while it decodes.
- **Built:**
  - When the piece or colourway changes, the old page is laid over the gallery in the same render (state derived from the previous props), with its rod and the surface behind it.
  - The old page is wiped away in the direction of travel (300 ms), but only once the new page's picture reports `onLoad`, or after 450 ms if it never does. The clip slides and its picture slides back by as much, so no width animates.
  - On the rail a colourway is the same: the old front over the new, wiped once the new one has loaded.
  - It only happens with the sheet all the way up. A piece changed while the sheet is down flies in fresh, with nothing over it.
- **Evidence (`scripts/qa/swap_check.py`):** in 5 hero swaps and 1 rail swap there were 0 frames where a new picture showed bare in the frame its source changed, 0 where the wipe moved before the new picture had decoded, and 0 where a picture was undecoded with nothing over it.

### 33. A sampler that reads styles every frame makes its own slow frames (kind: tools)

- **Happened:** the same open-and-close run read p95 47–60 ms with the full sampler, which reads the visibility, box and background of several elements every frame, and much less with a sampler that records only the time and the component's own values.
- **Do:** record proofs (boxes, visibility) and timings in separate runs. `detail.mjs --light` is the timing run.

## P4: the bag

### 34. A timer set at one moment overwrote what the shopper chose after it (kind: my-mistake)

- **Assumed:** "In your bag" turning into "Add another" 1.6 s after an add could be a plain timeout that sets the pill.
- **Happened:** a script added size M, then picked L within the 1.6 s. The timer still fired, and the pill said "Add another" for L, a size never added. Choosing a size had set the pill back to "Add to bag · €98", and the timer, set before that, set it over.
- **Fix:** the timer only moves on a pill that still says "In your bag" for that piece (a functional update that checks the state it was set for).
- **Do:** a delayed state change checks that the state it was meant for is still there.

### 35. The flight to the bag: leave from what the shopper sees, land in whichever button shows, and let the button do the landing (kind: design)

- **Built:**
  - Every bag button registers itself while mounted: Turnrail's top bar, the detail's head, and a host's own with `chrome="none"`. The flight picks the detail's while the detail is up, else its own top bar's, else the host's, and measures it in the window, so a host's button anywhere on the page works.
  - The copy appears exactly over what is on screen: the gallery page in view (cut-out or photo, with its corner radius), or the piece in front on the rail with its swing angle. It does not fly mid-move, from a zoomed picture, or from a hero scrolled under the sheet's head; then only the count changes.
  - It flies 640 ms on a short arc (up, over, down), shrinking to about 22 pt by the button, turning up to 10°, and then into it (scale to 0 in the last 18%), opaque throughout.
- **Two corrections, measured frame by frame:**
  1. The bump's spring at damping 15 went 1 → 1.12 → 0.968 and back, which read as a wobble, not one bump. At damping 27 it went 1 → 1.12 → 1.00 (lowest 0.997).
  2. Releasing the held count from Turnrail's state re-rendered the whole component in the landing frame (56 ms). Now the button holds its own count (`hold()` at take-off, `land()` on landing), so a landing renders that button alone (16 ms), and the copy stays mounted, hidden, rather than unmounting.
- **Evidence (`scripts/qa/bag_check.py`, production build, light and dark):** 4 flights, each starting within 0.02 pt of its picture and ending 0.0 pt from the button's centre, never below full opacity. The count rolled 1 → 2 over 260 ms, the old number up and out, the new up and in.

### 36. Remove and Undo without the sheet jumping (kind: design)

- **The question:** a sheet sized to its content changes height whenever a line goes, and a sheet whose top jumps is a hard cut.
- **Built:**
  - A removed line is replaced in the same render by an "Undo" row of exactly its height, so nothing moves.
  - Undo puts the line back where it was, at that height.
  - After five seconds (a timer, the same under reduced motion) only that row's height folds to 0 over 220 ms, and the rows below and the sheet's top follow it smoothly.
  - The subtotal leaves the line out at once.
  - Removing the last line shows the empty bag with the Undo row above it.
- **Also:** a quantity stops at that size's stock. A sale line keeps its old price struck through under the new. A pull down on the sheet's handle or head closes it, as do a tap on the dimmed rail, Esc and back.

## P5: everywhere

### 37. On the web, `accessibilityValue` and `accessibilityViewIsModal` set nothing (kind: not-in-docs)

- **Assumed:** React Native's accessibility props reach the web the way they reach VoiceOver and TalkBack.
- **Happened (react-native-web 0.21):**
  - The rail, an adjustable with `accessibilityValue={{ text }}`, came out as `role="slider"` with no `aria-valuetext`, so a screen reader on the web heard "Garment rail" and nothing more.
  - The detail sheet with `accessibilityViewIsModal` had no `aria-modal` and no dialog role.
- **Fix:** pass the ARIA props as well: `aria-valuetext={railValue}` on the rail, and `role="dialog"` with `aria-modal` on a modal sheet. The native props stay for the phones.
- **Evidence (`scripts/qa/a11y.mjs`):** the rail reads "4 of 14, Pelnar denim jacket, €98"; the open detail is `aria-modal="true"`.

### 38. A child's explicit `pointerEvents="auto"` overrides its parent's `"none"` on the web (kind: not-in-docs)

- **Happened:** after a close, "See the piece" could not be pressed for about a second. The closed sheet was set to `pointerEvents="none"`, but its dim layer had been given `pointerEvents="auto"` (meant for the phone sheet). On the web that is CSS `pointer-events: auto` on the child, which beats the parent's `none`, so the transparent dim took every tap until the sheet unmounted.
- **Fix:** the dim inherits (`undefined`), and is `none` only beside a side panel.
- **Do:** never set `pointerEvents="auto"` on a child to mean "as usual": leave it unset.

### 39. In a right-to-left layout `flex-start` is the right edge, and a `direction` style may not take (kind: not-in-docs)

- **Happened:** right to left, every price tag sat up to 65 pt off its piece: over the piece in front, or past the screen's edge. A tag lived in a 120 pt box with `alignItems: 'flex-start'`, which in a right-to-left layout aligns to the right. Setting `direction: 'ltr'` on that box left its computed direction `rtl`.
- **Fix:** the tag is placed by its left edge (`position: 'absolute', left: 0`), which is physical in either direction.
- **Do:** anything placed from computed screen points is positioned absolutely by `left`, not by flex alignment.

### 40. Right to left mirrors the order, not the pictures (kind: design)

- **Choice:** a shop cannot show its garments flipped (a pocket or a zip on the wrong side), so right to left the rail runs the other way but every photo stays as shot.
- **What that needed:** the spacing between two hooks must add the reaches that actually face each other. Right to left the next piece hangs to the left, so it is this piece's left reach and the next one's right reach. The first right-to-left screen, using the left-to-right sum mirrored, put a neighbour's tag off the screen. The bunch limits and the tap test now use each piece's physical reaches too.
- **Also mirrored:** the top bar (the bag at the left), the counter's chevrons (drawn mirrored), the pill's "View bag" end, the swatches and chips, the gallery's paging, the bag flight's turn, and the side panel (at the left). Tested with Persian words, Persian digits and prices from `Intl.NumberFormat('fa-IR')` (`demos/cases.tsx?case=rtl`).

### 41. Beside a side panel the rail stays live (kind: design)

- **The rule (§11):** on a tablet, and on a phone in landscape, the detail is a side panel, "with the rail still visible and live".
- **Built:**
  - The piece stays on its hook while the copy flies into the panel from over it. A piece hidden from a live rail would pop back the moment the rail moved.
  - The panel follows the piece the rail settles on, revealed as in LESSONS 32.
  - The dim is lighter there, takes no touches, and the panel is not modal.
  - The rail, not the screen, slides over so the piece in front stands in the middle of the free side. Sliding the whole screen pushed the store's name, the heading and the card off the left edge.
  - Tags fade within 12 pt of a screen edge instead of showing cut in half.
- **Evidence:** the flight into the panel and back, left to right and right to left, all hand-overs within 0.02 pt; 0 texts cut off or overlapping on 820 × 1180 and 1024 × 1366 with the panel open.

### 42. Checking the screens by script: text boxes, clipping, a text-size stand-in, and contrast from pixels (kind: tools)

- **What worked (`scripts/qa/screens.mjs`, `contrast.mjs`):**
  - every visible text's box tested against every other on the same layer, and against its own width and the screen's edges;
  - each box first clipped by the scrolling boxes around it (text scrolled under the fixed pill had read as overlapping it, and as 2.8:1 contrast against it);
  - contrast taken from the screenshot: the text's colour against the most common colour in its box that is not near its own.
- **The stand-in for the phone's text size:** CSS `zoom` on React Native Web's text elements, since the web build cannot read `fontScale`. It found the real faults (tags at 1.3×). But zoom also scales a text's explicit width and offsets, which `fontScale` does not, so "Swipe the rail" read as cut and as lying over the name. Read its findings by eye.

### 43. A price on a tag must never wrap (kind: design)

- **Happened:** at 320 pt, "€139" wrapped inside a narrow side-on puffer's tag as "€13 / 9", and at 1.3× text "Last sizes" broke as "size / s".
- **Fix:**
  - The tag measures its price's own unwrapped width, and its mark's longest word, in a hidden copy beside it (inside the tag's box the copy wrapped too). It shows only if both fit inside its padding, with a point to spare: at the exact edge, rounding wrapped it.
  - Its words grow with the phone's text size only to 1.15× (`maxFontSizeMultiplier`): the card under the rail says the same in full.
  - A mark may wrap between words.

### 44. A rail inside a scrolling page: let the browser have the vertical drag (kind: tools)

- **Gesture Handler on the web** sets `touch-action: none` on its view, so a finger landing on the rail could not scroll the page around it (§11 section mode). With `touchAction="pan-y"` on the rail's and the card's detectors, the browser takes a vertical drag (the pan receives `pointercancel` and the rail stays put), and a sideways one still moves the rail.
- **Proof, and its limit:**
  - A real touch swipe sideways moved the rail two pieces. A vertical one ended in `pointercancel` with the rail unmoved, and the wheel over the rail scrolled the page 240 pt.
  - Headless Chrome could not synthesise a finger scroll of the page at all, even on its own text, so the finger scroll itself is left for a real phone.

### 45. Moving the mount window mid-move mounted pieces mid-flick (kind: my-mistake)

- **Happened:** with 40 pieces, the window of mounted pieces moved whenever the front passed three pieces from its centre. Each move mounted new pieces (fifteen animated styles and three pictures each) in the middle of a flick: a 172 ms frame.
- **Fix:** the window moves when the rail settles, a render at rest. Mid-move it moves only if the front comes within four pieces of its edge.
- **Still open, for P6:** with 27 pieces mounted, a flick runs at a median of 25.6 ms (16.7 ms with 14 pieces), because every mounted piece's styles are worked out every frame.

## P6: performance

### 46. On the web a moving rail costs what the browser re-lays and Reanimated re-writes: give it layers, settled numbers and stacking by rank (kind: not-in-docs)

- **Assumed:** with every motion on Reanimated's side and no React renders, a drag would run at 60 fps on the web.
- **Happened (production build, installed Chrome):**
  - A slow drag ran at a median of 23.9 ms a frame, p95 55.8 ms, with four frames of 54–116 ms.
  - A trace put 4.7 ms a frame in Chrome's `Layerize`, plus 7,800 paints in 2 s: the rail was repainted and re-layered every frame.
  - A CPU profile put the hottest script in Reanimated's web style writer. For every animated view, every frame it runs, it merges the whole previous style and converts it again: about 250 views a frame here.
- **Why, part by part:**
  1. Each piece's root, its wipe clip boxes and its tag moved by 2D transforms on boxes that were not layers of their own, so each move repainted them.
  2. A piece's `zIndex` came from its distance to the front, which changed on nearly every frame for every piece. Each change is a new stacking order: repaint and re-layer.
  3. Opacity changes on boxes not marked as changing opacity kept Chrome off its direct update path.
  4. Every style read the rail's frames itself, so every one ran on every frame, even for a piece deep in a bunch whose angle never changes.
- **Fixes:**
  1. `willChange: 'transform, opacity'` on the web for every moving box in a piece (root, clips, the boxes inside them, tag, hook curl), and on the rail screen (LESSONS 27). Not on still layers: marked too, the opening's first frame grew.
  2. `zIndex` by rank (1000 minus the place in distance order), which changes only when two pieces swap, at the half-way points.
  3. Each piece derives the numbers its styles need (turn angle, bunch depth to 0.005, shadow lift, swing to 0.01°, tag opacity and place) as shared values of their own. A shared value set to the number it already holds tells no one, so away from the front those styles stop running. The root, which moves, still runs every frame.
- **Evidence:**
  - Over a slow drag, script went from about 1,020 to 440 ms, and `Layerize` from 4.7 to 3.0 ms a frame.
  - Frame p95 on production: drag 55.8 → 19.0–20.4 ms, flick 24.9 → 17.4–18.9 ms, step 23.1 → 17.6–19.5 ms, close 16.8–17.6 ms, the bag flight 17.8–19.3 ms.
  - 40 pieces (front ±10 mounted): flick median 34.7 → 16.7 ms.
- **Do:** on the web, measure the trace before the code: style writes, paints and layering are where a many-layered component spends its frames.

### 47. Measuring motion budgets: only the frames that move, the browser's own long frames, renders by hook, and a server that gzips (kind: tools)

- **What gave honest numbers (`scripts/qa/perf.mjs`, `trace.mjs`, `profile.mjs`, `netperf.mjs`):**
  - **One sampler per run.** A second sampler loop left running from the move before halved every interval (medians near 0 ms).
  - **Moving frames only:** a frame counts when the rail's position, the sheet's rise or the bag copy's time changed since the frame before.
  - **Long frames:** `long-animation-frame` entries that overlap those frames.
  - **React renders:** counted through the opt-in test hook, Turnrail's and the card slots' separately.
  - **Idle:** animation frames requested (`requestAnimationFrame` wrapped) and DOM changes over 4 s, after every timer has run out. "View bag" lasts 4 s, and an earlier idle window caught it.
- **The first view needs a server that compresses.** The review server sent the JavaScript as is, 2 MB; a site sends 472 KB. A small Node server that gzips (`gzserve.mjs`) changed the first piece on fast 4G from 3.1–3.5 s to 1.9–2.8 s. It must key its cache by the file's time: once it served an old `index.html` that pointed at scripts no longer there.

### 48. The first view and the opening: the front first, the rest when it is up (kind: design)

- **First view (§13 loading, §14 2 s):**
  - At first only the front and two on each side are mounted, so their pictures are asked for first. The rest fill in once the front's picture has loaded, or after 1.5 s.
  - On fast 4G with a cold cache and gzip, the first piece showed at 1.9–2.4 s, median about 2.15 s.
  - What is left is start-up: the scripts arrive at about 1.1 s, and evaluating the main bundle takes about 0.5 s on this busy machine.
- **The opening:**
  - The tap that opens a piece mounts the sheet, and mounting all five gallery views made that one frame 138 ms; the flight then started a frame late.
  - The other four views now mount once the sheet is up: 115 ms.
  - The flight's own frames run at about 17 ms. The tap's mount remains, before anything moves.

### 49. A tag also waits for its piece's swing to calm (kind: design)

- **Happened:** after three quick chevron steps the swing reached its 3.2° cap, and a neighbour's tag, turned with its piece, reached 0.6 pt past the piece's still outline while it swung: 5 frames in P6's re-run of P2's checks. In P2 the swing had peaked at 2.7°.
- **Fix:** a tag's "resting" also needs its piece's swing under about 1°. The tags come in a moment later, as the swing settles.
- **Evidence:** the chain and rubber-band moves again: 0 tag faults, hooks 0.001 pt, thinnest piece 0.355 of its front.

## P7: demos, docs, listing and the checks

### 50. UpFork's importer drops the @2x and @3x pictures (kind: not-in-docs)

- **Assumed:** the folder ships `name.webp` and `name@2x.webp`, Metro picks the right one for each screen, and the importer keeps both, since the kit's `missing-file` rule asks for the base file.
- **Happened:** UpFork's own planner (`planMobileImport`, run by `scripts/qa/import-plan.mts`, and again by a scratch script that searched the whole plan) on the folder: 115 entries, 44 of them density files. The plan holds 17 files, 3 demos, 46 assets (every one a 1x base file) and 6 skipped entries, none of them a density file. The 44 are not even listed as skipped, so the form would not say they were left out.
- **Why, as far as read:** the planner's `resolve` turns `require('…/g01-front.webp')` into the base file when it exists. It falls back to `@2x`, then `@3x`, only when the base file is missing. A density file is therefore never a used asset.
- **So:** a listing made from this folder shows 1x pictures on every screen. On a 2× phone the garments are drawn at half their sharpness. It is Ramin's decision: change the planner in irinlayer to keep the density files next to their base file, or ship 2x pictures as the base files (larger downloads on 1x screens).

### 51. `git archive` follows the machine's `core.autocrlf` (kind: tools)

- **Happened:** `npm run pack` writes the ZIP with `git archive`. This machine has `core.autocrlf=true` system-wide, and the first ZIP's text files had CRLF line endings. §17 requires none.
- **Fix, without touching any git setting:** set the option for the one command only, `GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=core.autocrlf GIT_CONFIG_VALUE_0=false npm run pack -- swivel-rail`, then count CR bytes in every text file of the ZIP (0).

### 52. The builder's posters cannot reach a local asset server, and take no data: assets (kind: not-in-docs)

- **Assumed:** a job whose assets point at a local server (`http://127.0.0.1:4818`), with that origin in `posters.allow`, would draw the garments, since the builder's guard and policy both let an allowed origin through.
- **Happened:**
  - The build passed, and both posters drew every garment as the failed-picture silhouette.
  - With every picture as a `data:` address the build failed: "`../assets/garments/g01-front.webp` doesn't exist". `assetModules` makes a module only for an `http(s)` address, so the require is left unresolved.
- **Why (a 1-minute probe with the builder's own guard and an `<img>`):** Chrome refused the request: "Permission was denied for this request to access the `loopback` address space". This is Chrome's Local Network Access. The posters' page comes from `https://preview.upfork.invalid`, a public address, and Chrome stops such a page from reaching loopback whatever the page's policy says. With `--disable-features=LocalNetworkAccessChecks` the same picture loaded.
- **So:** on UpFork's server the assets come from `https://upfork.dev`, a public address, so this applies only to local tests. `scripts/qa/builder-run.mjs` runs the builder unchanged with that one Chrome feature off. The posters then drew every garment in view, light and dark (`review/p7/posters-builder.png`).

### 53. Say where a file came from only from evidence (kind: my-mistake)

- **Happened:** I wrote in `PHOTOS.md` that `assets/noise.png` was "generated by our own script (`work/swivel-rail/scripts`)". When I went to cite the script, there was none: the tile most likely came from a one-off command in an earlier session.
- **Fix:** `scripts/photos/noise.py` now makes the tile from a fixed seed (64 × 64, black or white at alpha 5), the shipped file is its output, and the row names that script.
- **Rule:** a provenance line is written after the source is opened, never from memory.

### 54. A prop in the types must do something (kind: my-mistake)

- **Happened:** `filters` was still in `TurnrailProps` from P0's API sketch. Filters were never built: the demo store has one category, and §7.5 makes them optional. A buyer could pass it and nothing would happen.
- **Fix:** the prop is gone, and the README and LISTING say nothing about filters. The final report names them as not built.

### 55. A count is a word too (kind: design)

- **Happened:** in P7's right-to-left purchase (`review/p7/rtlbuy.png`, Persian labels) every word and price was Persian, with Persian digits. The bag button's badge and the bag line's quantity still showed a Latin "1".
- **Fix:** `labels.count(n)` (default `String(n)`) now draws the badge, its roll and each quantity. A Persian app passes its own digits there, as `cases.tsx` does.

### 56. `React.Ref` breaks when two copies of React's types meet; a ref object does not (kind: not-in-docs)

- **Happened:** the kit's own `tsc` passed, but UpFork's install check (`builder/check.mjs`, a fresh Expo app, strict) stopped at `controls.tsx:348`, `<Pressable ref={focusRef}>` with `focusRef?: React.Ref<View>`. The error was "Two different types with this name exist, but they are unrelated", down to `VoidOrUndefinedOnly`.
- **Why:**
  - Gesture Handler 2.32 depends on `@types/react-test-renderer`, which depends on `@types/react` at `*`.
  - The check installs the product's packages in a folder of their own, beside the app, so npm fetched the newest `@types/react` there, next to the app's 19.2.18.
  - React Native's `Pressable` takes its `ref` type from one copy, and the global `React` namespace came from the other.
  - `Ref<T>` includes a callback type marked with a unique symbol, so two copies of it never match. A ref object (`{ current }`) is compared by shape and matches across copies.
- **In a buyer's app** `npx expo install` puts the packages in the app itself, and npm meets `*` with the app's own copy, so most buyers would not see this. A buyer whose types differ would.
- **Fix:** both close-control props are typed `RefObject<View | null>`, imported from `react`, which is all the sheets pass (`useRef`). Nothing in the product uses the global `React` namespace now.
- **For UpFork (not changed here):** the check installs a product's packages apart from the app's `@types/react`, so any product with `Ref` in a prop and Gesture Handler would fail the same way.

### 57. A dry run of tomorrow's pictures found what today's could not (kind: my-mistake)

- **Assumed:** the picture pipeline worked, since it had built today's set at P1 and `build_set.py` had switched slots in a test that added three file names to its list.
- **Happened (2026-11-07, a scratch copy of Ramin's folder with g02 renamed g06, g01 and g01b renamed g05 and g05b, g03's front alone as g09, and g02's front enlarged 1.5×):**
  - `check_incoming.py` crashed on `detail_px_per_cm_1x`, a setting P1 had replaced with the detail's box. `pairs.py` read it too. Neither had run since P1.
  - `build_set.py` did not check those steps' exit codes, so it carried on without the report.
  - The see-through gate stopped the build on the enlarged front: two pixels of the cuff's soft edge sat 6.7 px inside, against a fixed limit of 6. At its own size the same edge is 5.4 px in.
- **Fix:**
  - Both scripts measure against the detail box (800 px at 2×). `check_incoming.py` now also reports each picture's 3× ratio, which is what the enlarged fronts are for.
  - `build_set.py` stops when a report step crashes; `pairs.py` exits 2 for a pair to look at, so that is not taken for a crash.
  - The gate's distances grow with the master's height above 1000 px. Proven both ways: today's masters give the same counts as before, the enlarged front passes, and a planted 3×3 hole, 40×1 seam and haze are still caught, at its own size and at 1.5×.
- **Rule:** a pipeline is proven by running the next batch's shape through it, not by what it built before.

## P8: Ramin's pictures for every piece (2026-11-11)

### 58. A see-through gate has to know where the hanger is (kind: tools)

- **Happened:** the gate stopped the build on the two trousers: g13-front had 1 speck and g14-front 5, each 1–12 px, all 5–6% down the picture. A map of every enclosed hole (`holes.py`, a scratch script) and crops at 4× showed where they were. A clip hanger has a thin wire from its wooden bar down to the clips. Where that wire meets the top of the waistband, slivers of backdrop are enclosed by wire and cloth. They are not cloth turning see-through.
- **First fix, wrong:** to skip down to "the first row 60% as wide as the widest". The wooden bar is that wide too, only 15 rows deep, so nothing changed.
- **Fix:** for garments on a clip hanger (`"hanger": "trousers"`), the band runs down to the first row that *starts 3% of the height* of rows that wide (the waistband), plus 1.5% of the height into it. It ends at row 93–96 of 1,257–1,295.
- **Proof:** a 3×3 hole, a 40×1 seam and a haze planted in g14's waistband just below the band, and in the leg, are all caught. No other garment is affected.

### 59. Real lengths make the rail as tall as its longest piece (kind: design)

- **Happened:** with stand-ins, every slot hung at its source jacket's length, 52–70 cm. With the 118 cm slip dress on the rail, the rail is sized for it, and a jacket in front hangs about 14% shorter (the denim jacket on the 2× builder poster: 385 px at P7, 331 px now). On 390 × 844 the counter under the rail moved down about 95 pt, from y 395 (P7) to y 490, with empty space under a short piece.
- **Kept**, since a cropped jacket hanging shorter than a long dress is the point of real lengths (§6). Every size still shows 0 overlaps and nothing cut off. On a 320 pt phone the pieces are small but clear.
- **The other way** would be to scale the rail for the front piece and let a long piece's hem pass behind the card. That is a choice for Ramin.

### 60. A strip of 240 pieces asks for 2,400 pictures at once (kind: tools)

- **Happened:** the turn strip for all ten new pieces showed the failed-picture silhouette in many cells, and whole rows in places. Two pieces per shot, every cell drew.
- **So:** the test page, not the pictures: the requests at once outran the local server. The strips are now taken two or three pieces at a time (`?ids=`).

### 61. A covered label fools a contrast check that reads pixels (kind: tools)

- **Happened:** `contrast.mjs` reported "M" at 2.88:1 in the detail: the chosen size chip's ink label against the accent. That label lies under the sliding mark, which draws its own white copy. On screen it is white on the accent, 6.03:1, as a 4× crop of the chip shows.
- **Fix:** a text whose own colour appears in fewer than 3 pixels of its box is covered, and is left out. The lowest ratios are again 5.58:1 in light and 5.78:1 in dark.

### 62. Take a swatch from the picture, not from the prompt (kind: design)

- **Happened:** the swatches I wrote from the prompts were ΔE 3–16 from the pictures as made. g12's burgundy is darker in the photo, g14's khaki more olive, g09's stripe lighter, and g05's sage greyer.
- **Fix:** each new swatch is the main colour cluster of its front (k-means, 3 clusters, opaque pixels). Where the cloth is shaded, it is a mid tone between the two largest clusters. g01–g04, chosen by hand at P1, and g13 (ΔE 3.2) were kept.

### 63. A shoulder measure misreads hoods and straps (kind: tools)

- **Happened:** `pairs.py`'s front/side shoulder difference read 250 px for g07, a hooded shell, and 90 px for g11, a dress on straps. 19–21 px for g08 and g10.
- **Judged instead** on 4× crops of the turn strip at 90°, 86°, 82° and 78°: the outline, the hem line and the hanger carry over at the hand-over for all four. The number is a prompt to look, not a fault.

### 64. Filters on a rail: hangers cannot pass each other (kind: design)

- **The prompt (§7.5):** a filter change slides the leaving pieces into the bunches and the new ones out, never a fade or a cut.
- **What that means on this rail:** the rail is one float of position over a fixed order, and a leaving piece in the middle would have to travel past the kept pieces beside it, which hangers on a real rail cannot do.
- **Not built:** a design that holds the bar is a new motion with its own proofs, listed for Ramin. Recommended: "push aside". The matching pieces close up in their order, the others slide outward behind them into the end bunches, the counter counts the match, and the drag stops at the matching ones.

### 65. A font from another origin needs a CORS header, and a missing one fails without a word (kind: tools)

- **Happened:** UpFork's builder posters (P7 and P8) drew "Ostrel" and the piece names in a wide fallback serif. The kit's own export used the condensed Instrument Serif. Nothing failed: the store renders with the fallback until `useFonts` reports the font loaded, and in the poster it never did.
- **Why:** the posters' page is sandboxed, an opaque origin, and a web font from another origin is a CORS request. My local asset server sent no `Access-Control-Allow-Origin`, so the browser refused the font. UpFork's own asset route sends `Access-Control-Allow-Origin: *` (`frontend/src/app/assets/[set]/[...path]/route.ts`), so on the site it loads.
- **Fix:** `gzserve.mjs` sends the same two headers as UpFork's route. The rebuilt posters draw Instrument Serif in light and dark (`review/p8/posters-builder.png`).
- **Rule:** a local stand-in for a host must send the host's headers, or its result says nothing about the host.

### 66. On the web a disabled Pressable's children take taps through a hidden parent (kind: not-in-docs)

- **Found by the supervisor, before Ramin's review:** in the store, a phone tap on "Next piece" did nothing from 11/14 (the slip dress) on. The element under the arrow was card 14's arrow (14/14), in a card that is hidden and set `pointerEvents="none"`.
- **Why (read in React Native Web 0.21's source):**
  - A *disabled* Pressable gets the style `pointerEvents: 'box-none'` (`exports/Pressable`, `styles.disabled`).
  - The style compiler turns box-none into `pointer-events: none !important` on the element, plus the rule `> * { pointer-events: auto }` for its children (`StyleSheet/compiler`).
  - The children's own `auto` beats the hidden parent's inherited `none`. The chevron's `div` and `svg` computed `auto` inside a button and a card that computed `none`.
  - Only the last card's "Next" is disabled. The cards mount front ±3, so from 11/14 card 14 is mounted after the card shown, sits above it, and takes the tap. Card 1's disabled "Previous" sits below every other card, so it never showed.
- **The same hole:** the bag sheet hides itself while it closes, and its "−" stepper is disabled at quantity 1.
- **Fix at the root:** `useInert` sets the browser's `inert` on a hidden card's content and on a closing sheet. That takes the subtree out of hit-testing whatever its descendants' CSS says, and out of focus too: hidden cards' buttons were still reachable by Tab. On a phone, `pointerEvents="none"` covers the subtree, and nothing changes there.
- **Proof:** `scripts/qa/walk.mjs`, with phone touch emulation, taps the real arrows 4→1→14→1 in light and dark. At every stop each control of the card shown (arrows, See the piece, sizes, colours, the pill) and the bag button must take its own tap, and the counter must read the stop, including a stop after an add with the bag opened and closed. On the old build: 32 stops failed, Next taken by card 13 from 11/14. On the fix: 62 of 62.
- **Rule:** hiding from touches on the web is not proven by the hidden element's own `pointer-events`. Hit-test the controls that must stay reachable, where a finger would press them.

## Polish round: tags, motion, wall, controls, palette (2026-11-11)

### 67. A look is data: a palette, a skin and fonts by weight, through context (kind: design)

- **Built:** three looks (Gallery, Linen, Concrete) as plain data in `lib/looks.ts`: each a palette for light and dark, plus a skin (corner, label case, swatch shape, wall) that every control reads from a context, as the direction does. The component's own defaults are the recommended look, so removing the other two after Ramin's pick touches no component code.
- **Found on the way:** the card handed `textFont={fonts.text}` to the chips and the button, and that regular family overrode the weight families. Inside the component the face now comes only from the context. A phone does not pick a weight from one custom family, so `fonts` takes a family per weight (`textMedium`, `textSemibold`).

### 68. A dim gallery keeps its spotlight darker than its darkest clothes (kind: design)

- **Happened:** the washed-black hoodie stood only ΔE 6.5 from Gallery's dark pool of light. Lifting the pool to light the wall more brought the chestnut leather down to ΔE 4.8 (`garment-wall.py`): a brighter wall met the dark clothes' own lightness, about L* 26–28.
- **Fix:** darker pools (about L* 16), so dark garments read lighter than the wall. Every garment now stands at least ΔE 10 from its wall in all six palettes, light walls at least 12.

### 69. A wall texture as shade only, in two inks (kind: tools)

- **Happened:** light and shade in one tile, drawn as black or white pixels at a low alpha, cost 90–205 KB at 2×: the colour flipped wherever the noise crossed zero.
- **Fix:** shade only, in one colour, everything in the alpha: 49–96 KB at 2×, 19–23 KB at 1×. A light wall gets a black tile, a dark wall a white one. On the web, `tintColor` would do the same with an SVG filter, which is not wanted on a layer under the moving rail.
- **And:** a strength of a few per cent reads as material; the first, at about 5%, read as stains.

### 70. Tags as their own layer: hand over at edge-on, columns fixed per piece and per layout (kind: design)

- **The front's full tag and a bunch's price tag swap at edge-on.** A tag narrows as its garment turns (`|cos 2θ|`), so it is a sliver at 45°, and the swap of words and place is not seen.
- **Columns.** In a bunch the tags hang in columns at the rail's end, by the piece's own index. They never change column in a move, and next-door pieces never share one. The number of columns is fixed per layout: it counts the ladder's start and the front's full tag.
- **Continuous de-overlap.** Any two tags that share width are held a tag's height apart; the hold eases off over 6 pt once they part, so nothing jumps.
- **Earlier tries, each wrong:**
  - columns stepped in from each hook put the second piece's tag under the neighbour's;
  - each column at its own tag's width let a wide price overlap a narrow one;
  - counting rows without the ladder's start, or without the front tag, sent the last tag past the rail's foot on a 320 pt phone, where the clamp put it on another.
- **Right to left,** the columns go by the physical side, not by the sign of the piece's distance: the Persian tags first hung at the far end.

### 71. A tap's coordinates belong to the view that took it (kind: my-mistake)

- **Happened:** a tap on a bunched tag brought a different piece forward (2 of 5 taps right). The gesture's view starts `topBar` below the rail view, whose points the tags are in.
- **Fix:** the tap adds `topBar` before testing the tags. `tagtap.mjs`: 5 of 5.

### 72. On the web a new element is seen before its first transform (kind: not-in-docs)

- **Happened:** tags mounted after the warm-up showed at the top left for their first three frames (309 ms). Their transform is written by a reaction on the next animation frame.
- **Fix:** hidden (opacity 0) until placed.

### 73. Where a frame goes at 4x CPU, and what the layers are worth (kind: tools)

- **Traced** (`trace.mjs --cpu 4 --dpr 3`, a drag): per frame, Layerize 18.3 ms, animation-frame script 13.3, commit 6.3, style recalculation 5.0.
- **Tried, and reverted:** one layer per piece instead of five. Drag p95 went from 94 to 185 ms and a step to 432: the turning photos repainted at 3× inside the piece's layer, as P6 found (LESSONS 27).
- **Kept:**
  - each moving tag and thread on its own layer: without one, the 28 of them repainted the rail's layer at 3× and the drag's p95 at 1× rose from 21 to 37 ms;
  - direct transform writes on the web (next lesson);
  - the old per-piece tag code removed.

### 74. On the web, write a hot transform yourself (kind: not-in-docs)

- **What it cost:** Reanimated's web style mapper hands every animated style to React Native Web, which resolves and converts the whole style each time.
- **Fix:** on the web the worklets run on the page's own thread, so the piece roots, tags and threads write their transform to their element directly, and only when the string changed. A phone keeps the mappers. `WEB` is a module constant, so the order of hooks never changes.
- **Result:** at 1×, 3×, on a busy machine, drag p95 21 → 19.5 ms, flick 21 → 18–19.5, step 22 → 17.5–18, fling to the end 23.5 → 18.2–18.5.
- **Not met:** the brief's 4× budget (16.7 ms).

### 75. Measure two builds in turns on a busy machine (kind: tools)

- **Happened:** single runs at 4× swung from 82 to 484 ms for the same arrow step while Karvan's tests ran (42–63% load).
- **Fix:** `perf-pair.mjs` runs before and after alternately at each CPU rate and reports medians. At 4× even medians stayed too noisy to judge; at 1× they agreed run to run.

### 76. React Native Web says nothing about a chosen radio (kind: not-in-docs)

- **Found by the contrast check:** the chosen size's ink label, under its mark, read as visible where the accent is the ink itself. The fix was to skip the chosen chip by its selected state, but it had none. React Native Web 0.21 sets no `aria-checked` or `aria-selected` for `accessibilityState.selected` on a radio, so a web screen reader could not tell which size was chosen.
- **Fix:** sizes, colours, the unit toggle and the heart pass `aria-checked` themselves, as P5's `aria-valuetext`.

### 77. A lit wall moves the contrast that a palette table promised (kind: design)

- **Happened:** every pair of the palettes passed on flat colours (`palette.mts`). Measured from the pixels, muted text behind the card fell to 4.11–4.51:1, because the falloff towards the floor darkens the wall there.
- **Fix:** muted tones deep enough for the darkest wall behind the card. Lowest now 4.79:1. Check contrast on the pixels, never on the palette alone.

### 78. One small swing: a damping ratio, not a cap (kind: design)

- **The brief:** at most one small, damped swing on landing.
- **Fix:** the pendulum's damping went from 0.5 to 0.68 of critical. The second swing is now about 5% of the first, where it was a fifth. The largest swing is 2.6° (was 3.2°).
- **And a softer landing:** the snap spring is still critically damped, at stiffness 90 (about 700 ms a step), so it never passes a piece.

## Ramin's review of the tags: only the front's, and the one pointed at (2026-11-11)

### 79. A price on every piece is noise: show the one the eye is on (kind: design)

- **Assumed (polish §1):** every garment should carry its price on the rail, the bunches' tags stepping down in columns.
- **Ramin, on seeing it:** «همه لیبل ها رو نیاز نیست نمایش بدی هر زمان موس اومد روی اون لباس اونوقت لیبل قیمتش هم نمایش داده بشه» — no need to show every label; show a garment's price when the mouse comes over it.
- **Do:** at rest, only the front piece's full tag. Any other piece's price only while it is pointed at: a mouse over it, or a finger resting on it. One at a time, handed over from piece to piece in the same frame, and gone a moment (220 ms) after the pointer leaves.
- **What it took away:** the ladder of columns and its column count, the hardest part of the old layout.

### 80. A box hit test cannot point at a bunch: read the pictures' outlines (kind: design)

- **Assumed:** a piece's box (its turned width, from the hook to its hem), the highest in the stack winning, was close enough for a mouse.
- **Measured (`hit_check.mjs`, below):** in the right bunch at 390 × 844 the front pieces' boxes covered the pieces showing behind them. Five of fourteen could not be pointed at at all. Piece 13 got 0% of its own visible pixels, piece 1 got 15%, and a mouse on the jeans would have shown the skirt's price. Overall 89%.
- **Fix:** on the web, each picture's alpha is read once, as it loads, into a 64 × 96 grid (`outline.ts`). The hit test asks the picture drawn now (front facing, side turned) whether it is cloth there; the box stays only where a picture cannot be read.
- **Result:** every piece can be pointed at. The mouse names the garment you see at 94–96% of its pixels and another piece at 3–4%, all of it on slivers 2–3 pt wide; the rest names none (soft edges: no tag shows).

### 81. To check a hit test, hide one piece and diff the screen (kind: tools)

- **Method:** for each piece, a screenshot with it hidden against one as it is gives exactly the pixels where it is what you see. Then the hit test is asked at those pixels.
- **Trap:** hide the shadows in both shots. In dark mode a piece's shadow on its neighbour changed those pixels too, and the check counted 10% "wrong piece" that was only shadow (3% without it).
- **Evidence:** `scripts/qa/hit_check.mjs`.

### 82. On the web, an animated Image's load event arrives without its target (kind: not-in-docs)

- **Assumed:** `onLoad`'s `nativeEvent` on the web is the browser's load event, whose `target` is the loaded picture (React Native Web's loader passes exactly that: `{ nativeEvent: e }`).
- **Happened:** no outline was ever read. Calling the same handler by hand with `{ nativeEvent: { target: img } }` read it; with a real `Event` it did not. So between React Native Web's Image and the handler, the event is passed on as a copy that keeps a plain object's fields but loses a real Event's `target` (Reanimated's `Animated.Image` sits there).
- **Do:** read the picture from the hidden `<img>` React Native Web keeps inside the image's element (found from the piece's own root by its test ID), already loaded, so nothing is fetched again.

### 83. A worklet function is not hoisted, and the lesson was already there (kind: my-mistake)

- **Happened:** a module constant `{ easing: outCubicW }` sat above the worklet function it named. The page came up blank: "ReferenceError: Cannot access 'U' before initialization". The worklets plugin turns a worklet function declaration into a constant, so it is not hoisted.
- **Known:** UpFork's L-RK0B says exactly this. I searched only after debugging.
- **Do:** constants that name a worklet go below it; search the lessons before writing worklet code at module level, not after.

### 84. A tag that fades in is half-transparent over its neighbour: unfurl it (kind: design)

- **Brief:** a short eased fade and a small swing in, and never half-transparent over a neighbour.
- **Happened:** the first build faded the paper in over its first 40%. The films' check counts any shown tag under 98% opacity, and the hover tags would have failed it for a few frames each time.
- **Fix:** the paper stays opaque and unrolls from its hole: its height grows from nothing in 170 ms with the out-cubic, swinging in from 9°. Rolling up again takes 140 ms. Nothing pops and nothing shows through.

### 85. A tilted tag reaches past its upright box (kind: my-mistake)

- **Happened:** in one film of sixteen (far end and back, 320 × 568), two frames had a tag on a tag, 1.3 and 2.9 pt². A flick started on a bunched piece, whose tag began to unfurl, swinging in from 9°, just under the front's tag. The layout kept them apart as upright boxes, and the tilted corners reached over.
- **Fix:** the layout takes each tag as the box of its paper as drawn, tilted by its swing and its swing in (`tilt()`, the same function the drawing uses).

## Ready for listing: one look (2026-11-12)

### 86. Make the look you recommend the component's own defaults from the start (kind: design)

- **Done in the polish round:** look a's palette and skin were `COLOURS` and `SKIN` themselves; looks b and c were only data in the demos.
- **It paid off now:** dropping two looks was deleting files and a switch. The demos pass no theme or skin, and look a draws exactly as Ramin saw it; the walk, hover, films and contrast gave the same numbers as before. Only b's and c's own assets (the linen and plaster walls) had to go from the component.

### 87. `contrast.mjs` adds its own `&theme=`, and a theme already in the address wins (kind: tools)

- **Happened:** I passed the store's address with `&theme=light` (then `&theme=dark`). The script loops over both schemes by appending `&theme=…`, but the page reads the first `theme` in the address, so each run measured one scheme twice under both labels.
- **Here it did no harm:** the two runs together covered light and dark (lowest 4.81:1 and 5.49:1).
- **Do:** give `contrast.mjs` an address without `theme`; it does both.

### 88. Every table in LISTING.md is read: a row named like a field overrides it (kind: my-mistake)

- **Happened:** I added a table recording the ZIP to the end of LISTING.md, with a row "URL name" saying the name was free. UpFork's planner on the folder then gave the URL name as none: it reads field rows from the whole file, and my row's value (a sentence, not a name) replaced the real one. The ZIP, packed before the change, read it correctly.
- **Fix:** the row is "Free on upfork.dev"; the planner on the folder gives `turnrail-clothing-rail-react-native` again, 0 problems.
- **Do:** after any edit to LISTING.md, run the planner on the folder and compare the title, URL name, categories and demos; never name a row in a later table after a listing field (Kind, Title, URL name, Summary, Categories, Tags, Plan, Files, Demos, Packages).
- **The same, inside a row:** a cell's whole text is the value. "Commerce (pick Commerce last: …)" became a category of that name; the note belongs outside the table.

### 89. Metro's shared cache can forget a picture's @2x and @3x: export with `--clear` (kind: tools)

- **Happened:** the public copy's first web export, on this machine, asked for `g02-front-rail.5a0cfb42….webp`, but wrote `g02-front-rail.a4253fb8….webp` with its `@2x` and `@3x`. 58 pictures, every one with density copies, answered 404 at 1×, 2× and 3×.
- **Why:** Expo names a web asset by `getMD5ForData(fileHashes)`, which returns the file's own md5 when there is one file. So at bundle time the transform saw only the 1× file. The export step, which lists the files again, saw all three. The kit's export of the same pictures was right, and so were the versions (expo 57.0.32, @expo/metro-config 57.0.14, expo-asset 57.0.21; the asset code is the same as the kit's).
- **Fix:** `npx expo export --platform web --clear`: all 142 pictures load, at every density. An earlier build on this machine had most likely cached the same picture's transform without its density files (the install check copies no `@` files). A buyer's fresh machine has no such entry.
- **Do:** export with `--clear` whenever pictures gained or lost density copies, and count the 404s in the browser, not only the page errors.

### 90. Comments in shipped code are read by buyers and the public: no names, no pointers to private notes (kind: my-mistake)

- **Happened:** 4 comments named Ramin, 1 cited the supervisor, 3 pointed at `work/` scripts, and 92 cited the build's notes (LESSONS N, §N, VN). They were all in the listed code and about to be in the public repo, which no other public component does.
- **Fix:** cleaned in the product (`d93b88d`, `5c06d51`), so the listing and the public copy stay byte for byte the same. A grep over the shipped files now finds none.
- **Do:** write a comment for whoever reads the shipped file: say what and why in its own words, and keep the history (who chose, which note) in the notes.

### 91. The importer's "0 problems" is not the site's save: run the server's checks too (kind: tools)

- **Happened (to Hangline, 2026-11-14):** its ZIP planned with 0 problems, then the editor refused the save. A stylesheet rule on `html` failed the server's `styles-global` check (`RegistryStyles.cs`), which none of the local tools run: the planner, the builder and its scan.
- **For a mobile product the save runs:**
  - every asset's upload inspection (`RegistryAssets.Inspect`: format by its bytes, size per format, picture size);
  - the save's kind check;
  - `MobileCode.Analyze` (paths, counts, lengths, demos, imports, the kit's code rules).

  The upload's malware scan runs only on the server.
- **Done for Turnrail:** `save-plan.mts` writes what the form would send for the ZIP (UpFork's own planner), and a temporary test runs those checks on it (`save-check.md`). The listing ZIP (`563218a1…`) gave 21 files, 3 demos, 295 of 295 assets inspected, and no problems, so nothing changed.
- **Do:** before saying a ZIP is ready to import, run the server's save checks on it, not only the planner.

### 92. UpFork's article save: density file names read as e-mails, and Applies to is read part by part (kind: tools)

- **Happened (publishing the two articles, 2026-11-14):** `update_article` refused article (b) whole: a file name like `g01-front-rail@2x.webp` (or `x@2x.webp`) "has an e-mail address" in it. Article (a) saved, but with three problems: every comma-separated part of an **Applies to** line must be `name@range` or start with `other:`, so `other: a, b` fails on `b`. And (b) then had one `other:` entry over the 100-character limit.
- **Fix:** write the density copies as "its 2x and 3x copies", or a bare `@2x` after a space (the site took those); give each part after a comma its own `other:`, or drop the comma; keep each `other:` entry to 100 characters. An article title is at most 100 characters too, so (b)'s was cut from 104 to 99.
- **Do:** before `update_article`, check every Applies to line part by part, keep `other:` entries under 100 characters, and write no `word@word.ext` anywhere in the text. A refused save changes nothing, and each attempt resends the whole body (about 50 KB here).
