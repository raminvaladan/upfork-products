# Demo photos, clips and music

<!-- Written by scripts/media.mjs (`pnpm media`) from the same tables it downloads from. Edit the script, not this file. -->

The demo's photographs are from [Unsplash](https://unsplash.com), used under the [Unsplash License](https://unsplash.com/license)
(free to use, including commercially, no attribution required). The two clips are from
[Pexels](https://www.pexels.com), used under the [Pexels License](https://www.pexels.com/license/). The music is
"One Night In France ( Lofi, Nostalgic, Chill )" by HoliznaCC0, released into the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), so it can
ship inside a paid product.

`pnpm media` downloads all of it, crops each photo to its window's shape and writes WebP at 640 and 1600 px wide
with a tiny blurred placeholder, cuts each clip to an 8-second loop whose end dissolves into its start, and
transcodes the track to a 128 kbps MP3.

The people pictured do not endorse anything here; replace the media with your own before you launch.

| File | Photographer / artist | Source | License |
| --- | --- | --- | --- |
| brand-design | [Vitalii Abakumov](https://unsplash.com/@scoutori) | [Unsplash 12ySg9sJ32I](https://unsplash.com/photos/pastel-paper-sheets-in-pile-12ySg9sJ32I) | [Unsplash License](https://unsplash.com/license) |
| golden-hour | [Alef Morais](https://unsplash.com/@alef_visuals) | [Unsplash YFFq1c9NdlM](https://unsplash.com/photos/woman-silhouetted-against-a-warm-sunset-glow-YFFq1c9NdlM) | [Unsplash License](https://unsplash.com/license) |
| flowers | [Danielle Suijkerbuijk](https://unsplash.com/@vandaantje) | [Unsplash maLQEdDxh8Y](https://unsplash.com/photos/a-group-of-pink-and-white-flowers-on-a-pink-background-maLQEdDxh8Y) | [Unsplash License](https://unsplash.com/license) |
| peace | [Guillaume Galtier](https://unsplash.com/@paititi) | [Unsplash 3YrppYQPoCI](https://unsplash.com/photos/white-clouds-3YrppYQPoCI) | [Unsplash License](https://unsplash.com/license) |
| mood | [Mollie Sivaram](https://unsplash.com/@molliesivaram) | [Unsplash ts1zXzsD7xc](https://unsplash.com/photos/black-white-and-brown-long-coated-dog-wearing-black-sunglasses-ts1zXzsD7xc) | [Unsplash License](https://unsplash.com/license) |
| motion-design | [Paris Bilal](https://unsplash.com/@parisbilal) | [Unsplash _1sHyMbRqRA](https://unsplash.com/photos/a-pink-tennis-ball-flying-through-the-air-_1sHyMbRqRA) | [Unsplash License](https://unsplash.com/license) |
| cover | [Plufow Le Studio](https://unsplash.com/@plufow) | [Unsplash o_kL4fzr0qs](https://unsplash.com/photos/a-blurry-image-of-a-pink-and-blue-background-o_kL4fzr0qs) | [Unsplash License](https://unsplash.com/license) |
| arches | [Pommelien da Silva Cosme](https://unsplash.com/@pomylka) | [Unsplash nnDgdAGoeAE](https://unsplash.com/photos/arches-of-tinmel-mosque-in-morocco-nnDgdAGoeAE) | [Unsplash License](https://unsplash.com/license) |
| ceramics | [Oshin Khandelwal](https://unsplash.com/@thebloomintale) | [Unsplash EQpXnijYejQ](https://unsplash.com/photos/white-clay-vases-on-table-EQpXnijYejQ) | [Unsplash License](https://unsplash.com/license) |
| dune | [Zetong Li](https://unsplash.com/@zetong) | [Unsplash HEf0fKgJA1Q](https://unsplash.com/photos/a-group-of-sand-dunes-in-the-desert-HEf0fKgJA1Q) | [Unsplash License](https://unsplash.com/license) |
| sunlit-room | [Robert Katzki](https://unsplash.com/@ro_ka) | [Unsplash GvxNOKF_9fM](https://unsplash.com/photos/green-leafed-plant-near-beige-wall-GvxNOKF_9fM) | [Unsplash License](https://unsplash.com/license) |
| beach (clip) | [MissDeena Travels](https://www.pexels.com/@missdeena-travels-3748297/) | [Pexels 6859482](https://www.pexels.com/video/aerial-footage-of-sea-waves-rushing-to-the-shore-6859482/) | [Pexels License](https://www.pexels.com/license/) |
| sunlight (clip) | [Thiago José Amaral](https://www.pexels.com/@thiago-jose-amaral-3362454/) | [Pexels 5732088](https://www.pexels.com/video/video-of-a-plant-shadow-on-the-wall-5732088/) | [Pexels License](https://www.pexels.com/license/) |
| track | HoliznaCC0 | [Free Music Archive: One Night In France ( Lofi, Nostalgic, Chill )](https://freemusicarchive.org/music/holiznacc0/public-domain-lofi/one-night-in-france-lofi-nostalgic-chill/) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |

The beach clip's wave sound is generated with ffmpeg `anoisesrc` (low-passed brown noise with a slow swell); no
third-party audio is used. The sunlight clip has no sound.

`my-world.mp4` (the glowing orb) and `slider-ui.mp4` (the slider panel) were drawn frame by frame for this product by
`scripts/videos.mjs` from the scenes in `scripts/video-scenes/`: no third-party footage, yours to use with the component.
