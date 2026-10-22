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

## The plates (2026-10-22)

The board shows the plates at 45°, sitting on the counter, so the photographs are shot at 45° too: a plate is an
oval about 1.5 times as wide as tall. `pnpm photos:build` finds each plate by its gold rim (seen from any angle, on
any background), keeps the white lip under its front edge and, for the tomahawk only, the bone that reaches past
the rim; it balances every plate's porcelain to the same white, so a plate shot in cooler light matches.

To remake one, edit `plate-template.jpg` (the filet plate: the angle, background and light the set shares; attach
it, one new chat per plate) with the prompt `node scripts/photos/prompts.mjs` prints for that cut. Text-only prompts
drift to another angle, a textured table or a plate cut off by the frame.

Look at every picture at 100% before building: the plate at the set's angle, the whole gold rim inside the
picture, only the steak and its named garnish (no vegetables or potatoes), no cutlery, hands or text.
`pnpm photos:build` stops on a picture without a plate with a gold rim in it.
