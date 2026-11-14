## What it is

Hangline is a clothing rail for fashion stores, in CSS 3D: garments hang on one steel rail in perspective, each from a drawn hook, each with its own soft shadow on the wall. The rail is only as convincing as its pictures. A garment must be cut out cleanly enough to stand on a light wall by day and a dark one at night, hang from the exact point where its hanger meets the hook, and change colour without moving.

This article is about the Python pipeline that makes those pictures, and the numbers the component reads from them.

::preview

Be clear about what the pictures are. **Every garment and accessory picture in the demo is AI-generated**, made for this product with AI image tools. `PHOTOS.md` lists each source file and the provenance marks it carries. The wall's plaster and the tray's oak are real CC0 scans from Poly Haven. None of the pictures is covered by the code's MIT licence: a shop replaces them with its own.

The demo has 14 garments (one of them in two colours) and 6 accessories. Each garment has four pictures:

- a front on its hanger;
- its back;
- a worn view;
- a close-up.

Each accessory has a view from above and a close-up. The pipeline is not part of the installable component, so its code below is in plain fences. All of it is in the [public source](https://github.com/upfork-dev/free-components/tree/main/hangline), under `scripts/photos`, and needs Python 3 with Pillow, NumPy, OpenCV and SciPy.

## What the rail needs from a picture

The component hangs every garment from a hook it draws itself. The photograph's own hook is cut away, and the drawn hook's stem meets the garment at its **hook point**: where the hanger's neck rises out of the wood. Everything else a garment needs comes in its `photo`:

::file{path="components/hangline/types.ts" lines="3-21"}

- `hook` places the picture. The piece's box is offset by `hook[0] · w` and `hook[1] · h`, so the hook point lands on the stem's foot, and the curl on the rail:

::file{path="components/hangline/room.tsx" lines="331-334"}

- `size` is the piece's height against a typical jacket, independent of the file's resolution, so an enlarged picture does not grow on the rail.
- `shadow.near` and `shadow.far` are the picture's alpha, blurred at two strengths, for the wall shadows.
- `outline` is the silhouette as a CSS `polygon()`, for pointing at a piece through another one's clear margin.

So a picture's quality is three things: a clean edge on every ground, a hook point that is right to a fraction of a pixel, and an alpha that is truly the garment, because the shadows and the outline are made from it.

## Where the pictures came from

The first plan was real photographs, as for the shoe wall before it.

:::lesson{title="Free photo libraries hold clothes on rails, not product shots of one garment: plan on images made for the product" kind="my-mistake" by="ai" packages="other: free and CC-licensed photo libraries (November 2026)"}
**Rule:** If a product needs several views of one garment under one light (front, back, worn, close-up), free libraries won't have it: plan on images made for the product.
**Snippet:**
```text
before: search free libraries for garments on hangers, one by one, then look for the series behind a good one
after:  about 290 large free photographs seen; 4 were one garment straight on, each from a different shoot,
        none with its back, a worn view or a close-up. The set was made for the product instead.
```
**Check:** For each candidate, ask whether its back, a worn view and a close-up under the same light exist from the same source.
**Applies to:** other: free and CC-licensed photo libraries (November 2026)
**I assumed:** like shoes on a wall, garments on hangers would be rare but findable one by one, and a good shot would lead to its series (L-46AG).
**What happened:** of about 290 large free photographs, most showing clothes, nearly all were rails seen edge on, shop interiors, museum pieces on stands, or empty hangers.
**Why:** one garment straight on, with its back, worn and close-up, is what a shop shoots for its own product pages. Those shoots carry the shop's brand and are not given away; photographers give away the atmosphere of a rail.
**The fix:** the pictures were generated for the product, to a shot list: one hanger, one light, one camera height, a plain backdrop.
**Evidence:** commit cbcb548; the sourcing count and its contact sheet.
:::

A generated set gets to choose its backdrop. That choice decides which garments will key, and the first choice was wrong.

:::lesson{title="Pick a cut-out backdrop's grey outside every product's value, then re-check the list against it" kind="my-mistake" by="ai" packages="other: studio backdrops for keyed product images"}
**Rule:** If a set of products will be keyed off one backdrop, choose its lightness outside every product's range, then go through the list again: the new grey moves the problem to whichever product shares it.
**Snippet:**
```text
before: pale grey backdrop, as a studio's default; five of fourteen pieces are white, cream or near it
after:  mid grey, about #8C8C8C (L* about 58.6); the grey flannel trousers on the list became charcoal
```
**Check:** For every product, compare its lightest and darkest areas, in shade too, with the backdrop's L*: none crosses it.
**Applies to:** other: studio backdrops for keyed product images
**I assumed:** a pale grey backdrop, a studio's default, would key any garment.
**What happened:** a second build that shared the shot list pointed out that five of the fourteen pieces are white, cream or near it. Shaded white on pale grey lands exactly on the backdrop's value (L-5MHR, L-S3AR). With mid grey instead, the list's own grey flannel trousers became the one piece that would sit on its backdrop's value.
**The fix:** mid grey, and the trousers changed to charcoal. Changing the backdrop moves the problem; it does not remove it.
**Evidence:** commit cbcb548; the shot list.
:::

The garment pictures came in two batches: hanger fronts 784 to 832 px wide first, then 1088 × 1456 px for garments and 1264 × 1264 px for accessories. The pipeline never enlarges a picture, so a smaller source simply gets fewer sizes.

## The key: a fitted backdrop, asked a signed question

### The backdrop's surface

A generated backdrop is not flat. It carries a gradient, a vignette, and often a soft glow behind the garment. So the pipeline first fits a smooth surface per CIELAB channel, through pixels known to be backdrop: a ring 3% wide round the frame, minus any side the piece runs off. It is a cubic in the frame's normalised coordinates, ten terms:

`c(x, y) = a₀ + a₁x + a₂y + a₃x² + a₄y² + a₅xy + a₆x²y + a₇xy² + a₈x³ + a₉y³`

It is solved by least squares from at most about 60,000 samples:

```python
def _terms(x, y):
    return np.stack([np.ones_like(x), x, y, x * x, y * y, x * y, x * x * y, x * y * y, x**3, y**3], -1)

def fit_backdrop(lab, known_bg):
    h, w = lab.shape[:2]
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    xs /= w
    ys /= h
    step = max(1, int(np.sqrt(known_bg.sum() / 60000)))
    pick = np.zeros_like(known_bg)
    pick[::step, ::step] = known_bg[::step, ::step]
    A = _terms(xs[pick], ys[pick])
    full = _terms(xs, ys)
    model = np.empty_like(lab)
    for c in range(3):
        coef, *_ = np.linalg.lstsq(A, lab[..., c][pick], rcond=None)
        model[..., c] = full @ coef
    return model
```

### The signed question

A pixel is material if it is lighter than the fitted backdrop at that place by more than `light`, darker by more than `dark`, or more colourful by more than `chroma`. The sign is what separates a garment from its shade: a shadow only darkens. This builds on L-5MHR, from the shoe wall. The defaults are 5, 9 and 6, and each file may set its own in `set.json`:

```python
def key(lab, model, light, dark, chroma, shadow=0.0, shadow_depth=30.0):
    d = lab - model
    c = np.hypot(d[..., 1], d[..., 2])
    darker = d[..., 0] < -dark
    if shadow > 0:
        darker &= ~((d[..., 0] > -shadow_depth) & (c < shadow))
    return (d[..., 0] > light) | darker | (c > chroma)
```

One key with the final limits was not enough.

:::lesson{title="One key with final limits takes a vignette's corners for the product: key strictly, refit the backdrop, key again" kind="my-mistake" by="ai" packages="other: NumPy least-squares backdrop fit with LAB keying"}
**Rule:** If dark corners or a baked shadow stay on a keyed product, the key kept them out of the fit: key strictly, refit the backdrop away from that core, key again.
**Snippet:**
```python
# before: one key with the final limits
shape = C.shape_from_key(C.key(lab, model, cfg["light"], cfg["dark"], cfg["chroma"]), int(400 * scale**2), 0.02)
# after: a strict first pass finds only the core; the backdrop is refitted through everything away from it
strict = (max(cfg["light"], 12.0), max(cfg["dark"], 25.0), max(cfg["chroma"], 10.0))
shape = C.shape_from_key(C.key(lab, model, *strict, **shade), int(400 * scale**2), 0.02)
core = ndi.binary_fill_holes(shape)
away = ~cv2.dilate(core.astype(np.uint8), np.ones((25, 25), np.uint8)).astype(bool)
model = C.fit_backdrop(lab, away)
raw = C.key(lab, model, cfg["light"], cfg["dark"], cfg["chroma"], **shade)
```
**Check:** Lay the cut-out on a mid grey and on a dark wall: no dark blobs at the frame's corners, no baked shadow joined to the product.
**Applies to:** other: NumPy least-squares backdrop fit with LAB keying
**I assumed:** one key with the final limits was enough, since the fitted surface follows a vignette.
**What happened:** the worn views have strong vignettes and the accessories soft baked shadows. The first key took the dark corners and the shadows as part of the piece, which kept them out of the backdrop refit, so the refit could not follow them either.
**The fix:** key twice. The first pass (12 lighter, 25 darker, 10 colour) finds only the core. The refit runs through everything 12 px or more away from it, with the core's holes filled, so a highlight inside the piece is never taken for backdrop. An accessory with a baked shadow also takes a higher darker limit (22 to 32).
**Evidence:** commit a8babd6; the cut-out sheets before and after: the corner blobs of two worn views and the shadows of the hat, the bag and the cap are gone.
:::

### Shade is neither the piece nor the backdrop

Zoomed to 300%, the bucket hat on the tray showed a grey band along its brim: its own cast shadow, cut out with it.

:::lesson{title="A cast shadow keys as product when 'much darker' counts as material: a neutral darker pixel is backdrop in shade" kind="my-mistake" by="ai" packages="other: LAB keying of product images on grey"}
**Rule:** If a cut-out keeps a grey band where its shadow fell, a darker pixel with a small colour step, not too deep, is backdrop in shade: keep it out of the key and the refit.
**Snippet:**
```python
# before: anything 22 darker than the fitted backdrop is material
darker = d[..., 0] < -dark
# after: darker but neutral, and not deeper than shadow_depth, is the backdrop in shade
darker &= ~((d[..., 0] > -shadow_depth) & (c < shadow))
# and those pixels stay out of the backdrop's refit
away &= ~((d0[..., 0] < -cfg["dark"]) & (c0 < shade["shadow"]))
```
**Check:** Look at the cut-out at 300% on a light and a dark ground: no grey band beside the product where its shadow fell.
**Applies to:** other: LAB keying of product images on grey
**I assumed:** a darker limit high enough to pass for "much darker" would leave soft shadows out.
**What happened:** the hat's shadow measured L* 37 to 40 against a backdrop of 62 to 75, so it passed the limit of 22 and went with the hat as a band about 25 source pixels wide. An audit of all 54 cut-outs found the same fault in three more accessories' shadows, in the shaded gaps between the legs in six worn views, and beside the sleeves of two garments. Once the shadows were out of the key, the first run left them in the refit: the fitted backdrop sank beside the hat, the plain backdrop further out read as lighter material, and a grey blob joined the hat.
**Why:** a shadow is darker than the backdrop but has the backdrop's own colour. The hat, even in its shaded creases, is warmer: a chroma step of 12 against 1 to 4. A shadow can still carry a little of the piece's colour from bounced light, which measured 4.5 here, so the hat's limit is 7.
**The fix:** a `shadow` limit and a `shadow_depth` per file. Black garments stay material, since they are neutral too but far deeper than any shadow on this backdrop.
**Evidence:** commit 6ff0e9a; the edge audit before and after (below), with the hat's crops at 300%.
:::

### Garments the backdrop's own grey

Three garments sat on or near the backdrop's value, each in a different way.

:::lesson{title="A low-colour product near the backdrop's grey turns the fitted backdrop its colour: hide it from the fit, key by colour" kind="my-mistake" by="ai" packages="other: LAB keying of product images on grey"}
**Rule:** If a pale, low-colour product keys full of holes, it leaked into the backdrop fit. Mark a box over it that the fit never sees, and key it by colour alone, with wide light and dark limits.
**Snippet:**
```jsonc
// before: the defaults
"g05-front": {}                       // light 5, dark 9, chroma 6
// after
"g05-front": { "chroma": 3.5, "light": 25.0, "dark": 25.0, "not_backdrop": [[95, 125, 1005, 1315]] }
```
**Check:** The product is whole on a dark ground, and the backdrop's soft glow behind it is gone, not kept as a grey halo.
**Applies to:** other: LAB keying of product images on grey
**I assumed:** a lower chroma limit would key a washed sage hoodie.
**What happened:** the hoodie came out full of holes in its front, its back and its worn view. It sits at L* 52 to 60 on a backdrop of 57.7, with a colour step of about 8. The strict first pass (chroma 10) missed it, the refit took it for backdrop, so the fitted grey turned green and the final key cut holes in the hoodie. Lowering the chroma limit alone made it worse: the hook point landed in the frame's top row. These pictures also had a soft glow behind the garment, lighter than the fit can follow, which keyed as a grey halo with the usual light limit.
**The fix:** a `not_backdrop` box over the garment with a margin, so the fit never sees it, and a key by colour alone: light and dark limits of 25, chroma 3.5. The neutral glow then stays backdrop. Look at every new cut-out: the numbers in the log looked plausible while the cut-out was half missing.
**Evidence:** commit 361f23d; the night sheet of cut-outs before and after.
:::

:::lesson{title="Cropping off what can't be keyed breaks the backdrop fit: drop that part of the key and keep the whole frame" kind="my-mistake" by="ai" packages="other: backdrop fits from the frame's border"}
**Rule:** If part of a picture is the backdrop's exact colour and must go, do not crop it off: the frame's edge becomes the figure and the fit fails. Drop that box from the key instead.
**Snippet:**
```jsonc
// before (as tried): a crop at the hoodie's hem, y 1010; the frame's bottom edge is now the figure
"g05-worn": { "crop": [0, 0, 1088, 1010] }
// after: the whole frame for the fit; everything under the hem dropped from the key
"g05-worn": { "drop": [[0, 0, 1088, 45], [0, 1010, 1088, 1456]], "not_backdrop": [[115, 0, 975, 1456]] }
```
**Check:** Print the fitted backdrop's lightness at the frame's centre and corner: it matches the real backdrop, not the figure.
**Applies to:** other: backdrop fits from the frame's border
**I assumed:** a crop at the hem was the simplest way to lose a model's grey sweatpants.
**What happened:** the sweatpants measure L* 55.2, a* 0.4, b* 0.1 against a backdrop of 54.8, 0.2, 0.3: the same colour, which no limit separates (L-S3AR). The crop made the frame's bottom edge part of the figure, so the fitted backdrop came out dark (L* 21 to 30) and the hoodie lost its middle.
**The fix:** the product in that view is the hoodie, so everything below its hem is dropped from the key with a `drop` box. The cut-out is the same as a crop would give, but the fit still sees the whole frame.
**Evidence:** commit 361f23d; the pipeline log's backdrop values before and after.
:::

:::lesson{title="Thin grey steel keys away on a grey backdrop and takes the part it holds with it: add a looser key back inside a box" kind="my-mistake" by="ai" packages="other: OpenCV connected components with LAB keying"}
**Rule:** If a thin grey part (a rod, a wire, a clip) vanishes and a part it held drops out as a stray piece, add back a looser key inside a box over it, only where it joins a sizeable part.
**Snippet:**
```python
# after: inside each keep box, a looser key is added back, but only what joins a sizeable part
for x0, y0, x1, y1 in cfg.get("keep", []):
    strong = raw[y0:y1, x0:x1] | shape[y0:y1, x0:x1]
    n, lbl, st, _ = cv2.connectedComponentsWithStats(strong.astype(np.uint8), 8)
    anchors = np.zeros(n, bool)
    anchors[1:] = st[1:, cv2.CC_STAT_AREA] >= int(200 * scale**2)
    anchor = anchors[lbl]
    loose = C.key(lab, model, 2.5, 3.5, 3.5)[y0:y1, x0:x1] | anchor
    n, lbl, _, _ = cv2.connectedComponentsWithStats(loose.astype(np.uint8), 8)
    joined = np.zeros(n, bool)
    joined[np.unique(lbl[anchor])] = True
    joined[0] = False
    shape[y0:y1, x0:x1] |= joined[lbl]
```
**Check:** On a dark ground the hanger's bar is back, joined to its clips and the garment, with no backdrop noise inside the box.
**Applies to:** other: OpenCV connected components with LAB keying
**I assumed:** the cleanup that drops stray parts only removed backdrop noise.
**What happened:** the trousers hang on clip hangers, a wooden bar held by thin steel rods. The rods, grey on grey, keyed away as backdrop. That left the bar as a part of its own, apart from the garment, and the cleanup dropped it: three views lost the bar entirely, and one kept it floating above the clips.
**The fix:** a per-file `keep` box over the bar, the rods and the clips' tops, with a looser key (2.5, 3.5, 3.5) added after the cleanup. It is added only where it joins a part of 200 px or more, so the cleanup no longer erases the rods and backdrop noise stays out. Where a part crosses the backdrop's value, seed it (L-S3AR).
**Evidence:** commit 361f23d; the trouser tops before and after. The rods come back faint and broken in places, which a remake would fix.
:::

### Holes: which to fill

The gap between a hanging sleeve and the body is backdrop, and the wall must show through it. A highlight on leather that lands on the backdrop's lightness is not. The shoe wall's pipeline met this with a size limit and then with seeds (L-9XG6, L-ECJB). Garments needed a third test.

:::lesson{title="Fill a hole in a cut-out by its texture: backdrop seen through a gap is smooth, a highlight on material is not" kind="my-mistake" by="ai" packages="other: SciPy ndimage hole filling with LAB keying"}
**Rule:** If highlights on shiny material stay as holes while a ring's inside fills, judge each hole by texture (what a 3 px blur removes): smooth is backdrop, textured is material.
**Snippet:**
```python
# before: only holes under 400 px filled; then, holes whose median differs from the backdrop by 2.5
# after: by texture, or a clear tint, or a small size
fine = np.abs(lab[..., 0] - cv2.GaussianBlur(lab[..., 0], (0, 0), 3.0))
for i, sl in enumerate(ndi.find_objects(labels), start=1):
    m = labels[sl] == i
    textured = float(np.median(fine[sl][m])) > 0.9
    tinted = float(np.median(ch[sl][m])) > 4.0
    if int(m.sum()) < 400 or textured or tinted:
        out[sl] |= m
```
**Check:** On a dark ground: the highlights on leather and nylon are filled, and the inside of a chain loop and of a strap stays open.
**Applies to:** other: SciPy ndimage hole filling with LAB keying
**I assumed:** first, that only small holes are material; then, that a hole whose median colour differs from the backdrop is material.
**What happened:** by size, big highlights on a leather jacket's worn view and on a nylon puffer stayed as holes, since their lightness landed on the backdrop's. By the median, the inside of a chain loop and of a sling bag's strap were filled, because a soft shadow inside a ring shifts the mean.
**The fix:** take what is left after a 3 px blur. Backdrop seen through a ring is smooth (median below 0.9), and material is not. Also fill a hole that is clearly tinted (median chroma above 4), or one under 400 px.
**Evidence:** commit a8babd6; three runs of the cut-out sheet.
:::

Rings needed one more rule.

:::lesson{title="Light thrown through a metal ring keys as material inside the hole: fit a circle to the hole and clear it" kind="my-mistake" by="ai" packages="other: OpenCV minEnclosingCircle with LAB keying"}
**Rule:** If grey blobs hang inside keyed rings, the metal lit the backdrop there: fit the smallest circle round each enclosed hole and clear inside it, short of the ring's edge.
**Snippet:**
```python
if cfg.get("clear_holes"):
    bg = (~shape).astype(np.uint8)
    n, lbl, st, _ = cv2.connectedComponentsWithStats(bg, 8)
    for i in range(1, n):
        x, y, bw, bh, area = st[i]
        if x == 0 or y == 0 or x + bw >= w0 or y + bh >= h0 or area < int(2000 * scale**2):
            continue  # the open backdrop, or a small gap
        pts = np.column_stack(np.nonzero(lbl == i))[:, ::-1].astype(np.float32)
        (cx, cy), r = cv2.minEnclosingCircle(pts)
        yy, xx = np.ogrid[:h0, :w0]
        shape[(xx - cx) ** 2 + (yy - cy) ** 2 < (r - 3 * scale) ** 2] = False
```
**Check:** On a dark ground the wall shows cleanly through each ring, and the ring keeps its own pixels.
**Applies to:** other: OpenCV minEnclosingCircle with LAB keying
**I assumed:** a higher darker limit would clean the holes, as it cleaned the soft shadows.
**What happened:** three silver rings lit the backdrop inside each ring, so patches of it, lighter than the fit, keyed as material and hung inside the holes as grey blobs. The higher limit took off the shadows but not these.
**The fix:** a per-file `clear_holes`: every part of the backdrop the piece encloses is a hole, cleared inside its enclosing circle, 3 px short of the ring's inner edge.
**Evidence:** commit 361f23d; the rings before and after. The rings' outer edge still shows some grey, which a remake would fix.
:::

## The edge

A hard shape is not an edge. Each edge pixel `I` is a mix of the garment `F` and the backdrop `B`, `I = αF + (1 − α)B`, so the pipeline solves α in a band a few pixels wide round the shape. It is a projection onto the line between the two colours:

`α = ((I − B) · (F − B)) / |F − B|²`, clamped to [0, 1]

`F` is the nearest pixel that is certainly inside, taken one pixel deeper than the band, because a generated image's outline is itself blurred over two or three pixels. Where `F` and `B` are closer than 18 levels, the projection is noise, and the hard shape is kept. The colour is then the garment's own, with the backdrop taken out, `C = (I − (1 − α)B) / α`, clamped against `F` and leaned on the material inside.

```python
denom = (fb * fb).sum(-1)
a = ((f - B) * fb).sum(-1) / np.maximum(denom, 1e-3)
a = np.clip(a, 0.0, 1.0)
weak = denom < 18.0**2
a = np.where(weak, shape.astype(np.float32), a)
d = np.sqrt(((f - B) ** 2).sum(-1))
a = np.where(d < 7.0, 0.0, a)
alpha = np.where(inner, 1.0, np.where(unknown, a, 0.0)).astype(np.float32)
alpha = np.minimum(alpha, cv2.GaussianBlur(alpha, (0, 0), 0.55))
safe = np.maximum(alpha, 0.05)[..., None]
C = (f - (1.0 - alpha[..., None]) * B) / safe
C = np.clip(C, F - rim_allow, F + rim_allow)
C = np.where(unknown[..., None], 0.35 * C + 0.65 * F, f)
```

Three of those lines are there because the first version drew a fuzz.

:::lesson{title="Alpha by colour projection gives backdrop noise a few per cent, and a blur spreads it: zero it within the noise" kind="my-mistake" by="ai" packages="other: per-pixel alpha estimation by colour projection (NumPy and OpenCV)"}
**Rule:** If a cut-out has a faint fuzz a few pixels wide on the opposite ground, backdrop noise got alpha: zero it within B's noise, smooth only inwards, clamp the edge colour both ways.
**Snippet:**
```python
# before: the projection everywhere in the band, then a 3x3 Gaussian
a = np.clip(((f - B) * fb).sum(-1) / np.maximum(denom, 1e-3), 0, 1)
alpha = cv2.GaussianBlur(alpha, (3, 3), 0)
# after: backdrop within its noise is backdrop; the outline loses its steps without growing a fringe
a = np.where(np.sqrt(((f - B) ** 2).sum(-1)) < 7.0, 0.0, a)
alpha = np.minimum(alpha, cv2.GaussianBlur(alpha, (0, 0), 0.55))
C = np.clip(C, F - rim_allow, F + rim_allow)  # brighter is a halo at night, darker a line by day
```
**Check:** Read a column of alpha values across the edge, over pixels that are plainly backdrop: they are 0.
**Applies to:** other: per-pixel alpha estimation by colour projection (NumPy and OpenCV)
**I assumed:** pixels that are the backdrop project to alpha 0 anyway, so a light blur only smooths the outline.
**What happened:** on the dark wall a yellow puffer's collar had a dark fuzz three pixels wide. The pixels there were the backdrop exactly (L* 70 to 73 against 70), but the projection gave each 1 to 10%, and the blur spread them by another pixel.
**The fix:** a pixel within 7 RGB levels of the backdrop is backdrop, whatever the projection says. The outline is smoothed only inwards, `min(alpha, blur(alpha))`, and the edge colour is clamped both ways against the material inside: brighter would be a halo on the night wall, darker a line on the day wall.
**Evidence:** commit a8babd6; the column through the collar went from alpha 3, 14, 25, 82 (in %) over backdrop pixels to 0.
:::

The second lesson about the edge was about `B` itself.

:::lesson{title="Solve a cut-out's edge against the backdrop actually beside it, not the surface fitted to the whole frame" kind="my-mistake" by="ai" packages="other: per-pixel alpha estimation by colour projection (NumPy and OpenCV)"}
**Rule:** If a cut-out keeps a grey rim where it met a shadow, a shaded gap or a vignette, B was the frame's fit: average B from nearby pixels clearly outside, the fit only where none is near.
**Snippet:**
```python
# before: every edge pixel mixed with the smooth surface fitted to the whole frame
B = model_rgb.astype(np.float32)
# after: the backdrop beside the outline, from pixels clearly outside it; the fit only where none is near
away = ~cv2.dilate(shape.astype(np.uint8), np.ones((2 * band + 3, 2 * band + 3), np.uint8)).astype(bool)
sig = 3.0 * band + 3.0
wsum = cv2.GaussianBlur(away.astype(np.float32), (0, 0), sig)
csum = cv2.GaussianBlur(f * away[..., None], (0, 0), sig)
local = csum / np.maximum(wsum, 1e-6)[..., None]
trust = np.clip((wsum - 0.02) / 0.1, 0.0, 1.0)[..., None]
B = trust * local + (1.0 - trust) * model_rgb.astype(np.float32)
```
**Check:** Score every cut-out's outline (the audit below) before and after: the share of rim pixels that read as backdrop grey falls.
**Applies to:** other: per-pixel alpha estimation by colour projection (NumPy and OpenCV)
**I assumed:** the fitted surface was the backdrop at every edge pixel, since it follows the frame's gradient.
**What happened:** next to a cast shadow, a gap in shade or a vignette, the edge pixels are mixed with that darker grey, not with the fitted one. Solved against the fit, they kept part of the grey as garment colour, and showed as a grey rim. A fluffy mohair kept grey backdrop in its fuzz.
**The fix:** solve the edge against the local backdrop, averaged from pixels clearly outside, and give a soft material a wider solved band (`band`), so the mohair's fuzz becomes lilac at partial alpha, not grey.
**Evidence:** commit 6ff0e9a, together with the shadow rule above: the mohair's worn view's fringe score went from 17.8% to 0.6%, and two accessories' from 4.6% to 0.9% and from 6.7% to 3.4%.
:::

## The hook point

The hook point is where the hanger's neck meets its hook: the top of the thick part under the thin steel. An opening with a disk wider than the steel's stroke removes the hook and keeps the wood, so the top of what is left is the hanger's apex. The opening rounds that apex off by about its radius, so the code walks back up the original key while it stays wider than the wood.

```python
r = max(3, int(round(6 * scale)))
opened = cv2.morphologyEx(shape.astype(np.uint8), cv2.MORPH_OPEN,
                          cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))).astype(bool)
rows = np.nonzero(opened.any(1))[0]
y = int(rows.min())
xs = np.nonzero(opened[y:y + max(2, r // 2)].any(0))[0]
x = int(round(xs.mean()))
```

That is right for a coat hanger's apex. The second batch brought clip hangers.

:::lesson{title="On a clip hanger the highest wood is a clip, not the neck: look for the hook point only under the hook" kind="my-mistake" by="ai" packages="other: morphological hook-point detection (OpenCV)"}
**Rule:** If a clip hanger's hook point lands off-centre, the highest thick part found a clip: find the hook's column (the highest part of the key), then look for the neck only under it.
**Snippet:**
```python
# after: the hook is always the highest part of the key; when the apex found is far from it, look under the hook
top0 = int(np.nonzero(shape.any(1))[0].min())
curl = np.nonzero(shape[top0:top0 + max(2, r)].any(0))[0]
xc = int(round(curl.mean()))
band = max(30, int(round(60 * scale)))
if abs(x - xc) > band:
    near = np.zeros_like(opened)
    near[:, max(0, xc - band):xc + band] = True
    rows = np.nonzero((opened & near).any(1))[0]
    y = int(rows.min())
    stem = np.nonzero(shape[max(0, y - 2 * r), max(0, xc - band):xc + band])[0]
    x = int(round(stem.mean())) + max(0, xc - band) if stem.size else xc
```
**Check:** Every hanger's hook point is on its hook's stem: x 0.5 of the canvas once it is cut symmetrically about the hook.
**Applies to:** other: morphological hook-point detection (OpenCV)
**I assumed:** the top of the thick part under the thin steel is the hook point on any hanger.
**What happened:** on a flat bar with a metal clip at each end, the highest thick part was a clip, so two views' hook points landed at x 0.35 and 0.36 instead of 0.5.
**The fix:** when the apex found is further than about 60 px from the hook, look for the neck only under the hook, and take the hook's x from the stem just above the wood. The four coat hangers checked against it, and the twelve garments before them in the full run, kept exactly the hook points they had.
**Evidence:** commit 361f23d; the pipeline log before and after.
:::

Above the hook point, the photograph's own hook is cut away: only thick parts (a collar) may stay, and nothing at all far above the apex. On export, the hook point is refined to a fraction of a pixel: its y where the apex's alpha crosses one half, and its x weighted across the apex's top rows. The canvas is then cut symmetrically about it, so every garment's `hook[0]` is 0.5, and it starts at the hook point, since the drawn hook stands above it.

## Colourways that change without a hop

A colour change on the rail is a crossfade between two opaque pictures. The new one is decoded first, then fades in on top of the old one, which stays fully opaque until it is covered:

::file{path="components/hangline/room.tsx" lines="405-448"}

That only works if the two pictures overlay exactly, so each extra colour's front is registered onto the first colour's front. A scale is searched round the two sources' height ratio. For each scale, phase correlation of the blurred silhouettes gives the shift, and the intersection over union scores it:

```python
s0 = fixed.shape[0] / moving.shape[0]
for s in np.arange(0.85 * s0, 1.1505 * s0, 0.005 * s0):  # a back made separately can be 10% off
    r = trial(float(s))
    if r[3] > best[3]:
        best = r
```

The best overlay was not good enough.

:::lesson{title="Registering two product images by silhouette overlap leaves the hook points apart: lock the point the product hangs from" kind="my-mistake" by="ai" packages="other: OpenCV phaseCorrelate image registration"}
**Rule:** If a colour swap makes a hanging product hop although the silhouettes overlay well, the hang point moved. After the best overlay, shift so the hook points coincide to a fraction of a pixel.
**Snippet:**
```python
# before: the scale and shift that best overlay the two silhouettes
s, tx, ty, iou = register(mv, front)
# after: then lock the hook, since the swap must not move the point that rides the rail
bx, by = hook_subpixel(front)
for _ in range(2):
    ax, ay = hook_subpixel(warp(mv, s, tx, ty, (w, h)))
    tx, ty = tx + (bx - ax), ty + (by - ay)
```
**Check:** The export report lists, per pair, the hook's offset at 1600 px: 0.0 px.
**Applies to:** other: OpenCV phaseCorrelate image registration
**I assumed:** an overlay at IoU 0.958 was close enough for a crossfade.
**What happened:** the hook points were still 2 px apart at source size, about 4 px at 1600, so the swap would make the piece hop on its hook. A search range of ±6% was also too narrow for a back: one back was 8% smaller than its front and hit the range's edge.
**The fix:** search 0.85 to 1.15 of the height ratio, then shift so the hook points coincide, where the apex's alpha crosses one half. After that the hook differs by 0.0 px at 1600 and the shoulder line by 2.0 px, one source pixel.
**Evidence:** commit a8babd6; the export report's pairs.
:::

Each back is matched to its front, not to anything else: its mean and spread in CIELAB, inside the garment's own mask.

```python
def match_colour(lab_src, mask_src, lab_ref, mask_ref, strength=1.0):
    out = lab_src.copy()
    for c in range(3):
        s, r = lab_src[..., c][mask_src], lab_ref[..., c][mask_ref]
        ms, ss, mr, sr = s.mean(), s.std() + 1e-3, r.mean(), r.std() + 1e-3
        target = (lab_src[..., c] - ms) * (sr / ss if c else 1.0 + (sr / ss - 1.0) * 0.6) + mr
        out[..., c] = lab_src[..., c] + strength * (target - lab_src[..., c])
    return out
```

The plan had been different.

:::lesson{title="A generated set's backdrop cannot serve as a grey card: match each view to its own product's front instead" kind="my-mistake" by="ai" packages="other: AI-generated product image sets"}
**Rule:** If generated images all asked for one backdrop grey, don't normalise exposure by it: each comes back with its own grey. Match each view to its own product's front, in its mask.
**Snippet:**
```text
before: every prompt asks for #8C8C8C (L* about 58.6); normalise each picture so its backdrop reads 58.6
after:  measured backdrops L* 43 to 71, and the garments do not follow them. Fronts stay as made;
        each back's colour is moved onto its front's (mean and spread in LAB, inside the garment)
```
**Check:** The export report's colour section lists each back's L*, a*, b* before and after, against its front's: they match within a unit.
**Applies to:** other: AI-generated product image sets
**I assumed:** with every prompt asking for #8C8C8C, the backdrop could even out exposure across the set.
**What happened:** the backdrops measured L* 43 (also vignetted) to 71, and the garments did not follow them. A light denim front was about 10 L* darker than its own back, while the puffers sat on the lightest backdrops without looking over-exposed.
**The fix:** match within a garment, never to the backdrop. The fronts stay as made, because the rail shows them side by side and they read as one light. One back went from b* 51.4 to 34.3 (its front 34.9), another from L* 68.0 to 57.5 (its front 57.6).
**Evidence:** commit a8babd6; the export report's colour section.
:::

## Shadows and the outline

The two shadow masks are the canvas's alpha with a margin of 18% of its width on every side, shrunk to a quarter, and blurred by 1.2% (near) and 3.5% (far) of the picture's height. They are about 10 KB each.

The outline is made from the same alpha. The silhouette is split into 24 bands of rows, and in each band the leftmost and rightmost solid pixels are taken, widened by 1.2% of the width. The left points then run down and the right points back up, as a CSS polygon in percentages:

```python
def outline(alpha, bands=24):
    h, w = alpha.shape
    solid = alpha > 40
    rows = np.nonzero(solid.any(axis=1))[0]
    y0, y1 = int(rows.min()), int(rows.max()) + 1
    grow = 0.012 * w
    edges = np.linspace(y0, y1, bands + 1).round().astype(int)
    left, right = [], []
    for k, (a, b) in enumerate(zip(edges[:-1], edges[1:])):
        xs = np.nonzero(solid[a:max(b, a + 1)].any(axis=0))[0]
        if not len(xs):
            continue
        y = y0 - grow if k == 0 else y1 + grow if k == bands - 1 else (a + b) / 2
        left.append((max(0.0, xs.min() - grow), y))
        right.append((min(float(w), xs.max() + 1 + grow), y))
    pts = left + right[::-1]
    return ", ".join(f"{x / w * 100:.1f}% {max(0.0, min(h, y)) / h * 100:.1f}%" for x, y in pts)
```

The outline exists for pointing.

:::lesson{title="A product image's clear margin covers its neighbours in a 3D queue: hit-test a clip-path of the outline" kind="my-mistake" by="ai" packages="other: CSS clip-path hit testing in Chrome 156"}
**Rule:** If items next to a large transparent image can't be hovered, its clear margin takes the pointer: put pointer-events on a span clipped to the image's outline, none on the image.
**Snippet:**
```tsx
// before: the whole photo, clear margin and all, answers the pointer
<span className="hl-photo" style={{ left, top, width: w, height: h }} onPointerEnter={() => onPointer(i)}>…</span>
// after: with an outline, only the garment's own shape answers
<span className="hl-photo" data-hit={ph.outline ? "" : undefined} …>
  {ph.outline ? <span className="hl-hit" style={{ clipPath: `polygon(${ph.outline})` }} /> : null}
</span>
/* .hl-piece .hl-photo[data-hit] { pointer-events: none; }  .hl-hit { position: absolute; inset: 0; pointer-events: auto; } */
```
**Check:** Probe points over a queued item's visible part with elementFromPoint: each hits its own item, not the image in front.
**Applies to:** other: CSS clip-path hit testing in Chrome 156
**I assumed:** once the 3D world's empty boxes stopped taking the pointer, the queued pieces could be hovered.
**What happened:** at 1440 px they still could not. The front piece's picture is a rectangle with a clear margin round the garment, and that margin lay over the visible edges of the next three pieces: every point on them hit the front piece.
**Why:** an image answers the pointer over its whole box, transparent or not. `clip-path` limits hit testing as well as painting, so a transparent span clipped to the outline answers only inside the garment.
**The fix:** the pipeline writes each garment's outline, and the component puts the pointer on a clipped span. Without an outline (a shop's own photos), the whole photo answers as before.
**Evidence:** commit 75897d9; before, 12 of 12 probe points over the third piece hit the front piece; after, the queue's visible parts hit their own pieces.
:::

