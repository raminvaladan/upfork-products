# Media Folder

A folder icon on a calm desktop. Hover it and the front panel hinges forward while the icon tilts toward the cursor;
open it and its contents burst out as small OS-style windows — photos, videos, a music player, the weather, colour
swatches, notes, links — that you can drag, focus, close, minimize and expand like a real desktop. Close the folder and
everything flies back in.

```tsx
import { MediaDesktop, MediaFolder } from "@/components/media-folder";

<MediaDesktop>
  <MediaFolder id="world" label="My World" items={items} />
  <MediaFolder id="ideas" label="Inspiration" items={more} color="#f59e0b" icon="folder-photos" layout="ring" cell={{ col: -4, row: -2 }} />
</MediaDesktop>;
```

React 18 or 19 and `motion` (Framer Motion 11+) — nothing else at runtime: the window manager, drag, placement and
playback rules are this folder's own. Works in the Next.js App Router (every file is `"use client"`) and in Vite. The
styles are plain CSS in `styles.css`, imported by `index.ts`; class names start with `md-`.

## Props

### `<MediaDesktop>`

| Prop | Default | |
| --- | --- | --- |
| `children` | — | One or more `<MediaFolder>`, plus optional free `<MediaWindow>`s. |
| `wallpaper` | soft blue mesh | Any CSS background, `{ from, to }` for a gradient, or `"mesh"` for a slow (40 s) three-blob drift. |
| `grid` | `true` | Folders snap to Finder's 112×128 grid with 24px gutters; `false` lets them rest where dropped. |
| `height` | `"min(92vh, 960px)"` | Any CSS size. On phones the desktop grows to fit the open deck. |
| `theme` | `"auto"` | `"light"`, `"dark"`, or `"auto"` (a `.dark` / `[data-theme=dark]` ancestor, else the OS setting). |
| `label` | `"Desktop"` | Accessible name of the desktop region. |

### `<MediaFolder>`

| Prop | Default | |
| --- | --- | --- |
| `id`, `label`, `items` | — | `items`: 3–20 `MediaItem`s (below). |
| `color` | macOS blue | Tints both panels; the back is mixed 22% darker and the highlight 12% lighter with `color-mix`. |
| `icon` | `"folder"` | Embossed glyph: `"folder-photos"`, `"folder-music"`, `"folder-code"`. |
| `peek` | `3` | Items peeking out while closed (they grow into their windows on open). |
| `openOn` | `"double-click"` | Finder-style: click selects, a second click, Enter, Space or a 400ms long-press opens. `"click"` opens at once. |
| `layout` | `"scatter"` | `"scatter"` (rings round the folder), `"grid"` (masonry), `"ring"` (one ring, best ≤ 8). Tablets always use the grid. |
| `seed` | `1` | Same seed, same scatter, on every device. |
| `persistLayout` | `false` | `true` or a localStorage key: dragged windows come back where they were after a reload. |
| `sound` | `false` | A soft whoosh on open (synthesised with Web Audio on the click; nothing downloads otherwise). |
| `theme` | the desktop's | Per-folder override. |
| `cell` | centre | Grid cell counted from the centre cell: `{ col: -2, row: 1 }` is two cells left, one down. |
| `defaultOpen` | `false` | Burst open once the desktop has been measured. |
| `onOpenChange(open)`, `onItemOpen(item)` | — | `onItemOpen` fires when a window is expanded or brought back. |
| `renderImage` | — | `({ item, className, sizes }) => <Image … />` to use `next/image` for pictures. |

A ref gives `{ open(), close(), toggle(), focus(itemId), tidy() }`.

### `<MediaWindow>`

A window with no folder, for a free widget: `<MediaWindow item={note} x={200} y={160} />` (centre in px; default the
desktop centre). Drag, focus, close (`open` / `onClose` make it controlled) and expand work; minimize is greyed out,
since there is no folder to go into.

### Hooks and engine

`useWindowManager(select?)` reads the shared window manager (build a dock or your own shortcuts on it);
`useDraggableWindow` is the drag used by every window; `useSeededScatter(items, stage, folder, seed, layout)` and the pure
`placeWindows` / `stackWindows` are the placement engine; `createWindowManager` and `createAudioController` are the pure
state machines (all unit-tested).

## Content kinds

