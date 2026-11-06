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