::file{path="components/hangline/room.tsx" lines="369-379"}

## Auditing every edge at 300%

An edge that looks clean on mid grey can show a rim on the night wall. So `audit_edges.py` takes the largest exported file of each view and lays it, at 300%, on every ground it meets in the store: the day wall and the night wall for every cut, plus the oak tray and the panel's plate (day and night) for the accessories. It writes a sheet of crops and a score per file.

The score is computed in CIELAB on the outline's ring, the pixels within 2 px inside the visible edge:

1. **The material.** Each ring pixel takes, from a distance transform, the colour of the nearest solidly inside pixel.
2. **A grey of its own lightness.** Next to that, a neutral grey of the pixel's own L* (a* = b* = 0) is what a fringe of source backdrop or shadow looks like.
3. **Fringe.** A ring pixel counts as fringe when it is more than 10 from the material, closer to that grey than to the material, and the material is clearly more colourful than the grey.

The score is the fringe's share of the ring:

```python
grey = np.stack([L[..., 0], np.zeros_like(a), np.zeros_like(a)], -1)
d_grey = np.linalg.norm(L - grey, axis=-1)
inner_chroma = np.hypot(inner[..., 1], inner[..., 2])
fringe = ring & (d_in > 10) & (d_grey < d_in) & (inner_chroma > d_grey + 2)
score = float(fringe.sum()) / max(1, int(ring.sum()))
```