| Kind | What it does |
| --- | --- |
| `image` | Covers its window, blurred placeholder first (`blurDataURL`), pre-decoded while the folder is still closed, a slow 1.03 zoom on hover, an ↗ chip for `href`. `srcSet` is used with a `sizes` that matches the window. |
| `video` | Muted loop. Its poster is a picture until the window lands; the `<video>` joins then. It plays only while on screen, uncovered and its folder is open, and never more than two decode at once (one while a window is being dragged). A mute toggle appears on hover when the file has sound. |
| `audio` | A real player: the cover turns like a record (12s a turn), play/pause, a scrubber you can drag or use with the arrow keys, `m:ss / m:ss`. One sound at a time across the desktop; a three-bar equalizer in the title bar while playing. |
| `weather` | Props only, no fetch: location, date, a temperature that counts up when the window opens, five animated conditions, "feels like", a day strip with `today` highlighted, over soft SVG hills or your `bg`. |
| `palette` | Vertical stripes that grow in; hover shows name and hex, a click copies the hex and says so for 900ms. |
| `note` | Yellow, white or dark paper with faint rules and a folded corner. |
| `link` | Optional preview, a letter badge for the domain (no favicon request), title, description; the body is the link. |
| `custom` | `render()` at your `width` × `height`. |

## Using it

- **Mouse**: hover hinges the lid; click selects (a Finder-style highlight and label pill); click again or double-click
  to open; click the open folder to close. Drag windows from anywhere but their controls — 1:1, a slight lift and tilt,
  a short glide on release, Shift locks an axis; a window can hang off an edge but never lose its title bar. Red closes
  (it flies back into the folder, the badge counts down), yellow squashes it into the folder (it peeks out; click the
  thumbnail or use the badge menu), green or a double-click on the title bar expands it; ← → move through the folder's
  windows there. **Tidy** (top right, once something has been moved) springs everything back.
- **Keyboard**: Tab to a folder, Enter or Space to open, Esc to close or deselect. Tab walks the windows topmost first
  (lights and content controls inside each), and leaves the desktop after the last one. Arrows nudge a focused window 8px
  (Shift 32px), Enter expands, Delete or ⌘/Ctrl+W closes (browsers keep Ctrl+W for themselves in a normal tab), Esc
  leaves the window and a second Esc closes the folder.
- **Touch**: tap to select, tap again or long-press to open, drag windows.
- **Phones (desktop narrower than 640px)**: the folder sits at the top and opens into a scrollable deck — cards 92% wide,
  overlapping slightly, tilted ±1° — with the chrome intact. Tap a card to expand it into a full-screen sheet; swipe it
  down to close. Opening one folder closes the others. **Tablets (640–1023px)**: windows at 0.85, a grid, at most eight out at
  once (the rest wait minimized; the badge menu brings them back).

## The placement engine

Every window starts at its natural size (pictures and videos at a seeded width of 220–300px, keeping their aspect;
fixed sizes for the rest), capped at 42% of the stage width. The layout only says where each window would like to be:
`scatter` puts the small windows on an inner elliptical ring and the large ones on one or two outer rings round the
folder, the ellipses stretched to the room on each side, angles jittered by a seeded PRNG (mulberry32); `ring` uses one
ring at equal angles; `grid` lays masonry columns that step over the folder.

Windows are then packed largest first, each at the free spot nearest its wish — never closer than 12px to another
window, never inside the folder's keep-out zone (56px round it) or on another folder, always fully on the stage with a
16px margin. Free spots are searched on a 16px lattice plus every position flush against something already placed. When
not everything fits, all windows shrink 5% and are packed again. On a stage too small even at 55%, overlap is allowed
but no window ever covers another's title bar (an OS-style diagonal cascade is the last resort). Resizing re-runs the
layout and moves the windows you have not touched with a spring; the ones you dragged stay put and are only kept on
the stage.

## The springs, and why

| Motion | Constants | Why |
| --- | --- | --- |
| Burst | stiffness 170, damping 20, mass 0.8, 45ms stagger nearest-first, a 24px rise at 40% of the path | Soft enough to overshoot a touch and land; the rise makes windows pop up out of the folder instead of sliding. |
| Fly-back | 0.42s ease-in `(0.5, 0, 0.75, 0)`, farthest first, fading over the last 30% | Accelerating into the folder reads as being pulled in; the lid closes 150ms after the last one. |
| Hinge and hover tilt | stiffness 260, damping 20 | Quick with one small wobble, like a sprung lid. |
| Drag release | velocity × 0.12 (160px at most), then stiffness 320, damping 36 | Critically damped: it glides and stops, never bounces back. |
| Relayout / Tidy | stiffness 210, damping 26, Tidy staggered 20ms | Calm enough that twelve windows moving at once stay readable. |
| Expanded view | stiffness 300, damping 32 | A firm shared-element morph that does not wobble a large panel. |
| Minimize | 0.52s, width to 0.6 and height to 0.2 halfway, then down to a thumbnail | One smooth genie sweep into the folder. |

