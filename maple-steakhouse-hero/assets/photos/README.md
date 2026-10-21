# Steak photography (raw)

Put the generated pictures here, named exactly:

- `plate-porterhouse.png`, `plate-ribeye.png`, `plate-strip.png`, `plate-filet.png`, `plate-tomahawk.png`,
  `plate-wagyu.png`: top-down plates on the flat warm-gray background (#D0C9BD);
- `slice-medium-rare.png` (the base), then `slice-blue.png`, `slice-rare.png`, `slice-medium.png`,
  `slice-medium-well.png`, `slice-well-done.png`: the same steak, only the inside's colour changed.

`node scripts/photos/generate.mjs` makes the missing ones with the GapGPT tools; `node scripts/photos/prompts.mjs`
prints the prompts. Look at every picture at 100% (no extra steaks, cutlery, hands, text or plastic look; the
doneness must match its name), then run `pnpm photos:build`.
