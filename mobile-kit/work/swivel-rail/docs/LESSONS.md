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