The crops are chosen too, not sampled: the outline is split into sectors round the piece's centre, and in each sector the crop goes where the ring differs most from the material inside. That audit is what showed the hat's shadow was not the only one. It also lists what the pipeline cannot clean, which waits for a remake: a ring's outer fringe, faint rods on the clip hangers, and three views of one denim piece.

## The pictures in the browser

A cut-out that is right on disk can still be drawn wrong.

:::lesson{title="Small shadow masks decode before the photos and show as smudges: draw an item and its shadows once its photo decodes" kind="my-mistake" by="ai" packages="other: img decode() in Chrome 156"}
**Rule:** If blurred dark shapes flash where items will be while a page loads, their small shadow images arrived before the photos. Draw an item and its shadows only once the photo's decode() resolves.
**Snippet:**
```ts
// before: a piece and its shadows are drawn as soon as they are placed
const vis = p.visible;
// after: only once its own photograph is decoded
const vis = p.visible && !!ready.current[i];
```
**Check:** Film the first second of a load on a throttled network: no dark shapes before the garments.
**Applies to:** other: img decode() in Chrome 156
**I assumed:** pictures and their shadows would arrive close enough together not to show apart.
**What happened:** in the first frames after load, the room showed blurred dark garment shapes: the near and far masks, about 10 KB each, decoded long before the 60 to 100 KB photographs.
**The fix:** a piece, its contact shadow and its wall shadows are drawn only once its photograph's `decode()` resolves, not on `onLoad`, which a cached picture can miss before hydration (L-NK3G). The front piece and the first four in the queue also get `fetchpriority="high"`.
**Evidence:** commit c5a68cb; the first frames of the flow video before and after.
:::

