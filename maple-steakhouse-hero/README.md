# Maple — Interactive Steakhouse Hero

A hero section for a premium steakhouse. Maple, a cartoon Hereford cow in a mustard knitted scarf, stands at the
end of the counter and watches the board: she looks down at the steak the guest points at, follows the pointer
along the plates, and lifts her head into a big smile when the guest picks a doneness or looks back up at the
headline.

Her motion is an AI-generated video turned into a keyed, recolourable frame sequence and scrubbed live.

> Work in progress: this README grows phase by phase.

## The frame pipeline

```
pnpm maple:frames                 # the video path is in package.json
node scripts/maple-frames/build.mjs --input "<path to maple-source.mp4>" --review
```

- `scripts/maple-frames/segments.mjs`: which source frames make which clip (1-based, as ffmpeg numbers them),
  the posters, the tiers and the budgets. A 2× upscaled copy of the same video drops in without changes.
- `scripts/maple-frames/keyer.mjs`: the background key (pure functions, unit-tested).
- `scripts/maple-frames/build.mjs`: extract → key → crop → measure → thin → pack → encode → write
  `src/components/maple-hero/maple-manifest.ts` and `public/maple/`.
- `--review` writes contact sheets, face sheets, 400% crops and the scarf mask over every palette to
  `.review/maple-frames/` (git-ignored).

Keyed frames are cached in the temp folder (`maple-keyed-*`), keyed by the video and the keyer's source, so a
second run only re-encodes.
