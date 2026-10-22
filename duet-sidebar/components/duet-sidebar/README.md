# DuetSidebar

Two slabs of glass that work as a pair: a slim **dock** that is always there (window dots, the brand mark, the icons,
the account), and a **panel** that unfurls beside it from the mark (a big wordmark, a spaced "MENU", labelled rows that
mirror the dock's icons, the account row). One `items` array drives both, so they never disagree.

```tsx
import { DuetSidebar, DuetGlyphs } from "@/components/duet-sidebar";

const items = [
  { id: "home", label: "Home", icon: DuetGlyphs.House, group: "primary", href: "/" },
  { id: "explore", label: "Explore", icon: DuetGlyphs.Compass, group: "primary", href: "/explore" },
  { id: "shorts", label: "Shorts", icon: DuetGlyphs.Shorts, group: "primary", href: "/shorts" },
  {
    id: "subscriptions", label: "Subscriptions", icon: DuetGlyphs.Frames, group: "primary", href: "/subscriptions",
    dot: true, channels: [{ id: "ada", name: "Ada Codes", avatar: "/ada.webp", fresh: true }],
  },
  { id: "help", label: "Help & info", icon: DuetGlyphs.Info, group: "secondary", view: "help" },
  { id: "settings", label: "Settings", icon: DuetGlyphs.Gear, group: "secondary", view: "settings" },
  { id: "logout", label: "Log out", icon: DuetGlyphs.SignOut, group: "secondary", action: "logout" },
] satisfies DuetItem[];

<div className="flex">
  <DuetSidebar brand={{ name: "Playtide" }} items={items} account={me} onLogout={signOut} />
  <main className="min-w-0 flex-1">…</main>
</div>
```

It needs `motion` and `@floating-ui/react-dom` (React 19; React 18 works too). It imports its own plain stylesheet
(`duet-sidebar.css`): no Tailwind needed, no fonts loaded. Set `--duet-font` on `:root` for your font (the popovers
render in `<body>`, so `:root` reaches them too); without it, it asks for Poppins and falls back to the system font.

## Layout

The sidebar is a sticky, full-height element (`100dvh`) that takes the width it needs in a flex row: the dock alone
(143 px), or the dock and the pinned panel (638 px). Give it a `className` to place it otherwise. It also writes that
width to its parent as `--duet-reserved` (and `data-duet-pinned`) for layouts that position it out of flow.

| Mode | When | What |
| --- | --- | --- |
| desktop | its container ≥ 1024 px | dock + panel; the panel can be pinned |
| compact | 640–1023 px | the panel is always an overlay, sized to fit |
| mobile | < 640 px, or `layout="mobile"` | a floating bottom dock with the mark raised in the middle; the panel is a bottom sheet (62 % / 94 %, drag to close) |

The mode follows the width of the element the sidebar sits in, so a phone frame shows the phone layout.

The height scales the rhythm (rows, tiles, the wordmark, spacing) from 850 px down to 600 px, without ever switching
layout; below 600 px only the rows (and the dock's icons) scroll, with masked fades.

## Props

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `brand` | `{ name, mark? }` | | The wordmark, and your own mark (the Playtide mark otherwise) |
| `items` | `DuetItem[]` | | Both slabs. `group` puts an item above or below the divider |
| `value` / `defaultValue` / `onValueChange` | `string` | first item | The active item, controlled or not |
| `open` / `defaultOpen` / `onOpenChange` | `boolean` | `false` | The panel |
| `pinned` / `defaultPinned` / `onPinnedChange` | `boolean` | `false` | Keeps the panel open beside the content (desktop) |
| `closeOnSelect` | `boolean` | `true` | Unpinned: a choice folds the panel once its tile has landed (220 ms) |
| `account` | `DuetAccount` | | The account row, the dock avatar and the account popover (`others` for switching) |
| `onAccountSwitch` | `(id) => void` | | |
| `onLogout` | `() => void \| Promise` | | A promise shows a spinner, then a check |
| `settings` | `ReactNode` | | The Settings view's body (see the primitives below) |
| `help` | `{ about?, onFeedback? }` | | What the Help view's About says, and where "Send feedback" goes |
| `search` | `false \| { placeholder?, onSubmit? }` | `false` | A search field in the panel |
| `theme` | `"dark" \| "light" \| "auto"` | `"auto"` | auto follows a `.dark` / `.light` / `[data-theme]` ancestor, then the system |
| `tint` | `"crimson" \| "ocean" \| "violet" \| "graphite" \| "clear" \| hex` | `"crimson"` | The glass's colour; the interface stays white (or ink) |
| `chrome` | `boolean` | `true` | Window dots on both slabs |
| `bridge` | `boolean` | `true` | The light that crosses the gap when the panel opens |
| `layout` | `"auto" \| "desktop" \| "mobile"` | `"auto"` | |
| `side` | `"left" \| "right"` | `"left"` | In reading direction (in RTL, `"left"` is the right-hand edge) |
| `persistKey` | `string` | | Remembers pinned and the last value in `localStorage` |
| `renderLink` | `(props) => ReactNode` | `<a>` | Your router's link: `renderLink={(p) => <Link {...p} />}` |
| `onChannelSelect` | `(channel, item) => void` | | A channel in an expanded list was chosen |
| `onDotSeen` | `(id) => void` | | A "new" dot was seen: clear `dot` in your data, set it again when there's news |
| `labels` | `Partial<DuetLabels>` | English | Every word shown or announced |

### Items

```ts
type DuetItem = {
  id: string; label: string; icon: DuetIcon; group: "primary" | "secondary";
  href?: string;                 // a link (through renderLink); without it, a button
  dot?: boolean;                 // "new since your last visit", on the row and the dock icon
  badge?: number;                // a count (99+)
  channels?: DuetChannel[];      // the row expands into a list (up to 5, then "Show all (n)")
  channelsTotal?: number; channelsHref?: string;
  view?: "settings" | "help" | { title: string; render: () => ReactNode };   // pushes a view in the panel
  action?: "logout";             // asks before signing out
  shortcut?: string;             // shown in the dock's tooltips
  disabled?: boolean;
};
```

### Handle

`ref` gives `open()`, `close()`, `toggle()`, `pin(value?)` and `focusSearch()`.

## Keyboard

| Keys | |
| --- | --- |
| `Ctrl/⌘ + B` | open or close the panel |
| `/`, `Ctrl/⌘ + K` | search (when `search` is on) |
| `↑` `↓` `Home` `End` | move inside the dock or the rows (each is one tab stop) |
| `→` on a dock icon | open the panel on the matching row (`←` in RTL) |
| `←` on a row | back to the dock |
| `→` / `←` on Subscriptions | expand / collapse its channels; `↓` enters the list |
| `Esc` | back from a view, then close |

Nothing fires while you type in a field.

## Settings primitives

Themed parts for the Settings view (or any view you push): never a native `<select>`.

```tsx
import { DuetView, DuetSection, DuetSetting, DuetSegmented, DuetSwatches, DuetSwitch, DuetSelect, DuetGlyphs } from "@/components/duet-sidebar";

<DuetSidebar
  settings={
    <DuetView>
      <DuetSection label="Appearance">
        <DuetSegmented label="Appearance" value={theme} onValueChange={setTheme}
          options={[{ value: "light", label: "Light", icon: DuetGlyphs.Sun }, { value: "dark", label: "Dark", icon: DuetGlyphs.Moon }]} />
      </DuetSection>
      <DuetSetting icon={DuetGlyphs.Captions} label="Captions">
        <DuetSwitch label="Captions" checked={captions} onCheckedChange={setCaptions} />
      </DuetSetting>
      <DuetSetting icon={DuetGlyphs.Globe} label="Language">
        <DuetSelect label="Language" value={lang} onValueChange={setLang} options={[{ value: "en", label: "English" }, { value: "fa", label: "فارسی", lang: "fa" }]} />
      </DuetSetting>
    </DuetView>
  }
/>
```

`DuetKbd` draws a key capsule. `DuetGlyphs` is the filled icon set (Phosphor, MIT) and `DuetMarks` the stroked marks.

## Theming

Every colour is a `--duet-*` token written once with `light-dark()`: a theme only flips `color-scheme`. Override any
token on `.duet` (and `.duet-portal`, for the popovers). The glass is one layer: a 44 px backdrop blur under a veil,
the tint and a lit-from-the-top-left body, then grain, a pointer sheen, a specular top line and a 1.5 px gradient
border drawn as an SVG stroke. Text and glyphs were measured at ≥ 4.5:1 on the rendered pixels over the brightest
backdrop, in both themes and every tint.

## RTL

Put the sidebar under `dir="rtl"`: the panel opens to the left of the dock, the indicator moves to the dock's right
edge, chevrons flip, the reveal starts from the top-right corner and the light crosses right to left. Pass `labels`
in your language.

## Accessibility

A `<nav>`; the dock's icons have their labels (and "2 new"); rows are links with `aria-current="page"` on both slabs;
the mark is a button with `aria-expanded` and `aria-controls`; views move focus to their heading; popovers and the
sign-out confirm are dialogs that return focus; a polite live region says "Menu opened", "Switched to …" and when there
are new uploads. Reduced motion swaps every movement for short cross-fades.

## The springs (stiffness / damping)

| | | Why |
| --- | --- | --- |
| Tile | 480 / 40 | Firm and nearly without overshoot: the active tile lands, it doesn't bounce |
| Indicator, leading edge | 620 / 44 | Quick, so the pill sets off at once toward the new item |
| Indicator, trailing edge | 380 / 36 | Softer, so the pill stretches up to 12 px on the way and then catches up |
| Unfurl | 260 / 30 | Slow enough for the clip to read as opening from the corner nearest the mark |
| Fold | 340 / 36 | Firmer than the unfurl: closing should feel decisive |
| Rows, wordmark | 420 / 34 | A whisper of settle as each row rises into place, 40 ms apart |
| Views | 420 / 36 | A crisp 24 px push, like a native navigation stack |
| Hover ghost | 380 / 36 | Glides after the pointer without lagging behind it |
| Popovers, tooltips | 420 / 30 | A small spring in from 6–8 px, alive but short |
| Phone sheet | 380 / 38 | Snaps to its stops without wobbling under a finger |

All of them are in `springs.ts`.

## Performance

Pointer effects (the sheen, the hover ghost, the dock's sympathy tiles, tooltips) and the indicator run on motion
values and the DOM: moving the pointer never renders React. Animation uses transform, opacity and clip-path only (the
Subscriptions list's height is the one measured exception). Loaded up front: about 15 kB of gzipped JS; the panel,
popovers, views and phone layout load when first needed (warmed on idle and on hovering the mark).
