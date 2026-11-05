# Progress

## P0: photographs and wall (2026-11-05) — stopped for Ramin's approval

No room code exists.

**Preflight:** called with the task sentence. Lessons used: L-9VVE (rim allowance, now both ways), L-7GKR (white on white cannot be keyed: the white trainer's sole is traced instead), L-5TKJ noted for later. `preflight` with `package.json` waits for P1, because no `package.json` exists yet.

**`search_lessons`:** run on three surprises: the wide blur, the tile seam, and Burst's 403. **None fits (total 0 each).** I ran these after the work on each, not at the moment of the surprise, which is what the brief asked for. From here on I run them at the moment.

**Lessons recorded:** 16 (9 design, 4 my-mistake, 3 tools). See `docs/LESSONS.md`.

**Network:** at 14:31 to 14:34 the VPN was off (`loc=IR`), and Commons and `polyhaven.com` still answered. At about 15:06 it came back (`loc=JP`). Downloads finished and "VPN no longer needed" went to the supervisor at about 15:10. One more small file, the height map, was fetched right after, with the VPN still on.

### Shoes at focus size

Each cut-out was re-cut from Pacewall's source files with Pacewall's matte as a starting point, then checked at 100% of 2000 px on `#141316` and `#DEDAD1`.

| Shoe | Source | Exports 480 / 960 / 2000 KB | Detail ratio | Strongly coloured | Verdict |
|---|---|---|---|---|---|
| red-high | 4887×3757, 1.4 MB | 28.6 / 65.1 / 234.6 | 0.41 | **yes** | pass |
| court-panel | 6208×4480, 1.8 MB | 17.4 / 59.5 / 224.6 | 0.42 | no | pass, mark cloned away |
| white-trainer | 5086×3752, 1.7 MB | 19.4 / 59.3 / 277.6 | 0.34 | no | pass after re-cut |
| mesh-runner | 3840×2560, 0.5 MB | 21.3 / 58.5 / 206.3 | 0.20 | no | pass at 100%, soft, zoom must stay low |
| black-lace | 3840×2560, 0.5 MB | 20.6 / 67.7 / 199.6 | 0.22 | no | pass at 100%, soft, zoom must stay low |
| coral-runner | 1280×851 preview | 23.7 / 59.8 / 92.0 at 1003 px | 0.39 | yes | **fail, below 3000 px** |
| blue-runner | 1280×851 preview | 25.7 / 63.3 / 90.5 at 978 px | 0.51 | yes | **fail, below 3000 px** |

Detail ratio on a preview is not comparable with the others, because it was measured at a much smaller size.

**The honest count:** 5 of the 7 pass. The brief hoped for 10 pairs with at least 4 strongly coloured. There is **1** strongly coloured shoe at full size. Variety among the 5: basketball-style high-top, court, training, road runner, everyday. No trail shoe.

**Budgets:** every 960 px export is at most 70 KB and every 2000 px export at most 280 KB. The five shoes at 480 px total 107 KB.

**Not used:** Pacewall's set now also holds 11 AI-generated images that Ramin made for that product. Floodlit's brief says real photographs only, so none entered this product.

### Wall candidates

| Candidate | Source | Albedo / normal / detail KB | Low-frequency variation (std) | Relief from |
|---|---|---|---|---|
| painted-plaster (recommended) | 4096 px scan, CC0 | 240 / 100 / 10 | 2.6% | measured height map |
| plastered-wall | 4096 px scan, CC0 | 168 / 112 / 8 | 0.8% | luminance of an albedo map: weak |
| stained-coat | 3024 px single photograph, CC0 | 115 / 129 / 11 | 4.8%, mostly the stain along its top | luminance |

Maps for all three are in `photos-work/wall/`, not in `public/`, until a choice is made.

### Machine load during P0

7.7 GB of RAM, shared with the Karvan QA and Pacewall sessions. Free memory ranged from 675 MB to 2642 MB. One image job at a time. No performance number in this phase counts as a product measure. Decode times in `photos-work/export.json` were taken under that load, with Pillow, and are only a rough guide.

### Not verified

- AVIF against WebP decode in installed Chrome: P5.
- That no shoe here is a recognisable model: I judged by eye and cannot prove it. `black-lace` is the one I would ask Ramin to look at closely.
- Whether `court-panel`'s side panel is a maker's signature device. I could not identify the maker from the name printed on its tongue.
- The cut-outs under real room light, which comes in P1.

### Files

- `docs/photos-sheet-night.png` and `docs/photos-sheet-day.png`, 2460×10071 px, 12.7 and 14.0 MB. **Not committed, because of their size** (see `.gitignore`). They stay on disk.
- `public/shoes/` (2 MB), `src/data/photos.ts`, `scripts/photos/`, `PHOTOS.md`.
- `photos-source/` and `photos-work/` stay on this machine.
