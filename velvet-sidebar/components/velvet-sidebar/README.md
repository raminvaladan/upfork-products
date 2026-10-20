# Velvet Sidebar

A glass navigation sidebar for React. A red active bar runs edge to edge and travels between rows with a stretch;
a hover glow glides after the pointer. The panel folds into a monogram rail and has:

- a notification bell;
- a profile switcher with PIN-locked profiles;
- search with recent and trending entries;
- preview flyouts;
- a log-out confirm;
- light, dark and auto themes, five accents (or any hex), RTL and a phone drawer.

Plain CSS (`velvet-sidebar.css`, no Tailwind needed), `motion`, `lucide-react` and `@floating-ui/react-dom`.

```tsx
import { House, Play, Plus, Tv, Settings, LogOut } from "lucide-react";
import { VelvetSidebar } from "@/components/velvet-sidebar";

<VelvetSidebar
  brand={{ name: "Kinora", monogram: "K" }}
  sections={[
    {
      id: "menu",
      label: "Menu",
      items: [
        { id: "home", label: "Home", icon: House, href: "/" },
        { id: "continue", label: "Continue watching", icon: Play, chip: true, progress: 0.62 },
        { id: "list", label: "My List", icon: Plus, chip: true, badge: 7 },
        { id: "series", label: "Series", icon: Tv, href: "/series" },
      ],
    },
    {
      id: "general",
      label: "General",
      items: [
        { id: "settings", label: "Settings", icon: Settings, href: "/settings" },
        { id: "logout", label: "Log out", icon: LogOut, action: "logout" },
      ],
    },
  ]}
  profiles={[{ id: "me", name: "Dorian", avatar: "/avatars/dorian.webp" }]}
  notifications={[{ id: "1", title: "New episode", time: "Just now", unread: true }]}
  search={{ trending: ["Second Sun"], onSubmit: (q) => router.push(`/search?q=${q}`) }}
  onLogout={async () => signOut()}
  persistKey="app-sidebar"
/>;
```

## Props

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `brand` | `{ name, monogram?, logo? }` | — | The title, and the letter the rail keeps. A `logo` node replaces the wordmark. |
| `sections` | `VelvetSection[]` | — | Labelled groups of rows (see *Rows*). |
| `value` / `defaultValue` / `onValueChange` | `string` | first row | The active row, controlled or not. |
| `collapsed` / `defaultCollapsed` / `onCollapsedChange` | `boolean` | `false` (tablets: `true`) | The rail. |
| `profiles`, `profileId` / `defaultProfileId` / `onProfileChange` | | | The account card and "Who's watching?". `locked` profiles ask for a PIN; check it with `verifyPin(id, pin)`. |
| `onManageProfiles` | `() => void` | | Shows a "Manage profiles" link. |
| `notifications`, `onNotificationsSeen` | `VelvetNotification[]` | `[]` | The bell. Opening it marks the unread ones as seen, so the count rolls down. Each row clears its own dot when opened. |
| `search` | `false \| { placeholder, recent, trending, titles, onSubmit }` | off | The field, plus a list that shows Recent and Trending when empty, and matching rows and `titles` while typing. |
| `onLogout` | `() => void \| Promise<void>` | | Called from the confirm. Return a promise to get a spinner, then a check. |
| `accent` | `"crimson" \| "ember" \| "violet" \| "emerald" \| "ice" \| hex` | `"crimson"` | The bar, badges, rings and focus. The text on the bar turns near-black when white would read below 4.5:1. |
| `theme` | `"auto" \| "light" \| "dark"` | `"auto"` | `auto` follows a `.dark` / `.light` / `[data-theme]` ancestor, then the system. |
| `placement` | `"floating" \| "docked"` | `"floating"` | A card with its own corners, or full height against the page edge. |
| `side` | `"left" \| "right"` | `"left"` | The start side. RTL mirrors it. |
| `peekOnHover` | `boolean` | `false` | The rail opens over the page after a short hover. The edge button then pins it open. |
| `persistKey` | `string` | | Remembers the collapsed state and the profile in `localStorage`. |
| `chrome` / `onChrome` | `boolean` / `{ close, minimize, zoom }` | `true` | The window dots. By default yellow collapses and green expands. A dot is a button only when it does something. |
| `mobile` | `"drawer" \| "none"` | `"drawer"` | Below 768px: a menu button and an off-canvas drawer (swipe to close, focus trap, Esc). |
| `renderLink` | `(props) => ReactNode` | `<a>` | Plug in `next/link` or your router. Spread every prop you get onto your link. |
| `labels` | `Partial<VelvetLabels>` | English | Every word the sidebar says, including the aria labels and live messages. |
| `footer` | `ReactNode` | | Anything under the last section. |

