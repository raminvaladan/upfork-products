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
- `brand/wordmark.txt`: the header's UpFork wordmark (Admin → Logo), for the end cards. `brand/fonts/`: the titles' fonts,
  kept here so `compose.html` needs nothing from the main repo.
- `tools.mjs`: what the scripts take from the machine: `FFMPEG` (the environment variable, then this laptop's copy, then
  the PATH), `CHROME`, and playwright-core from any product beside this folder with its dependencies installed.

## A new reel

1. Run the product's own build on NARSIS (see "Rendering on NARSIS" below; `next start` on a free port, never 5470 or 4700).
2. Make `instagram/NN-name/act.mjs` (what happens on screen) and `reel.mjs` (scene, camera keys, titles, end card);
   `02-infall` is the example.
3. `node capture.mjs --url=http://localhost:PORT --size=1600x925 --seconds=S --warmup=4 --script=instagram/NN-name/act.mjs --out=instagram/NN-name/product --dark`
   (`--at=1,3,6` saves single moments for checking first). The size's aspect should match the scene's screen.
4. `node compose.mjs instagram/NN-name` (`--at=…` for stills) → `reel.mp4` + `cover.jpg`.

The camera never comes closer than the whole monitor: the screen at 0.98 of the frame's width (Ramin, 2026-10-18), so the bezel just shows on
both sides (Ramin's rule; a laptop, whose lid is wider than its screen, sets `fitZoom: 0.9`). `screen` and `follow`
shots are held to that unless a reel sets `allowCrop: true`.

Finished reels go to `C:\ramin\upfork\reels` on NARSIS (Ramin, 2026-11-05) as `<name>.mp4`, `<name>_cover.jpg` and
`<name>.txt`, the caption, in the format of `C:\Ramin\irinlayer\instagram\reels\wayline.txt`. That older folder on this
laptop keeps the reels up to `23-meridian`. Posts need Ramin's yes.

Music is added in Instagram when posting (its licensed library); the files carry a silent track. Keep text out of the
bottom ~420 px and the right ~140 px, where Instagram draws its caption and buttons.

## Rendering on NARSIS

Reels are rendered on the second laptop since 2026-11-05 and delivered there. Reach it with `ssh laptop2` (add
`-o BatchMode=yes -o LogLevel=ERROR`). Its shell is cmd.exe. Put Node 22 first on every command and never run `nvm use`:
`set PATH=%APPDATA%\nvm\v22.23.1;%PATH%&& node -v`. Work only inside `C:\Ramin\irinlayer\upfork-products` and
`C:\ramin\upfork\reels`: the rest of that machine is Ramin's other work. ffmpeg, Chrome and pnpm are already installed.

1. Send committed code, never the working tree, which holds other sessions' work. From `upfork-products`:
   ```bash
   git archive --format=tar.gz -o code.tgz HEAD social PRODUCT
   scp code.tgz laptop2:C:/Ramin/irinlayer/upfork-products/code.tgz
   ssh laptop2 "cd /d C:\Ramin\irinlayer\upfork-products && tar -xzf code.tgz && del code.tgz"
   ```
2. Send the product's dependencies over the LAN (about 3 MB/s; its internet gives 100–300 KB/s). In a scratch copy of the
   product on this laptop, make a flat install from the pnpm store, which has no junctions to break in a tar:
   ```bash
   pnpm install --offline --frozen-lockfile --config.node-linker=hoisted
   C:/Windows/System32/tar.exe -czf nm.tgz node_modules
   ```
   Then `scp` it into the product's folder there and `tar -xzf nm.tgz`. For Pacewall that is 131 MB: 37 minutes to pack
   (start it first and do something else), 73 seconds to send. Do not run `du` on a `node_modules` here: it did not
   finish in 15 minutes.
   A faster way when a product already there has nearly the same lockfile: copy its flat `node_modules` on NARSIS
   (`robocopy … /E /MT:16`, 474 MB in 25 s), then lay over it only the packages whose versions differ, taken from this
   laptop's pnpm store with `fs.cpSync(…, { dereference: true })`. Floodlit took Pacewall's and replaced React, React DOM,
   scheduler and its font: a 2.4 MB tar, and every version then matched its own lockfile.
3. Build and serve there, from the product's folder: `node node_modules\next\dist\bin\next build`, then
   `node node_modules\next\dist\bin\next start -p PORT > server.log 2>&1`, run from here in the background. `next/font/google`
   downloads fine from there. The server outlives its ssh: stop it by its command line, and after a rebuild ask for every
   stylesheet the page names as well as the page (Pacewall's lesson 45).
4. Run `capture.mjs` and `compose.mjs` from `social\` there, in the background, logged to a file. Fetch `--at` stills and
   frames pulled from the finished `reel.mp4` with `scp` and look at them at full size on this laptop.
5. Copy `reel.mp4` and `cover.jpg` to `C:\ramin\upfork\reels\<name>.mp4` and `<name>_cover.jpg`, `scp` `<name>.txt` beside
   them, and check the copy with `ffprobe`.

Times for Pacewall (18 s, on the i7-9850H with only its Intel graphics): capture 465 frames in 106 s, compose 540
frames and encode in 1068 s (about 2 s a frame), so 20 minutes from a ready build. Floodlit, a WebGL2 room drawn on the
page's own thread, took about the same: capture 465 frames in 131 s, compose and encode 540 in 1153 s. Stills from
`compose.mjs --at` take a few seconds each, so check with those before a full render.

The name `narsis` sometimes fails to resolve for a moment while the machine is on, several times an hour. Retry a few
times over half a minute before concluding it is asleep; a timeout that lasts means it is asleep or off. An ssh can also
drop with "Connection reset" while what it started keeps running, so look before starting anything again.

## What the reels have taught

- **A page's own randomness.** `capture.mjs` makes the clock ours, not the numbers drawn from it. Pacewall seeds its
  shuffle from `Date.now()`, and that clock starts from the real time, so every take had a different wall and the chosen
  shoe could land off the screen. `24-pacewall/act.mjs` holds `Date.now` for the moment of the click, with a seed found by
  running the product's own shuffle in Node over many seeds and keeping one that places the shoes well.
- **Animations that must finish.** Web Animations are paused to be stepped by hand, and a paused one never fires
  `onfinish`, so a product that waits on it stays in mid-flight. `capture.mjs` now finishes each one when it has run its
  length. It has done so only since Pacewall: expect a difference if an older reel is captured again.
- **`topShade`** in `reel.mjs` (`{ strength, to }`, default `0.66` and `34`, the percent of the height where it ends)
  darkens the top of the frame further. On the bright `desk-day` the title's small lines need `{ strength: 0.8, to: 42 }`.
- **Size picks what fits.** The page's fixed headers take the same pixels at any width while its rows grow with it. Pacewall
  at 1680×985 rather than 1600×938, the same aspect, brings the second row's tickets onto the screen.
- **Look at the journey frame by frame.** Pull every frame of a transition from the finished film. The product's own
  proofs had passed, and 200 ms of thumbnails over the wall only showed in such a strip (fixed in Pacewall's 03a4ce3).
- **A WebGL room in a Worker.** `capture.mjs` takes `transferControlToOffscreen` away, so a product that draws in an
  OffscreenCanvas Worker must fall back to the page's own thread, or its canvas stays blank and its clock stays real.
  Floodlit does fall back by itself, so its walk, springs and timers ran on the capture's clock with no change, and on
  NARSIS's Intel graphics 465 frames took 131 s. None was blank, darker than its neighbours, or a jump away from both
  of them, by a per-frame brightness and difference scan with ffmpeg's `signalstats` and `tblend` (`25-floodlit`).
- **A cut in the film may be the product's.** Floodlit's wall text vanishes in one frame when a shoe opens, though its
  CSS fades it over 0.22 s: the canvas is raised above that layer at the same moment, so a browser shows the same cut.
  Read the product's CSS before changing `capture.mjs`; a change there touches every reel.
- **Targets with no box.** A pointer target must have a size: Floodlit's shoe links are 0×0 inline wrappers, so
  `25-floodlit/act.mjs` aims at the `.fl-card` inside them, and the hover and click still reach the link.