:::lesson{title="decode().catch(() => undefined).then(show) draws a picture that failed: check the image itself when decode() rejects" kind="my-mistake" by="ai" packages="other: HTMLImageElement.decode() in Chrome 156"}
**Rule:** If broken-image icons appear where a component waits for decode(), its catch treats failure as ready: when decode() rejects, check complete and naturalWidth, or wait.
**Snippet:**
```ts
// before: a failure counted as ready
img.decode().catch(() => undefined).then(show);
// after: resolves to whether the picture really loaded
export function settle(img: HTMLImageElement): Promise<boolean> {
  return img.decode().then(
    () => true,
    () =>
      img.complete
        ? img.naturalWidth > 0
        : new Promise<boolean>((resolve) => {
            img.addEventListener("load", () => resolve(img.naturalWidth > 0), { once: true });
            img.addEventListener("error", () => resolve(false), { once: true });
          }),
  );
}
```
**Check:** Block one garment's front, one back and one tray picture in the browser: none of them shows as a broken picture.
**Applies to:** other: HTMLImageElement.decode() in Chrome 156
**I assumed:** `decode()` rejecting meant only that the picture was not ready to decode yet.
**What happened:** UpFork's preview posters load the pictures over http from an https page, so Chrome blocked them as mixed content. The garments still hung on the rail, as broken-image icons with their alt text in 3D.
**Why:** `decode()` also rejects for a picture that did load, in a window of 0 × 0 (L-G4HZ), so a rejection alone says nothing. The picture itself does.
**The fix:** `settle(img)`. A piece whose picture failed stays out of sight, and a colour whose picture failed is not swapped in. Pictures rendered only in the browser hide themselves on `onError`, so the plate's tone shows.
**Evidence:** commit 6baab68; with a front, a back and a tray picture blocked, 4 of 4 views showed no broken picture.
:::