All of them are in `springs.ts`.

## Theming

CSS variables on the desktop: `--md-fg`, `--md-muted`, `--md-accent`, `--md-select` (pills and badges: white text at
≥ 4.5:1), `--md-glass`, `--md-glass-border`, `--md-panel`, `--md-folder`, `--md-font`, and the wallpaper's
`--md-wall-a/-b/-warm` and `--md-blob-1/2/3`. A `wallpaper` prop sets `--md-wallpaper`. Dark mode redefines them; the
folder tint is pulled 8% toward grey there.

## Accessibility

Folders are buttons (`aria-expanded`, `aria-controls` their window group, "My World folder, 12 items"). Each folder's
windows are a labelled group; each window is a group with `aria-roledescription="window"` and its title as the name;
traffic lights are real buttons ("Close Flowers") with 24px hit areas. Only the active window's controls are in the Tab
order (a roving tab stop), so Tab moves window to window. The badge opens a menu (arrow keys, Home/End, Esc). The
expanded view is a modal dialog that traps focus and gives it back to its window. Opening, closing, minimizing and
restoring are announced in a polite live region. Reduced motion: windows fade in place (180ms), no hinge, tilt,
parallax, glide or spin, and the expanded view cross-fades. axe reports no violations in light, dark, open, expanded
and menu states.

## Performance

- Dragging and hovering never render React: positions, tilt and the hinge are motion values fed by the desktop's one
  `pointermove` listener; the player's clock writes to the DOM directly. Measured: 0 React commits while dragging or
  hovering.
- A drag is composite-only (no layout, no paint in a Chrome trace); the dragged window gets `will-change: transform` on
  the first move and drops it 600ms after rest. While it moves, and while windows fly, the title bar skips its backdrop
  blur; the hairline border is drawn behind the window, not over it.
- One `ResizeObserver` (the stage) and one `IntersectionObserver` (videos, and the mesh wallpaper, which stops drifting off
  screen). A desktop scrolled out of view is not rendered at all (`content-visibility: auto`).
- Windows load and are drawn once, at 1% opacity, when their folder is first hovered, focused or touched, so the GPU has
  their pictures before the burst. Videos join only after their window lands.
- Size (`pnpm size`, React and motion excluded, gzipped): 16.0 kB for the desktop and folders on first load, 7.5 kB for the
  windows (loaded on first hover/focus), 6.9 kB for the expanded view (loaded after the first open), 0.4 kB for the sound —
  26.6 kB in all. `styles.css` is 7.5 kB gzipped.
- Measured on an Intel Iris Plus laptop in Chrome: 60 fps median while dragging with twelve windows open and a video
  playing. Two videos playing at once lower Chrome's frame rate to 30 on that machine even on an empty page, which is why
  a drag keeps just one playing.

## Files

```
index.ts            exports
MediaDesktop.tsx    stage, wallpaper, grid, marquee, Tab cycling, Tidy, live region, shared z-order and audio
MediaFolder.tsx     the icon in SVG layers, select/open, thumbnails, badge and menu, burst/fly-back timing, placement
MediaWindow.tsx     chrome, traffic lights, focus, drag, the burst / fly-back / genie choreography
FreeWindow.tsx      <MediaWindow>: a window with no folder
ExpandedView.tsx    the expanded view (shared-element morph, ← →, phone sheet)
content/            one file per content kind
engine/             scatter.ts, separate.ts, prng.ts, grid.ts, windowManager.ts, audioController.ts (pure, tested)
hooks/              useDraggableWindow, useFolderHover, useVisibilityPlayback, useFocusTrap, useReducedMotion,
                    usePersistedLayout, useSeededScatter (+ useWindowManager)
springs.ts          every spring and curve
sound.ts            the synthesised whoosh
styles.css          glass, folder layers, content, expanded view, reduced motion
__tests__/          scatter, windowManager, audioController, MediaFolder (jsdom)
```
