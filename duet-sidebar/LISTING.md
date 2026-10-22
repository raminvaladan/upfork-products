# Duet Sidebar on UpFork

What goes into Admin → New product for Duet Sidebar, and where its files come from.

| Field | Value |
| --- | --- |
| Kind | Component |
| Title | Duet Sidebar — Glassmorphism Icon Dock & Expandable Menu for React |
| URL name | `glassmorphism-icon-sidebar-menu-react` |
| Summary | A two-part glass sidebar for React: a slim icon dock with a glowing indicator, and a full menu that unfurls beside it. Linked hover, expandable channels, Settings and Help views, an account switcher, light/dark/auto, five tints, RTL and a phone bottom dock. |
| Categories | Sidebars, Docks, Navigation Menus, Menus (in that order: the first shows on the card; 4 is the maximum) |
| Tags | glassmorphism, icon-sidebar, expandable, dark-mode, rtl, framer-motion, react, nextjs (8 tags + 4 categories = the API's 12) |
| Plan | Your call |
| Files | the 35 files in `registry/components/duet-sidebar/`, written by `node scripts/registry.mjs` (280,703 characters with the demos, of 400,000) |
| Demos | `registry/demos/`. Each starts with `// @upfork layout=full-page`.<br>• `default`: the dark Playtide app, panel folded into the dock (dark whatever the site's theme).<br>• `showcase`: the dock alone on crimson silk, with the option dock; follows the site's theme.<br>• `phone`: a 390 px phone frame with the bottom dock and the sheet. |
| Demo helpers | `registry/components/demo/` (Playtide data, the bloom shader, the option dock, the app and phone pages, the demo fonts). Only the demos use them, so they are never installed. |
| Assets | `public/duet/` (avatars, channel photos, thumbnails, Shorts; 704 KB), named in the demos as `/duet/…`, and the 8 demo font files beside `demo.css` (115 KB): 40 assets, 819 KB |
| Packages | `motion`, `@floating-ui/react-dom`, found from the imports |
| Preview theme | Dark (the default demo is dark either way) |

Drop the whole `duet-sidebar` folder (or `duet-sidebar.zip`) on the wizard. Because `registry/` is there, only it is
listed.

Checked with the site's importer (`planImport`) and the preview builder (`builder/build.mjs`):
- component, 35 files to install and 10 demo-only;
- 3 demos, full-page;
- 40 assets;
- no warnings;
- the preview builds (686 KB) and renders all three demos with the self-hosted fonts.

## Description

```markdown
Duet Sidebar is the main navigation of a video, media or SaaS app, drawn as two slabs of tinted glass that work as a pair. A slim **dock** is always there: window dots, your brand mark, the icons and the account. Press the mark and a full **menu panel** unfurls beside it, from the corner nearest the mark, with a big wordmark, a spaced "MENU" and labelled rows that mirror the dock's icons one to one.

## The two slabs talk

- **One selection.** Choose on either slab and the dock's glowing indicator travels there (it stretches on the way, then catches up), while the active tiles on both slabs slide along together.
- **Linked hover.** Hover a dock icon and its row lights in the panel; hover a row and its icon lights in the dock. With the panel closed, the dock shows tooltips with shortcuts.
- **A real unfurl.** The panel opens like a physical object: a light crosses the gap, the wordmark rises, the dividers draw and the rows arrive one after another. The mark's play notch turns into a chevron that points back at the dock, and closing folds it all back.

## Everything a real sidebar needs

- **Subscriptions expand in place** with LIVE and "new" channels. Their dot shows on both slabs and clears once seen.
- **Settings and Help push inside the panel**, iOS-style, with a breadcrumb back. Themed settings parts are included (segmented control, switches, swatches, a listbox that is never a native select).
- **Account popover** with plan, renewal date and account switching (the avatar wipes, the name rolls). Sign-out asks first and shows a spinner, then a check.
- **Pinned or overlay.** Pin the panel beside your content, or let it float and fold away after a choice. Pinned is remembered.
- **Phones:** below 640px it becomes a floating bottom dock with the mark raised in its middle, and the menu a bottom sheet you drag to close.

## Made to fit your app

- **Themes:** light, dark and auto (follows `.dark` or the system), each designed on its own.
- **Glass tints:** crimson, ocean, violet, graphite, clear, or any hex.
- **Right to left:** everything mirrors (Persian demo included).
- **Your router and your words:** plug in your router's link with `renderLink`, and every word through `labels`.
- **Short screens:** the rhythm scales from 850px down to 600px; only below that do the rows scroll.

## Accessible and smooth

- A real `<nav>`, `aria-current` on both slabs, and each slab one tab stop with arrow keys; → and ← move between them.
- `Ctrl/⌘ + B` toggles, `Esc` goes back then closes; popovers and views manage focus.
- Text measured at 4.5:1 or more on the rendered glass, in both themes and every tint; axe reports zero issues.
- Pointer effects never re-render React, and it holds 60 fps on an integrated-GPU laptop. About 15 kB of JS up front; the rest loads when needed.

## What's included

- `DuetSidebar` in TypeScript with its own plain stylesheet (no Tailwind needed), settings primitives and a filled icon set
- Three demos: a dark video app, a showcase over WebGL silk with an option dock, and a phone
- Demo photos from Unsplash and self-hosted demo fonts, ready to swap

All names in the demos (Playtide, its channels, people and videos) are fictional.
```

## Screenshots

`dist/screens/` (taken in Chrome at 1920 × 1080 from the review build; not in the ZIP):

| File | State |
| --- | --- |
| `01-in-app.png` | The default: the dark app, panel folded into the dock |
| `02-menu-unfurled.png` | The panel open over the app, a row hovered |
| `03-subscriptions.png` | Subscriptions expanded: LIVE and new channels |
| `04-settings.png` | The Settings view (appearance, tint, switches, language) |
| `05-account.png` | The account popover with Switch account open |
| `06-dock-tooltip.png` | A dock tooltip with its shortcut |
| `07-light.png` | The light theme (pearl glass, ink indicator) |
| `08-pinned.png` | Pinned: the panel beside the content |
| `09-showcase.png` | The showcase on crimson silk |
| `10-ocean-tint.png` | The ocean tint |
| `11-persian-rtl.png` | Persian, right to left |
| `12-phone.png` | The phone: bottom dock and sheet |
| `13-sign-out.png` | Sign-out asks first |