::file{path="components/hangline/room.tsx" lines="386-400"}

The tint that sets queued pieces back is masked by the garment's own picture. The first version loaded every front twice.

:::lesson{title="A CSS mask naming an image's src downloads a second, larger copy: mask with the decoded image's currentSrc" kind="my-mistake" by="ai" packages="other: CSS mask-image with img srcset in Chrome 156"}
**Rule:** If every srcset image is fetched twice, a CSS mask names its largest file: set the mask from the decoded img's currentSrc, and measure in a new context, not with cache off.
**Snippet:**
```tsx
// before: the tint's mask names the largest file, while the img chose another from its srcset
style={{ maskImage: `url("${photo.src}")` }}
// after: the mask is the very file the picture chose, written once it is decoded
settle(el).then((ok) => { if (live && ok) { onSrc(el.currentSrc || el.src); onReady(); } });
t.style.setProperty("mask-image", `url("${url}")`);
```
**Check:** Count image requests for the first view in a new browser context: each front once.
**Applies to:** other: CSS mask-image with img srcset in Chrome 156
**I assumed:** a mask of the same picture shares the download the `<img>` already made.
**What happened:** every garment front was fetched twice in the first view. The `<img>` chose its file from the srcset, and the tint's mask named the largest file. The measurement also had the cache turned off in DevTools, which stops a page from sharing even one in-flight download between two uses of the same file.
**The fix:** the mask is set from the decoded picture's `currentSrc`, written straight onto the tint before the piece is first drawn. A first visit is measured in a new browser context, whose cache starts empty, never with the cache turned off.
**Evidence:** commit 2861979; the first view's pictures went from 30 requests and 1,495 KB to 583 KB after the performance round, this fix among its changes.
:::

