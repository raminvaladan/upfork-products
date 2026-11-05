# Progress

## P0: photographs and images

**State:** closed. 18 shoes: 7 real photographs of 6 models, approved by Ramin ("بله، با همین ۷ تا"), and 11 AI-generated images he made himself after lifting the rule for the shoes still missing. The two Pixabay shoes stay at 1280 px by his decision and are no longer provisional. Component code started after his approval.

**The last search round was incomplete.** What ran: Unsplash, Pexels, Pixabay, Burst and Wikimedia, as counted below. What did not: Burst's `/shoes` and `/run` tag pages, because the connection dropped; most of Kaboompics, where I read 27 captions and opened nothing; Openverse, which answered once and was not searched. No new shoe came from that round. Ramin ended it before it finished, so these gaps were not closed and the count of 888 is not a full survey of those sites.

**The rule change.** At about 14:55 Ramin wrote: "ببین وی پی ان افتضاحه چندتا عکس باقیمانده برای همشون سریع پرامپت بنویس بده که بدوم به گروک تا بسازتشون". "Never AI" is lifted only for the files he supplied. I generated none. Eight came from Grok at 1168×784 and three from ChatGPT at 1536×1024 ("اره png ها خروجی gpt هست"). `PHOTOS.md` labels each one. **The terms of both tools for shipping images in an MIT product are not verified.** That is open for Ramin before any listing.

**The eleven, checked by eye at about 250% of a medium slot, on mid-grey, the dark wall and magenta.** No readable mark, letter or device on any of them. All are side views within the angle rule. All backdrop smudges went with the cut-out.

| # | Shoe | Result |
|---|---|---|
| 01 | cobalt-runner | Pass. Seed for the white sole, floor shadow traced by hand at both ends |
| 02 | neon-racer | Pass. Seed for the white sole |
| 03 | crimson-daily | Pass |
| 04 | olive-trail | Pass. Floor shadow as dark as the lugs, so the lug line is traced by hand. At full size the lug tips look a little cut |
| 05 | teal-trail | Pass. Seed for the grey midsole, lug line traced by hand |
| 06 | violet-mid | Pass on marks. **For Ramin:** the closest of the set to a well-known basketball silhouette, in its collar and panels |
| 07 | lagoon-low | Pass. The teal marks are a thin sliver past the back edge of the heel and do not read as a device. I left them out of the cut-out with a hand seed, which paints nothing. The edge there is a little less clean than the rest at full size |
| 08 | pine-court | Pass on marks. **For Ramin:** reads more classic than the rest, and green heel plus perforated side is the closest to a well-known tennis shoe |
| 09 | slate-gym | Pass. Floor shadow traced by hand at both ends |
| 10 | sand-knit | Pass. Pull loop kept open |
| 11 | lilac-chunky | Pass. Pull loop kept open, grey lugs on a grey backdrop traced by hand |

**Preflight:** run once at the start, with a sentence about cutting out shoe photographs. No `package.json` exists yet, so the second preflight comes with P1.

**Lessons read and used:**

- L-9VVE (a rim light keyed onto a dark page shows as a halo): the edge step caps outline brightness against the material just inside (`rim_allow`).
- L-7GKR (white on grey keys away): the reason for checking white soles by eye on every wall, and for not keying the white-on-white sole in the end.
- L-BHR3 (growing a contact shadow eats the subject): read after the floor shadow problem. I did not use its grow method; hand seeds and a dark gate did the job here.

**`search_lessons` on surprises, done after the fact, not at the moment each one happened:**

- "cf_laplacian got multiple values for keyword argument is_known": no lesson fits.
- "CRYPT_E_REVOCATION_OFFLINE schannel curl revocation": no lesson fits.
- "cut out product photo background shadow clone retouch ghost": no full match; L-7GKR, L-BHR3, L-105V came up as near.

**Lessons recorded this phase:** 22 entries in `docs/LESSONS.md` (1 to 17, 26 to 30).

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

- `coral-runner` and `blue-runner` are from Pixabay's 1280 px preview (sole about 930 px). The rule asks for at least 2,400 px in the source, and it no longer holds for this set. Ramin decided they stay.
- Edges were inspected by eye at 100% of the master on mid-grey and on the dark wall, and at 200% on the sheets. No halo was measured with numbers.
- The black-on-dark separation (≥ 1.6:1) is a P1 measurement, with the downlight. Without it `black-lace` is barely visible on the dark wall, as expected.
- BiRefNet was not used, see lesson 9. No result here depends on it.
- The Unsplash licence page rendered only its navigation. No Unsplash photo is used.
- AVIF's decode time was measured with Pillow (0.68× WebP), not yet in Chrome.
