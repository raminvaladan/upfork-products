# Karvan — stack and exact versions

Written in P0 on **2026-11-02**. Every version below was read from the npm registry that day (`npm view <pkg> version`,
`dist-tags`, `peerDependencies`, `time`). **P1 installs from the two blocks in "Install lists"**, exact versions, no
carets. Rules applied: latest stable only (no canary, beta, rc, `next` tag), TypeScript per `docs/BUILD-RULES.md`, and
a version under about a day old is stepped back one (pnpm 12 would add it to `minimumReleaseAgeExclude`, or refuse it:
Meridian lesson 0.2, UpFork lesson L-ZWCJ).

**Proof the set installs:** the two blocks were put in a scratch project with Meridian's `pnpm-workspace.yaml`
(`allowBuilds`, `peerDependencyRules` for ESLint 10) and resolved with `pnpm install --lockfile-only --ignore-scripts`:
exit 0 in 2 min 56 s, no peer warning, no `minimumReleaseAgeExclude` entries written. `pnpm peers check` then printed
`No peer dependency issues found`. That checks ranges and resolution, not run-time behaviour: nothing was imported or
built (no app exists yet).

## 1. Read this first: where this file departs from the brief

| # | Brief §3 says | What the registry says on 2026-11-02 | Use | Why |
|---|---|---|---|---|
| 1 | TypeScript `strict` (latest) | `latest` = **7.0.2** | **`~6.0.3`** | `typescript-eslint@8.72.1` peers `typescript >=4.8.4 <6.1.0`; BUILD-RULES and Meridian 0.1 |
| 2 | "shadcn/ui with Base UI" | package is **`@base-ui/react`** 1.9.0. The old name `@base-ui-components/react` (1.0.0-rc.0) is deprecated: "Package was renamed to @base-ui/react" | `@base-ui/react@1.9.0` | rename |
| 3 | `@tanstack/react-table` **v8** | `latest` = **9.3.1** (9.0.0 shipped 2026-08-04; 8.21.3 is the last 8.x, 2025-04-14) | **`9.3.1`** | latest stable. The API changed: `useTable<TFeatures, TData>` and `createTableHook` are exported (checked in the typings). Fallback if P7a finds v9 unworkable: `8.21.3`, what Meridian ships. See §4 |
| 4 | `react-day-picker` **v9** + `date-fns-jalali`, Jalali calendar for `fa` | `react-day-picker` = **10.0.2**. v10 **no longer has** the `react-day-picker/persian` subpath that 9.14.0 had; Persian lives in **`@daypicker/persian`** 10.0.2 (depends on `@daypicker/react` 10.0.2 and pins `date-fns-jalali@4.1.0-0`) | `react-day-picker@10.0.2` for `en`, `@daypicker/persian@10.0.2` for `fa` | see §4 |
| 5 | `date-fns-jalali` | `latest` = `4.4.0-0`. Every release of this package is `X.Y.Z-0`: `^4.1.0` matches **nothing** (404) and `^4.1.0-0` stops at `4.1.0-0` | **not a direct dependency**; if P3+ needs Jalali arithmetic, pin it exactly | §4 |
| 6 | `react-map-gl/maplibre` | `react-map-gl@8.1.3` is a shim: `dist/maplibre.js` is `export * from '@vis.gl/react-maplibre'`, and it also depends on `@vis.gl/react-mapbox`. Not deprecated | **`@vis.gl/react-maplibre@8.1.3`** directly | one dependency, no Mapbox code, same API |
| 7 | `lucide-react` icons incl. social | `lucide-react` is **1.66.0**; the brand icons are **gone** (`Instagram`, `Youtube`, `Facebook`, `Twitter`, `Linkedin`, `Pinterest` are not declared; `Plane`, `Tent`, `Luggage`, `Compass`, `MessageCircle` are) | `lucide-react@1.66.0` + own SVG social marks | footer §7.5 needs Instagram, YouTube, TikTok, X, Pinterest, WhatsApp; BUILD-RULES allows real brand marks for social links |
| 8 | `@dicebear/core` + `@dicebear/collection` | `core` `latest` = **10.7.0**, but `@dicebear/collection` `latest` = 9.4.2 and peers `@dicebear/core ^9.0.0`. v10 has a new API (`Avatar` + JSON style definitions from **`@dicebear/styles`** 10.6.0) and **each style has its own licence** | `@dicebear/core@10.7.0` + `@dicebear/styles@10.6.0`, **CC0 styles only** | §4 |
| 9 | `@dnd-kit/core` + `@dnd-kit/sortable` | still 6.3.1 / 10.0.0 (both last published Dec 2024, peers `react >=16.8`). The rewrite `@dnd-kit/react` is **0.5.3** (published 2026-10-31, has a `beta` tag) | legacy pair (+ `utilities`, `modifiers`) | brief names them; works with React 19 by its peer range; the rewrite is 0.x |
| 10 | `cobe` | **2.0.1**: `createGlobe(canvas, opts)` with `markers`/`arcs` (optional `id` for CSS-anchored DOM labels), `onRender` | `cobe@2.0.1` | new major; API read from its README, not run |
| 11 | `@tiptap/react` | **3.32.2**; `@tiptap/pm` and `@tiptap/core` are exact peers (`3.32.2`). The 2.x line is tagged `v2-latest` (2.27.3) | `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit` all `3.32.2` | keep every `@tiptap/*` on one version |
| 12 | `next` latest | `latest` = 16.4.4, published **today** (age 0 h) | **`16.4.3`** (2026-10-23, the one Meridian ships) | step back one: L-ZWCJ, Meridian 0.2. `eslint-config-next` the same. P1 may move to 16.4.4 once it is a day old |
| 13 | `@types/node` (latest) | 26.6.6 | **`22.20.5`** | this machine runs Node 22.23.1; the 26 typings describe APIs Node 22 lacks |
| 14 | `@tanstack/react-virtual`, `cn` | `react-virtual` 3.14.25 is 23 h old, `cn` 0.5.2 is 3 h old | `3.14.24`, `0.5.1` | step back one |
| 15 | `@hookform/resolvers` | **7.0.1** (new major; 33 h old). Meridian ships 6.0.2 | `7.0.1` | peers `zod ^3.25 \|\| ^4`, `react-hook-form ^7.55`. Fallback `6.0.2` |
| 16 | Prettier, ESLint "or Biome" | — | ESLint 10 + Prettier, no Biome | `eslint-config-next` carries the Next and React rules; Biome would duplicate them |