::file{path="components/hangline/room.tsx" lines="336-345"}

## Sizes and formats

Every picture is exported in WebP and AVIF at 480, 960 and 1600 px where the source is wider, and at the source's own width as the largest: never wider than the source. The first view asks for the 480 px file for a queued piece and the full size only as a piece starts towards the front. The companion article covers how.

:::lesson{title="Pillow 11.1 cannot write AVIF ('Unknown feature avif'): Pillow 13 has AVIF built in, in a venv" kind="tools" by="ai" packages="other: Pillow 11.1.0 and 13.0.0 with Python 3.13 on Windows"}
**Rule:** If Pillow's features.check("avif") answers "Unknown feature 'avif'", the installed Pillow predates its AVIF support: install a newer Pillow in a venv, and leave the global Python alone.
**Snippet:**
```python
# before: the global Python's Pillow
from PIL import features, __version__
print(__version__, features.check("avif"))   # 11.1.0 -> ValueError: Unknown feature 'avif'
# after: a venv with pillow>=11.3 installed 13.0.0
print(__version__, features.check("avif"))   # 13.0.0 True
```
**Check:** Run the export: every size has an .avif beside its .webp.
**Applies to:** other: Pillow 11.1.0 and 13.0.0 with Python 3.13 on Windows
**I assumed:** an export script that calls `image.save(..., "AVIF")` would run with any recent Pillow.
**What happened:** Pillow 11.1.0 gave `Unknown feature 'avif'`, and no AVIF encoder was on the system either.
**The fix:** a venv with `pillow>=11.3`, which installed Pillow 13.0.0 with AVIF built in. Nothing global changed.
**Evidence:** commit a8babd6; `13.0.0 True` from the venv's Python.
:::

