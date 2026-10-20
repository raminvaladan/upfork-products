# Velvet Sidebar on UpFork

What goes into Admin → New product for Velvet Sidebar, and where its files come from.

| Field | Value |
| --- | --- |
| Kind | Component |
| Title | Velvet Sidebar — Glass Collapsible Navigation Sidebar for React |
| URL name | `glass-collapsible-sidebar-react` |
| Summary | A cinema-grade glass sidebar for React: a red active bar that travels between rows, a collapse into a monogram rail, notifications, a profile switcher, search, preview flyouts, light/dark/auto, five accents, RTL and a phone drawer. |
| Categories | Sidebars, Navigation Menus, Menus, Notifications (in that order: the first shows on the card; 4 is the maximum) |
| Tags | glassmorphism, collapsible, streaming, dark-mode, rtl, framer-motion, react, nextjs (8 tags + 4 categories = the API's 12) |
| Plan | Your call |
| Files | the 20 files in `registry/components/velvet-sidebar/`, written by `node scripts/registry.mjs` (218,112 characters with the demos, of 400,000) |
| Demos | `registry/demos/`. Each starts with `// @upfork layout=full-page`.<br>• `default`: the dark Kinora app.<br>• `showcase`: floating over silk, with the option dock; follows the site's theme.<br>• `rail`: the light app as a peeking rail. |
| Demo helpers | `registry/components/demo/` (Kinora data, silk shader, dock, the app page). Only the demos import them, so they are never installed. |
| Assets | `public/velvet/` (avatars, posters, thumbnails, the hero; 2.3 MB), named in the demos as `/velvet/…` |
| Packages | `motion`, `lucide-react`, `@floating-ui/react-dom`, found from the imports |
| Preview theme | Dark (the default demo is dark either way) |

Drop the whole `velvet-sidebar` folder (or `velvet-sidebar.zip`, made from the commit with
`git -c core.autocrlf=false archive`) on the wizard. Because `registry/` is there, only it is listed.

Checked with the site's importer (`planImport`):
- component, 20 files to install and 8 demo-only;
- 3 demos, full-page;
- 53 assets;
- no warnings.

## Description

```markdown
Velvet Sidebar is the main navigation of a streaming or media app, drawn as a slab of smoked glass. A single red bar marks where you are. Click another row and the bar travels there: it stretches toward the row, then its tail catches up. Its glow spills onto the glass, and the panel's border lights red where it meets the bar.

## Everything a real sidebar needs

- **Fold into a rail.** The edge button, `[` or `Ctrl/⌘+B` folds the panel into an 84px rail. The title shrinks to its first letter, labels fade without ever being cut off, and the rows show tooltips with their badges and shortcuts. "Peek on hover" opens the rail over the page, and one click pins it.
- **Notifications.** The bell swings when something arrives, and its count pops and rolls. Its popover marks items as seen.
- **Who's watching?** A profile switcher with PIN-locked profiles and a "Kids" tag. Switching wipes the avatar in and rolls the name.
- **Search.** `/` or `Ctrl/⌘+K` opens it, with Recent and Trending lists, highlighted matches and arrow keys.
- **Previews.** Resting on Continue watching shows a resume card with progress; on My List, a fan of posters.
- **Log out asks first.** It shows a spinner and then a check while your sign-out runs.

## Made to fit your app

- **Themes:** light, dark and auto (follows `.dark` or the system). Five accents or any hex; the text on the bar turns dark when white wouldn't be readable.
- **Placement:** floating or docked, left or right, and full right-to-left (Persian demo included).
- **Phones:** below 768px it becomes a drawer you can swipe closed.
- **Your router and your words:** plug in your router's link with `renderLink`, and every word through `labels`.

## Accessible and smooth

- A real `<nav>` with labelled groups and `aria-current`; the list is one tab stop with arrow keys.
- Popovers are dialogs with focus that returns to where it was.
- Live announcements, and a complete reduced-motion mode.
- axe reports zero issues in both themes.
- Pointer effects never re-render React, and the fold holds 60 fps on an integrated-GPU laptop.

## What's included

- `VelvetSidebar` in TypeScript with its own plain stylesheet (no Tailwind needed)
- Three demos: a dark streaming app, a showcase over WebGL silk with an option dock, and a light peeking rail
- Demo photos from Unsplash, ready to swap

All names in the demos (Kinora, its shows and people) are fictional.
```
