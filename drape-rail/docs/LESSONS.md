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