A ref gives `collapse()`, `expand()`, `toggle()` and `focusSearch()`.

### Rows

Each `VelvetItem` has `id`, `label`, `icon` (any lucide icon or your own SVG component), and optionally:

- `href`;
- `badge` (a number, or `"dot"`);
- `progress` (0–1, a ring round the chip);
- `fresh` (`3` → "3 NEW");
- `preview` (`resume`, `stack` or `custom`);
- `shortcut` (shown in the rail's tooltips);
- `action: "logout"`;
- `disabled`.

**The chip rule.** Set `chip: true` for actions on the viewer's own things (resume, add, rate). Leave places bare (Series, Movies, Settings). The mix then reads as intentional.

### `renderLink` with Next.js

```tsx
import Link from "next/link";

<VelvetSidebar renderLink={({ href, children, ...rest }) => <Link href={href} {...rest}>{children}</Link>} … />
```

## Keyboard

| Keys | Does |
| --- | --- |
| `↑` `↓` `Home` `End` | Move between rows. The list is one tab stop. |
| `Enter` / `Space` | Open the row. |
| `[` or `Ctrl/⌘ + B` | Collapse or expand. |
| `/` or `Ctrl/⌘ + K` | Focus search. In the rail, it expands first. |
| `Esc` | Close a popover. In search, the first Esc closes the list and the second clears the field. |

Hotkeys never fire while you type in a field.

## Theming

Every colour is a CSS variable on `.vs-root`, written once with `light-dark()`, so the theme only flips
`color-scheme`. Override any of them (for example `--vs-glass-mid`, `--vs-text` or `--vs-ghost`), or set `--vs-font` on
`:root` for the typeface (Inter by default).

## Accessibility

- The sidebar is a `<nav>`. Sections are labelled lists, and the active row has `aria-current="page"`.
- Badges are read as text ("My List, 7 new").
- The edge toggle carries `aria-expanded`.
- Popovers are dialogs: focus goes in, Tab stays inside, Esc closes them, and focus returns to the trigger.
- A polite live region announces collapse, profile switches and "marked as read".
- With reduced motion, nothing springs, stretches, swings or rolls. Changes cross-fade in 120–160 ms.

## Motion (spring constants)

| What | Spring | Why |
| --- | --- | --- |
| Bar, leading edge | 620 / 44 | Arrives quickly with almost no overshoot. |
| Bar, trailing edge | 380 / 36 | Lags just enough that the bar stretches 8–14 px, then catches up. |
| Hover glow | 380 / 36 | Softer than the bar, so it never competes with it. |
| Shell width | 300 / 34 | About 420 ms. Labels fade in the first 140 ms, so nothing ellipsises mid-way. |
| Popovers and tooltips | 420 / 32 | A quick, small slide from the glass, so a popover reads as coming out of the sidebar. |
| Drawer | 340 / 34 | Fast on a phone, and settles without a bounce. |

## Performance

- The pointer sheen, the hover glow and the bar run on motion values: no React renders while the pointer moves.
- Exactly one backdrop blur per glass object.
- The grain uses normal blending on purpose. Chrome blends `mix-blend-mode` layers against the un-blurred page behind a backdrop filter, which shows through as sharp lines.
