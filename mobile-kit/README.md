# UpFork Mobile Kit

How UpFork builds its React Native components: one Expo workspace with every mobile product inside it, a shell that
shows their demos on a phone and in the browser, the rules a product must follow, and the scripts that check and pack
it. The plan it belongs to is `docs/mobile.md` in the upfork repo; this kit is its phase 1.

- **Stack:** Expo SDK 57 (React Native 0.86, React 19.2), TypeScript, Reanimated 4 with `react-native-worklets`,
  Gesture Handler, Skia 2 when a product draws with it, `react-native-svg`, `expo-haptics`, `react-native-web`.
- **Installed once:** `npm install` here (about 5 minutes; 563 packages). Products share these packages; each lists
  only the ones it uses.

## Running it

```bash
npm install
npm run web      # the shell in the browser: every demo in a 375×812 phone frame
npm run phone    # Expo Go on the same Wi-Fi, when Expo Go is available
npm test         # the rules' own tests
```

In the browser, a wide window draws a phone and loads the shell inside it, so a demo's window is the phone's screen,
as it will be in UpFork's preview. `?demo=<product>/<demo>` opens a demo, `&theme=light|dark` sets the theme, and
`&embed=1` skips the frame (to look at it in the browser's own device mode).

## A product's folder

```
products/<slug>/
  components/<name>/…   what buyers get (index.ts exports it)
  lib/, hooks/          shared code buyers also get (lib/use-scheme.ts in every product)
  demos/<demo>.tsx      each a full screen; the default export takes { scheme }
  assets/               pictures and fonts, if any
  package.json          "upfork": { "title" } and the packages it imports, with the kit's versions
  README.md             for buyers: install, use, props
  LISTING.md            what goes into UpFork's form
```

To start one, copy `products/slide-to-confirm/` (plain) or `products/goal-ring/` (Skia), rename the folder (the slug
it will have on UpFork) and its `package.json` name, and run `npm run index` (the scripts that start the shell run it
for you).

## The rules

`npm run check -- <slug>` reports each problem as `file:line:column  code  message`, with what to do. UpFork says the
same codes and sentences: its import lists them all when a product is dropped on it, every save refuses the code's own
(`touch-only`, `window-size`, `skia-loader`, `import-outside`, `missing-file`, `demo-export`), and its mobile builder
says `native-package`. The package rules (`unknown-package`, `version`) are about this folder's `package.json`, which
the site doesn't keep: it installs the packages the code imports, at the SDK's versions.

| Code | The rule |
| --- | --- |
| `touch-only` | Presses and drags go through `Pressable` or Gesture Handler: both answer touch and the mouse. `onTouch*` answers only fingers. |
| `window-size` | Sizes come from `useWindowDimensions()` or `onLayout`, never `Dimensions.get()`: the phone frame resizes, phones rotate. |
| `skia-loader` | A product never loads CanvasKit (`LoadSkiaWeb`, `WithSkiaWeb`): the shell and UpFork's preview do, before the first render. |
| `import-outside` | Relative imports stay inside the product's folder, so buyers get everything. |
| `missing-file` | Imported files and pictures exist, with the right case. |
| `unknown-package` | Every package imported is in the product's `package.json`, and in the kit's. |
| `version` | The product's versions are the kit's: one pinned Expo SDK. |
| `native-package` | Only Expo SDK modules and plain-JavaScript packages: anything with its own native code needs a custom build and has no web version. |
| `no-demo`, `demo-export` | At least one demo, each with a default export. |

Two more things the check can't see, but every product does:

- **Light and dark.** Components take `scheme?: 'light' | 'dark'` and fall back to the phone's setting
  (`lib/use-scheme.ts`). On UpFork, the page's theme is passed in.
- **The mouse.** Try every demo with the mouse in `npm run web`, not only with a finger: that's how most people will
  first meet it on UpFork.
- **The safe area.** UpFork's preview gives a demo a gesture root and nothing else: no `SafeAreaProvider`. A demo that
  reads the safe area (`useSafeAreaInsets`, `SafeAreaView`) wraps itself in its own provider, and a component reads
  `SafeAreaInsetsContext` with a fallback of zero insets, so it works in any app. The shell hides its own provider
  from demos, so a demo that forgets crashes here with UpFork's message, not only on the site.

## Checking and packing

```bash
npm run check -- slide-to-confirm   # rules, TypeScript, a web export of that product alone, its size
npm run pack -- slide-to-confirm    # dist/slide-to-confirm.zip from what's committed (git archive)
```

The size budget is 600 KB of JavaScript gzipped for one product, without CanvasKit. CanvasKit, Skia's WebAssembly
engine (about 3 MB gzipped), is shared on UpFork and downloaded once per visitor.

## Skia on the web

On the web, Skia is CanvasKit, and its module can't even be imported before CanvasKit is loaded. So the shell loads
it once (`shell/canvaskit.web.ts`) before it imports a Skia demo; UpFork's preview does the same. It must be the
`bin/full` build (`scripts/index.mjs` copies it to `public/`): the plain one fails with `I.get is not a function`.
Buyers who run a Skia component on the web load CanvasKit in their app's entry; each Skia product's README says how.

## Found while building the samples

- **A drag from pointer-down, not from activation.** On the web, Gesture Handler's `translationX` counts from where
  the pan *activated*, so a quick mouse move loses its first jump: the thumb stops short. Keep `event.absoluteX` from
  `onBegin` and measure from that (Slide to Confirm does).
- **Real input only.** Synthetic `PointerEvent`s can't drive Gesture Handler on the web. It calls
  `setPointerCapture`, which throws without a real pointer. Test by hand, or with the browser's own input (CDP).
- **Gradients round a ring.** A sweep gradient from A to B has a hard edge where it wraps. Running it A → B → A
  leaves no seam anywhere (Goal Ring).
- **Shadows on things that merge.** A thumb that ends up the same color as its fill still shows its shadow as a
  ring. Fade the shadow out when they merge.
- **Fonts in Skia.** Skia draws its own text and CanvasKit has no system fonts, so Skia text needs a bundled font
  (TTF/OTF in the product's `assets/`). On the web `require` gives the file's URL as a string, which Skia's
  `useFonts` wants as `{ uri }` (Focus Scroll's `fontSource`).
- **Masks as a blend.** A layer (`<Group layer={<Paint />}>`) with the mask drawn last as `blendMode="dstIn"` (a
  layer of its own when it's several shapes) fades content through its own alpha, on any background.
- **Positioned layers paint over bare SVG on the web.** React Native Web gives every View `position: relative`, but
  an `<svg>` from react-native-svg isn't positioned, so an absolutely positioned sibling (a fill, an overlay) paints
  over it whatever the order. Wrap the SVG in a View (Choice Chips' icons).
- **Review in a real Chrome.** The app's browser pane throttles when it's hidden and its screenshots go stale; script
  the installed Chrome (puppeteer-core, `--use-angle=d3d11` for the real GPU) for screenshots and frame timing.
- **A pointer that rests keeps its speed.** On the web, Gesture Handler reports the last movement's velocity at
  release even after the pointer has stood still; treat a release that comes a moment after the last move as still
  (Arc Picker's `lastMove`).
- **A flick can report no speed.** On the web, Gesture Handler's `velocityX` is sometimes 0 at the end of a quick
  flick. Keep the last few pointer samples and measure the speed from them when it is (`trackedSpeed` in Arc Picker,
  Clockface and Ambient Carousel).
- **Masks on the web.** React Native Web passes `maskImage` through (prefixed), so a CSS gradient mask works there;
  phones have no mask without an extra package (Ambient Carousel's reflection uses faint bands instead).
- **A button over a gesture area.** A `Pressable` above a `GestureDetector` takes the touches that start on it, so a
  drag can't start there. Let the gesture own the area and route a tap on that spot to the action (Arc Picker's ring).
- **Drawing once, offscreen.** `Skia.Surface.MakeOffscreen` is a new WebGL context on the web each time: make one
  surface, reuse it, and turn its snapshot into a plain image (`makeNonTextureImage`) before another canvas draws it.
- **No buzz on the web.** `expo-haptics` on the web calls `navigator.vibrate`, which Chrome refuses (with a console
  error) before the first tap. Products skip haptics on the web.
- **Blur programs.** The GPU compiles a blur program the first time it meets each blur size, a stall of a frame or
  two. Drawing every size once, invisibly, while the component appears (Focus Scroll's `BlurWarmup`) moves it out of
  the first scroll. Sizes are in points, the GPU works in pixels: warm them at the screen's pixel ratio.
- **Easing at negative time.** On the web, an animation's first frame can carry a timestamp from just before it
  started, so a timing's progress is slightly negative; stock easings extrapolate that into a jump (an out-cubic
  scale to 0.7 flashed at 1.45× for one frame). Clamp the progress inside your own easing worklets (Morph Text's
  `easing.ts`).
- **Big runtime shaders compile slowly on Windows.** Chrome on Windows runs WebGL through ANGLE and Direct3D, whose
  compiler unrolls and inlines everything: a 22 KB SkSL shader of fourteen scenes took 21 s to compile before its
  first frame (then 15 ms a picture). Art that never changes is better rendered once, offline (`art/render.mjs` in
  Filmstrip runs the same shader on the CPU with CanvasKit in Node), and shipped as small WebP files.
- **Skia's web canvas is Display P3.** React Native Skia sets its WebGL canvas's `drawingBufferColorSpace` to
  `display-p3` but draws the sRGB numbers it's given, so on the web every saturated colour comes out stronger than
  asked (`#D7343A` showed as `#EA1431`; greys are unaffected). Confirm Button converts its colours to P3 numbers on the
  web (`oklab.ts`); the other Skia products here still show the stronger colours there.
- **A canvas past its box takes clicks.** On the web Skia's `<canvas>` ignores `pointerEvents="none"`, so a canvas
  reaching past its component (room for a shadow or a glow) swallows clicks meant for whatever is beside it. Put it in
  a `View` with `pointerEvents="none"` (Confirm Button's `room`).
- **Timers aren't motion.** With reduce motion on, Reanimated finishes timings at once, by default. A timing used as a
  timer (a countdown, a hold, a toast's life) needs `reduceMotion: ReduceMotion.Never`, or it fires immediately
  (Confirm Button disarmed in the frame it armed; Toast Stack's toasts left as they came).
- **The Demos row is names only.** UpFork's import orders a product's demos from LISTING.md's Demos row, and the
  first is its card's poster. A note after a name (`demos/mail.tsx` (first: the poster), …) makes the row unreadable,
  and the demos fall back to name order. Comma-separated paths, nothing else.
- **Two paths, not one, for liquid.** Circles and a neck added to one Skia path with opposite windings cancel where
  they overlap (holes). Draw them as separate paths in one layer: one colour, one shadow, no holes.
- **Warm every program.** The first concave path, the first pure circle and the first round-capped stroke each wait
  for a WebGL program (36 ms on this laptop). Drawing small ones under an opaque shape from the start moves that out
  of the first interaction.

## The products

| Product | What it shows |
| --- | --- |
| `slide-to-confirm` | Reanimated, Gesture Handler and SVG: drag, busy, done and error states, haptics, a custom tint |
| `goal-ring` | Skia: a gradient arc with a glow, set by dragging round it, or driven by a shared value |
| `fluid-tab-bar` | Reanimated and SVG: a pill whose two edges spring apart (a liquid stretch), layout computed in worklets, badges |
| `swipe-deck` | Reanimated and Gesture Handler: a card stack with flings, stamps, a rising stack, an imperative `swipe`/`undo` |
| `focus-scroll` | Skia and Reanimated: a depth-of-field list on one canvas (blur per item, a mask for the edges), Skia text with a bundled OFL font, a karaoke fill, a timeline hook |
| `gooey-tab-bar` | Skia geometry as liquid: necks and metaball bridges computed per frame in worklets, a notched bar, one shadow and a hairline for all of it, a blooming centre action, GPU programs warmed up on mount |
| `lustre-cards` | A Skia runtime shader as a material (brushed metal, a thin film, frost), one canvas per card in a depth carousel of RN transforms, a face swap at the flip's edge-on point, hover tilt on the web |
| `choice-chips` | Reanimated layout transitions for reflow (they work on the web), a fill grown from the press point, an SVG check drawn by its stroke, contrast-safe colours, keyboard on the web |
| `arc-picker` | A dial on a true circle from one shared value (items placed in worklets, a window mounted round the ring for long lists), one pan for drag, fling and tap, the wheel and keys on the web, a fractional index that blends Skia colour matrices; a scene shader rendered once offscreen |
| `toast-stack` | A store outside React (`toast(...)` from anywhere, changes batched), a stack laid out on the UI thread from measured heights, per-toast timers as Reanimated timings (pause = cancel, resume with what's left), swipes from pointer-down, a check drawn by its stroke |
| `clockface-time-picker` | One shared value (minutes, unbounded) driving a drum wheel of rows on a cylinder, Skia hands, a range arc and a day/night tint; the face's ticks and numerals (drawn as paths: no font) in a picture drawn once; a minute hand dragged by its angle |
| `ambient-carousel` | A cover flow from one shared value (slide, turn, scale, darkening and zIndex per frame), a Skia glow of drifting radial blobs whose palette blends in OKLab, faded out inside its canvas by two dstIn gradients; a reflection through a CSS mask on the web |
| `morph-text` | Text that morphs: a grapheme diff (LCS that keeps runs together), measured pieces as absolutely placed Text, a planner that holds each arrival until its spot is clear (spring curves simulated on the JS side), word mode for joined scripts; odometer digits keyed by place; a button whose width follows its morphing label |
| `filmstrip` | A viewer and a squeeze strip from one float index; thumbnails that never change width (two clipping boxes slide over each other and the picture slides back: centre crop, round corners, no stretching), strip layout in closed-form worklets, a virtualised viewer and strip (500 items at 60 fps), double-tap zoom about a point; demo art painted by an SkSL shader rendered offline to WebP |
| `depth-drawer` | One progress scrubbing a whole drawer: four variants as transforms of the screen card (scale with ghost layers, a perspective swing hinged on the far edge with depth shading, push, a floating card over a scrim), a shadow outside a rounded clip, the menu's stagger and a morphing SVG menu button read from the same value; an active pill placed by measureLayout; back button and Esc |
| `confirm-button` | Skia geometry as liquid again: the pill, an analytic neck and the cancel bubble drawn as separate paths in one shadowed layer, the neck snapping and reforming with hysteresis; OKLab colour blends converted for Skia's web canvas; a hold fill with a wavy front; a state machine (`useConfirm`) whose countdown is a Reanimated timer that ignores reduced motion; GPU programs warmed under the pill |

The first two are the samples the kit was made with; start a new product from one of them. Writing worklet helpers
at a module's top level: one that calls another must come after it (on the web, a worklet's closure is taken where
it's defined, so an earlier one sees a later one uninitialized).
