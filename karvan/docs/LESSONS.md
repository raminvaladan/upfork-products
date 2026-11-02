# Karvan — lessons

Real, reproducible surprises, recorded the moment each is checked (format and rules: `docs/BUILD-RULES.md`). The
orchestrator reviews them before anything is published. Numbers are `P<phase>.<n>`; everything below was run on
2026-11-02 against the live npm registry unless it says otherwise.

## P0.1 — `pnpm dlx typescript tsc …` stops with ERR_PNPM_DLX_MULTIPLE_BINS: name the package with --package
- kind: tools
- rule: If `pnpm dlx typescript@~6.0 tsc …` fails with ERR_PNPM_DLX_MULTIPLE_BINS, run `pnpm dlx --package=typescript@~6.0 tsc …`: the package has two bins and dlx won't pick one.
- applies_to: other: pnpm@>=12 <13 (dlx), typescript@>=6 <7
- packages: pnpm@12.8.1, typescript@6.0.3
- assumed: `pnpm dlx <package> <bin> <args>` runs that bin, like `npx -p <package> <bin>`.
- happened: `pnpm dlx typescript@~6.0 tsc --noEmit --strict src/config/routes.ts` printed `ERR_PNPM_DLX_MULTIPLE_BINS`, "Could not determine executable to run. typescript has multiple binaries: tsc, tsserver", "Pass --package=<name> and choose one of: tsc, tsserver", exit 1.
- why: typescript declares two bins (`tsc`, `tsserver`); in `pnpm dlx <pkg> …` the word after the package is not read as the bin name.
- fix: put the package in `--package=` and the bin after it.
- check: the same command with `--package=typescript@~6.0` printed `+ typescript 6.0.3` and exited 0 with no diagnostics on `src/config/routes.ts` (650 lines) under `--strict`.
- evidence: both exit codes captured with `echo "exit ${PIPESTATUS[0]}"` on 2026-11-02.
- snippet:
  ```bash
  - pnpm dlx typescript@~6.0 tsc --noEmit --strict src/config/routes.ts
  + pnpm dlx --package=typescript@~6.0 tsc --noEmit --strict src/config/routes.ts
  ```

## P0.2 — date-fns-jalali has only `X.Y.Z-0` versions: `^4.1.0` matches nothing
- kind: not-in-docs
- rule: If `date-fns-jalali@^4.1.0` fails with E404 "No match found", every release is `X.Y.Z-0`, which plain ranges skip: pin the exact version (4.4.0-0) or use the `latest` tag.
- applies_to: date-fns-jalali@>=4 <5
- packages: date-fns-jalali@4.4.0-0
- assumed: `^4.1.0` resolves to the newest 4.x, as for any other package.
- happened: `npm view "date-fns-jalali@^4.1.0" version` → `npm error code E404`, `404 No match found for version ^4.1.0`. `npm view "date-fns-jalali@^4.1.0-0" version` → only `4.1.0-0`. `npm view date-fns-jalali dist-tags` → `{"latest":"4.4.0-0"}`. The registry lists 56 versions; 0 of them lack the `-0` suffix.
- why: semver treats `X.Y.Z-0` as a prerelease; a range without a prerelease part excludes it, and one with a prerelease part admits prereleases of that same `X.Y.Z` only.
- fix: exact pin. `@daypicker/persian@10.0.2` does the same (`"date-fns-jalali": "4.1.0-0"`).
- check: run the three `npm view` commands above; the first errors, the second prints one version, the third prints 4.4.0-0.
- evidence: output captured 2026-11-02 (versions list ends `4.0.0-0, 4.1.0-0, 4.2.0-0, 4.2.1-0, 4.3.0-0, 4.4.0-0`).
- snippet:
  ```json
  - "date-fns-jalali": "^4.1.0"
  + "date-fns-jalali": "4.4.0-0"
  ```

## P0.3 — react-day-picker 10 has no `/persian` subpath: the Jalali calendar moved to @daypicker/persian
- kind: newer
- rule: If `react-day-picker/persian` (or `/jalali`, `/hijri`) is not found after moving to react-day-picker 10, install `@daypicker/persian` and import its `DayPicker`; it brings `@daypicker/react` with it.
- applies_to: react-day-picker@>=10 <11
- packages: react-day-picker@10.0.2, react-day-picker@9.14.0, @daypicker/persian@10.0.2
- assumed: v10 still ships the alternative calendars as subpaths, as v9 did, backed by date-fns-jalali.
- happened: `exports` of react-day-picker@9.14.0 includes `./jalali ./persian ./buddhist ./hebrew ./ethiopic ./hijri`; `exports` of 10.0.2 is only `. ./style ./locale ./locale/* ./style.css ./package.json …`. Its README: Persian, Hijri, Buddhist, Ethiopic and Hebrew calendars come "through `@daypicker/*` add-on packages". `@daypicker/persian@10.0.2` depends on `@daypicker/react` 10.0.2, `@date-fns/tz` ^1.4.1 and `date-fns-jalali` 4.1.0-0.
- why: v10 split the non-Gregorian calendars into separate packages, each with its own `DayPicker`.
- fix: Gregorian locales keep `react-day-picker`; `fa` renders `DayPicker` from `@daypicker/persian` (Persian locale, Eastern Arabic-Indic numerals and RTL by default, per its README), loaded dynamically.
- check: `npm pack react-day-picker@9.14.0 react-day-picker@10.0.2`, unpack, print `Object.keys(require("./package/package.json").exports)` for each. Read from the published tarballs; not rendered in a browser.
- evidence: key lists above, 2026-11-02.
- snippet:
  ```tsx
  - import { DayPicker } from "react-day-picker/persian"
  + import { DayPicker } from "@daypicker/persian"
  ```

