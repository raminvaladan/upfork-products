# UpFork's reels

Vertical videos for Instagram (and Shorts, X) made without a camera: a product's live page shown on the screen of a
scene photo, with a camera that moves in to the screen and back, UpFork's titles and an end card.

## The pieces

- `scenes/<name>/`: one scene each, made by `scenes/detect.py` from the photos in `C:\Ramin\irinlayer\instagram\photo`:
  `photo.jpg`, `screen.png` (the screen's matte; a phone's rounded corners and notch stay out) and `scene.json` (the
  screen's corners). Scenes now: desk-night, desk-panels, desk-day, desk-blue-studio, desk-blue-shelf, laptop-cafe,
  phone-flatlay. `scenes/_review/` shows each detection for checking by eye.
- `capture.mjs`: records a product's page frame by frame on a virtual clock (its requestAnimationFrame, clocks and
  animations are ours), so WebGL heroes come out at full quality with no dropped frames. What happens on screen is a
  small script (`act.mjs`): `act(t)` for scrolling, and `pointer` for a drawn pointer that glides to buttons found by
  their words and clicks them with real mouse events (`03-sofreh` is the example). `prepare({ context, url })` runs
  before the page loads, for signing in through the API (`17-sponsor-bot`); a click that reloads the page is waited out.
- `compose.html` + `compose.mjs`: lays the frames onto the scene's screen, moves the camera between shots (`wide`,
  `screen`, `fit`, and `{ follow: zoom }`, which slides after the pointer), adds the top mark, the product's title,
  captions on the screen's edge and the end card, and encodes the MP4 and a cover.
- `brand/wordmark.txt`: the header's UpFork wordmark (Admin → Logo), for the end cards.

## A new reel

1. Run the product's own build locally (`next start` on a free port; never 5470 or 4700).
2. Make `instagram/NN-name/act.mjs` (what happens on screen) and `reel.mjs` (scene, camera keys, titles, end card);
   `02-infall` is the example.
3. `node capture.mjs --url=http://localhost:PORT --size=1600x925 --seconds=S --warmup=4 --script=instagram/NN-name/act.mjs --out=instagram/NN-name/product --dark`
   (`--at=1,3,6` saves single moments for checking first). The size's aspect should match the scene's screen.
4. `node compose.mjs instagram/NN-name` (`--at=…` for stills) → `reel.mp4` + `cover.jpg`.

The camera never comes closer than the whole monitor: the screen at 0.98 of the frame's width (Ramin, 2026-10-18), so the bezel just shows on
both sides (Ramin's rule; a laptop, whose lid is wider than its screen, sets `fitZoom: 0.9`). `screen` and `follow`
shots are held to that unless a reel sets `allowCrop: true`.

Finished reels and covers go to `C:\Ramin\irinlayer\instagram\reels` as `<name>.mp4` and `<name>_cover.jpg`.

Music is added in Instagram when posting (its licensed library); the files carry a silent track. Keep text out of the
bottom ~420 px and the right ~140 px, where Instagram draws its caption and buttons.
