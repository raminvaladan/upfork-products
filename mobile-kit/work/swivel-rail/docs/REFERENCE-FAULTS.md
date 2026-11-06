# Reference faults: Swivel

The faults found in the reference video (prompt §3), each closed with how it was verified. Frame numbers count from 1 at 30 fps. Nothing here is closed until its evidence is named.

| # | Fault | Required answer | Status | Verified by |
|---|---|---|---|---|
| V1 | A sports brand's logo, a real apparel print on the hero garment | No logos, brand prints or designer pieces anywhere | closed for the 33 pictures made | P0: every picture looked at, no logo, letter, label or face (one chin, cropped); recheck each new batch; P7 check |
| V2 | Every tag the same price; tiny tags | Readable tags with the price and a calm mark | seen at P1 | P1 stills: 12 pt tags with the price, "New", "Last sizes" or the old price struck through; each piece's own price |
| V3 | Five dark near-identical hoodies; side-on, a hoodie and a jacket look the same | A curated range, each recognisable side-on | open: a known gap in the demo data | Fourteen slots show five looks until Ramin's next batch (P0 slot plan); the component holds any range. Variety check waits for real pictures |
| V4 | A lilac-to-green gradient behind the hems and the text | One calm surface | seen at P1 | P1 stills: bone paper and a warm pool of light behind the rail, grain-dithered; colour only from the clothes |
| V5 | Flat cut-outs with no shadow that halt like stickers | Soft shadows from one light; a pendulum sway on stopping | open | P1 stills, P2 filmstrips |
| V6 | The rail runs off both screen edges | A rail with ends and brackets; bunches at the ends | seen at P1 | P1 stills at four sizes: brackets inside the screen; both ends bunch; no outline past a bracket (LESSONS 21) |
| V7 | 9 px grey hint and slogan on a gradient | No text under 12 pt, body 15+, 4.5:1; one hint that goes | open | P1 contrast, P5 |
| V8 | Old and new text overlap for two frames | Out, then in, never overlapping; fixed layout | open | P2 filmstrips |
| V9 | The turn squashes the piece into a sliver | A turn with depth, never under about a third of the front width | seen at P1 | Narrowest frame is the hand-over to the side photo, at max(0.88 of its width, 0.34 of the front): 0.34–0.46 of the front for the four real pieces (`perspectiveTurn`); strips T, A, B |
| V10 | The front view appears see-through over the sliver | No garment see-through in any frame | seen at P1 | Every picture opaque in every frame by construction (no opacity on a garment layer, only on tinted copies over an opaque one); masters pass the V10 gate (deep 0, specks 0). Filmstrips at P2 |
| V11 | Neighbours jump in one frame to make room | Neighbours move in the same motion as the turn | open | P2 filmstrips |
| V12 | Centring is a second move a second later; everything drawn twice | Turn and centring are one motion; drawn once | open | P2 filmstrips |
| V13 | The turned piece's tag overlaps its neighbour's | Tags never overlap | seen at P1 (at rest) | Only the two neighbours show tags, each on its outer side, hidden where it would cross the rail's end; P2 filmstrips for motion |
| V14 | Opening: the piece goes see-through, then jumps 100 px | One continuous opaque flight from the hook | open | P3 filmstrips |
| V15 | Rail and detail dissolve under a white veil | The detail rises as a sheet; the rail steps back | open | P3 filmstrips |
| V16 | Sizes and button appear grey first, looking disabled | Content enters in its final colours | open | P3 filmstrips |
| V17 | Size S chosen for the shopper | No size chosen until the shopper chooses (one-size aside) | seen at P1 | P1 stills: "Choose a size" with no chip chosen; a single-size piece is chosen by the code (`SizeChips`) |
| V18 | Sizes in the order S, L, M, XL | Real order, from checked data | closed for the demo data | `scripts/qa/check_data.py`: all 14 in order, each chart matching its chips |
| V19 | Two chips look chosen at once | Exactly one chosen chip in every frame | open | P3 filmstrips |
| V20 | The hook runs to the top of the screen; half the screen empty; Back tab unused | A short rod; a gallery and buying that fill the sheet | seen at P1 | P1 detail stills: a short rod, a gallery labelled Front, Side, Back, Worn, Up close (what the data has), buying and the details below; P3 for the rest |
| V21 | Adding greys out the button and sizes for 1.3 s | The pill keeps colour and width, progress inside | open | P3 |
| V22 | A misaligned copy grows over the photo, flies to Close and stops in mid-air | A copy exactly over the photo flies on an arc into the bag button | open | P4 filmstrips |
| V23 | The bag opens by itself as a three-screen dissolve, a half-empty page | The bag opens only when asked, a sheet sized to its content | open | P4 |
| V24 | Colours, stock, size guide, zoom, quantity, remove, empty bag, dark, landscape, tablet, large text, readers, reduced motion, RTL, loading, errors never shown | All present | open | P3–P5 |
