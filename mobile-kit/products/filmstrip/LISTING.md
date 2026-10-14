# Filmstrip on UpFork

What goes into Admin → New product. Drop this folder (or its ZIP from `npm run pack`) on the form: the title, URL
name, summary, description, categories and tags below fill in from this file, and the code goes to the editor.

| Field | Value |
| --- | --- |
| Kind | Mobile component |
| Title | Filmstrip — Photo Scrubber & Squeeze Carousel for React Native & Expo |
| URL name | `filmstrip-react-native` |
| Summary | The photo app's gallery for React Native: a big viewer, and a strip where the current photo opens to its true shape between slivers of the others. Scrub the strip and the viewer follows frame by frame; swipe the viewer and the strip follows. No stretching, double-tap zoom, video chapters, 500 items smooth. |
| Categories | Carousels, Photos & Media |
| Tags | react-native, expo, reanimated, gallery, photo-viewer, scrubber, carousel, thumbnails |
| Plan | Ramin's choice |
| Files | `components/filmstrip/` (7 files) and `lib/use-scheme.ts` |
| Demos | `demos/gallery.tsx` (first: the poster), `demos/listing.tsx`, `demos/chapters.tsx` |
| Packages | `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `react-native-svg`, `expo-haptics` (the demos also use `react-native-safe-area-context`) |

## Description

```markdown
Filmstrip is the gallery from your phone's photo app, for your own app: a big viewer on top and, along the bottom, a strip where the current item opens to its true shape while every other one is squeezed into a sliver.

- **One position, two views.** Scrub the strip and the viewer follows frame by frame, with a parallax between pages; swipe the viewer and the strip slides along. Nothing ever drifts out of sync.
- **True shapes, never stretched.** Portrait, landscape and square open at their own aspect; slivers show the picture's centre. No width is animated: two clipping boxes slide over each other, so corners stay round and nothing distorts.
- **Feels like film.** 1:1 scrubbing from the first pixel, a decay and a snap, tap any sliver to jump, a haptic tick as each item crosses the centre.
- **A real viewer.** Double-tap (or double-click) to zoom about that point and drag around; swipe down to close when it's a modal; a counter and captions that morph.
- **Video chapters.** Items can be videos with duration badges and a play mark.
- **Any image, any layout, any size.** Draw pictures with Image, expo-image or anything else; use the viewer and strip apart; 500 items stay smooth because only what shows is mounted.

Three complete demos: a photo viewer whose place and time morph per photo, a stay listing with the strip over the photo, and a film's chapters. Every picture in them is painted by our own shader.
```