## 2. Versions by concern

"Latest" is the `latest` dist-tag on 2026-11-02. "Use" is what P1 installs.

### Framework, language, styling

| Package | Brief | Latest | **Use** | Peers / notes |
|---|---|---|---|---|
| `next` | 16 | 16.4.4 | **16.4.3** | peers `react ^19`, `react-dom ^19`; optional `babel-plugin-react-compiler`, `sass`, `@playwright/test`. Typed routes and the React Compiler are top-level options in 16 (`typedRoutes`, `reactCompiler`; from the Next 16 docs, not re-checked in P0) |
| `react`, `react-dom` | 19 | 19.3.1 | **19.3.1** | `react-dom@19.3.1` requires `react ^19.3.1`: pin both |
| `typescript` | strict | 7.0.2 | **~6.0.3** | row 1 above |
| `tailwindcss`, `@tailwindcss/postcss` | v4 | 4.3.3 | **4.3.3** | no peers |
| `shadcn` (CLI) | yes | 4.23.0 | **4.23.0** | devDependency. See lessons L-0JVR (`init` asks for a preset), L-MS62 (sidebar `Math.random`), L-NWEE (`shimmer`), Meridian 0.3–0.5, 2.1 |
| `@base-ui/react` | Base UI | 1.9.0 | **1.9.0** | peers `react ^17 \|\| ^18 \|\| ^19`; also lists `date-fns ^4` and `@date-fns/tz ^1.2`, both installed below |
| `class-variance-authority` | `cva` | 0.7.1 | **0.7.1** | last published 2024-11 |
| `clsx`, `tailwind-merge` | — | 2.1.1, 3.7.0 | **2.1.1, 3.7.0** | |
| `cn` | — | 0.5.2 | **0.5.1** | shadcn's registry now imports `cn` from this package (Meridian 0.4); L-GATW for custom font sizes |
| `tw-animate-css` | — | 1.4.0 | **1.4.0** | shadcn's animation utilities |

### UI behaviour

