# Customizing Karvan

The full guide is written in P8. These are the parts P1 settled, so later phases and buyers can rely on them.

## Rename it

`src/config/site.ts` is the only place the product name is written: name and tagline per language, the fictional company,
social links and the "Get Karvan" link. Change it there and everything follows.

## Colours

Components use semantic tokens only (`bg-primary`, `text-muted-foreground`), and `pnpm check:tokens` fails on a raw colour.
A preset is a list of hex anchors in `scripts/themes/presets.mjs`:

1. Add an entry there, or edit one. Soft tints and text-on-tint colours are derived; any of them can be overridden in the
   entry's `tokens`.
2. Add its id to `PRESET_IDS` in `src/config/theme.ts`, an `@import` to `src/styles/globals.css`, and a name and mood under
   `designSystem.presets` in `messages/*.json`.
3. `pnpm themes:build` writes `src/styles/themes/<id>.css`.
4. `pnpm check:contrast` measures every text pair (4.5:1), focus ring and mark (3:1) in light and dark, and simulates three
   kinds of colour blindness on the chart palette. It fails if anything drops below its minimum.

## A language

`LOCALES` and `RTL_LOCALES` in `src/config/routes.ts` list the languages. For Arabic: add `"ar"` to both and drop in
`messages/ar.json`. Its direction, `Intl` tag and label are already in `src/lib/i18n/locales.ts`, and Vazirmatn carries the
Arabic letters. `pnpm check:messages` compares every dictionary's keys and arguments.

## Adding a shadcn component

```bash
pnpm exec shadcn add <name> --yes --overwrite
```

```bash
pnpm shadcn:restyle
```

The first adds it through the CLI on Base UI, with logical properties (`"rtl": true` in `components.json`). The second moves
it to Karvan's tokens: in shadcn `accent` is the neutral hover fill, in Karvan it is Saffron. Then check `package.json`: the
CLI can change pinned versions (`docs/LESSONS.md`, P1.1).

## Voice

Warm, confident, specific, never salesy. Short sentences. Concrete details over adjectives: "sunrise at Kinkaku-ji before the
crowds", not "amazing destinations". No exclamation marks in the interface, except a real celebration. Persian reads as
natural, fluent Persian, never word for word.

## The demo data

Everything the demo shows comes from one seeded book in `src/lib/mock/`: a pure function of the day. `pnpm seed:check` prints every
volume and checks every number against every other; `pnpm seed:sweep` does that across two years of days.

- **Your own tours and destinations:** the hand-written files are under `src/lib/mock/content/`. A tour is a small core file plus a body
  file; `pnpm test:unit` checks that the days, meals, stays and photos agree.
- **Going live:** pages use services (`src/lib/api/*`) and never touch the book. Set `NEXT_PUBLIC_API_MODE=http` and
  `NEXT_PUBLIC_API_URL`, and answer `POST <url>/<service>/<method>` with the same shapes, or replace the stub in `src/lib/api/client.ts`.
- **"Today":** use `demoToday()` on the server and `useToday()` in a component. ESLint fails on `new Date()` and `Date.now()` elsewhere.
- **A visitor's changes** live in `localStorage` under `karvan:demo-data`. If you change a stored record's shape, bump `OVERLAY_VERSION` in
  `src/lib/api/overlay-store.ts`, and add a migration if the old data is worth keeping. "Reset demo data" just drops the key.