## The wall and the tray

The wall's relief and the tray's oak are real scans, and each had its own trap.

:::lesson{title="A wall texture tiled at its real size repeats where the eye catches it: stretch one tile across a wall seen whole" kind="my-mistake" by="ai" packages="other: CC0 PBR scans used as flat wall textures"}
**Rule:** If a plaster wall seen whole and flat shows the same blot or cloud twice, stop tiling it: stretch one tile across the whole wall, at 1.5 to 2 times its real scale, from a 4K source.
**Snippet:**
```python
# before: tiled at the scan's real size (1 to 2 m) across 3 m of wall
# after: one tile, stretched to the wall's shape
g = cv2.resize(g, (1600, 1000), interpolation=cv2.INTER_AREA)
```
**Check:** Look at the wall across a 1440 px window: no shape repeats.
**Applies to:** other: CC0 PBR scans used as flat wall textures
**I assumed:** a texture is laid at its real size, the way it is normally tiled.
**What happened:** every candidate repeated where the eye catches it: one plaster's pale blot twice in a row, another's clouds side by side, a third as a grid of three.
**The fix:** for a wall seen whole and flat, one tile stretched across all of it. Limewash varies slowly, so 1.5 to 2 times its real scale still reads as a wall, and nothing repeats. Keep the source large enough for the grain to stay sharp, and never past the scan's own width: the first export at 2400 px was an upscale of a 2048 px scan, and 1600 × 1000 at WebP quality 66 cut the wall from 518 to 193 KB.
**Evidence:** commits cbcb548 and 2861979; the sourcing sheet of tiled against stretched walls.
:::

