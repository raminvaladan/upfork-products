# Steak photography (raw)

`raw/` holds the pictures `pnpm photos:build` turns into the hero's plates and doneness lens. Names (PNG, JPEG or
WebP):

- `plate-porterhouse`, `plate-ribeye`, `plate-strip`, `plate-filet`, `plate-tomahawk`, `plate-wagyu`: one plate
  each, from straight above, the whole plate and its gold rim in a square picture;
- `slice-blue`, `slice-rare`, `slice-medium-rare`, `slice-medium`, `slice-medium-well`, `slice-well-done`: the cut
  face of the same steak at each doneness, cropped square and lined up so the lens crossfades without a jump.

## The slices (done, 2026-10-22)

Cut from two generated pictures: a five-panel doneness grid (blue, rare, medium, medium well, well done; 1536×1024)
and one medium-rare close-up (1536×1024). Each square is centred on the cut face, clear of the grid's labels, and
sized so the crust, the cut face and the slate sit at the same height in all six (grid squares 315 px top row,
280 px bottom row; the medium-rare square 605 px, scaled to 300 to match the others' detail). Checked by blending
each neighbouring pair 50/50: no double edges.

## The plates (still to make)

`plate-template.jpg` is the template: the plate, flat warm-gray background, light and overhead framing the cut-out
needs. Make each plate as an **edit of the template** (attach it, one new chat per plate): `node
scripts/photos/prompts.mjs` prints the six prompts, and `node scripts/photos/generate.mjs` sends them through the
GapGPT tools when there is credit. Text-only prompts, and tools that do not really edit the attached picture (a
second batch on 2026-10-22 came out at 45°, every plate an oval), drift to a three-quarter view, a dark table, a
plate cut off by the frame or side dishes. None of those can be cut out: the board's plates are seen from above.

Look at every picture at 100% before building: straight overhead (the plate a circle, not an oval), the whole gold
rim inside the picture, nothing crossing the rim, only the steak and its named garnish (no vegetables or potatoes),
no cutlery, hands or text.
`pnpm photos:build` stops on a picture without a round plate in it.
