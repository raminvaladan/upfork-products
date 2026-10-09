# Media Folder on UpFork

What goes into Admin → New product for Media Folder, and where its files come from.

| Field | Value |
| --- | --- |
| Kind | Component |
| Title | Media Folder — macOS-Style Draggable Window Desktop for React & Framer Motion |
| URL name | `macos-folder-draggable-windows-react` |
| Summary | A macOS-style folder for React that bursts open into draggable windows: photos, videos, a working music player, weather and swatches with real traffic lights, focus, minimize and an expanded view. Framer Motion, light/dark themes, keyboard, touch and phone layouts. |
| Categories | Galleries, Cards, Dialogs / Modals, Videos (in that order: the first shows on the card) |
| Tags | macos, desktop, draggable, window-manager, folder, gallery, framer-motion, react |
| Plan | Your call |
| Files | the 32 files in `registry/components/media-folder/` (made by `node scripts/registry.mjs`) |
| Demos | `registry/demos/`: `default` (follows the site's theme, "My World" opens by itself), `dark` (dark, mesh wallpaper, both folders closed), `single` (one amber folder that opens on a click, with sound); each starts with `// @upfork layout=full-page` |
| Assets | 29 files in `public/media/` (photos, posters, four clips, the track; 8.6 MB), named in the demos as `/media/…` |
| Packages | `motion`, found from the imports |

Drop the whole `media-folder` folder (or a ZIP of it without `node_modules` and `.next`) on the wizard: with
`registry/` there, only it is listed. Checked with the site's importer (component, 32 files, 3 demos full-page, 29
assets, no warnings) and its builder (`builder/build.mjs`, all three demos, `ok`).

The title, URL name and summary lead with what buyers search for (macOS, folder, draggable windows, React, Framer
Motion); the URL name stays when the title changes.

## Description

```markdown
Media Folder turns a collection into a desktop. A folder icon sits on a calm wallpaper; hover it and its front panel hinges open while the folder tilts toward your cursor. Open it and everything inside — photos, videos, a music player, the weather, a colour palette, notes and links — bursts out as small macOS-style windows that land around it, nearest first, the peeking photos growing into their windows. Close the folder and they all fly back in.

## A real window manager, not a picture of one

- **Traffic lights that work.** Red flies a window back into its folder, yellow squashes it in like a genie (it peeks out of the folder until you bring it back), green grows it into an expanded view you can page through with ← and →.
- **Drag anything.** 1:1 with the pointer, a slight lift and tilt, a short glide on release; a window can hang off an edge but never loses its title bar. Shift locks an axis, arrow keys nudge, and **Tidy** springs everything back.
- **Focus and z-order.** Click to bring a window to front; one active window at a time; several folders share one stacking order. A badge on the folder lists every window as open, minimized or closed.
- **Never a mess.** A seeded placement engine packs the windows around the folder with no overlap at any screen size, and re-flows them when the window resizes.

## Content that actually works

Pictures with blurred placeholders; videos that play only while visible and uncovered (two at most); a music player with a spinning record, a scrubber and one-song-at-a-time; a weather card that counts up its temperature; swatches that copy their hex; sticky notes; link cards; or anything you render yourself.

## Every screen and every user

- **Tablets** get a tidy grid; **phones** a scrollable deck of cards that open as a full-screen sheet you swipe down.
- **Keyboard and screen readers:** real buttons, a roving tab order through windows, a modal expanded view with a focus trap, live announcements.
- **Reduced motion:** windows fade in place; nothing springs, tilts or spins.
- **Light, dark or auto**, recolourable folders (`color`), four icon glyphs, any wallpaper or a slow mesh.

## Fast by design

Dragging and hovering never re-render React and touch only transform and opacity; the drag is composite-only and holds 60 fps on an integrated-GPU laptop with twelve windows open. 16 kB gzipped on first load, with the windows and the expanded view loading as small chunks when needed. Our demo scores 98 for performance and 100 for accessibility, best practices and SEO in Lighthouse (desktop), with zero layout shift.

## What's included

- `MediaDesktop`, `MediaFolder` and `MediaWindow` in TypeScript, with their own stylesheet
- The pure engine (placement, window manager, audio controller) and hooks (`useWindowManager`, `useDraggableWindow`, `useSeededScatter`)
- Three demos: the full desktop (follows your theme), dark with the mesh wallpaper, and a single folder
- Demo media ready to swap: photos from Unsplash, clips from Pexels, two original rendered loops and a CC0 music track

## Stack and requirements

- React 18 or 19, TypeScript
- `motion` (Framer Motion) is the only dependency
- Works in the Next.js App Router and in Vite; Tailwind CSS is optional because the styles ship with the component
- Use `next/image` through the `renderImage` prop
```