:::lesson{title="A CC0 library's travertine can be procedural, not a scan: filter on ambientCG's creationMethod" kind="my-mistake" by="ai" packages="other: ambientCG API v2 (November 2026)"}
**Rule:** If a material must be a real photograph, read how each CC0 asset was made: on ambientCG, filter on creationMethod and keep PBRPhotogrammetry, PBRMultiAngle or PBRApproximated.
**Snippet:**
```text
before: take ambientCG's travertines as scans
after:  GET https://ambientcg.com/api/v2/full_json?q=travertine
        all 15 have "creationMethod": "PBRProcedural"; keep only PBRPhotogrammetry, PBRMultiAngle, PBRApproximated
```
**Check:** Read creationMethod on every asset you take: none is PBRProcedural.
**Applies to:** other: ambientCG API v2 (November 2026)
**I assumed:** a CC0 library that lists 15 travertines would have a real scan among them.
**What happened:** its API gives every asset a `creationMethod`, and all 15 travertines are `PBRProcedural`, made by a program. So are 31 of its 39 plasters, and 37 of 60 fabrics sampled. Poly Haven, the other CC0 library, has no travertine at all.
**The fix:** the brief asked for a real photograph, so the tray is oak: Poly Haven's veneers are scans.
**Evidence:** commit cbcb548; the API's answer of 2026-11-06.
:::

## What is not perfect

- **A few pictures wait for a remake.** A ring's outer fringe, faint clip-hanger rods on two pairs of trousers, and three views of one denim piece show what the pipeline cannot clean.
- **Lengths are not true to life.** A dress hangs about as long as the tops.
- **The image tools' terms are not verified.** Every garment and accessory picture is AI-generated, and the tools' terms for shipping their images in an MIT product have not been checked. Check them yourself, or replace the pictures.
- **Edges were judged on the store's own grounds.** That is the day wall, the night wall, the tray and the plates, at 300%, by score and by eye. The score is a measure of grey fringe only.

## Make it yours

Install the component and give it your own pictures:

::install

To make hanger pictures of your own, take `scripts/photos` from the [public source](https://github.com/upfork-dev/free-components/tree/main/hangline):

1. **Shoot or generate them to one rule:** the garment straight on, on one kind of hanger, under one light, at one camera height, on a grey no garment crosses.
2. **Describe each file in `set.json`:** its crop, and whichever settings it needs (`shadow`, `not_backdrop`, `keep`, `drop`, `clear_holes`, `band`).
3. **Run** `pipeline.py`, then `export.py`.
4. **Run** `audit_edges.py`, and read the crops on every ground before you trust a cut-out.

`PHOTOS.md` shows how to run each step.
