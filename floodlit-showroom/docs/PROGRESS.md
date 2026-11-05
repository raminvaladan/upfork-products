# Progress

## P0: photographs and wall (2026-11-05) — stopped for Ramin's approval

No room code exists.

**The rule changed during this phase.** It began as real photographs only, and at about 15:00 Ramin allowed AI-generated images that he supplies himself, because the search for real logo-free shoes had stopped at 7 and the VPN kept dropping. His words reached me through the supervising session: "ببین وی پی ان افتضاحه چندتا عکس باقیمانده برای همشون سریع پرامپت بنویس بده که بدوم به گروک تا بسازتشون". I generated nothing.

**Preflight:** called with the task sentence. Lessons used: L-9VVE (rim allowance, now both ways), L-7GKR (white on white cannot be keyed: the white trainer's sole is traced instead), L-5TKJ noted for later. `preflight` with `package.json` waits for P1, because no `package.json` exists yet.

**`search_lessons`:** run on three surprises: the wide blur, the tile seam, and Burst's 403. **None fits (total 0 each).** I ran these after the work on each, not at the moment of the surprise, which is what the brief asked for. From here on I run them at the moment.

**Lessons recorded:** 18 (10 design, 4 my-mistake, 4 tools). See `docs/LESSONS.md`.

**Network:** at 14:31 to 14:34 the VPN was off (`loc=IR`), and Commons and `polyhaven.com` still answered. At about 15:06 it came back (`loc=JP`). Downloads finished and "VPN no longer needed" went to the supervisor at about 15:10, before the instruction not to send it reached me. One more small file, the height map, was fetched right after, with the VPN still on.

### The 10 pairs, chosen from 18

Real photographs were re-cut from Pacewall's source files with Pacewall's matte as a starting point. AI images start from Pacewall's cut-outs. All checked at 100% on `#141316` and `#DEDAD1`.

| Shoe | What it is | Kind | Source | Exports 480 / 960 / largest KB | Detail ratio at focus size | Coloured |
|---|---|---|---|---|---|---|
| red-high | high-top | **real** | 4887×3757 | 28.6 / 65.1 / 234.6 | 0.41 | **yes** |
| court-panel | court | **real** | 6208×4480 | 17.4 / 59.5 / 224.6 | 0.42 | no |
| white-trainer | training | **real** | 5086×3752 | 19.4 / 59.3 / 277.6 | 0.34 | no |
| mesh-runner | road | **real** | 3840×2560, 0.5 MB | 21.3 / 58.5 / 206.3 | 0.20 | no |
| black-lace | everyday | **real** | 3840×2560, 0.5 MB | 20.6 / 67.7 / 199.6 | 0.22 | no |
| cobalt-runner | road | AI, Grok, prompt 1 | 1168×784 | 18.3 / 54.9 / 140.6 | 0.21 upscaled | **yes** |
| neon-racer | race | AI, Grok, prompt 2 | 1168×784 | 20.1 / 56.3 / 139.3 | 0.21 upscaled | **yes** |
| olive-trail | trail | AI, Grok, prompt 4 | 1168×784 | 19.6 / 56.5 / 144.2 | 0.16 upscaled | **yes** |
| lagoon-low | low basketball | AI, Grok, prompt 7 | 1168×784 | 21.7 / 63.1 / 152.5 | 0.17 upscaled | **yes** |
| slate-gym | gym | AI, ChatGPT, prompt 9 | 1536×1024 | 23.3 / 67.1 / 205.9 at 1571 px | 0.33 at 1571 px | heel only |

Detail ratio means fine detail against half-size detail, inside the shoe. On a shoe smaller than focus size it is not comparable, so read the slate-gym figure with its width in mind.

**The honest count against §4:** 10 pairs, as the brief asked, and 5 or 6 strongly coloured against 4 asked. But only **5 of the 10 are real**, and only those 5 meet the 3000 px rule. Three of those 5 are truly sharp at focus size. Variety: road, race, trail, court, high-top, low basketball, training, gym, everyday.

**Not chosen:** `coral-runner` and `blue-runner` (real, previews, fail the rule unless their originals arrive); `crimson-daily`, `teal-trail`, `violet-mid`, `pine-court`, `sand-knit`, `lilac-chunky` (AI). All eight are on both sheets, small, under "Not chosen". `pine-court` (08) reads a little classic, so it stayed out. `violet-mid`'s white side panel is a little too close to a known basketball look for my taste, which is why it was not picked over the others.

**Ramin's `wall.jpg` is AI-generated and not used,** because real walls passed.

**Checks the supervisor asked for:**
- `lagoon-low` (07): the teal marks on the back edge of the heel went with the cut-out. Nothing was cloned or painted.
- `cobalt-runner` (01, the new version), `neon-racer` (02), `olive-trail` (04): the grey smudges on the background went with the cut-out. `teal-trail` (05) too, in its reserve thumbnail.

### How soft the 1168 px images look at focus size

Measured on four Grok images, each about 1000 px wide as a cut-out, shown at about 2000 px:

- **Without upscaling:** plainly soft. Edges and stitches are blurred, and laces look out of focus. The material still reads as fabric. On a 1× screen at 1440 px wide the shoe is about 900 px across, so it is close to its true size and looks fine. On a 2× screen, or in focus at a larger size, it is the softest thing in the room.
- **With Real-ESRGAN alone:** edges crisp, but the blue mesh turned into cracked leather. Rejected.
- **With the mix used (input softened 0.8 px, 55% model, 45% plain scaling):** outline and stitches clearly better, and the material mostly stays fabric, with some faint crazing left on `cobalt-runner`'s heel. Detail ratio 0.16 to 0.21, the same range as the two soft real Burst photographs (0.20, 0.22). The sharp real ones are at 0.34 to 0.42.
- **In practice:** Grok shoes hold up at focus size, are visibly softer than the three sharp real ones, and must have zoom off or very low. `trueWidth` in `src/data/photos.ts` carries the real width for that.

`slate-gym` (ChatGPT, 1571 px) is not upscaled: the permission covered Grok images only. It holds well at its true size. If the ChatGPT images should be upscaled too, that needs saying.

**Budgets:** every 960 px export is at most 70 KB and every largest export at most 280 KB. The ten at 480 px total 210 KB.

### Wall candidates

| Candidate | Source | Licence read live | Albedo / normal / detail KB | Low-frequency variation (std) | Relief from |
|---|---|---|---|---|---|
| A, painted-plaster (recommended) | 4096 px scan | CC0, Poly Haven licence page and FAQ | 240 / 100 / 10 | 2.6% | measured height map |
| B, plastered-wall | 4096 px scan | CC0, same pages | 168 / 112 / 8 | 0.8% | luminance of an albedo map: weak |
| C, stained-coat | 3024 px single photograph | CC0, Commons page source, `{{self|cc-zero}}` | 115 / 129 / 11 | 4.8%, mostly the stain along its top | luminance |

Maps for all three are in `photos-work/wall/`, not in `public/`, until a choice is made.

### Machine load during P0

7.7 GB of RAM, shared with the Karvan QA and Pacewall sessions. Free memory ranged from 675 MB to 2642 MB. One image job at a time. No performance number in this phase counts as a product measure. Decode times in `photos-work/export.json` were taken under that load, with Pillow, and are only a rough guide.

### Not verified

- **Grok's and ChatGPT's terms for shipping their images in an MIT product.** Recorded as not verified in `PHOTOS.md`. It has to be settled before this product is listed.
- AVIF against WebP decode in installed Chrome: P5.
- That no shoe here is a recognisable model: I judged by eye and cannot prove it. `black-lace` is the one I would ask Ramin to look at closely.
- Whether `court-panel`'s side panel is a maker's signature device. I could not identify the maker from the name printed on its tongue.
- Pexels and Burst licence wording is Pacewall's reading, not mine.
- How real and AI shoes look side by side under the room's light: they are lit differently at source. P1 will show it.

### Files

- `docs/photos-sheet-night.png` and `docs/photos-sheet-day.png`, 2460×17511 px, about 23 and 24 MB. `docs/photos-sheet-night-half.png` and `-day-half.png`, 1110×7900 px, small enough to reach a phone. **None of these is committed, because of their size** (see `.gitignore`). They stay on disk.
- `public/shoes/`, `src/data/photos.ts` (10 shoes, each with `kind` and `trueWidth`), `scripts/photos/`, `PHOTOS.md`.
- `photos-source/` and `photos-work/` stay on this machine.