## P0.4 — lucide-react 1.x has no brand icons: Instagram, Youtube, Facebook, Twitter, Linkedin, Pinterest are gone
- kind: newer
- rule: If `import { Instagram } from "lucide-react"` has no export on lucide-react 1.x, the brand icons were removed: draw the social marks as your own SVG components.
- applies_to: lucide-react@>=1 <2
- packages: lucide-react@1.66.0
- assumed: the social-media icons that older lucide-react shipped are still there.
- happened: searching `dist/lucide-react.d.ts` of 1.66.0 for `Instagram|Youtube|Facebook|Twitter|Linkedin|Pinterest|Github|Chrome|Slack` as whole words: 0 matches. The same file does declare `Compass`, `Luggage`, `MessageCircle`, `Plane` and `Tent`.
- why: not stated in the package; the names are simply absent from the 1.x typings.
- fix: Karvan's footer (Instagram, YouTube, TikTok, X, Pinterest, WhatsApp) gets its own marks; lucide stays for the UI icons.
- check: `npm pack lucide-react@1.66.0`, unpack, and search `package/dist/lucide-react.d.ts` for the names with a whole-word regex: no hit for any brand name, hits for the five travel icons.
- evidence: count of matches = 0 for the brand pattern, 2026-11-02. I did not compare with a 0.x release in this session.
- snippet:
  ```tsx
  - import { Instagram } from "lucide-react"
  + import { InstagramMark } from "@/components/icons/social" // own SVG
  ```

## P0.5 — @dicebear/core 10 and @dicebear/collection 9: the latest of each don't fit, v10 has no collection
- kind: newer
- rule: If npm warns that `@dicebear/collection` wants `@dicebear/core ^9` while core is 10.x, use v10's `new Avatar(definition, opts)` with a style JSON from `@dicebear/styles`, or stay on core 9.4.3 with collection 9.4.2.
- applies_to: @dicebear/core@>=10 <11, @dicebear/collection@>=9 <10
- packages: @dicebear/core@10.7.0, @dicebear/styles@10.6.0, @dicebear/collection@9.4.2
- assumed: `npm i @dicebear/core @dicebear/collection` installs a matching pair.
- happened: `dist-tags` — core: `latest 10.7.0`, `v9-lts 9.4.3`; collection: `latest 9.4.2`, peer `@dicebear/core ^9.0.0`. The v10 README imports `Avatar` from core and a style definition from `@dicebear/styles/<style>.json`. `@dicebear/styles` has 61 styles, each licensed in its `LICENSE.md`: 42 are CC0 1.0 (Lorelei, Notionists, Open Peeps, Thumbs …), 14 are CC BY 4.0 so credit is required (Adventurer, Micah, Big Ears, Personas …), 4 are "free for personal and commercial use" (Avataaars, Bottts and their Neutral variants), 1 is MIT (Icons).
- why: v10 moved the style data out of a bundled collection into separate JSON definitions.
- fix: v10 with one CC0 style (nothing to credit), importing only that one JSON.
- check: `npm view @dicebear/collection@9.4.2 peerDependencies` → `@dicebear/core ^9.0.0`; `npm view @dicebear/core version` → 10.7.0; unpack `@dicebear/styles@10.6.0` and read `LICENSE.md`. Usage read from the README, not run.
- evidence: registry output and README, 2026-11-02.
- snippet:
  ```ts
  - import { createAvatar } from "@dicebear/core"
  - import { lorelei } from "@dicebear/collection"
  + import { Avatar } from "@dicebear/core"
  + import definition from "@dicebear/styles/lorelei.json" with { type: "json" }
  + const svg = new Avatar(definition, { seed: "Sara Ahmadi", size: 96 }).toString()
  ```

## P0.6 — react-map-gl 8.1.3 only re-exports @vis.gl/react-maplibre: depend on that and skip the Mapbox half
- kind: newer
- rule: If a MapLibre-only app installs `react-map-gl`, note that `react-map-gl/maplibre` is `export * from '@vis.gl/react-maplibre'` and react-map-gl also pulls `@vis.gl/react-mapbox`: depend on `@vis.gl/react-maplibre` directly.
- applies_to: react-map-gl@>=8 <9
- packages: react-map-gl@8.1.3, @vis.gl/react-maplibre@8.1.3
- assumed: react-map-gl holds the MapLibre bindings itself.
- happened: `dist/maplibre.js` of 8.1.3 is `export * from '@vis.gl/react-maplibre'; export { Map as default } from '@vis.gl/react-maplibre';`. Its dependencies are exactly `@vis.gl/react-mapbox` 8.1.3 and `@vis.gl/react-maplibre` 8.1.3; `maplibre-gl` and `mapbox-gl` are optional peers. `@vis.gl/react-maplibre@8.1.3` peers `maplibre-gl >=4`. react-map-gl is not marked deprecated.
- why: the project was split by renderer under the vis.gl name; react-map-gl is now a thin shim over both halves.
- fix: install `@vis.gl/react-maplibre` and import from it.
- check: `npm pack react-map-gl@8.1.3`, unpack, print `package/dist/maplibre.js`; `npm view react-map-gl@8.1.3 dependencies`. Not rendered; the import path was not exercised in an app.
- evidence: file content and dependency list above, 2026-11-02.
- snippet:
  ```ts
  - import Map, { Marker } from "react-map-gl/maplibre"
  + import { Map, Marker } from "@vis.gl/react-maplibre"
  ```
