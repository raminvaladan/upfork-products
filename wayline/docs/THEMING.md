# Theming

## Tokens

All colours, radii and spacing are CSS variables in `app/globals.css`, exposed to Tailwind with `@theme inline`:

- Surfaces: `--background`, `--surface`, `--surface-sunken`, `--surface-raised`, `--border`, `--border-strong`
- Text: `--foreground`, `--muted-foreground`, `--faint-foreground`
- Signal: `--signal` (fills, live dots), `--on-signal` (text on signal), `--signal-ink` (links and accent text —
  never put raw `--signal` text on a light background)
- Status families: `--{info|warning|critical|success|planned|neutral}-fg` (text), `-line` (lines, dots, charts), and
  `bg-{family}-bg` (tints, 10 % light / 18 % dark)
- Layout: `--radius`, `--row-h`, `--card-p`, `--gutter`

`.dark` redefines them for Night Ops. Tailwind classes: `bg-surface`, `text-signal-ink`, `bg-warning-bg`, …

## Presets

Harbor (the default, deep sea blue), Signal, Ember, Glacier, Graphite, Canopy, Dune, Orchid (`lib/theme.ts` +
`[data-preset]` blocks in globals.css; Harbor's values also sit on `:root`/`.dark`). Each defines `--signal`,
`--on-signal` and `--signal-ink` for light and dark; `tests/domain.test.ts` proves contrast. Add your own: a `PRESETS`
entry and two CSS blocks. To ship another default, change `DEFAULT_UI.preset` and the `:root`/`.dark` signal values.
Map layers can't read CSS variables, so the live map turns the token into a colour with `tokenRgba()` (`lib/color.ts`)
and repaints when the preset changes.

## Customizer

The palette icon in the header. Choices are saved in the `wl-ui` cookie and read in the root layout, so the server
renders the right theme (no flash). Font pairings other than Geist load only when picked. **Copy theme CSS** puts the
current preset and radius on the clipboard as a `:root`/`.dark` snippet.

## Density & layout

`data-density="compact"` (40 px rows, 16 px card padding, 13 px text), `data-layout="centered"` (1440 px max),
`data-scale` (90/100/110 %), `data-motion="reduce"`, `dir="rtl"`.