| Package | Brief | Latest | **Use** | Peers / notes |
|---|---|---|---|---|
| `motion` | `motion/react` | 14.9.0 | **14.9.0** | peers `react ^18 \|\| ^19`; same line as `framer-motion` 14.9.0 |
| `lenis` | smooth scroll | 1.3.27 | **1.3.27** | peers `react >=17` (optional `vue`, `@nuxt/kit`) |
| `lucide-react` | UI icons | 1.66.0 | **1.66.0** | row 7 |
| `embla-carousel` | — | 8.6.0 | **8.6.0** | the plugins peer on exactly this version |
| `embla-carousel-react`, `-autoplay`, `-class-names` | carousels | 8.6.0 | **8.6.0** | v9 is only an rc (`next` tag): not used |
| `embla-carousel-wheel-gestures` | wheel gestures | 8.1.0 | **8.1.0** | peers `embla-carousel ^8` |
| `yet-another-react-lightbox` | lightbox | 3.33.0 | **3.33.0** | peers `react`/`react-dom ^16.8 … ^19`, `@types/react`, `@types/react-dom` |
| `cmdk` | palette | 1.1.1 | **1.1.1** | peers `react ^18 \|\| ^19`. Meridian 2.5 (Ctrl+K can't close it), 3.3 (`forceMount` vanishes with its group) |
| `vaul` | drawers | 1.1.2 | **1.1.2** | peers include React 19; last published 2024-12-14 |
| `sonner` | toasts | 2.0.8 | **2.0.8** | peers `react ^18 \|\| ^19` |
| `@dnd-kit/core`, `/sortable`, `/utilities`, `/modifiers` | drag and drop | 6.3.1, 10.0.0, 3.2.2, 9.0.0 | **same** | row 9 |
| `react-dropzone` | uploads | 20.1.4 | **20.1.4** | peers `react >=18` |
| `canvas-confetti` (+ `@types/canvas-confetti`) | confetti | 1.9.4 (1.9.0) | **1.9.4** (dev: 1.9.0) | |
| `qrcode.react` | QR | 4.2.0 | **4.2.0** | peers `react ^16.8 … ^19`; last published 2024-12 |
| `flag-icons` | flags | 7.6.0 | **7.6.0** | local SVG |
| `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit` | rich text | 3.32.2 | **3.32.2** | row 11 |

### Forms, data, state, i18n, dates

| Package | Brief | Latest | **Use** | Peers / notes |
|---|---|---|---|---|
| `react-hook-form` | RHF | 7.91.0 | **7.91.0** | peers `react ^16.8 … ^19` |
| `zod` | v4 | 4.6.7 | **4.6.7** | |
| `@hookform/resolvers` | — | 7.0.1 | **7.0.1** | row 15 |
| `react-phone-number-input` | phone | 3.4.18 | **3.4.18** | peers `react >=16.8` |
| `@tanstack/react-table` | v8 | 9.3.1 | **9.3.1** | row 3; peers `react >=18`; deps `@tanstack/table-core` 9.3.1, `@tanstack/react-store` |
| `@tanstack/react-virtual` | — | 3.14.25 | **3.14.24** | row 14 |
| `@tanstack/react-query` | — | 5.105.1 | **5.105.1** | peers `react ^18 \|\| ^19` (25 h old when checked) |
| `nuqs` | URL state | 2.10.2 | **2.10.2** | peers `next >=14.2`, `react >=18.2`. **L-VHAN / Meridian 2.4**: `parseAsIsoDate` stores a day early east of UTC; Iran is east of UTC |
| `zustand` | persist | 5.0.16 | **5.0.16** | peers `react >=18` (optional `immer`) |
| `next-intl` | i18n | 4.14.9 | **4.14.9** | peers `next ^16`, `react ^19`. Next 16 renamed `middleware.ts` to `proxy.ts` (from its release notes): P1 must check how this version of next-intl wants that file named (not verified in P0) |
| `date-fns` | dates | 4.4.0 | **4.4.0** | |
| `@date-fns/tz` | — | 1.5.0 | **1.5.0** | peer of `@base-ui/react`, dependency of `react-day-picker` |
| `react-day-picker` | v9 | 10.0.2 | **10.0.2** | row 4. peers `react >=16.8` |
| `@daypicker/persian` | — | 10.0.2 | **10.0.2** | row 4. README: Persian locale, Eastern Arabic-Indic numerals, RTL by default; install with `@daypicker/react` (pulled in as its dependency) |

### Charts, maps, globe, media, documents

| Package | Brief | Latest | **Use** | Peers / notes |
|---|---|---|---|---|
| `recharts` | via shadcn Charts | 3.10.1 | **3.10.1** | peers `react`, `react-dom`, **`react-is`** `^16.8 … ^19`: install `react-is@19.3.1` |
| `maplibre-gl` | maps | 6.16.0 | **6.16.0** | **L-B0WD**: namespace import + serve the worker from `public/`; **L-F3CX**: its CSS outranks Tailwind layered utilities, so give the map box its height inline |
| `@vis.gl/react-maplibre` | `react-map-gl/maplibre` | 8.1.3 | **8.1.3** | row 6; peers `maplibre-gl >=4`. OpenFreeMap style `https://tiles.openfreemap.org/styles/liberty` answered **200 in 0.69 s** from this network (curl, 2026-11-02) |
| `cobe` | globe | 2.0.1 | **2.0.1** | row 10 |
| `@react-pdf/renderer` | PDF | 4.9.0 | **4.9.0** | peers `react ^16.8 … ^19`. Client only; Persian shaping and a Vazirmatn `Font.register` are **unverified**: P4b tests the itinerary PDF in `fa` first |
| `@dicebear/core`, `@dicebear/styles` | avatars | 10.7.0, 10.6.0 | **same** | row 8. `@dicebear/styles` ships every style's licence in `LICENSE.md`. CC0 (no credit needed): Lorelei, Lorelei Neutral, Notionists, Notionists Neutral, Open Peeps, Thumbs, Shapes, Initials, Identicon, Rings, … **CC BY 4.0** (credit needed): Adventurer, Micah, Big Ears, Big Smile, Personas, Toon Head, Dylan, Fun Emoji, Croodles, Miniavs, Glyphs. Avataaars and Bottts are "free for personal and commercial use". P2b picks one CC0 style and records it in `CREDITS.md` |
| `sharp` | images | 0.35.5 | **0.35.5** | devDependency; `allowBuilds: sharp: true` in `pnpm-workspace.yaml` |
| ~~`@faker-js/faker`~~ | mock data | 10.6.0 | **removed in P2a** | named PRNG streams and hand-written name pools instead (DECISIONS P2a.5) |

### Fonts (self-hosted from npm, no build-time call to Google)

| Package | Use | Notes |
|---|---|---|
| `geist` | **1.9.0** | Geist Sans and Geist Mono; peers `next >=13.2`; SIL OFL. Meridian ships it |
| `@fontsource/instrument-serif` | **5.3.0** | display serif, regular and italic; OFL |
| `@fontsource-variable/vazirmatn` | **5.3.0** | Persian, variable weight; OFL |

How the files reach the page (`next/font/local` with relative `node_modules` paths, or `@fontsource` CSS imports as
Meridian does, plus a `size-adjust` fallback for the brief's no-layout-shift rule) is P1's call. Not tested in P0.

### Tooling and quality

| Package | Brief | Latest | **Use** | Notes |
|---|---|---|---|---|
| `eslint` | flat config | 10.14.0 | **10.14.0** | Meridian 0.8: `eslint-config-next` bundles three plugins whose peers stop at ESLint 9; add `peerDependencyRules.allowedVersions` for them (in the scratch `pnpm-workspace.yaml` that made `peers check` pass) |
| `eslint-config-next` | — | 16.4.4 | **16.4.3** | row 12 |
| `babel-plugin-react-compiler` | React Compiler on | 1.0.0 | **1.0.0** | needed for `reactCompiler: true`. **L-X6NA**: the compiler's lint rules run even with the compiler off; **L-PF6D**: `useReactTable` and RHF `watch` trip them |
| `prettier`, `prettier-plugin-tailwindcss` | Prettier | 3.9.10, 0.8.1 | **same** | plugin peers `prettier ^3.0` |
| `@playwright/test` | Playwright | 1.64.1 | **1.64.1** | run in the installed Chrome (`channel: "chrome"`), BUILD-RULES |
| `@axe-core/playwright` | axe | 4.14.0 | **4.14.0** | peers `playwright-core >=1` |
| `knip` | unused code | 6.44.1 | **6.44.1** | |
| `lighthouse` | §16 | 13.6.0 | **13.6.0** | not in the brief's table, needed for its Lighthouse targets |
| `tsx` | scripts in TS | 4.23.15 | **4.23.15** | for `scripts/images/*.ts`, `scripts/qa/*.ts`. Node 22.23.1 also strips types natively (used in P0 to run a self-check of `routes.ts`) |
| `@types/react`, `@types/react-dom` | — | 19.3.0 | **19.3.0** | |
| `@types/node` | — | 26.6.6 | **22.20.5** | row 13 |

Machine: Node **22.23.1**, pnpm **12.8.1** (latest 12.16.1; `packageManager` is pinned to the installed one because
Meridian is built on it), npm 11.7.0. This network is slow to the registry: in the P0 resolution the registry warned
"Request took 10–64 s" for dozens of packages, and Meridian's full install took 17 min 34 s. **Run P1's `pnpm install`
in the background.**

## 3. Install lists (P1 copies these)

```json
{
  "dependencies": {
    "next": "16.4.3",
    "react": "19.3.1",
    "react-dom": "19.3.1",
    "@base-ui/react": "1.9.0",
    "class-variance-authority": "0.7.1",
    "clsx": "2.1.1",
    "tailwind-merge": "3.7.0",
    "cn": "0.5.1",
    "tw-animate-css": "1.4.0",
    "motion": "14.9.0",
    "lenis": "1.3.27",
    "lucide-react": "1.66.0",
    "react-hook-form": "7.91.0",
    "zod": "4.6.7",
    "@hookform/resolvers": "7.0.1",
    "react-phone-number-input": "3.4.18",
    "@tanstack/react-table": "9.3.1",
    "@tanstack/react-virtual": "3.14.24",
    "@tanstack/react-query": "5.105.1",
    "nuqs": "2.10.2",
    "zustand": "5.0.16",
    "next-intl": "4.14.9",
    "date-fns": "4.4.0",
    "@date-fns/tz": "1.5.0",
    "react-day-picker": "10.0.2",
    "@daypicker/persian": "10.0.2",
    "recharts": "3.10.1",
    "react-is": "19.3.1",
    "maplibre-gl": "6.16.0",
    "@vis.gl/react-maplibre": "8.1.3",
    "cobe": "2.0.1",
    "embla-carousel": "8.6.0",
    "embla-carousel-react": "8.6.0",
    "embla-carousel-autoplay": "8.6.0",
    "embla-carousel-class-names": "8.6.0",
    "embla-carousel-wheel-gestures": "8.1.0",
    "yet-another-react-lightbox": "3.33.0",
    "cmdk": "1.1.1",
    "vaul": "1.1.2",
    "sonner": "2.0.8",
    "@dnd-kit/core": "6.3.1",
    "@dnd-kit/sortable": "10.0.0",
    "@dnd-kit/utilities": "3.2.2",
    "@dnd-kit/modifiers": "9.0.0",
    "@tiptap/react": "3.32.2",
    "@tiptap/pm": "3.32.2",
    "@tiptap/starter-kit": "3.32.2",
    "react-dropzone": "20.1.4",
    "@react-pdf/renderer": "4.9.0",
    "qrcode.react": "4.2.0",
    "@dicebear/core": "10.7.0",
    "@dicebear/styles": "10.6.0",
    "flag-icons": "7.6.0",
    "canvas-confetti": "1.9.4",
    "geist": "1.9.0",
    "@fontsource/instrument-serif": "5.3.0",
    "@fontsource-variable/vazirmatn": "5.3.0"
  },
  "devDependencies": {
    "typescript": "~6.0.3",
    "@types/node": "22.20.5",
    "@types/react": "19.3.0",
    "@types/react-dom": "19.3.0",
    "@types/canvas-confetti": "1.9.0",
    "@tailwindcss/postcss": "4.3.3",
    "tailwindcss": "4.3.3",
    "shadcn": "4.23.0",
    "eslint": "10.14.0",
    "eslint-config-next": "16.4.3",
    "babel-plugin-react-compiler": "1.0.0",
    "prettier": "3.9.10",
    "prettier-plugin-tailwindcss": "0.8.1",
    "sharp": "0.35.5",
    "tsx": "4.23.15",
    "@playwright/test": "1.64.1",
    "@axe-core/playwright": "4.14.0",
    "knip": "6.44.1",
    "lighthouse": "13.6.0"
  }
}
```

`pnpm-workspace.yaml` (from Meridian, used for the check above):

```yaml
allowBuilds:
  sharp: true
  unrs-resolver: false
peerDependencyRules:
  allowedVersions:
    eslint-plugin-import>eslint: "10"
    eslint-plugin-jsx-a11y>eslint: "10"
    eslint-plugin-react>eslint: "10"
```

Added in P1: `input-otp@1.5.0`, which shadcn's `input-otp` needs (DECISIONS P1.15). `pnpm-workspace.yaml` also lists `@parcel/watcher`, `@swc/core` and `esbuild` as `false` (lesson P1.2).

Not installed on purpose: `next-themes` (L-ZG08: its script is reported by React 19; use a boot script in `<head>`),
`date-fns-jalali` (row 5), `react-map-gl` (row 6), `@dicebear/collection` (row 8), `@dnd-kit/react` (row 9),
`@tanstack/react-query-devtools` and `react-table-devtools` (not asked for).

## 4. Notes on the risky ones

**Persian calendar (`fa`).** `react-day-picker@10.0.2` exports `.`, `./style`, `./locale`, `./locale/*` and the CSS
files only. `react-day-picker@9.14.0` also exported `./jalali`, `./persian`, `./buddhist`, `./hebrew`, `./ethiopic`,
`./hijri`. In v10 these are separate packages (`@daypicker/persian`, `@daypicker/hijri`, `@daypicker/buddhist`,
`@daypicker/hebrew`, `@daypicker/ethiopic`) built on `@daypicker/react`, a package of its own (`react-day-picker`
does not depend on it), so two DayPicker implementations end up installed.
Consequence for the shadcn `Calendar` wrapper: it imports `react-day-picker`, so for `fa` it must render
`DayPicker` from `@daypicker/persian` instead, loaded with `next/dynamic` so English visitors never download it. Dates
cross the boundary as plain `Date` objects; display in `fa` can use `Intl.DateTimeFormat("fa-IR-u-ca-persian")`
without any library. Keep L-VHAN in mind for anything that puts a picked date in the URL.

**DataTable (P7a).** TanStack Table 9 is what `npm install` gives today and what the brief's "v8" has become. P7a owns
the decision to stay on 9.3.1 and should write down in `docs/DECISIONS.md` if it falls back to 8.21.3. I checked only
the exported names in the 9.3.1 typings (`useTable`, `createTableHook`); how v8 code maps onto them, and whether the
React Compiler lint rules (L-PF6D) behave the same, is **unverified**.

**Avatars.** v10 usage from the package README: `new Avatar(definition, { seed, size })`, where `definition` is a
style JSON from `@dicebear/styles`; `toString()` gives the SVG, `toDataUri()` a data URI. Requires Node 22+ (this
machine has it). Import only the one style file, so the others never reach the bundle. Fallback if v10 gives trouble:
`@dicebear/core@9.4.3` (tag `v9-lts`) with `@dicebear/collection@9.4.2`.

**Maps.** Use the namespace import and the worker copied into `public/` (L-B0WD); the OpenFreeMap style URL goes in
`NEXT_PUBLIC_MAP_STYLE_URL` (brief §3: "style URL in env").

## 5. Registry facts worth keeping next to the versions

- `npm view next time`: 16.4.4 on 2026-11-02, 16.4.3 on 2026-10-23, 16.4.2 on 2026-10-15; `npm view next version` is 16.4.4.
- Peer ranges read for every package above; the only conflicts found were rows 1 (TypeScript 7) and 8 (DiceBear 9/10).
  Everything else accepts React 19.3.1 and Next 16.4 as written in its `peerDependencies`.
- Age check (hours before 2026-11-02 11:00 UTC, from `npm view <pkg> time`): `@tanstack/react-virtual@3.14.25` 23 h,
  `@tanstack/react-query@5.105.1` 25 h, `@hookform/resolvers@7.0.1` 33 h, `@dnd-kit/react@0.5.3` 45 h,
  `lucide-react@1.66.0` 53 h, `motion@14.9.0` 70 h, `react@19.3.1` 450 h.
