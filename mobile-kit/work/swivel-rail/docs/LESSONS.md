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
