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
