# Credits

## Icons

The filled glyphs in `components/duet-sidebar/glyphs.tsx` are paths from [Phosphor Icons](https://phosphoricons.com)
("fill" weight), copied in by `scripts/glyphs.mjs` so the component has no icon dependency. Phosphor is MIT licensed:

> MIT License — Copyright (c) 2023 Phosphor Icons
>
> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
> documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
> rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
> persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
> Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
> WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
> COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
> OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

The Shorts glyph, the chevrons and the window-dot marks are drawn for Duet. So is the Playtide mark (a squircle cut by
a wave, with a tide crest and a play notch): it is original and resembles no real platform's logo.

## Fonts

The demos use [Poppins](https://fonts.google.com/specimen/Poppins) (Indian Type Foundry) and, for Persian,
[Vazirmatn](https://github.com/rastikerdar/vazirmatn) (Saber Rastikerdar), both under the
[SIL Open Font License 1.1](https://openfontlicense.org). The Latin and Arabic-script subsets, as woff2, sit in
`components/demo/fonts/` (from Fontsource). The component itself loads no font.

## Photos

The demo photos are from [Unsplash](https://unsplash.com), used under the [Unsplash License](https://unsplash.com/license):
free to use, commercial use included, no permission needed. `pnpm photos` (scripts/photos.mjs) fetches them and cuts
them into `public/duet/`. They are demo content only: swap in your own before you launch.

Playtide, its channels, the people's names and the video titles are all made up. A photo's subject has nothing to do
with the name or title it illustrates.

<!-- photos:start -->
| In the demo | Used as | Photographer | Photo |
| --- | --- | --- | --- |
| sami | avatar | Kyle Williamson | [msvYQRg2hpY](https://unsplash.com/photos/a-man-with-red-hair-msvYQRg2hpY) |
| mina | avatar | Amin Alizadeh | [NmI](https://unsplash.com/photos/a-woman-with-long-hair-is-posing-for-a-picture-79xeVoi-NmI) |
| wren | avatar, channel | Marlis Trio Akbar | [2_1pezL2DPQ](https://unsplash.com/photos/a-woman-is-working-on-a-pottery-wheel-2_1pezL2DPQ) |
| northbound | channel | Johnathan Macedo | [4NQEvxW2_4w](https://unsplash.com/photos/man-in-white-chef-uniform-cooking-4NQEvxW2_4w) |
| ada | channel | Douglas Fehr | [NPy59VPyYYg](https://unsplash.com/photos/woman-in-black-framed-eyeglasses-using-macbook-NPy59VPyYYg) |
| fieldnotes | channel | Kyle Loftus | [tn9tmUmQA4A](https://unsplash.com/photos/man-in-black-knit-cap-holding-black-video-camera-tn9tmUmQA4A) |
| lofi | channel | Andrea Cipriani | [GTIutdltrkA](https://unsplash.com/photos/vinyl-record-spinning-on-turntable-GTIutdltrkA) |
| tidewater | channel | Andrzej Kryszpiniuk | [4wFqHZ1ONnM](https://unsplash.com/photos/birds-eye-view-of-sea-waves-4wFqHZ1ONnM) |
| deepfield | channel | Steve Busch | [MXEEjQ4iCsg](https://unsplash.com/photos/the-rosette-nebula-in-vibrant-red-and-pink-hues-MXEEjQ4iCsg) |
| tagliatelle | thumbnail | Jorge Zapata | [4nXkhLCrkLo](https://unsplash.com/photos/person-sheeting-dough-4nXkhLCrkLo) |
| glacier-lakes | thumbnail | Roberto Nickson | [0](https://unsplash.com/photos/calm-mountain-lake-reflecting-snowy-peaks-vZ1JAXUO3-0) |
| command-palette | thumbnail | Fotis Fotopoulos | [6sAl6aQ4OWI](https://unsplash.com/photos/smartphone-and-computer-monitors-with-code-6sAl6aQ4OWI) |
| night-drive | thumbnail | Panagiotis Falcos | [9ZRqoZoyCPs](https://unsplash.com/photos/a-keyboard-and-a-speaker-in-a-dark-room-9ZRqoZoyCPs) |
| lantern-alley | thumbnail | Denys Nevozhai | [D68ADLeMh5Q](https://unsplash.com/photos/alleyway-with-red-lanterns-in-tokyo-D68ADLeMh5Q) |
| atlantic-swell | thumbnail | Andrzej Kryszpiniuk | [4wFqHZ1ONnM](https://unsplash.com/photos/birds-eye-view-of-sea-waves-4wFqHZ1ONnM) |
| rosette | thumbnail | Steve Busch | [MXEEjQ4iCsg](https://unsplash.com/photos/the-rosette-nebula-in-vibrant-red-and-pink-hues-MXEEjQ4iCsg) |
| forest-rain | thumbnail | Johannes Plenio | [hvrpOmuMrAI](https://unsplash.com/photos/yellow-lights-between-trees-hvrpOmuMrAI) |
| desk-setup | thumbnail | Nikita Kachanovsky | [OVbeSXRk_9E](https://unsplash.com/photos/a-desk-with-a-computer-monitor-and-keyboard-on-it-OVbeSXRk_9E) |
| moon-jar | thumbnail | Reine Decazelles | [ocwO784njzo](https://unsplash.com/photos/woman-working-with-clay-in-an-art-studio-ocwO784njzo) |
| crossing | thumbnail | Jezael Melgoza | [alY6_OpdwRQ](https://unsplash.com/photos/cars-in-neon-shibuya-intersection-alY6_OpdwRQ) |
| stock-pot | thumbnail | Sonia Nadales | [fouEwdmKPIg](https://unsplash.com/photos/a-person-stirring-food-in-a-pot-on-a-stove-fouEwdmKPIg) |
| grade-on-a-budget | thumbnail | Sirisvisual | [IcwAKUhNGXs](https://unsplash.com/photos/camera-on-tripod-with-zoom-lens-IcwAKUhNGXs) |
| blue-vinyl | thumbnail | Konstantinos Hasandras | [aivbDhWuFyw](https://unsplash.com/photos/black-and-blue-turntable-aivbDhWuFyw) |
| alpine-dusk | thumbnail | Donna Elliot | [bRGsLkB2h2I](https://unsplash.com/photos/the-sun-is-setting-over-a-mountain-lake-bRGsLkB2h2I) |
| orion | thumbnail | Bryan Goff | [eYHdM](https://unsplash.com/photos/orion-nebula-astrophotography-f7YQo-eYHdM) |
| night-ollie | short | Juan Pablo | [2gwALr2isjM](https://unsplash.com/photos/skateboarder-airborne-at-night-with-lights-above-2gwALr2isjM) |
| latte-art | short | Nathan Dumlao | [ikU3J1nr52w](https://unsplash.com/photos/aerial-photography-of-cafe-latte-on-table-ikU3J1nr52w) |
| pink-board | short | Knut Robinson | [DTHtjyRuozs](https://unsplash.com/photos/woman-surfing-on-pink-board-DTHtjyRuozs) |
| neon-rain | short | Soheb Zaidi | [AYS2sSAMyhc](https://unsplash.com/photos/people-walking-on-street-during-night-time-AYS2sSAMyhc) |
| bowl-air | short | Tom Morbey | [r1SwcagHVG0](https://unsplash.com/photos/skater-jumping-in-concrete-skatepark-r1SwcagHVG0) |
| orange-crossing | short | Andre Benz | [lQTf_EUo6Fk](https://unsplash.com/photos/person-in-grey-raincoat-and-orange-car-crossing-the-intersection-lQTf_EUo6Fk) |
<!-- photos:end -->
