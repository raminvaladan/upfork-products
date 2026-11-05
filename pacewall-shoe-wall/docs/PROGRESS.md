# Progress

## P0: photographs

**State:** waiting for Ramin. No component code exists.

**Preflight:** run once at the start, with a sentence about cutting out shoe photographs. No `package.json` exists yet, so the second preflight comes with P1.

**Lessons read and used:**

- L-9VVE (a rim light keyed onto a dark page shows as a halo): the edge step caps outline brightness against the material just inside (`rim_allow`).
- L-7GKR (white on grey keys away): the reason for checking white soles by eye on every wall, and for not keying the white-on-white sole in the end.
- L-BHR3 (growing a contact shadow eats the subject): read after the floor shadow problem. I did not use its grow method; hand seeds and a dark gate did the job here.

**`search_lessons` on surprises, done after the fact, not at the moment each one happened:**

- "cf_laplacian got multiple values for keyword argument is_known": no lesson fits.
- "CRYPT_E_REVOCATION_OFFLINE schannel curl revocation": no lesson fits.
- "cut out product photo background shadow clone retouch ghost": no full match; L-7GKR, L-BHR3, L-105V came up as near.

**Lessons recorded this phase:** 17 entries in `docs/LESSONS.md`.

**Search, honest count.** "Seen" excludes thumbnails that failed to load.

| Source | Seen by eye | Passed every rule |
|---|---|---|
| Unsplash (free licence filter) | 103 | 0 |
| Pexels | 358 | 3 |
| Pixabay | 268 | 2 (same model, two colours) |
| Burst | 26 | 2 |
| Wikimedia Commons | 133 | 0 |
| **Total** | **888** | **7 photographs of 6 models** |

Target was 18. The rules were not lowered to reach it. Kaboompics: I only read 27 captions, opened no image. Openverse answered once, and I did not search it. Burst's `/shoes` and `/run` tag pages could not be read, because the connection dropped.

Rejections were almost all for one of three reasons: a visible maker's mark, more than about 20° off profile, or a foot or a second shoe in the way. At this rate, about one usable photograph per 130 seen, 11 more would mean about 1,400 more images, and the same photographs were already coming back.

**The seven:**

| Id | Type | Note |
|---|---|---|
| white-trainer | Training | Sole edge is a little rough in the source's texture at full size |
| red-high | Basketball-style court | Mirrored, 94% scale |
| court-panel | Court | Shot in the air on orange: levelled 9.2°, colour bounce removed, printed word and device cloned off the tongue |
| coral-runner | Running | **Preview resolution only** |
| blue-runner | Running | **Preview resolution only.** Same model as coral-runner in another colour. Six lugs marked by hand |
| black-lace | Training | For the black-on-dark test |
| mesh-runner | Running | Black mesh, white sole |

**Near misses, not counted.** Picture: `photos-work/near-misses.jpg`, on this machine only.

| Photo | Why it did not pass |
|---|---|
| Burst `navy-blue-and-white-left-shoe` | Clean and in profile, but a canvas lace-up: not clearly a sports shoe |
| Pixabay `sports-4875286`, purple runner | Leans on its pair, needs about 25° of rotation, small metal plate on the side |
| Pexels `30641951`, black strap trainer | About 25–30° off profile, reads as a school shoe |
| Pexels `19537610`, grey knit runner | About 25–30° off profile, and its pair overlaps it |
| Pixabay `sneakers-3105120`, black mesh trainer | Its pair stands behind it, black on black, faint round device on the side |
| Wikimedia `SOUL PURPOSE 1-1049`, purple high-top | Fashion sneaker; CC BY-SA 4.0 would need share-alike. Seen only as a thumbnail |

**Not met or not verified:**

- `coral-runner` and `blue-runner` are from Pixabay's 1280 px preview (sole about 930 px). The rule asks for at least 2,400 px in the source. Pixabay lists 6016×4000 for the coral one; I did not read the size for the blue one. The pane's download never finished and `curl` gets 403 above 1280. They cannot go past this sheet until the originals are in `photos-source/`.
- Edges were inspected by eye at 100% of the master on mid-grey and on the dark wall, and at 200% on the sheets. No halo was measured with numbers.
- The black-on-dark separation (≥ 1.6:1) is a P1 measurement, with the downlight. Without it `black-lace` is barely visible on the dark wall, as expected.
- Web search on the invented names (Kinra and the models) is not done. No model names exist yet; the ids here are working labels.
- Steps 5 and 6 of the pipeline (WebP and AVIF exports, `src/data/photos.ts`) wait for approval, because the set may change.
- BiRefNet was not used, see lesson 9. No result here depends on it.
- The Unsplash licence page rendered only its navigation. No Unsplash photo is used.
