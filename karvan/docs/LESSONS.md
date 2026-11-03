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

## P0.7 — @tanstack/react-table 9 exports no `useReactTable`: the hook is `useTable`, and v8 names live under `/legacy`
- kind: newer
- rule: If `useReactTable` is not exported after `npm i @tanstack/react-table` (now 9.x), use `useTable` with `tableFeatures(...)` and `create…RowModel`; the v8 names sit only in `@tanstack/react-table/legacy`.
- applies_to: @tanstack/react-table@>=9 <10
- packages: @tanstack/react-table@9.3.1, @tanstack/table-core@9.3.1
- assumed: `latest` is still v8, the line the brief and Meridian use, so `useReactTable` plus `getSortedRowModel()` and `getPaginationRowModel()` work as written in the lessons that cite them (L-PF6D, L-E2S0).
- happened: `npm view @tanstack/react-table dist-tags` → `latest 9.3.1` (9.0.0 was published 2026-08-04; 8.21.3 is the last 8.x, 2025-04-14). In the 9.3.1 tarball `useReactTable` occurs 0 times in `dist/index.d.ts` and `dist/index.js`; the root exports `useTable`, `createTableHook` and `export * from "@tanstack/table-core"`. `getSortedRowModel`, `getPaginationRowModel`, `getFilteredRowModel` and `useLegacyTable` are exported only from `./legacy`.
- why: v9 made features and row models opt-in and renamed the hook. The package ships its own note (`skills/migrate-v8-to-v9/SKILL.md`): "Replace `useReactTable` with `useTable`; remove any temporary `useLegacyTable`", and "Renaming `useReactTable` alone does not complete the migration."
- fix: STACK.md pins 9.3.1; the Shared DataTable (P7a) is written against `useTable`. If that proves unworkable, the fallback is `8.21.3`, where the known v8 lessons apply as written.
- check: `npm pack @tanstack/react-table@9.3.1 @tanstack/table-core@9.3.1`, unpack, `grep -c useReactTable dist/index.d.ts dist/index.js` → 0 and 0; print the `./legacy` export line. Read from the tarballs; I did not build a table in P0, so the v9 behaviour itself is not tested.
- evidence: dist-tags and `time` output, the two zero counts and the `legacy.d.ts` export line, 2026-11-02.
- snippet:
  ```tsx
  - import { useReactTable, getSortedRowModel } from "@tanstack/react-table"
  + import { useTable, tableFeatures, rowSortingFeature, createSortedRowModel } from "@tanstack/react-table"
  ```

## P1.1 — `shadcn add chart` moved a pinned recharts from 3.10.1 down to 3.8.0, and `add sonner` added next-themes, with no prompt
- kind: tools
- rule: If you pin exact versions and run `shadcn add`, diff package.json afterwards: the CLI wrote `recharts 3.8.0` over a pinned 3.10.1 and added `next-themes ^0.4.6`. Restore pins and reinstall.
- applies_to: shadcn@>=4.23 <5
- packages: shadcn@4.23.0, recharts@3.10.1, sonner@2.0.8, input-otp@1.5.0
- assumed: `shadcn add` only adds packages that are missing and leaves versions already in package.json alone.
- happened: after `pnpm exec shadcn add … chart … sonner … input-otp --yes --overwrite` (exit 0, 38.9 s), comparing package.json with a backup printed `recharts 3.10.1 -> 3.8.0`, `next-themes undefined -> ^0.4.6`, `input-otp undefined -> ^1.5.0`, and the dependency order changed.
- why: likely the registry item of `chart` names its own recharts version and the CLI installs what the item names; not read in the CLI's source.
- fix: set `recharts` back to 3.10.1 and removed `next-themes` (`ui/sonner.tsx` now reads the theme store); pinned `input-otp` exactly; `pnpm install`.
- check: `node -p "require('./node_modules/recharts/package.json').version"` → 3.10.1 and `pnpm typecheck` passes on shadcn's chart.tsx; `ls node_modules/next-themes` finds nothing; `pnpm peers check` → "No peer dependency issues found".
- evidence: the three-line diff above; install log `+ recharts 3.10.1`, `- recharts 3.8.0`, `- next-themes 0.4.6`.
- snippet:
  ```bash
  cp package.json /tmp/package.json.bak
  pnpm exec shadcn add chart sonner --yes --overwrite
  # compare before going on: recharts 3.10.1 -> 3.8.0, next-themes added
  ```

## P1.2 — pnpm 12 ends a full install with ERR_PNPM_IGNORED_BUILDS for esbuild, @swc/core and @parcel/watcher after linking everything
- kind: tools
- rule: If `pnpm install` ends in ERR_PNPM_IGNORED_BUILDS, the modules are already linked: name those packages in pnpm-workspace.yaml's allowBuilds (false if they ship prebuilt binaries) and rerun.
- applies_to: other: pnpm@>=12.8 <13
- packages: pnpm@12.8.1, esbuild@0.28.2, @swc/core@1.16.21, @parcel/watcher@2.6.0
- assumed: packages not listed in `allowBuilds` are skipped quietly, as `pnpm install --lockfile-only --ignore-scripts` had shown when the set was proved.
- happened: the first install ran 9 m 54 s and finished with `Error: ERR_PNPM_IGNORED_BUILDS … Ignored build scripts: @parcel/watcher@2.6.0, @swc/core@1.16.21, esbuild@0.28.2 … Run "pnpm approve-builds"`. `pnpm approve-builds` is interactive, so a script can't answer it.
- why: pnpm 12 treats a dependency build script with no allowBuilds decision as an error. These three come in through tsx, knip and shadcn; their binaries are optional dependencies, so the scripts aren't needed.
- fix: added the three to `allowBuilds` as `false`.
- check: `pnpm install` → `Already up to date`, `Done in 1.8s`, no error; `next build`, `tsc`, `eslint` all pass afterwards without those scripts having run.
- evidence: install log; the second install's output.
- snippet:
  ```yaml
  allowBuilds:
    sharp: true
    unrs-resolver: false
    "@parcel/watcher": false
    "@swc/core": false
    esbuild: false
  ```

## P1.3 — An inline cmdk list scrolled the whole window on load: the page opened 34,000 px down at its Command
- kind: not-in-docs
- rule: If a long page opens scrolled down with no anchor in the URL, look for an inline cmdk <Command>: on mount it calls scrollIntoView on its selected item. Mount it in a dialog or only on demand.
- applies_to: cmdk@>=1.1 <2
- packages: cmdk@1.1.1, next@16.4.3
- assumed: a Command list only scrolls inside its own CommandList.
- happened: in Playwright the first `mouse.wheel(0, 500)` after load reported `scrollY` 34105 on a 45,953 px page. Everything above that point never came into view, so its reveal animations hadn't run.
- why: `dist/index.mjs` schedules `scrollSelectedIntoView` in a mount effect, which runs `item.scrollIntoView({block:"nearest"})`, and that moves every scrollable ancestor, the window included.
- fix: the sample opens through CommandDialog from a button, as the real palette will.
- check: e2e test "the page opens at the top": after load and 500 ms, `scrollY` is 0.
- evidence: the diagnostic's output before the fix (34105 after one wheel tick); the test passing after it.
- snippet:
  ```tsx
  // before: on a long page, this scrolls the window to itself on mount
  <Command>…</Command>
  // after
  <Button onClick={() => setOpen(true)}>…</Button>
  <CommandDialog open={open} onOpenChange={setOpen} title={…} description={…}>
    <Command>…</Command>
  </CommandDialog>
  ```

## P1.4 — A Playwright full-page screenshot starts the page over past 16,384 px in Chrome
- kind: tools
- rule: If a fullPage screenshot of a very long page repeats from the top part-way down, it hit Chrome's 16,384 px limit: capture with a tall viewport and wheel scrolling, one piece at a time.
- applies_to: @playwright/test@>=1.64 <2, other: Chrome 16,384 px texture limit
- packages: @playwright/test@1.64.1, installed Chrome (channel "chrome")
- assumed: `page.screenshot({ fullPage: true })` returns the whole page at any height, or fails.
- happened: on the 1440-wide guide the PNG showed the sections in order, then at about 16,400 px the top bar and hero appeared again and the page repeated. No error, and the image had the full height. The page is 28,237 px at this width and 47,023 px at 390.
- why: likely the GPU texture limit of 16,384 px; the exact size where it wraps fits that, but it wasn't traced further.
- fix: `scripts/qa/design-system.mjs` sets a viewport of about 2,400 px, turns the sticky bar static, and takes one viewport shot per wheel step.
- check: the sheets now run from the hero to the last section with no repeat, 12 pieces at 1440.
- evidence: `.cache/qa/p1` sheets before and after (not committed); the script in the commit.
- snippet:
  ```js
  await page.setViewportSize({ width, height: viewHeight })
  for (let top = 0; top < total; top += viewHeight) {
    pieces.push(await page.screenshot({ fullPage: false }))
    await page.mouse.wheel(0, viewHeight)
    await page.waitForTimeout(350)
  }
  ```

## P1.5 — netstat can miss a running `next start` on this machine, and the old build then answers 500 for new chunks
- kind: tools
- rule: If new chunks answer 500 after a rebuild and next start says EADDRINUSE while netstat shows no listener, find node by command line (Win32_Process, "start -p <port>") and stop that PID.
- applies_to: other: Windows 11 netstat and Get-NetTCPConnection, next@16 `next start`
- packages: next@16.4.3, Windows 11 build 26300
- assumed: BUILD-RULES says to kill servers by port, and `netstat -ano` filtered on LISTENING, or `Get-NetTCPConnection -State Listen`, finds the server on a port.
- happened: three times in one phase. Both filters came back empty while `next start` failed with `EADDRINUSE :::6602`. Once netstat showed the socket as `TCP [::]:6602 [::]:0 CLOSED 1864`; another time it showed no row for the port at all. The old node process kept answering: new CSS and JS chunks returned 500, and a whole e2e run failed on the stale build (11 failed, then 19 passed once it was gone).
- why: unknown. Seen on this machine only.
- fix: match the process, not the socket.
- check: after stopping the matched PID, `next start -p 6602` printed "Ready in 532ms", and the same 19 tests passed with 0 failed requests.
- evidence: the EADDRINUSE log, the netstat line above, and the e2e logs before and after.
- snippet:
  ```powershell
  Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
    Where-Object { $_.CommandLine -match 'next.*start -p 6602' } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
  ```

## P1.6 — A theme font in `var(--font-display)` inside your own CSS is fixed at :root, so a `lang` island kept the page's font
- kind: not-in-docs
- rule: If a subtree overrides a variable that a Tailwind @theme value reads and your own CSS doesn't follow, read the source variable: var(--font-x) resolved at :root; utilities from @theme inline do not.
- applies_to: tailwindcss@>=4.3 <5
- packages: tailwindcss@4.3.3, next@16.4.3
- assumed: `@theme inline { --font-display: var(--app-display) }` makes `var(--font-display)` follow `--app-display` wherever it is read.
- happened: in a `lang="en"` panel on the Persian page, headings set with my `@utility type-h2 { font-family: var(--font-display) }` showed the Persian stack, while the wordmark, using Tailwind's `font-display` class, showed the serif.
- why: the class inlines `var(--app-display)` at the element. `--font-display` itself is declared once on :root and its value is computed there, with :root's `--app-display`.
- fix: my utilities read `var(--app-display)` directly.
- check: on /fa/design-system the English panel's "Your trip to Kyoto" renders in Instrument Serif in the contact sheet, and the Persian panels stay in Vazirmatn.
- evidence: 390-dark-fa sheet 9 before (sans) and after (serif).
- snippet:
  ```css
  /* before: fixed at :root */
  @utility type-h2 { font-family: var(--font-display); }
  /* after: follows the nearest [lang] */
  @utility type-h2 { font-family: var(--app-display); }
  ```

## P1.7 — Tailwind's built-in hover, focus-visible and active can be redefined, so a style guide can show real states side by side
- kind: not-in-docs
- rule: If a style guide needs hover or focus shown statically, redefine the variants with @custom-variant to also match [data-force~=…] instead of copying classes: one selector list, no extra rules.
- applies_to: tailwindcss@>=4.3 <5
- packages: tailwindcss@4.3.3, next@16.4.3
- assumed: `@custom-variant` adds new variants, and only `dark` is commonly overridden.
- happened: redefining `hover`, `focus-visible` and `active` replaced the built-ins everywhere, shadcn's components included: the built CSS has `.hover\:border-input-strong:is(:hover,[data-force~=hover]){`.
- fix: the three variants in globals.css; `data-force="hover"` on any element. `hover` keeps its `@media (hover: hover)` wrapper, so it needs a pointer that can hover, which Playwright's desktop context has.
- check: grep of the built CSS as above; in the state grid the Hover, Focus and Pressed tiles differ from Default without a pointer; `hover:` still works by pointer on the real buttons.
- evidence: the built chunk; 1440-light-en sheet 2.
- snippet:
  ```css
  @custom-variant hover {
    @media (hover: hover) {
      &:is(:hover, [data-force~="hover"]) { @slot; }
    }
  }
  @custom-variant focus-visible (&:is(:focus-visible, [data-force~="focus"]));
  @custom-variant active (&:is(:active, [data-force~="active"]));
  ```

## P1.8 — shadcn's carousel.tsx fails eslint-config-next: react-hooks/set-state-in-effect on its first onSelect(api)
- kind: newer
- rule: If a fresh shadcn carousel.tsx fails lint with "Calling setState synchronously within an effect" at onSelect(api), defer that first call with requestAnimationFrame and cancel it in the cleanup.
- applies_to: shadcn@>=4.23 <5, eslint-config-next@>=16.4 <17
- packages: shadcn@4.23.0, eslint-config-next@16.4.3, embla-carousel-react@8.6.0
- assumed: components the CLI writes pass the lint rules of the Next config it targets.
- happened: `eslint` reported `src/components/ui/carousel.tsx:101:5 error Calling setState synchronously within an effect can trigger cascading renders … react-hooks/set-state-in-effect`. The same effect also never removes its `reInit` listener.
- fix: as below, and `api?.off("reInit", onSelect)` in the cleanup.
- check: `pnpm lint` → 0 problems; the carousel's previous and next buttons enable and disable correctly at the ends in both directions.
- evidence: the lint output above, then 0 problems.
- snippet:
  ```tsx
  // before
  onSelect(api)
  api.on("reInit", onSelect)
  // after
  const frame = requestAnimationFrame(() => onSelect(api))
  api.on("reInit", onSelect)
  return () => { cancelAnimationFrame(frame); api?.off("reInit", onSelect); api?.off("select", onSelect) }
  ```

## P1.9 — Base UI's Slider puts its name on the thumb's input: aria-label on the root leaves axe's "label" critical
- kind: not-in-docs
- rule: If axe reports critical "label" on a Base UI Slider's range input though the root has aria-label, give the Thumb the aria-label, and getAriaValueText: its default text for a range is English.
- applies_to: @base-ui/react@>=1.9 <2
- packages: @base-ui/react@1.9.0, @axe-core/playwright@4.14.0
- assumed: shadcn's `<Slider aria-label="…">` names the control, because its props spread onto the root.
- happened: axe: `label (critical)` on 7 inputs: "Element does not have an implicit (wrapped) <label>". A range slider's inputs also carried `aria-valuetext="25 start range"` and "70 end range" in English on the Persian page.
- fix: `ui/slider.tsx` takes `aria-label` (and `thumbLabels` for a range) to each Thumb, with `getAriaValueText={(formatted) => formatted}`.
- check: axe with wcag2a, 2aa, 21a, 21aa and 22aa on both routes in light and dark: 0 serious or critical. The 19 e2e tests pass.
- evidence: axe's list before the fix, the e2e log after it.
- snippet:
  ```tsx
  <SliderPrimitive.Thumb
    aria-label={thumbLabels?.[index] ?? label}
    getAriaValueText={(formatted) => formatted}
  />
  ```

## P1.10 — In Chrome, letter-spacing doesn't move Persian letters at all: it only widens or narrows the word gaps
- kind: design
- rule: If negative letter-spacing makes Persian headings no tighter, that's Chrome: letters stay put, only spaces move. Tighten with weight and word-spacing. Check Firefox and Safari apart.
- applies_to: other: Chrome 156, Arabic-script text, CSS letter-spacing
- packages: Chrome 156.0.8078.74, @fontsource-variable/vazirmatn@5.3.0
- assumed: tracking tighter than about −0.006em would break the joins of Persian display type, as P1.13 in DECISIONS says. I never tested that when I wrote it.
- happened: at 100 px, weight 850, measured extra width ÷ (spacing × size) = spacing slots applied. `Karvan` 6 at +0.12em and at −0.04em. `بیسیم`, `سفرهای` and `دور` 0 at both. `سیمین` −0.3 and 0.9, which is noise, not six slots. The phrase `سفرهای دور و پایان` 3 at both: its 3 spaces. Screenshots from +0.12em to −0.08em show every join intact.
- why: likely Chrome following the CSS Text rule that letter-spacing shouldn't apply between letters of cursive scripts; here it skipped unjoined letters (`دور`) too. Not traced in Chromium's source.
- fix: nothing to change in the build: `--display-tracking: -0.006em` is harmless but only trims spaces. The brief's "tighter tracking" for Persian can't be reached this way. Tightness comes from the weight (850 here) and `word-spacing`.
- check: the script above in installed Chrome: Latin 6 slots, Persian words 0, a three-space phrase 3. Firefox and Safari were not tested.
- evidence: scratch measurement on 2026-11-02, run after P1 was committed; DECISIONS P1.13's "more would break the joins" is wrong for Chrome.
- snippet:
  ```js
  // extra width ÷ (spacing × font size) = how many gaps the browser really spaced
  const slots = (measure(text, 0.12) - measure(text, 0)) / (0.12 * 100)
  // Karvan → 6, دور → 0, "سفرهای دور و پایان" → 3
  ```

## P1.11 — `<em>` silently disappears in Persian: font-synthesis:none leaves it upright, and without it the browser fakes a slant
- kind: design
- rule: If an emphasised Persian word looks like the words beside it, the font has no italic. Give emphasis a weight and a colour by language; don't rely on font-style.
- applies_to: other: Vazirmatn and other Persian faces with no italic
- packages: @fontsource-variable/vazirmatn@5.3.0, @fontsource/instrument-serif@5.3.0
- assumed: the brief's "italic for one emphasised word per headline" carries over to Persian in some form on its own.
- happened: `font-style: italic` on Vazirmatn at 72 px: with `font-synthesis: style` a fake slant, leaning as Latin italic does; with `font-synthesis: none` (set on `body` here) the word looks exactly like its neighbours.
- fix: `type-em` reads `--display-em-style` and `--display-em-weight` per language: italic 400 in Latin, normal 900 plus the brand colour in Persian.
- check: side-by-side specimen rows in Chrome; in the guide the word `دور` reads as emphasised in 390-dark-fa and 1600-light-fa, and `long` is a true italic in English.
- evidence: scratch specimen rows "italic, synth" and "italic, none", 2026-11-02; DECISIONS P1.13.
- snippet:
  ```css
  [lang^="en"] { --display-em-style: italic; --display-em-weight: 400; }
  [lang^="fa"] { --display-em-style: normal; --display-em-weight: 900; }
  ```

## P1.12 — tabular-nums pads Persian digits to the width of ۳: a large number looks letterspaced
- kind: design
- rule: If a big Persian price looks spaced out, tabular-nums is padding every digit to the widest. Keep tabular figures for columns; use proportional at display sizes, or a ticker sized per digit.
- applies_to: other: Vazirmatn digits with font-variant-numeric: tabular-nums
- packages: @fontsource-variable/vazirmatn@5.3.0
- assumed: tabular figures cost nothing, so a price can use them everywhere.
- happened: at 100 px the proportional widths of ۰ to ۹ are 42.2, 28.9, 52.3, 65.9, 57.1, 59.0, 48.7, 58.9, 58.9, 48.2. With tabular-nums all ten are 65.9, so ۱ sits in 2.3× its own width. `PriceTicker` showed `۱۹۲,۸۰۰,۰۰۰` with visible gaps at type-h1 on the 390 sheet.
- fix: **not applied in P1**: the ticker needs equal columns to roll. For P8: drop `tabular-nums` in the ticker and size each column from the digit it lands on, or accept the gaps for the roll and settle to proportional. Tables keep tabular.
- check: the ten widths measured in Chrome, both ways. The fix itself is untested.
- evidence: scratch measurement 2026-11-02; 390-dark-fa sheet 5.
- snippet:
  ```js
  // 100px Vazirmatn, weight 400
  proportional: [42.2, 28.9, 52.3, 65.9, 57.1, 59, 48.7, 58.9, 58.9, 48.2]
  tabular:      [65.9, 65.9, 65.9, 65.9, 65.9, 65.9, 65.9, 65.9, 65.9, 65.9]
  ```

## P1.13 — The system fonts behind a Persian fallback differ by 28% in width, and my size-adjust guess went the wrong way
- kind: design
- rule: If you set size-adjust for a Persian fallback, measure a paragraph per local font: Arial is 19% narrower than Vazirmatn, Tahoma 9% wider. One @font-face has one value, so a src list is approximate.
- applies_to: other: @font-face size-adjust with local() Persian fallbacks
- packages: @fontsource-variable/vazirmatn@5.3.0, next@16.4.3, Windows 11 fonts
- assumed: about 104% for Segoe UI, by eye, and that any local font with Arabic letters would behave about the same.
- happened: one Persian sentence at 100 px, weight 400: Vazirmatn 5060.6 px, Segoe UI 5244.1, Tahoma 5555.5, Arial 4241.6. So size-adjust is 96.5%, 91.1% or 119.3%. My 104% enlarged a stand-in that was already too wide.
- why: next/font's own `adjustFontFallback` wasn't used: Vazirmatn here is the Arabic-only file, so Latin falls through to Geist, and a next/font fallback in the stack would catch Latin first.
- fix: `size-adjust: 96.5%` on `Vazirmatn Fallback`, Segoe UI first in its `src`, limited by `unicode-range` to Arabic script.
- check: the measured widths. **CLS doesn't prove it:** a cold context at 390 gave CLS 0 on `/fa/design-system` with both 104% and 96.5%, likely because on localhost the font arrives before first paint. Not tested on a slow network, or on macOS, where Segoe UI is absent.
- evidence: measure-font run, 2026-11-02.
- snippet:
  ```css
  @font-face {
    font-family: "Vazirmatn Fallback";
    src: local("Segoe UI"), local("Tahoma"), local("Arial");
    size-adjust: 96.5%;
    unicode-range: U+0600-06FF, U+200C-200F, U+FB50-FDFF, U+FE70-FEFF;
  }
  ```

## P1.14 — A brief's status colours rarely carry white text: measure before designing, because my estimates were off too
- kind: design
- rule: If a palette gives hex anchors, measure white on each before picking a text colour: reds, greens and ambers in the mid range miss 4.5:1. Give each fill its own `*-foreground`.
- applies_to: other: WCAG contrast of brand and status palettes
- packages: none (brief §5.1 anchors, contrast measured by src/lib/contrast.ts)
- assumed: white text on all status fills, as most UI kits do. Then, estimating by eye, that `#E0473C` gave about 3.9:1 and `#D83A34` fell just below 4.5:1.
- happened: measured afterwards: white on `#E0473C` 4.09, `#D83A34` **4.59**, `#1E9E6A` 3.41, `#D97706` 3.19, `#2F6FDE` 4.72. So the destructive anchor already passed: moving it to `#D2352F` (4.89) wasn't needed, and DECISIONS P1.6 is wrong on that row. Saffron `#F2A33A` is 2.08 on white, so it can't be text or a mark that must be seen alone.
- fix: `highlight` to `#D63F34` (4.55); dark ink as `success-foreground` and `warning-foreground`; `accent-text`, `highlight-text` and one `*-text` per status for text on a surface.
- check: `pnpm check:contrast`: 960 pairs in 12 themes, 0 below their minimum, lowest text pair 4.55:1.
- evidence: scratch run of the brief's anchors through `contrastRatio`, 2026-11-02; the check's output in docs/PROGRESS.md.
- snippet:
  ```text
  white on #E0473C 4.09   #D83A34 4.59   #1E9E6A 3.41   #D97706 3.19   #2F6FDE 4.72
  ```

## P1.15 — The brand colour passed as a link on the page and failed on the page's own tint
- kind: design
- rule: If links use the brand token, measure them on every surface, not only the page: it passed on sand and fell to 4.38–4.49 on muted. Keep a separate `primary-text`, a little darker.
- applies_to: other: brand colour used for text on tinted surfaces
- packages: none (scripts/check-contrast.mjs)
- assumed: a colour that passes on the background passes on a slightly darker neutral beside it, given how close they look.
- happened: first run of the check, 960 pairs, 8 failures. Two were this: `primary-text` on `muted` 4.49:1 in Firouzeh light and 4.38:1 in Sahara light, both passing on `background`.
- fix: `primary-text` is the primary with OKLCH L − 0.04 in light mode. Firouzeh: `#006E69` on muted measures 5.29. Buttons keep the anchor.
- check: same check: 0 failures, across all 12 themes.
- evidence: first and final output of `pnpm check:contrast`.
- snippet:
  ```js
  "primary-text": light ? { ...oklch(primary), l: oklch(primary).l - 0.04 } : tone(primary, 0.82, 0.13)
  ```

## P1.16 — A hairline border can't show a control, and a brand colour fades on a band that stays dark in both modes
- kind: design
- rule: If a control's state depends on its outline, don't use the hairline token: `#E6DED1` is 1.33:1 on white. Add a stronger one (3:1+). A night band needs its own brand token too.
- applies_to: other: WCAG 1.4.11 non-text contrast on light and dark surfaces
- packages: none (src/lib/contrast.ts)
- assumed: the brief's `border / input` token would do for inputs and checkboxes.
- happened: measured: `#E6DED1` 1.33:1 on card and 1.26 on background; dark `#1F2F3B` 1.27 on its card. Firouzeh's primary `#0B7A75` is 3.53:1 on the night band `#0B1620`, too low for text there.
- fix: `input-strong`: 4.26 on card and 4.02 on background in light, 4.43 and 4.83 in dark, at full strength on checkboxes, radios and an off switch, 50–60% at rest on text fields (with a solid focus ring). `night-primary` `#75D0CA`: 10.12:1 on the night band.
- check: `pnpm check:contrast` requires 3:1 for `input-strong` and 4.5:1 for `night-primary`, in all 12 themes: 0 failures. The fields at 50–60% don't meet 3:1 at rest: a deliberate trade, written in DECISIONS P1.8.
- evidence: scratch measurement, 2026-11-02.
- snippet:
  ```text
  border 1.33   input-strong 4.26   primary on night 3.53   night-primary on night 10.12
  ```

## P1.17 — Dark glass that looked fine over the page failed over a white photo in all six presets
- kind: design
- rule: If text sits on glass, measure it over white and over black, not over the page: a photo can put either behind it. Dark glass at 62% gave 4.31–4.49:1 over white; 68% gave 5.30–5.55:1.
- applies_to: other: translucent surfaces with text, measured over the worst backdrop
- packages: none (scripts/check-contrast.mjs)
- assumed: a translucent dark fill with near-white text is safe by nature. Light text on dark, so what could go wrong.
- happened: `foreground on glass-fill over white` at alpha 0.62: Firouzeh 4.36, Lapis 4.42, Sahara 4.31, Fjord 4.35, Jungle 4.38, Noir 4.49, the other six of the first run's 8 failures. Over the page and over black they passed.
- why: white behind the glass lifts the mixed background toward the light text. Blur and saturation aren't counted, so a real photo is usually kinder than this worst case.
- fix: dark `glass-fill` alpha 0.68. Light stays 0.72. Fallback to the solid card for `prefers-reduced-transparency`, `prefers-contrast: more` and no `backdrop-filter`.
- check: same pairs now 5.35, 5.44, 5.30, 5.33, 5.36, 5.55.
- evidence: first and final output of `pnpm check:contrast`.
- snippet:
  ```js
  ...onSurfaces("foreground", ["glass-fill over background", "glass-fill over black", "glass-fill over white", "glass-solid"])
  ```

## P1.18 — Pomegranate and clay collapse into one series under deuteranopia; moving only lightness separated all 12 palettes
- kind: design
- rule: If two chart colours differ only in hue, simulate deuteranopia, protanopia and tritanopia on the palette. If series collapse, shift lightness and keep the hue, so the brand colours stay recognisable.
- applies_to: other: categorical chart palettes
- packages: recharts@3.10.1 (Viénot 1999 matrices in scripts/check-contrast.mjs)
- assumed: the brief says its palette is "color-blind-checked", so it would pass.
- happened: lowest OKLab distance between series: Firouzeh light 0.041 and dark 0.025, both pomegranate against clay under deuteranopia. 10 of the 12 palettes fell below 0.06, a floor I picked, not a standard. A search over lightness shifts of ±0.15 on three series reached 0.08 for only 4 palettes.
- fix: a search on series 3–6 for the smallest total lightness shift reaching 0.062. Firouzeh light: pomegranate `#D63F34` to `#CB342B`. Firouzeh dark: `#FF6B5E` to `#F46155`, sage `#9CC296` to `#AFD5A9`, clay `#CF9A6E` to `#D9A377`.
- check: `pnpm check:contrast`: 0 palettes under the floor, lowest 0.062. No person with colour blindness has looked at it: this is simulation only.
- evidence: first output (10 under the floor), search output, final output.
- snippet:
  ```js
  const steps = [0, -.03, .03, -.06, .06, -.09, .09, -.12, .12, -.15, .15]
  // for series 3–6: the combination with the lowest total shift whose minimum distance reaches the target
  ```

## P1.19 — A soft badge vanished on the selected table row, because both used the same tint
- kind: design
- rule: If a soft status badge loses its pill on a selected row, the row's fill and the badge share a token. Tint selection with one colour family and use another for status.
- applies_to: other: tables with selected rows and soft status badges
- packages: none
- assumed: a soft badge reads on any row, since its text passes contrast.
- happened: on the first contact sheet at 1440, the "Confirmed" badge on the selected row showed as bare text: `soft` is `bg-primary-soft` and a selected row is `bg-primary-soft`. Contrast still passed, so no check could find it.
- fix: "Confirmed" uses the lapis soft tone. Selection stays the primary tint.
- check: the row in 1440-light-en and 768-light-fa sheets shows the pill on the selected row.
- evidence: 1440-light-en sheet 4 at the time (later runs overwrote that image); 768-light-fa sheet 5 after.
- snippet:
  ```ts
  - confirmed: "soft"
  + confirmed: "lapis"
  ```

## P1.20 — `h-full` on a card under a heading runs over the next block by the heading's height
- kind: design
- rule: If a card in a titled block overlaps what's below it, `h-full` is 100% of the block including the title. Make the block a flex column and give the card flex-1.
- applies_to: other: equal-height cards with a title above them, CSS grid rows
- packages: tailwindcss@4.3.3
- assumed: `h-full` means "fill what's left under the title".
- happened: three places, seen only on the contact sheets: the toast card over the "Whole-panel states" heading at 1440, the reduced-motion card over the next row of demos, and at 390 the "Elevation" heading on top of the nesting card. No overflow check catches it: nothing goes sideways.
- fix: `Block` is `flex min-w-0 flex-col`, and the three cards use `flex-1`.
- check: the same sheets show a clear gap under each card at 390 and 1440.
- evidence: 1440-light-en sheet 3 and 390-dark-fa sheet 4 at the time (later runs overwrote those images); the final sheets after.
- snippet:
  ```tsx
  <div className="flex min-w-0 flex-col"> {/* was: min-w-0 */}
    <Title />
    <div className="flex-1 rounded-xl border bg-card p-5" /> {/* was: h-full */}
  </div>
  ```

## P1.21 — `[dir=rtl] .x` and `[lang=fa] .x` reach into LTR islands; an inherited custom property follows the nearest one
- kind: design
- rule: If an English panel on a Persian page takes Persian styling, the ancestor selector matched through it. Use a custom property set on [dir] or [lang]: inheritance finds the nearest.
- applies_to: tailwindcss@>=4.3 <5, next@>=16.4 <17, other: nested dir and lang in CSS
- packages: tailwindcss@4.3.3, next@16.4.3
- assumed: L-8ETC's attribute selectors solve nested direction, so the same form would do for language.
- happened: on `/fa/design-system`, in the English panel: `[lang^="fa"] .type-em` turned "Kyoto" teal, and `[dir="rtl"] .ltr-field` pushed the phone number to the right. CSS has no "nearest ancestor" selector.
- why: a variable holding a value would freeze at the `[lang]` element, with that element's `--primary-text`, and miss the night band's override. A switch resolves at the element that reads it.
- fix: `--dir` (1 or −1) and `--is-rtl` (0 or 1) on `[dir]` for the mirror, switch thumb and marquee. `--em-tint: ;` in Latin and `--em-tint: initial;` in Persian, read as `color: var(--em-tint, var(--primary-text))`. For `.ltr-field`, `:not([dir="rtl"] [dir="ltr"] .ltr-field)`.
- check: the English panel on the Persian page shows a plain-coloured serif italic and a left-aligned phone, while Persian panels keep theirs (1440-dark-fa-lapis sheet 4). The built CSS keeps both `--em-tint` declarations, so Lightning CSS doesn't drop the empty one.
- evidence: 390-dark-fa sheet 9 at the time (overwritten since); grep of the built CSS: `-em-tint: ;` and `-em-tint:initial;`.
- snippet:
  ```css
  [lang^="en"] { --em-tint: ; }        /* empty: `color` is invalid, so it inherits */
  [lang^="fa"] { --em-tint: initial; } /* unset: the fallback applies */
  .type-em { color: var(--em-tint, var(--primary-text)); }
  ```

## P1.22 — Mask and gradient positions have no logical form: a ticket's notches must be computed for RTL
- kind: design
- rule: If a mask or radial-gradient position must follow the reading direction, compute it from a number: calc(x * (1 - var(--is-rtl)) + (100% - x) * var(--is-rtl)). `at 68% 0` stays on the left side in RTL.
- applies_to: other: CSS mask-image and gradient positions in RTL layouts
- packages: tailwindcss@4.3.3
- assumed: the grid moves the stub in RTL, so the rest of the ticket follows.
- happened: the grid column did flip and the tear line followed with `border-s`, but radial-gradient positions are physical. Also, my first narrow-screen version cut its notches at a fixed `62%` of the height, while the tear line depended on the content. I caught both by reading the code, before any screenshot.
- fix: `--ticket-x` as in the rule. Below 640 px the stub row has a fixed height (`--ticket-stub`) and the notches sit at `calc(100% - var(--ticket-stub))`.
- check: notches land on the tear line with the stub on the left in 1600-light-fa sheet 1 and on the right in 1440-light-en sheet 1, and on the horizontal line in 390-dark-fa sheet 1.
- evidence: those sheets.
- snippet:
  ```css
  --ticket-x: calc(var(--ticket-cut) * (1 - var(--is-rtl)) + (100% - var(--ticket-cut)) * var(--is-rtl));
  mask-image:
    radial-gradient(circle var(--ticket-notch) at var(--ticket-x) 0, transparent 97%, black 100%),
    radial-gradient(circle var(--ticket-notch) at var(--ticket-x) 100%, transparent 97%, black 100%);
  mask-composite: intersect;
  ```

## P1.23 — `"rtl": true` in components.json leaves shadcn's Sheet physical: side="left" stays on the left in Persian
- kind: not-in-docs
- rule: If a shadcn Sheet opens from the wrong side in RTL despite rtl:true, its data-[side=left]:left-0 classes weren't converted. Add logical start and end sides using a direction variable.
- applies_to: shadcn@>=4.23 <5
- packages: shadcn@4.23.0, @base-ui/react@1.9.0
- assumed: the CLI's RTL conversion covers every class; it did turn `pl-2` into `ps-2` across the other files.
- happened: `sheet.tsx` from `add` kept `data-[side=left]:left-0`, `data-[side=right]:right-0` and `translate-x` values with `rtl:` mirrors for the slide only. A sheet from the "start" would need a different prop per language.
- fix: replaced `left` and `right` with `start` and `end`: `data-[side=start]:start-0` and `translate-x-[calc(var(--dir)*-2.5rem)]`. Default side is `end`.
- check: e2e "a start sheet opens on the right in RTL and on the left in LTR, and closes on Escape" passes; overlays sheet shows both.
- evidence: tests/e2e/design-system.spec.ts; `pnpm test` 22 of 22.
- snippet:
  ```text
  - data-[side=left]:left-0 data-[side=left]:data-starting-style:translate-x-[-2.5rem]
  + data-[side=start]:start-0 data-[side=start]:data-starting-style:translate-x-[calc(var(--dir)*-2.5rem)]
  ```

## P1.24 — shadcn's Base UI Drawer isn't vaul any more: a stack list naming vaul installs a package nothing imports
- kind: newer
- rule: If your stack lists vaul and shadcn's style is base-nova, check drawer.tsx: it imports @base-ui/react/drawer. Swipe and snap points come from Base UI, and vaul stays unused unless you write your own.
- applies_to: shadcn@>=4.23 <5, @base-ui/react@>=1.9 <2, vaul@>=1.1 <2
- packages: shadcn@4.23.0, @base-ui/react@1.9.0, vaul@1.1.2
- assumed: `shadcn add drawer` brings vaul, as in earlier shadcn styles and as the brief's stack says.
- happened: `src/components/ui/drawer.tsx` has `import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer"` and no mention of vaul.
- fix: use the Base UI one; vaul stays installed from STACK.md until P8 decides.
- check: `grep -c vaul src/components/ui/drawer.tsx` → 0; the drawer opens and closes on the overlays page. Swipe was not tested on a real phone.
- evidence: the import above.
- snippet:
  ```tsx
  import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer"
  ```

## P1.25 — A brief that makes `accent` a brand colour collides with shadcn: every menu highlight would turn saffron, with no error
- kind: design
- rule: If your design gives `accent` a brand meaning, grep components/ui first: shadcn uses accent as the neutral hover fill. Move those to `muted`. The classes stay valid, so nothing fails.
- applies_to: shadcn@>=4.23 <5, other: design tokens named accent
- packages: shadcn@4.23.0
- assumed: naming the saffron `accent`, as the brief does, was only a naming matter.
- happened: 23 uses in the fresh components: 6 `text-accent-foreground`, 5 `focus:bg-accent`, 5 `focus:text-accent-foreground`, and the `data-highlighted`, `data-open` and `data-popup-open` pairs. Found by grep before they reached a screen, so I can't show the orange menus.
- fix: `scripts/restyle-shadcn.mjs` rewrites them to `bg-muted` and `text-foreground`, and it's rerun after every `shadcn add`.
- check: `grep accent src/components/ui/*` then shows only Karvan's own `accent` Button and Badge variants; menus highlight in neutral in the overlays sheet.
- evidence: the grep count in the P1 session; `pnpm shadcn:restyle`.
- snippet:
  ```js
  [/\bbg-accent\b(?![-/])/g, "bg-muted"],
  [/\btext-accent-foreground\b/g, "text-foreground"],
  ```

## P1.26 — Keeping a loading button's width with `invisible` removes its name: axe reports critical button-name
- kind: design
- rule: If a loading button fails axe's button-name, the label was hidden with visibility:hidden, which also hides it from assistive tech. Use opacity-0: same width, name kept, with aria-busy.
- applies_to: other: buttons with an inline spinner, @axe-core/playwright@>=4.14 <5
- packages: @axe-core/playwright@4.14.0
- assumed: `invisible` is the plain way to keep a button's width while a spinner sits on top.
- happened: axe: `button-name (critical)` on `<button aria-busy="true" aria-disabled="true">`: "Element does not have inner text that is visible to screen readers". The spinner is decorative, so the button had no name at all.
- fix: the label's wrapper uses `opacity-0`.
- check: axe with the WCAG 2.2 A and AA tags on both routes in light and dark: 0 serious or critical.
- evidence: axe output before; e2e log after.
- snippet:
  ```tsx
  - <span className="invisible inline-flex">{children}</span>
  + <span className="inline-flex opacity-0">{children}</span>
  ```

## P1.27 — A disabled look made with opacity-50 fails axe unless the element says it is disabled
- kind: design
- rule: If axe reports color-contrast on a card dimmed with opacity-50, it isn't exempt as disabled. Add aria-disabled="true": real or ARIA-disabled controls are skipped.
- applies_to: @axe-core/playwright@>=4.14 <5
- packages: @axe-core/playwright@4.14.0
- assumed: axe ignores whatever looks disabled.
- happened: `color-contrast (serious)`: "insufficient color contrast of 3.44 (foreground color: #85898a, background color: #fdfcf9 …)" on the disabled card tile, on the English page in light. The Persian runs in light and dark didn't report it.
- fix: `aria-disabled={disabled || undefined}` on the card. A disabled-looking element with no such attribute also misleads a screen reader, so the attribute is right on its own.
- check: axe: 0 serious or critical on both routes in both modes.
- evidence: axe output before; e2e log after.
- snippet:
  ```tsx
  <div aria-disabled={disabled || undefined} className={cn(disabled && "opacity-50")} />
  ```

## P1.28 — An aria-label on a date button hides the picked date: axe's label-content-name-mismatch, serious
- kind: design
- rule: If a labelled trigger shows a value, include it in the aria-label: "Departure date: Nov 18, 2026". The name must contain the visible text. The same goes for a logo link labelled "Back to the start".
- applies_to: other: WCAG 2.5.3 Label in Name, @axe-core/playwright@>=4.14 <5
- packages: @axe-core/playwright@4.14.0
- assumed: a fixed `aria-label` naming the field is the right name for its trigger.
- happened: `label-content-name-mismatch (serious)` on the selected date tile (`aria-label="Departure date"`, showing the date) and, on the English page, on the top bar's `a[aria-label="Back to the start"]`, showing the logo's "Karvan". Empty date tiles passed, because their placeholder equals the label.
- fix: `aria-label={label && value ? `${label}: ${shown}` : label}`; the link's label removed, so its name comes from its content.
- check: axe: 0 serious or critical on both routes in both modes.
- evidence: axe output before; e2e log after.
- snippet:
  ```tsx
  aria-label={label && value ? `${label}: ${shown}` : label}
  ```

## P1.29 — shadcn carries 16 English strings a Persian screen reader will read, and its Combobox trigger has no name at all
- kind: not-in-docs
- rule: If you translate a shadcn app, grep components/ui for sr-only, aria-label and text= defaults: Close, Previous, More pages are hard-coded. A jsx-no-literals rule on your own code won't see them.
- applies_to: shadcn@>=4.23 <5
- packages: shadcn@4.23.0, next-intl@4.14.9, @base-ui/react@1.9.0
- assumed: components this low-level don't carry copy, apart from what you pass in.
- happened: 16 strings in 7 files: breadcrumb (2), carousel (2), dialog (2), sheet (1), pagination (6), spinner (1, "Loading"), command (2, title and description). `ComboboxInput`'s trigger had none: axe `button-name (critical)` on `data-slot="input-group-button"`.
- fix: `common.ui` in the messages, read with `useTranslations` inside those components; `CommandDialog` now requires its title and description; the trigger and clear button got `aria-label`.
- check: grep for those strings in components/ui finds none; axe: 0 serious or critical. Restyle doesn't redo this, so a later `shadcn add --overwrite` of these files would bring the English back.
- evidence: the grep in the P1 session; `pnpm check:messages` 634 keys.
- snippet:
  ```tsx
  - <span className="sr-only">Close</span>
  + <span className="sr-only">{t("close")}</span>
  ```

## P1.30 — react/jsx-no-literals from eslint-config-next's bundled plugin works as a no-hard-coded-text guard under ESLint 10
- kind: tools
- rule: If you want no hard-coded UI text, turn on react/jsx-no-literals with noStrings:false for your own TSX and allow punctuation. No new package needed, but it can't see strings in expressions.
- applies_to: eslint@>=10 <11, eslint-config-next@>=16.4 <17
- packages: eslint@10.14.0, eslint-config-next@16.4.3
- assumed: a custom script would be needed for this, given the plugin's peer range stops at ESLint 9.
- happened: the first lint of the guide gave 22 errors, one of them the carousel and the others this rule, such as "Missing JSX expression container around literal string: \"Aa\"", including Persian text and sample codes. Writing `{"TRV-7K2QXM"}` satisfies it, so it catches slips, not intent.
- fix: the rule for `src/**/*.tsx`, except `components/ui` and `global-error.tsx`. Sample codes became expressions, on purpose: they're data, not copy.
- check: `pnpm lint` → 0 problems, and it fails again if a literal is typed in JSX.
- evidence: the lint output in the P1 session; `eslint.config.mjs`.
- snippet:
  ```js
  "react/jsx-no-literals": ["error", { noStrings: false, ignoreProps: true, allowedStrings: ["·", "—", "/", "×", "%", "•"] }]
  ```

## P1.31 — Base UI's Progress renders a hidden "x", so a text assertion sees a stray letter in a Persian sentence
- kind: not-in-docs
- rule: If a text check on a panel with a Progress shows a stray "x" (`۶۲٪xادامه`), it's Base UI's visually hidden span in ProgressRoot, not your copy. Match with a substring, not the whole text.
- applies_to: @base-ui/react@>=1.9 <2
- packages: @base-ui/react@1.9.0
- assumed: an unexpected Latin letter in a Persian panel's text meant a leaked string of mine.
- happened: Playwright's `toContainText` printed `…پرداخت‌شده تا حالا۶۲٪xادامه`. Walking the text nodes found `x` in a `span` directly in the Progress root. It never shows on screen.
- fix: none needed; the assertion looks for the words it wants.
- check: `node_modules/@base-ui/react/progress/root/ProgressRoot.js`, line 76: `children: "x"`.
- evidence: the failed assertion's output; that line.
- snippet:
  ```js
  // @base-ui/react 1.9.0, progress/root/ProgressRoot.js
  children: "x"
  ```

## P1.32 — A scrollspy keeps the last section marked when you return above the first one
- kind: design
- rule: If a side index still marks the last section at the top of the page, nothing is in the observer's band there, so no update fires. Observe the hero too and map it to the first section.
- applies_to: other: IntersectionObserver scrollspy with a rootMargin band
- packages: none
- assumed: scrolling back to the top would clear or reset the mark by itself.
- happened: on the first sheet the index showed "Both directions" as current while the page sat at the hero: QA had scrolled to the end and back.
- fix: the hero has `id="top"`, is observed with the sections, and counts as the first section.
- check: later sheets show "Brand" marked with the hero in view.
- evidence: 1440-light-en sheet 1 at the time (overwritten since), and the final sheet 1.
- snippet:
  ```tsx
  if (visible) setActive(visible.target.id === "top" ? SECTION_IDS[0] : visible.target.id)
  ```

## P1.33 — Contour lines marched from a periodic height field tile without a seam, in 40 KB, with no image editor
- kind: design
- rule: If you need a topographic texture that tiles, sum sines with integer frequencies over the tile, march the contours, and use the SVG as a mask, so the current text colour and every theme restyle it.
- applies_to: other: generated SVG mask textures
- packages: none (scripts/build-textures.mjs, plain Node)
- assumed: a seamless contour texture would need hand drawing, or a large image.
- happened: a 900 px tile, a 110-cell grid and 9 levels gave 37 lines in 39.9 KB. Tiled 2×2 at 2× zoom, every line continues across both seams, with a tiny kink where smoothing ends on a straight segment at the tile's edge.
- why: integer frequencies repeat exactly over the tile, so each contour leaves one edge where it enters the opposite one.
- fix: `pnpm textures:build`; `.topo` shows it at 7–9% through a mask, with a radial fade so no box edge shows.
- check: the 2×2 render by eye, and the hero at 1440 and 390 shows no visible seam. The kink isn't visible at the opacity used, by eye only.
- evidence: scratch 2×2 render, 2026-11-02; the `topo.svg` size in the build log.
- snippet:
  ```js
  const waves = [[1, 1, 0.3, 1.0], [2, 1, 1.7, 0.72], [1, 2, 4.1, 0.66], [3, 2, 2.2, 0.38]]
  const height = (x, y) => waves.reduce((sum, [fx, fy, p, a]) => sum + a * Math.sin((TAU * (fx * x + fy * y)) / SIZE + p), 0)
  ```

## P2a.1 — A seeded book's ids changed from day to day: a draw after a today-dependent branch shifted everything behind it
- kind: my-mistake
- rule: If a seeded generator's ids change with the date, a stream is shared across a branch that depends on today. Give each decision that creates a row its own named stream.
- applies_to: other: any seeded mock data with dates relative to today
- packages: none (a 60-line mulberry32)
- assumed: one stream per booking, seeded by its number and not by the date, would give the same rows on every day.
- happened: each booking drew its coupon from the coupons open that day, then its payment method and "bank transfer on its way" from the same stream. Which coupons are open depends on today, so the draws behind it moved. Reproduced by putting that stream back: `Error: payments, 37 days later`, `- "pay-085a"`, `+ "pay-151a"`, `- "pay-259a"`, `+ "pay-311f0"`.
- why: a conditional draw (`open.length > 0 ? rng.pick(open) : null`) consumes a number on some days and not on others.
- fix: `createRng("booking-money", slot.index)` for everything that decides whether a row exists. Same family as L-E1RZ, by a different road: the seed there was anchored to now; here it wasn't, and it still moved.
- check: `tests/unit/determinism.spec.ts` builds the book for today and 1, 7, 37, 180 and 400 days later and compares the ids of 26 collections: same set.
- evidence: the reproduction above, then 0 differences after the fix.
- snippet:
  ```ts
  const rng = createRng("booking", index)
  const coupon = open.length > 0 ? rng.pick(open) : null  // how many draws depends on today
  - const method = rng.weighted(METHODS)                  // so this one moves with the date
  + const money = createRng("booking-money", index)       // nothing above can reach it
  + const method = money.weighted(METHODS)
  ```

## P2a.2 — A dashboard over 320 bookings froze the main thread for 3.9 s: an Intl.DateTimeFormat built per call, 92 µs each
- kind: my-mistake
- rule: If selectors over a few hundred records take seconds, look for `new Intl.DateTimeFormat` in a date helper. For a zone without daylight saving use arithmetic; otherwise cache the formatter.
- applies_to: other: Intl.DateTimeFormat in a hot path, Node 22 and Chrome
- packages: Node 22.23.1
- assumed: a small helper for "which day is this moment on" costs nothing, so the dashboard could ask per booking, per bucket. L-F8TB says otherwise, and I'd read it. It only showed when a two-year sweep took 50 minutes.
- happened: `dayOfInstant` built a formatter each call. 10,000 calls: 916 ms. `dashboard()` for 30 days: 3,903 ms on one thread, which in the browser is a frozen console. A P2a test "does it return the right numbers" passed happily.
- why: constructing an Intl formatter loads locale data, about 92 µs here.
- fix: Türkiye has kept UTC+3 all year since 2016, so the operator's day is `new Date(ms + 3h).toISOString().slice(0, 10)`, with a test that it agrees with the real zone in January, July and at the 21:00 UTC edge. `lib/format` and `lib/currency` cache their formatters by options.
- check: the same script before and after: 10k calls 916 → 17 ms; dashboard 3,903 → 84 ms; all invariants 13,938 → 237 ms; the 105-day sweep 3,030 s → 33 s.
- evidence: `time-dash.ts` output before and after, same machine, same session.

## P2a.3 — Blocked localStorage took the whole page down: zustand's persist leaves `store.persist` undefined, so `.rehydrate()` throws
- kind: not-in-docs
- rule: If a page dies only with site data blocked, zustand persist is the suspect: with no storage it never sets `api.persist`. Give it a storage that can't throw.
- applies_to: zustand@>=5 <6
- packages: zustand@5.0.16
- assumed: zustand's `createJSONStorage` catches the failure, so the store just wouldn't persist. Half true: it catches, returns undefined, and the middleware then returns early.
- happened: in Chrome, with `window.localStorage` throwing on access, the page rendered, then showed the error screen ("Something went wrong"). `ThemeSync` calls `useThemeStore.persist.rehydrate()` after mount, and `persist` wasn't there: `middleware.js` logs "Unable to update item", calls the config, and returns before `api.persist = {`. A fresh store with no `skipHydration` would never show it.
- why: `createJSONStorage` returns undefined when `getStorage()` throws, and persist treats that as "no persistence at all", including no API.
- fix: `storage: createJSONStorage(() => safeStorage)`, where `safeStorage` (`lib/safe-storage.ts`) never throws and falls back to memory. `persist` exists, the store works for the session, and only a reload forgets.
- check: `tests/fixtures/data.spec.ts`, "blocked storage": an init script makes the `localStorage` getter throw; before, the page snapshot is the error screen; after, a booking goes through and 0 console errors.
- evidence: `error-context.md` before: `heading "Something went wrong"`. After: the test passes.
- snippet:
  ```ts
  persist(config, {
    name: KEY,
  + storage: createJSONStorage(() => safeStorage),
    skipHydration: true,
  })
  ```

## P2a.4 — A bare function call in JSX never updates under React Compiler: `{String(isPersistent())}` stayed "true" forever
- kind: not-in-docs
- rule: If a value from a plain function goes stale though the component re-renders, React Compiler cached the call: read it with useSyncExternalStore. It treats a call with no reactive inputs as constant.
- applies_to: babel-plugin-react-compiler@>=1 <2, react@>=19 <20
- packages: babel-plugin-react-compiler@1.0.0, react@19.3.1
- assumed: a re-render calls every function in the body again.
- happened: the fixture showed `{String(demoDataIsPersistent())}`. After a failed save the module's flag was false and the component had re-rendered (a neighbouring value updated), but the page said `true`. Playwright: `63 × locator resolved to <p data-testid="persistent">true</p>`. Running the compiler on a copy prints it: `if ($[2] === Symbol.for("react.memo_cache_sentinel")) { t3 = isPersistent(); $[2] = t3 }`.
- why: the compiler assumes render is pure, and a call whose arguments never change can be cached for the component's life.
- fix: `useSyncExternalStore(subscribeOverlay, isPersistent, () => true)`.
- check: the same blocked-storage test: `persistent` turns `false`. Babel output printed by a small script over `babel-plugin-react-compiler`.
- evidence: the sentinel lines above, and the test going from red to green.
- snippet:
  ```tsx
  - <p>{String(isPersistent())}</p>
  + const persistent = useSyncExternalStore(subscribe, isPersistent, () => true)
  + <p>{String(persistent)}</p>
  ```

## P2a.5 — Importing one array from a zod schema file put all of zod in the client's data chunk
- kind: my-mistake
- rule: If a data chunk holds ZodError but nothing validates in it, a value import from a schema file is why. Keep closed lists in a file with no zod, and import types with `import type`.
- applies_to: zod@>=4 <5
- packages: zod@4.6.7, next@16.4.3 (Turbopack)
- assumed: I took care with `import type` everywhere, so zod was out. But `import { CHANNELS } from "@/lib/schemas/common"` is a value import of a file that starts `import { z } from "zod"`, and four generators did that for a list of strings.
- happened: the fixture's measurement: the book's chunks came to 528.5 KB raw, 163.0 KB gz, and the biggest held `ZodError`. A public page importing `BOOKING_STATUSES` for a filter would have paid the same.
- fix: `lib/schemas/vocabulary.ts` holds every closed list, with no imports; the schema files take them from there. ESLint (`@typescript-eslint/no-restricted-imports`, `allowTypeImports`) fails a value import from a schema file in `lib/mock` and `lib/api`. A fixture test fails if a seeded page or the book downloads `ZodError`.
- check: the same measurement after: 400.2 KB raw, 124.8 KB gz, no chunk with `ZodError`. That also includes moving 12 KB of generic words to their own chunk.
- evidence: the `WEIGHT` line of `pnpm test:fixtures` in both runs.

## P2a.6 — `\b` never matches Persian, and a plain substring finds «بهشت» inside «اردیبهشت»: use Unicode lookarounds
- kind: tools
- rule: If a word lint over Persian text finds nothing or too much: `\b` is ASCII-only even with /u. Bound the word with `(?<![\p{L}\p{M}‌])…(?![\p{L}\p{M}‌])`, and count ZWNJ as part of a word.
- applies_to: other: JavaScript RegExp over Persian or Arabic text
- packages: Node 22.23.1
- assumed: a ban on salesy words needs only `\bword\b`.
- happened: writers' lints flagged «بهشت» in «اردیبهشت», «نگین» in «سنگین», «ویزا» in «آویزان». Run here: `/\bبهشت\b/.test("بهشت")` is false, with or without `u`; `"اردیبهشت".includes("بهشت")` is true; the lookaround above gives true on the word and false inside «اردیبهشت».
- why: `\b` is defined over `\w`, which is ASCII `[A-Za-z0-9_]`, also under /u.
- check: `node` on the three expressions above, printed by `probe.cjs`.
- evidence: `\b alone: false | with u: false`, `substring finds it inside اردیبهشت: true`, `Unicode lookaround: the word itself true | inside اردیبهشت false`.

## P2a.7 — Copy that names a season fights a demo whose dates roll with today: "NOWRUZ18" would have been on offer in August
- kind: design
- rule: If demo dates are relative to today, anything naming a season or holiday needs real calendar dates, or it reads false for most of the year. Featured items must be evergreen.
- applies_to: other: seeded demo data with relative dates
- packages: none
- assumed: relative dates keep a demo fresh, so all marketing windows should be relative too: always some running, some ended, some coming.
- happened: a writer delivered 30 coupons with windows counted from today, as asked, and pointed out that AUTUMN20, NOWRUZ14, YALDA15 and the "Autumn in Kyoto" banner fit only the month it was written in. Checked: on 2027-08-01 AUTUMN20 would be live and featured on the home page, and the announcement bar would say autumn. Nothing fails: no test knows what a word means.
- fix: 13 seasonal coupons and 3 banners take `season: { from: [9, 1], to: [11, 30] }` and read as active, ended or coming by the calendar. The rest stay relative. Featured coupons are evergreen.
- check: the invariants fail if a coupon is live outside its months or the bar has nothing to say; run on 105 days across two years. Autumn in Kyoto shows in Nov, the plan-a-trip banner in July.
- evidence: `pnpm seed:sweep` 105 days clean, `tests/unit/format.spec.ts` "seasons".

## P2a.8 — A brief's volumes can't all be true at once: 317 seats can't fill 633 departures, and 150 trips can't write 900 reviews
- kind: design
- rule: Before seeding, multiply the brief's volumes across each relation. If children can't fill parents, cluster them where screens look, and say which records have no parent and why.
- applies_to: other: seeded demo data with computed KPIs
- packages: none
- assumed: 320 bookings and ~600 departures were both reasonable numbers, so seats computed from bookings would look alive.
- happened: only 130 bookings are ahead of today: 317 seats over 7,930 of capacity, 0.5 seats a departure. Scattered evenly, every departure in the demo would read "16 seats left", no sold-out, no "few seats", no urgency, and every departure this week would be at risk. Reviews: 900 asked, 150 completed trips.
- fix: seats go where they're seen: each tour's nearest departures first, the most paid nearest, agents' groups of 5 to 8, and a flagship's next departure closes when it's full. Far-off departures read as open, true of a real calendar. About 105 reviews come from trips in the book; the rest are dated older than its 18 months, with no booking to point at, and a test enforces exactly that.
- check: `numbers.ts`: 49 of 633 departures hold seats; 8 waitlisted, 9 few seats, 19 guaranteed, 43 at risk; next 8 weeks average 20% full; this week reads 9/9, 11/12, 8/8, 3/21, 0/8.
- evidence: the printed status counts on 2026-11-02; the invariants recount every seat from bookings on all 105 days.

## P2a.9 — A funnel that can't go up: store who left at each step, and add the bookings live
- kind: design
- rule: For a funnel computed from records plus generated traffic, store each step's leavers and sum upward from the bookings. Steps then decrease on any range, and a new booking moves every step.
- applies_to: other: conversion funnels over mock traffic
- packages: none
- assumed: the brief's "correct math" meant a daily series of sessions, views and checkouts tuned to come out decreasing.
- happened: I didn't build the tuned version: writing it out showed the flaw first. Stored counts agree only with the bookings that existed when they were generated, so a booking made in the demo would raise "Confirmed" and leave "Checkout started" behind, and a short range could read upside down.
- fix: a metric day holds `visits`, `views`, `abandoned`: the sessions that went no further. `checkouts = abandoned + bookings`, `views = viewers + checkouts`, `sessions = visits + views`.
- check: invariants over 7, 30, 90, 365 and 540 days on every swept date; `tests/unit/overlay.spec.ts`: one new booking raises all five steps by exactly 1.
- evidence: `funnel 30d 7155 > 2583 > 236 > 43 > 42`, conversion 0.61%.

## P2a.10 — Persian travel copy needs different facts, not only different words, and a parallel team spells one place four ways
- kind: design
- rule: Write `fa` for what an Iranian asks, not as a translation. Keep a glossary of place spellings and test it: lints can't see «زنگبار» against «زنجبار».
- applies_to: other: bilingual English and Persian content
- packages: none
- assumed: English and Persian say the same thing in two languages, and a good writer's Persian needs only a digit and half-space lint.
- happened: the facts differ. The English visa note explains authorisation codes; the Persian one starts "ایرانی‌ها با گذرنامهٔ ایرانی ویزا نمی‌خواهند". Foreign cards fail in Iran, Iranian cards fail abroad: the money notes run opposite ways. An Iranian knows the Zayandeh Rud is dry most years, so a line about the river at dusk had to say so. «مراکش» is both Marrakech and Morocco, so a card reads «مراکش، مراکش» unless the country says «کشور مراکش». And nine writers working in parallel produced «زنگبار»/«زنجبار», «اقصر»/«لوکسور», «ذهبیه»/«دهبیه», «دبی»/«دوبی», «ال‌چالتن»/«ال چالتن», «هیگاشیاما»/«هیگاشی‌یاما». Every lint passed; a writer's closing report and a scan of competing spellings found them.
- fix: `{ en, fa }` are independent texts, never compared. A test bans the losing spellings across all content.
- check: `tests/unit/content.spec.ts`, "one place, one Persian spelling". Whether the Persian reads as Persian is still a person's judgement: Ramin hasn't read it yet.
- evidence: the scan's output before; 0 variants after.

## P2a.11 — A date bug that shows on 20 days of 105: test seeded data on many days, not on today
- kind: tools
- rule: If data is relative to today, run its invariants across two years of days, not one or three. Collisions depend on where season and weekday fall. And make the sweep fast enough to keep.
- applies_to: other: seeded demo data with relative dates
- packages: none
- assumed: three far-apart days in the test (autumn, winter, summer) covered what a date could do. They all passed, and five more by hand.
- happened: a sweep of 105 weekly days found: Sara's two trips overlapping on 20 days, a trip booked on or after its own start on 18, a deposit due after the start on 4. None of the three days showed any. Cause: seasonal tours pile onto the same dates, a clamp at the book's far edge pushed a booking date past a departure, and a stamp at 21:00 UTC is already the next date in Istanbul.
- fix: her trips are placed so they can't overlap; the clamp stops at the day before the start; `instantOn` takes the operator's local hour; `pnpm seed:sweep` keeps it, and a unit test samples a year.
- check: `pnpm seed:sweep`: `105 days checked in 33 s. Every number agrees on all of them.`
- evidence: `18 × 2026-11-09: TRV-G7UM3Q: booked on or after its own start`, `20 × 2026-11-09: Sara's trips TRV-B3XN8P and TRV-K7M4QZ overlap`, `4 × 2026-11-16: TRV-PSTYPQ: deposit due after the start`, then none.

## P2a.12 — "Today" on a static page: hydrate on the server's day, roll to the real one right after, and never let the machine's zone near a date
- kind: not-in-docs
- rule: For dates on static pages: one function for today, as a string, in a fixed zone. useSyncExternalStore with the server's day as the server snapshot. Format with an explicit timeZone. Lint away `new Date()`.
- applies_to: next@>=16 <17, react@>=19 <20
- packages: next@16.4.3, react@19.3.1, Chrome 156
- assumed: `revalidate` alone would do. It keeps a page within a day of the server's clock, but a visitor at 01:00 in Tehran, or one who hits a page last rendered months ago, is still on another day.
- happened: with the rule in place: `/fixtures/seeded` in Tehran, Kiritimati (UTC+14), Los Angeles and UTC, in both languages: server's text equals the client's, 0 console errors. With Chrome's clock set to 2027-06-15 on a page rendered 2026-11-02: no hydration error, `today` turns to 2027-06-15, and every listed departure is later than that.
- why: during hydration React uses `getServerSnapshot`, fed by a prop the server rendered, so HTML and first client render agree; then it re-renders with the real day.
- fix: `demoToday()`, `ClockProvider seedDay`, `useToday()`, `useSeededQuery`, ESLint `no-restricted-syntax` on `new Date()` and `Date.now()`.
- check: `tests/fixtures/data.spec.ts`, "hydration", 10 tests in installed Chrome, failing on any console error.
- evidence: all 10 pass.
- snippet:
  ```tsx
  export function useToday() {
    const seedDay = useContext(SeedDayContext)
    return useSyncExternalStore(subscribeToMinute, demoToday, () => seedDay ?? demoToday())
  }
  ```

## P2a.13 — A fixture page out of the production build: `pageExtensions` by env var, and `next build` rewrites tsconfig for a custom distDir
- kind: tools
- rule: To test client hooks in a real Next build with no public route: name pages `page.fixture.tsx`, add "fixture.tsx" to pageExtensions only under an env var, set distDir, and restore tsconfig afterwards.
- applies_to: next@>=16.4 <17
- packages: next@16.4.3
- assumed: a custom `distDir` leaves the source tree alone.
- happened: the first fixture build printed `include was updated to add '.next-fixtures/types/**/*.ts'` and `'.next-fixtures/dev/types/**/*.ts'`: Next edits `tsconfig.json` in the working tree. Committed, it would point every buyer's type check at a folder they don't have.
- fix: `scripts/run-fixtures.mjs` saves `tsconfig.json` and writes it back in `finally`.
- check: `git diff karvan/tsconfig.json` after a run shows only the one `exclude` entry added by hand; the normal build's manifests contain no `fixtures` route.
- evidence: the build log line above; the route list of `pnpm build` in the final round.

## P2a.14 — Axe fails a Base UI ScrollArea right after load: its viewport is tabindex -1 until it has measured itself
- kind: not-in-docs
- rule: If axe reports scrollable-region-focusable on a Base UI ScrollArea only sometimes, it ran before the viewport measured itself. Wait until no overflowing viewport has tabindex -1.
- applies_to: @base-ui/react@>=1.9 <2, @axe-core/playwright@>=4.14 <5
- packages: @base-ui/react@1.9.0, @axe-core/playwright@4.14.0
- assumed: `waitUntil: "networkidle"` plus `document.fonts.ready` was enough for axe. P1's run passed 22 of 22 on a loaded machine.
- happened: `/design-system` failed one axe test per full run, a different one each time, with `scrollable-region-focusable: .rounded-\[inherit\] Element should have focusable content`. With `-g "axe violation" --repeat-each=4`: 16 of 16 failed. Not caused by the new provider: `ScrollAreaViewport.js:284` has `tabIndex: hiddenState.x && hiddenState.y ? -1 : 0`, and `hiddenState` starts true. A probe on the live page: `tab: "-1"` at load, `tab: "0"` by 500 ms, with `scroll: 173, client: 112` throughout.
- why: the viewport can't know it overflows until it has measured, so for that moment it's a scrollable region that keyboard users can't reach. No real user can tab there that fast; an automated check can.
- fix: in the test's `visit()`: `waitForFunction` until every `[data-slot="scroll-area-viewport"]` either isn't `-1` or doesn't overflow. P8's `qa:a11y` needs the same wait.
- check: `pnpm exec playwright test -g "axe violation" --repeat-each=4`: 16 failed before, 16 passed after; `pnpm test`: 22 of 22.
- evidence: the two runs and the probe's output, 2026-11-02.
- snippet:
  ```ts
  await page.waitForFunction(() =>
    [...document.querySelectorAll('[data-slot="scroll-area-viewport"]')].every(
      (el) => el.getAttribute("tabindex") !== "-1" || el.scrollHeight <= el.clientHeight,
    ),
  )
  ```

## P2a.15 — "No server left" was false: `powershell` isn't on Git Bash's PATH here, and `2>/dev/null` hid the failure
- kind: tools
- rule: If a process check under `2>/dev/null` prints nothing, that may be the check failing. Call PowerShell by full path or print a count. Stopping a background task can also leave its children running.
- applies_to: other: Git Bash on Windows, background shells in a coding agent
- packages: Git Bash, Windows 11
- assumed: `powershell -NoProfile -Command "Get-CimInstance …" 2>/dev/null | head` printing nothing meant nothing was running. I reported that to myself three times.
- happened: without the redirect: `/usr/bin/bash: line 1: powershell: command not found`. The real PowerShell found `next start -p 6602` alive for seven minutes, which `Get-NetTCPConnection` and `netstat` didn't show as listening (P1.5), and the next run stopped with `EADDRINUSE`. Before that, stopping a long background script left its children running: two copies of the whole round ran at once, one's e2e wiped `test-results` under the other (`ENOENT … .playwright-artifacts-0`), and `tsconfig.json` came back with `.next-fixtures/types/**` in it.
- fix: `scripts/run-fixtures.mjs` calls `%SystemRoot%/System32/WindowsPowerShell/v1.0/powershell.exe` by full path, and stops a server by command line and by port. Checks print a count, so 0 is an answer and nothing means broken.
- check: started `next start -p 6602` by hand, then `pnpm test:fixtures --no-build -g "byte for byte"`: passed, where the same step had failed with `EADDRINUSE` twice.
- evidence: the error text above; the leftover process's line: `14468 … next start -p 6602`, started 19:48:53, listed at 19:55:11.

## P2b.1 — A Wikimedia thumbnail only exists at standard widths: 1600px answers 400, and `iiurlwidth=480` hands back 500
- kind: not-in-docs
- rule: If a Commons thumbnail URL at your own width returns 400, ask for a standard step (330, 500, 960, 1920, 3840) and resize yourself; derive it from the `thumburl` the API gave.
- applies_to: other: Wikimedia Commons API (`iiurlwidth`), thumb.wikimedia.org
- packages: none (node 22 fetch)
- assumed: `/<width>px-<name>` works for any width, so a 1600px picture could be fetched directly.
- happened: for one file, `500px-` gave 200 (66,549 bytes), `960px-` 200 (215,037), `1920px-` 200 (749,549), and `1600px-` gave `400` with a 2,008-byte body. Asking the API for `iiurlwidth=480` returned a `500px-` URL, and `iiurlwidth=330` a `330px-` one.
- why: thumbnails are rendered and cached at a fixed set of sizes; the API rounds your width to one of them, and the CDN refuses the rest.
- fix: `wikimediaAtWidth()` replaces the `NNNpx-` part of the API's own URL with 1920 (3840 for 2400px heroes), and takes the original file when it is narrower than the step; the build resizes to 1600 with sharp.
- check: all 281 chosen pictures downloaded at 1920 or 3840 with no 400.
- evidence: `curl` for widths 500/960/1920/1600 on the same file: 66,549 / 215,037 / 749,549 / 2,008 bytes, the last a 400.
- snippet:
  ```ts
  thumb.replace(/\/\d+px-/, `/${1920}px-`).replace(/\?.*$/, "")
  ```

## P2b.2 — Commons search: `|` is the OR for statements, `filew:>1599` needs `>` not `>=`, and the two filters can't be combined
- kind: not-in-docs
- rule: If a Commons file search returns nothing, check the operator: use `haswbstatement:P6731=Q63348049|Q63348069` for quality or featured pictures, `filew:>1599` for width, and send them as two searches.
- applies_to: other: Wikimedia Commons `action=query&generator=search` (CirrusSearch)
- packages: none
- assumed: parentheses and `OR` group the two assessment statements, and `filew:>=` and `haswbstatement` can sit in one query.
- happened: `Positano (haswbstatement:P6731=Q63348049 OR haswbstatement:P6731=Q63348069)` returned 0 pages. `Fushimi Inari haswbstatement:P6731=Q63348049 filew:>2400` returned 0, and `filew:>=2400` returned 0 while `filew:>2400` returned 10. `haswbstatement:P6731=Q63348049|Q63348069` returned the quality and the featured pictures together. The `Assessments` field in `extmetadata` then says `quality|featured|potd|poty`.
- why: not known; the statement filter seems to take the whole remaining query as one clause.
- fix: two calls per query, one with the statement filter and one with `filew`, merged and ranked locally, with `iiextmetadatafilter=ImageDescription|Artist|LicenseShortName|LicenseUrl|Credit|Categories|Assessments` to keep each answer small.
- check: `Fushimi Inari Taisha torii` gave 3 assessed and 10 plain results, all CC BY-SA or CC0.
- evidence: the five probe queries above, run in this order, with the counts shown.
- snippet:
  ```
  Fushimi Inari Taisha torii haswbstatement:P6731=Q63348049|Q63348069
  Fushimi Inari Taisha torii filew:>2400
  ```

## P2b.3 — A "quality image" or "featured" badge says the photograph is well made, not that it shows your place
- kind: design
- rule: If you rank travel photos by Commons' quality and featured marks, still look at every one: for a slot named "street" or "aerial" the badge floated a crocodile, a cheetah, a heron and a Las Vegas street to the top.
- applies_to: other: choosing photographs by search, any provider with a quality flag
- packages: none
- assumed: sorting by the assessment marks first would put the best picture of the place first.
- happened: on the contact sheets, `dest-paris-street` had a mugger crocodile marked FQ, `dest-patagonia-street` had a cheetah and a buffalo marked FQ, `dest-kyoto-cover` a grey heron marked FQ, and `dest-paris-cover` a Las Vegas street at night marked FQ. They matched because the description names the city.
- why: the search matches the words anywhere in a file page; the assessment only ranks among matches.
- fix: a fallback query ("<place> street") only counts when the title, description or categories name the place; results are taken in turn from each query, so the first six on a sheet are different subjects; no more than three from one photographer. That cleaned up the fallbacks but not the specific queries: the Las Vegas "Paris" casino still came back first for "Eiffel Tower Paris sunset". Only looking at every sheet caught it.
- check: after the change the Paris cover row still had the Las Vegas Strip at 1 and a 1889 poster at 2; picks 6 (Eiffel Tower framed by trees) and 4 were the right ones. 18 of the 284 slots needed a re-search with other words because nothing on the first sheet was usable.
- evidence: sheets `pick-002-dest-paris-cover.jpg`, `dest-patagonia-cover.jpg`; the Kyoto candidate list printed four Kinkaku-ji water reflections by one photographer in the first twelve before the per-author cap.

## P2b.4 — On Commons a short, plain query finds ten photographs where a specific one finds one
- kind: tools
- rule: If a Commons search for an activity or a dish returns 0 to 2 files, drop the adjectives: two words and the place beat a whole description.
- applies_to: other: Wikimedia Commons search for activities, food and portraits of things
- packages: none
- assumed: "Balinese spa treatment flowers" would find a spa photo more exactly than "spa".
- happened: `Bali spa treatment flowers`: 1 result. `Bali Ubud spa`: 25. `Zanzibar diving coral reef`: 1, `snorkeling Zanzibar`: 10. `Persian cooking woman kitchen`: 0, `Cuisine of Iran`: 7. `yoga pose silhouette sunset`: 0, `yoga beach sunrise`: 2, `yoga`: 11 (of which one was a yoga photo and one was a TED talk).
- why: the file title and a one-line description are all there is to match; Commons has few photographs of activities at all, most are of places.
- fix: the slot queries were rewritten to the short form after the first sheets, and the weak categories are listed in docs/PROGRESS.md.
- check: the re-searched slots went from 0–4 candidates to 7–25.
- evidence: the `[n/8] slot: k candidates` lines of `pnpm images:fetch search --refresh` before and after.

## P2b.5 — tsx runs a package without `"type": "module"` as CommonJS: top-level `await` and `import.meta.dirname` fail
- kind: tools
- rule: If `tsx script.ts` stops with "Top-level await is currently not supported with the cjs output format", wrap the entry in an async function, and take the project folder from `process.cwd()`, not `import.meta.dirname`.
- applies_to: tsx@4, node 22, a package.json with no "type"
- packages: tsx@4.23.15, node 22.23.1
- assumed: Node 22 and TypeScript 6 meant ESM, so `await main()` at the top level worked.
- happened: `Transform failed with 3 errors: fetch.ts:156:26: ERROR: Top-level await is currently not supported with the "cjs" output format`.
- why: tsx follows the package's `type`; without it, it compiles to CommonJS.
- fix: `void main().catch(...)`, and `export const ROOT = process.cwd()` (scripts run through pnpm from the project folder).
- check: `pnpm images:fetch search` runs; `tsc --noEmit` and eslint are clean on the scripts.
- evidence: the error text above.

## P2b.6 — DiceBear 10: `new Avatar(definition)` is deprecated, wrap the definition in `Style`; the licence travels in the JSON
- kind: newer
- rule: If DiceBear 10 logs "Passing a style definition to `new Avatar()` is deprecated", build `new Avatar(new Style(definition), { seed })`; read the credit from `definition.meta`.
- applies_to: @dicebear/core@10, @dicebear/styles@10
- packages: @dicebear/core@10.7.0, @dicebear/styles@10.6.0
- assumed: the README example `new Avatar(definition, { seed })` is the current API.
- happened: `[DiceBear] Passing a style definition to new Avatar() is deprecated and will be removed in v11. Wrap it in a Style first: new Avatar(new Style(definition), options).` The same JSON has `meta.license.name` ("CC0 1.0" for lorelei), `meta.creator` and `meta.source`, so `docs/CREDITS.md` reads them instead of repeating them by hand.
- fix: `const style = new Style(lorelei)` once in the route, `new Avatar(style, { seed, size: 128, backgroundColor }).toString()`; the style is 118 KB of paths and only the server imports it.
- check: `GET /api/avatar/cus-014.svg` is 200 with `image/svg+xml`, the same body twice, a different body for `cus-015`, and 400 for `<script>`.
- evidence: the console line above.
- snippet:
  ```ts
  import { Avatar, Style } from "@dicebear/core"
  import lorelei from "@dicebear/styles/lorelei.json"
  const style = new Style(lorelei)
  new Avatar(style, { seed }).toString()
  ```

## P2b.7 — WebP quality barely moves the size of a travel photograph, and it was not the quality that decided the budget
- kind: design
- rule: If you tune WebP quality to fit a budget, measure the curve first: for 1600px travel photos 60 to 82 spans only 222 to 334 KB, so the width and how many pictures you keep matter more.
- applies_to: sharp@0.35 (libwebp), photographs 1600px wide
- packages: sharp@0.35.5
- assumed: quality 76 to 60 would cut the folder by a third.
- happened: on 8 of the chosen pictures at 1600px wide, average size at effort 4: q60 222 KB, q64 232, q68 241, q72 253, q76 270, q82 334. Effort 6 saved 4 to 5% on every one and took 1.6 times as long (680 vs 440 ms). A 480px crop at 100% of two pictures (Bali flowers, Amalfi houses) at q50, q60 and q76 looked the same side by side.
- why: the high-frequency detail, not the flat areas, is what the quantiser keeps; travel photos are full of it.
- fix: build at 62 and step down by 4 until the folder fits the budget; do not trade quality for the last 10%.
- check: see docs/PROGRESS.md P2b for the folder size per quality.
- evidence: the table above, from `.cache/q.ts`; the crops are `.cache/q-dest-bali-cover.jpg` and `.cache/q-dest-amalfi-coast-cover.jpg`.

## P2b.8 — A constant exported from a "use client" file reaches a server component as a reference: `Object.values()` of it is `[]`, with no error
- kind: my-mistake
- rule: If a server page needs ids or a list that a client section also uses, put them in a plain `.ts` module both import. An `export const` from a `"use client"` file is a client reference on the server (L-WJHH said so; I read it and did it anyway).
- applies_to: next@16 app router, any `"use client"` module that exports data
- packages: next@16.4.3
- assumed: a `const` exported beside a client component is importable from the server like any other module.
- happened: the Photography section's three picture ids were exported from the client file; the server page did `Object.values(DS_PHOTOS)` to fetch their alt texts. It got `[]`: every `<img alt="">` on the page, no error, no warning, a clean `next build`. Found by the e2e test "alt text says what the picture shows" (`Received: 0`), not by the build.
- why: the server sees a `"use client"` module only as references to its exports.
- fix: `components/design-system/photography-ids.ts`, plain data, imported by both.
- check: the test above passes in en and fa after the move.
- evidence: before, `curl /design-system | grep -o '<img[^>]*>'` showed `alt=""` on the first image, which should have said what the Isfahan mosque shows.

## P2b.9 — sharp's `stats().dominant` is a coarse histogram bin: it called a blue-tiled mosque #080808, and 38 of 284 pictures the same
- kind: not-in-docs
- rule: If you need a picture's "dominant colour" for a loading background, use the mean (`resize(1, 1)`), not `stats().dominant`: that one returns the centre of a 32-wide bin, so dark and light pictures collapse to #080808 and #f8f8f8.
- applies_to: sharp@0.35
- packages: sharp@0.35.5
- assumed: `stats().dominant` is the most common colour, usable as the box colour while the photo loads.
- happened: across the 284 pictures it produced 150 distinct values, led by `080808` (38 pictures), `f8f8f8` (20), `180808` (11), `e8e8e8` (11). The Isfahan cover, a field of blue and turquoise tile, got `080808`. A black box then a coloured picture is the jump the placeholder exists to prevent.
- why: the dominant colour comes from a 3-bits-a-channel histogram and is the bin's centre; a picture with lots of mid-tone detail spreads across bins and the darkest or lightest bin can win.
- fix: `describe()` in `scripts/images/build.ts` resizes to 1 × 1 with the cubic kernel and writes that, so every picture has its own: 284 distinct of 284; the Isfahan cover is now `#505c66`.
- check: `node -e` over `image-lite.json`: distinct dominant values 150 before, 284 after.
- evidence: the counts above; `pnpm images:build --meta-only` regenerates the JSON from the files on disk in under a minute.
- snippet:
  ```ts
  const mean = await sharp(data).resize(1, 1, { fit: "fill", kernel: "cubic" }).removeAlpha().raw().toBuffer()
  const dominant = [...mean].map((n) => n.toString(16).padStart(2, "0")).join("")
  ```

## P2b.10 — White text over Karvan's bottom scrim passes on every photograph only when it sits in the lowest 15% of the box
- kind: design
- rule: If a heading goes over a photograph with `.scrim-bottom`, keep it centred within about 15% of the bottom edge: at 20% up, 35 of 284 photographs fall under 4.5:1, at 30% up 168, at 40% up 244. Higher than that, strengthen the scrim or use a plain card.
- applies_to: other: text over photographs with the eased bottom scrim, light and dark presets (night-foreground on night)
- packages: sharp@0.35.5 (measurement only)
- assumed: a scrim that darkens the bottom 60% of the box makes text anywhere in the lower half readable.
- happened: composited each of the 284 stored photographs with the real mask (`.scrim-bottom`, 0.72 night under the 16-stop mask) and measured night-foreground against the brightest 5% of pixels in a heading-high band. Worst contrast per band: centred 10% up 5.41:1 (0 of 284 under 4.5); 20% up 3.27:1 (35 under 4.5, 0 under 3, so fine for 24 px text); 30% up 1.89:1 (168 under 4.5, 62 under 3); 40% up 1.27:1 (244 under 4.5, 173 under 3). The worst at 20% were `dest-cape-town-nature` (sand), `style-beach`, `dest-new-york-food` (white plates), `journal-applying-for-a-schengen-visa`.
- why: the mask is 0.9 only at 22% of the box and 0.5 at 47% of the 60% it covers, so by the middle of the box the picture shows through and snow, sand and white plates reach the text.
- fix: nothing in the component: the rule goes to the pages. P4a's hero, card and destination tiles put the title in the bottom 15% (or in the type-h3 size, which needs only 3:1), and a photograph with a bright lower half gets `scrim="full"` or its title in a card. `pnpm images:scrim` reruns the measurement.
- check: `pnpm images:scrim` prints the four lines above.
- evidence: output of the script, run on the 284 files at quality 58.

## P2b.11 — A photo credit in the bottom corner collides with the title that sits in the same corner: put it top-end, on a night pill
- kind: design
- rule: If a hero or card carries both a title over the scrim and a credit line, don't give the credit the bottom corner: the title's last word ends where the credit starts at every width. Top end, `bg-night/60`, `text-night-foreground`, `dir="ltr"`.
- applies_to: other: any photograph with an overlaid caption and an overlaid heading, both directions
- packages: none
- assumed: the lower corner is where a credit belongs, small and out of the way, over the scrim's darkest part.
- happened: the first Photography section, at 1440 (light, dark, en, fa) and 390: "Where the day starts above the valleys" ended exactly where "Endersenkaya · CC BY-SA 4.0" began, one line apart, on all five captures; in Persian the heading is right-aligned and the credit, at the end edge, sat on the left under the first words' line. At 390 the credit overlapped the second line of the Persian heading.
- why: the scrim exists to make the bottom corner the readable place, so both want it.
- fix: `<span dir="ltr" class="absolute end-3 top-3 rounded-full bg-night/60 px-2.5 py-0.5 text-night-foreground">`: the top is bright sky on most heroes, so the pill carries its own darkness (a text shadow did not: first attempt). The credit is a Latin name in both languages, hence `dir="ltr"`.
- check: `.cache/qa/p2b-run3/1440-light-en-2.png` and `390-light-en-*.png`: the title is clear of the credit, in light and dark, en and fa.
- evidence: before, `.cache/qa/p2b-run2/sheet-1440-light-en.jpg`; after, `p2b-run3`.

## P3.1 — Light text on a photograph needs a 62% tint at the top of the page, and the worst real photograph is as bad as pure white
- kind: design
- rule: If a header's light text sits over a page's top photograph, measure the brightest 5% behind the text on every photo in every theme: here 62% night is the lowest tint with none under 4.5:1. A blur doesn't help the number.
- applies_to: other: light text over photographs at the top of a page, with a tinted or blurred layer under it
- packages: sharp@0.35.5 (measurement only)
- assumed: "transparent liquid glass with white text" (the brief) meant a blur and a light tint, about 40%, and that a blur would pull bright spots down enough.
- happened: `pnpm images:header`: 284 photos, each cropped as a hero at 1440 x 800 and 390 x 720, the header's row put through the real blur and saturate, in all 12 themes (6,816 cases). Under 4.5:1: at 40%, 3,800 (lowest 2.31:1); 50%, 2,359 (3.10); 55%, 1,241 (3.62); 58%, 559 (3.99); 60%, 229 (4.27); 62%, 0 (4.57); 65%, 0 (5.06).
- why: a 14 px blur averages over a window that is still all sky when the sky fills the row. The lowest case (`activity-balloon-cappadocia`, Fjord light) gives the same 4.57 that `check:contrast` computes for 62% over pure white: a white sky is the worst case. Darkening with `brightness()` is the same arithmetic as a tint, so it buys nothing either.
- fix: `--header-scrim: 62%` in shell.css, with the `night/62 over white` pair added to `pnpm check:contrast`, so a new preset can't break it. On a dark photograph it reads as the top of the picture getting darker, which looks right.
- check: `pnpm images:header` prints the table. `pnpm check:contrast`: 1020 pairs, 0 below their minimum. `node scripts/qa/shell.mjs photos` on the real page, text hidden, 10 photographs (the 5 heroes and the brightest) x 12 themes: 120 pairs, 0 under 4.5:1, lowest 4.56:1 (`activity-balloon-cappadocia`, Fjord light). Its control, pure white behind the bar: 4.52:1, as the arithmetic says.
- evidence: the table above, 2026-11-02. The first on-page run said 9.29:1, which was too good: see P3.16.

## P3.2 — A blurred, tinted layer over a photo shows its bottom edge as a step of 171 of 255; one eased mask over both brings it to 4
- kind: design
- rule: If a blurred or tinted header sits over a photograph, put the tint and the backdrop-filter on one element and fade that element with an eased mask: a two-stop gradient on the tint alone still leaves the blur's hard edge.
- applies_to: other: backdrop-filter over photographs, Chrome
- packages: none (Playwright screenshots, row averages)
- assumed: over a busy photo nobody sees where a 72 px bar ends.
- happened: average brightness of each pixel row under the header, largest step between two neighbouring rows, in the real glass. As a 72 px box: 128.08 of 255 (`dest-iceland-nature`), 130.78 (`dest-new-york-landmark`), 106.79 (`hero-1`), all at y=111, the box's edge. With the layer 2.4 headers tall, opaque for the first 30%, then a 12-stop eased mask to zero: 2.62, 3.06, 2.76.
- why: `backdrop-filter` obeys `mask-image`, so the blur fades with the tint. There is nothing left to have an edge.
- fix: `.site-header__scrim`: `background-color` and `backdrop-filter` on one element, one `mask-image`. The text band sits inside the opaque 30%, so the contrast measured in P3.1 holds.
- check: `node scripts/qa/shell-measure.mjs edge`, and the 1440 contact sheets opened.
- evidence: the figures above; with the mask the largest step falls between y=128 and y=197, in the fade or the photograph's own detail, and no row shows an edge on the sheets.

## P3.3 — A fixed layer that grows counts as layout shift: the cookie card arriving cost 0.087 CLS through a `position: fixed` dock
- kind: design
- rule: If a floating dock's corner buttons move when a card appears above the bottom edge, move them with a transform from a measured variable, and add new things above old ones: a layout move inside a fixed layer still counts as CLS.
- applies_to: other: floating bottom UI, Chrome's layout-shift metric
- packages: next@16.4.3
- assumed: `position: fixed` is out of flow, so nothing in it can shift the page. One grid for everything floating seemed the neat way to stop collisions.
- happened: CLS 0.08727 at 390 on a page with nothing else moving. `PerformanceObserver` named the source: `DIV.dock`, from `[0,728,390,116]` to `[0,530,390,314]` at 1,671 ms, when the consent card mounted and the grid grew upward with the corner buttons in its top row.
- why: layout-shift compares the visual position of laid-out boxes in the viewport, fixed or not. A transform isn't a layout shift.
- fix: the dock is a zero-height fixed box. A bottom column holds consent, tray and tabs, the new thing above the old, so tabs and tray don't move. The corner buttons are a separate layer on `transform: translateY(calc(var(--dock-lift) * -1))`, set from a `ResizeObserver`. They now glide up instead of jumping, which also looks better.
- check: the test "CLS 0 at 390" on `/`, `/fa` and the long page in both languages: under 0.0005 with the consent card arriving, was 0.087.
- evidence: the observer's output above; `tests/fixtures/shell.spec.ts`.

## P3.4 — One visible `Link` made 4 RSC requests: Next 16.4's segment prefetch fetches a route in pieces, so the logo alone was 4 per view
- kind: newer
- rule: If a page with few links shows several `_rsc` requests on load, count per link, not per route: each visible Link on Next 16.4 can make one request per segment. Prefetch on intent (UpFork L-ZD37).
- applies_to: next@>=16.4 <17
- packages: next@16.4.3
- assumed: L-ZD37's "27 requests" meant about 27 links, one each, so a page whose only prefetching link is the logo would make one.
- happened: on the shell's blank fixture the test counted 4, all for the same URL with four different `_rsc` values and `next-router-prefetch: 1`: `/?_rsc=xQ7SJOVXv_IQ9fBE`, `NWvuL70xOJVu7EKB`, `ymYxIVOglQvjWfVa`, `Kb86uEq96jz19wt2`. Every other link in the header and footer already had `prefetch={false}` or `IntentLink`.
- why: not read in Next's source. Four requests for one route is what was measured.
- fix: `IntentLink` for the logo too.
- check: test "the shell's cost, RSC requests per view": on load 4 → 0; with the footer in view 0; with a mega menu open, 40-odd links on screen, 0.
- evidence: the request log above and `SHELL_WEIGHT` in the fixture run.
- snippet:
  ```tsx
  // before: <Link href="/">. One Link, four requests.
  <IntentLink href="/" aria-label={t("home")}>
  ```

## P3.5 — A plain `@import`ed CSS file beats every Tailwind 4 utility: the hamburger stayed on at 1440 despite `xl:hidden`
- kind: my-mistake
- rule: If `xl:hidden` does nothing on an element with your own class, your class is unlayered and wins over every layer: wrap your stylesheet in `@layer components`.
- applies_to: tailwindcss@>=4 <5
- packages: tailwindcss@4.3.3
- assumed: a utility class on the element beats a component class, because that's how Tailwind 3 reads.
- happened: the first screenshot at 1440 showed the mobile menu button beside the desktop nav. `.header-control { display: inline-flex }` in `shell.css`, imported with a plain `@import`, overrode `xl:hidden`. `max-md:hidden` on the wishlist button failed the same way, with no warning.
- why: unlayered CSS outranks all cascade layers, and Tailwind 4 puts utilities in `@layer utilities`.
- fix: `@layer components { … }` around the whole file.
- check: the same screenshot: no menu button at 1440, and the test on the 390 and 1440 sheets.
- evidence: `.cache/qa/s1.png` before; `overlays-1440-en-light.jpg` after.

## P3.6 — On a touch screen a Button's 44 px hit area is `::after`, so a dot drawn with `::after` on a calendar day became a tall white bar
- kind: design
- rule: If a decoration on a shadcn Button looks right with a mouse and turns into a bar on a phone, it's using `::after`, which the Button keeps for its touch target (`pointer-coarse:after:h-11`): use `::before`.
- applies_to: other: shadcn Button restyled with a coarse-pointer hit area, react-day-picker day buttons
- packages: react-day-picker@10.0.2
- assumed: `::after` was free on a day button, since nothing showed on desktop.
- happened: the 390 sheet of the date picker showed a thick vertical bar beside most days. Only with `hasTouch`, so the 1440 sheet was clean. The rule `.day-dot > button::after` gave background and opacity to the 44 px pseudo-element Button draws under `pointer-coarse`.
- why: P1's Button adds `pointer-coarse:after:absolute … after:h-11`. My rule coloured that box.
- fix: the dot moved to `::before`.
- check: the 390 sheets, en and fa, before and after.
- evidence: `overlays-390-en-light.jpg` first run; a test can't see this one, only the eye can.

## P3.7 — A click right after hover opened a menu closed it, and the same when hover switched from another menu
- kind: design
- rule: If a menu opens on hover and toggles on click, a click within about 500 ms of hover opening it means yes, not close. Count switching from another open menu as opening.
- applies_to: other: hover-intent menus with a click toggle
- packages: none
- assumed: the 120 ms delay made the two inputs separate enough, and I only guarded the path where hover opens a closed menu.
- happened: test "real content": `destinations` open, then a click on `tours`. Moving the pointer over it switched the menu straight away (no delay once one is open), then the click arrived, saw that menu already open, and closed it. Received: an empty viewport instead of "All 48 tours". A person moving to a button and clicking it does exactly that.
- why: the pointer always arrives before the click, so with hover-to-open the click nearly always finds the menu open.
- fix: `hoverOpenedAt` is set on both paths, and a click within `CLICK_GRACE` (500 ms) leaves the menu open.
- check: tests "closes on an outside click and on Escape, and keeps its hover grace" and "real content", both pass.
- evidence: the failing test's output before the fix.

## P3.8 — Lenis has no reversal at the end of a glide, so a hiding header's thresholds aren't there to filter noise, and I had written that they were
- kind: design
- rule: If you add a threshold "against jitter" to a hide-on-scroll header under Lenis, measure first: on a wheel its glide runs one way only, so the numbers are about feel (a nudge shouldn't hide the nav). Wait for a glide to end in tests: a wheel-up during one doesn't move the page up.
- applies_to: lenis@1.3
- packages: lenis@1.3.27
- assumed: the common advice that momentum ends in tiny bounces, so hiding needs hysteresis. I wrote it into a comment as if measured.
- happened: `scrollY` every frame through 12 rounds of four wheel ticks down and one up, 1,285 frames. 23 runs in one direction, the shortest 117 px, all forced by my own wheel-up. No reversal of its own. And a test failed for a second reason: `mouse.wheel(0, -120)` during a glide only shortens the target, so the page never moved up and the header stayed hidden, correctly.
- why: Lenis lerps toward a target, which approaches it from one side. A trackpad's own jitter wasn't tested: this machine has no way to send one.
- fix: the comment now says what's true. `HIDE_TRAVEL` 28 and `REVEAL_TRAVEL` 10 stay, chosen by feel: revealing takes less, since someone scrolling up is already looking for it. Test helper `glide()` waits out the glide. Also: a keyboard user's focus inside the header pins it, and a mouse click doesn't (`:focus-visible`, UpFork L-30Y2).
- check: `node scripts/qa/shell-measure.mjs reversals`.
- evidence: the run above, 2026-11-02.

## P3.9 — A 20 px backdrop blur on the scrolling bar doubled the draw cost and lost no frames here, and rAF can't show either
- kind: tools
- rule: If you measure the cost of a backdrop-filter, don't count requestAnimationFrame: it holds 60 while the compositor works. Read `Display::DrawAndSwap` from a trace.
- applies_to: other: Chrome headless, backdrop-filter while scrolling
- packages: @playwright/test@1.64.1
- assumed: UpFork L-4GAK would hold, so the brief's blurred bar would need to be turned solid once scrolled.
- happened: wheel-scrolling a page of photographs for 5.3 s. rAF: 60 fps with the blur and without, p95 17.0 ms both, which proves nothing. Trace, with the blur really on (P3.16): `Display::DrawAndSwap` 316 and 317 frames in two runs, mean 0.72 ms, p95 1.13 and 1.10 ms; without, 319 frames, 0.32 ms, 0.47 ms. So the blur costs more than twice the draw time and at most 3 frames in 319, here. L-4GAK's 46 to 56 fps didn't reproduce on this machine.
- why: rAF runs on the main thread, and a blur's cost is on the compositor. Headless Chrome on this laptop isn't a mid-range phone.
- fix: the blur stays, as the brief asks. Not tested on a real phone: P8 should, and `.site-header__bar` is the one line to change if it drops frames.
- check: `browser.startTracing(page, { categories: ["viz", "cc", "benchmark", "gpu"] })`, count `Display::DrawAndSwap`.
- evidence: the figures above.

## P3.10 — cmdk's `Separator` is `role="separator"`, which a `listbox` may not contain: axe aria-required-children, serious
- kind: not-in-docs
- rule: If axe reports aria-required-children on a cmdk list, look for `Command.Separator`: remove it and put a border on the next group.
- applies_to: cmdk@>=1.1 <2, @axe-core/playwright@>=4.14
- packages: cmdk@1.1.1, @axe-core/playwright@4.14.0
- assumed: a separator from the library's own API is valid inside the library's own list.
- happened: `palette: aria-required-children #radix-_r_4_`, in both languages. The list has `role="listbox"`; allowed children are `option` and `group`.
- why: cmdk renders `Separator` with `role="separator"` as a direct child of the listbox.
- fix: removed it, `border-t` on the Actions group.
- check: axe, palette step, en 1440 light and fa 390 dark: no serious or critical.
- evidence: the failing run's output.

## P3.11 — Keys typed while an on-intent palette loads go nowhere: "kyoto" became "oto" and the first result was Marrakech
- kind: design
- rule: If a palette loads on intent, buffer the printable keys from the shortcut until it opens, and put them in its input. On a slow line that's a whole word.
- applies_to: other: dynamically imported command palettes
- packages: cmdk@1.1.1
- assumed: Ctrl+K then typing is safe, because a palette that's in the bundle opens within a frame.
- happened: test "finds in both languages": `Control+k`, then `kyoto`, and the first row read "MarrakechMoroccofrom $890". The first letters fell on the page while the chunk and its strings loaded. On this network (about 8 KB/s to the server at times) the palette's 59 KB takes seconds.
- why: moving the palette out of the first load moved the wait to the moment someone starts typing.
- fix: `PanelsHost` keeps the keys in `paletteSeed` while a request is on its way, and the palette appends them.
- check: test "what's typed while the palette is still loading lands in its input": the strings file held back, `kyoto` typed, released, input has `kyoto`.
- evidence: the failing assertion above.

## P3.12 — Answering a Jalali month with `monthName` turned فروردین into مارس, and "one tour that leave" showed a wish phrase needs the count
- kind: design
- rule: If a Persian visitor names a Jalali month, echo the word they used: it spans two Gregorian months, so a lookup answers with a month they didn't say. Pass the count into every clause of a sentence built from parts.
- applies_to: other: generated sentences in Persian and English
- packages: none
- assumed: the month number was enough to say it back, and only the main clause needed a plural.
- happened: asked «۱۰ روز ژاپن در فروردین زیر ۳ هزار دلار», the reply said «در مارس». Read in the 390 sheet, not found by any test. The same sheet in English: "I found one tour that leave in April and start under $3,000."
- why: فروردین is March 21 to April 20, so it maps to `[3, 4]`, and `monthName(3)` gives مارس. ICU plural lived only in the head of the sentence.
- fix: `interpret` keeps `monthWord`, the Persian word as written. `inMonth` and `underBudget` take `raw` and pluralize in both languages: «۱ تور پیدا کردم که در فروردین حرکت دارد و قیمتش زیر … است».
- check: the 390 sheets; `tests/unit/shell.spec.ts` for the mapping.
- evidence: `overlays-390-fa-dark.jpg`, first run.

## P3.13 — Nine-digit tomans don't fit a mega menu column: "۱۷۲,۵۰۰,۰۰۰ تومان تا ۳۴۵,۰…" was cut in the middle of a number
- kind: design
- rule: If a price range sits in a narrow column, check it in tomans: use the compact form («۳۴۵ میلیون تومان»), which is also how anyone says it. A column that's fine in dollars has twice the characters to hold.
- applies_to: other: multi-currency price labels, IRT
- packages: none
- assumed: `truncate` on a menu row was a safe fallback for a long label.
- happened: the 1366 fa-dark sheet: the budget column read «۱۷۲,۵۰۰,۰۰۰ تومان تا ۳۴۵,۰…», which cuts a number, so it reads as a different price.
- why: USD 1,500 is 6 characters and IRT 172,500,000 is 11, plus the word.
- fix: `compact` when the currency is IRT, in the budget rows only. Elsewhere there is room and the full figure is honest.
- check: the 1366 fa-dark sheet after the fix.
- evidence: `overlays-1366-fa-dark.jpg`, first run.

## P3.14 — `[data-preset]` on a swatch in dark mode turned it into a white chip: the preset's plain selector is its light block
- kind: design
- rule: If a theme swatch sits inside a dark page and comes out light, its `data-preset` matched the light block: add the `.dark` class on the same element while the page is dark.
- applies_to: other: scoped theme previews with `[data-preset]` and `.dark[data-preset]` token blocks
- packages: none
- assumed: `data-preset` changes the palette and leaves the mode alone.
- happened: in the Demo Navigator and the customizer, fa-dark sheet: six white chips on a dark sheet, dark text on them, each otherwise fine.
- why: the tokens are `[data-preset="x"]` for light and `.dark[data-preset="x"]` for dark. On an element with only the attribute, the light block applies, and it re-declares every token there. P1.5 had noted the reverse case.
- fix: `cn(resolved === "dark" && "dark", …)` on each swatch.
- check: the fa-dark sheets after the fix.
- evidence: `overlays-1366-fa-dark.jpg`, first run.

## P3.15 — A check that compared ICU arguments by regex read every plural branch as an argument
- kind: tools
- rule: If a message check reports "arguments differ" on `{count, plural, =0 {Ends today} other {…}}`, its regex is taking the branch's first word for an argument. Walk the braces instead.
- applies_to: other: ICU message linting
- packages: next-intl@4.14.9
- assumed: P1's `/\{(\w+)/` was enough, since every message so far had simple arguments.
- happened: `shell.announcement.endsIn: arguments differ (Ends,Ends,Ends,count,days,days vs count,days)`. A tighter regex then took `{leave}`, a one-word branch, for an argument.
- why: a one-word branch and an argument look the same to a regex. Only the position inside `plural` tells them apart.
- fix: `collectArgs` in `scripts/check-messages.mjs` parses plural and select branches and compares sets, since a language may use an argument in fewer branches.
- check: `pnpm check:messages`: 1,237 keys, same arguments, with the plural messages in.
- evidence: the output above.

## P3.16 — Windows' "Transparency effects" off reaches Chrome as prefers-reduced-transparency: reduce: every glass screenshot since P1 showed the fallback
- kind: design
- rule: If glass looks suspiciously solid in your screenshots, check `matchMedia("(prefers-reduced-transparency: reduce)")`: on Windows it follows a personal setting. Emulate `no-preference` for shots, and test both.
- applies_to: other: Chrome on Windows, backdrop-filter with a prefers-reduced-transparency fallback, Playwright screenshots
- packages: @playwright/test@1.64.1
- assumed: installed Chrome with default settings shows what most visitors see, so a screenshot of `.glass` was a picture of glass. I'd looked at the fallback for hours and thought the console was simply very white.
- happened: on-page contrast over the header came out 9.29:1 where the arithmetic said 4.57:1, far too good. A positive control, pure white behind the bar, gave pixels `54,66,76`, not the expected `104,111,117`. `getComputedStyle` read `background-color: oklab(… / 0.82)`: my own fallback rule. In installed Chrome, headless and headed, `matchMedia("(prefers-reduced-transparency: reduce)").matches` is `true`. `HKCU\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize\EnableTransparency` is `0` on this laptop.
- why: Chrome maps the Windows setting to the media feature. Playwright has an option for reducedMotion and for contrast, and none for this.
- fix: `Emulation.setEmulatedMedia` with `prefers-reduced-transparency: no-preference` in the QA scripts and the shell tests, plus one test that switches to `reduce` and checks the fallback (no blur, a solid bar, an 82% scrim). Measurements that had run on the fallback were run again: P3.1's on-page numbers, P3.2 and P3.9.
- check: with the emulation, the same control gives `103,112,119` and 4.52:1, and the sheets show real glass. `node scripts/qa/shell.mjs photos`.
- evidence: the values above, 2026-11-02. **Consequence for review:** Ramin's own Chrome on this laptop shows the fallback until that Windows setting is on (Settings, Personalization, Colors, Transparency effects).
- snippet:
  ```js
  const cdp = await context.newCDPSession(page)
  await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }] })
  ```

## P3.17 — A route progress line listening on `document` never ran: next/link has already called `preventDefault` by the time the click bubbles there
- kind: not-in-docs
- rule: If a global click listener ignores `defaultPrevented` clicks to skip handled links, it skips every next/link too. Listen in the capture phase and drop that check.
- applies_to: next@>=16 <17, react@>=19 <20
- packages: next@16.4.3, react@19.3.1
- assumed: `event.defaultPrevented` is how you tell a link someone else handled from a plain navigation.
- happened: the test waited for `data-state="running"` after a click on the logo, and the attribute stayed empty for 30 s. The line had never run on any link. No console error, and on a fast page nothing looks wrong: a progress line that doesn't appear just looks like a quick page.
- why: React's listener sits on the root container, so next/link's `onClick` runs and calls `preventDefault` before the event reaches `document`.
- fix: `document.addEventListener("click", onClick, true)`, without the check.
- check: test "skip link, back to top, offline banner, route progress": with `_rsc` requests held 700 ms, `running` after the click, `done` after the URL changes.
- evidence: the failing assertion above, `tests/fixtures/shell.spec.ts`.

## P3.18 — react-day-picker's English day label says "2nd" over a button that shows "2": axe label-content-name-mismatch, serious
- kind: not-in-docs
- rule: If axe reports label-content-name-mismatch on calendar days in English, give `labels.labelDayButton` a date format with the plain number. Persian passes: its label has no ordinal.
- applies_to: react-day-picker@>=10 <11, @axe-core/playwright@>=4.14
- packages: react-day-picker@10.0.2, @axe-core/playwright@4.14.0
- assumed: the library's default labels had been checked against this rule.
- happened: `when: label-content-name-mismatch button[data-disabled=""]`, only on the English run. The fa-dark run passed the same panel, so it would have stayed hidden with Persian alone.
- why: the default label formats the date with an ordinal ("Monday, November 2nd, 2026"), and axe wants the visible text "2" in the name as a whole word.
- fix: `LocaleCalendar` passes `labelDayButton: (date) => formatDay(locale, dayOf(date), "long")`, so every calendar in the template gets it.
- check: axe on the When panel, en 1440 light and fa 390 dark: no serious or critical.
- evidence: the failing run's output. P1.28 is a different trap on the same buttons.

## P3.19 — What RTL does to a mega menu: arrow keys along the bar follow reading order, inside a panel they go by geometry, and the map must not mirror
- kind: design
- rule: In a mega menu, make the bar's arrow keys logical (Right goes back in RTL), but inside the panel move to the nearest item on screen that way: it needs no RTL branch and handles grids. Keep a map LTR on a Persian page.
- applies_to: other: mega menus and panels with mixed columns in RTL
- packages: none
- assumed: mirror the key handling everywhere with one `dir` check, and let everything in the panel follow the page's direction.
- happened: the panels aren't lists: rail, tile grid, side column, and a row of unequal columns. DOM order gave a wrong "next" for the eye, and mirroring it didn't help. Nearest-by-rectangle scored as distance along the direction plus 2.5 times the distance across worked in both directions with no branch. A map mirrored with the page would put Tokyo west of Kyoto, so it carries `dir="ltr"`.
- why: on screen, left is left in either language. Only the bar has an order that means "next".
- fix: `nearestIn` in `mega-nav.tsx`; `onTriggerKey` swaps the keys for `rtl`. The panels' slide direction is the menu's order times the direction's sign, so a panel enters from the side it's on.
- check: tests "the keyboard walks every menu" (a Right from a tile lands further right) and "RTL mirrors it" (in Persian, Left moves forward along the bar, and the rail sits to the right of the tiles).
- evidence: `tests/fixtures/shell.spec.ts`; `overlays-1440-fa-dark.jpg`.

## P3.20 — What a thumb needs: at 390, everything floating at once took 626 of 844 px, and three of the tray's buttons were under 44
- kind: design
- rule: If several things float on a phone, measure them all showing together: pad the page's end by their total height, keep each target at 44 px, and put the main actions at the sheet's bottom edge.
- applies_to: other: floating UI on phones
- packages: none
- assumed: consent, tray, tabs and corner buttons are each small, and a tray's secondary buttons could be 36 px since they're rarely used.
- happened: signed-in member with two tours in compare and no consent decision yet: `--dock-h` 626 px of 844, leaving 218 px of page, and the footer's links reachable only because its padding reads that number. The target test failed the tray: Clear 50 x 36, Hide 36 x 36, Remove 40 x 40 (24 px plus its hit area). The mobile menu's sign-in and Plan my trip sit in a fixed bar at the bottom, not at the end of a long scroll.
- why: each thing was sized alone. The extreme case only exists once everything is in one place.
- fix: `--dock-h` measured live, footer padding and toast offset read it. New items stack above old. The tray's buttons are 44. Consent, the tallest, goes away with one click either way.
- check: tests "everything a thumb reaches for is at least 44 px" (header, dock, mobile menu, travelers panel) and "never collide": no two of seven floating things overlap, and every footer link and accordion is what `elementFromPoint` hits.
- evidence: `Back to top … dock 626` in the test's own debug output; the test run.

## P3.21 — ICU's plain `{count}` prints Latin digits in Persian: «همهٔ 48 تور» beside «۶ تور» from a `#` in the same panel
- kind: not-in-docs
- rule: If a Persian string shows Latin digits, its number went through a plain `{count}`, which just stringifies: write `{count, number}` or `#`. Test with `not.toMatch(/[0-9]/)` on a Persian panel.
- applies_to: next-intl@>=4 <5, other: ICU MessageFormat with number arguments
- packages: next-intl@4.14.9
- assumed: next-intl formats any number with the message's locale. P1's Persian digits test had passed, on strings that went through `formatNumber` or `#`.
- happened: in the Tours mega menu in Persian, the button read «همهٔ 48 تور» and the Destinations one «همهٔ 31 مقصد», while the rows beside them read «۶ تور» and «۳۳ تور». Seen at full size, not on a sheet.
- why: a simple ICU argument is inserted as text. Only the `number` type and `#` go through `Intl.NumberFormat`.
- fix: `{count, number}` in `menus.allDestinations`, `menus.allTours`, `demo.description` and three more, in both languages. The test checks all three Persian menus for Latin digits.
- check: test "RTL mirrors it": `#mega-viewport` in `/fa` matches no `[0-9]`, for each menu.
- evidence: `.cache/qa/p3/menu-tours-fa-dark.png` before the fix.

## P3.22 — A test that froze "today" but stamped bookings with the real clock passed only on the day it was written, then failed at midnight
- kind: my-mistake
- rule: If a test pins "today" through an env var, everything that stamps a moment must read the same clock. Run the tests with the machine's date a day ahead before believing them.
- applies_to: other: seeded demos with a frozen date, any date-pinned test
- packages: @playwright/test@1.64.1
- assumed: `NEXT_PUBLIC_DEMO_TODAY=2026-11-02` froze time for the whole test. P2a's suite was green all that day, and through all of P2b and most of P3.
- happened: at midnight in Istanbul, partway through P3's last full run, `overlay.spec.ts` "a booking persists" failed with no code changed near it: `Expected: 22884423, Received: 22795323`, 89,100 cents short, which is the new booking's deposit. Reproduced on both days with the date pinned. From 2026-11-03 it would have failed for every phase after this one, and on the buyer's machine.
- why: `demoToday()` honours the variable and `nowInstant()` didn't. The payment was stamped with the real date, which is outside the pinned 30-day range. It's also a product bug: with today frozen for screenshots, a booking made in the demo vanished from its own dashboard.
- fix: `nowInstant()` returns the frozen day at the current time on the operator's wall clock when the variable is set. My first fix kept the UTC time, and it failed the same way: the books count in the operator's day (UTC+3), so a UTC time after 21:00 still landed on the next day.
- check: `pnpm test:unit`: 107 passed on 2026-11-03, with the same test pinned to 2026-11-02.
- evidence: the failure above, in `.cache/qa/final.log`. The fix is in `src/lib/clock.ts`.

## P4a.1 — A crossfade that fades both pictures shows the page through: 157 of 255 where 125.6 belonged, a flash on every slide
- kind: design
- rule: If a crossfade looks like it dips or flashes, fade only the incoming layer over a fully opaque outgoing one, and remove the old layer after. Two layers at 50% let 25% of what's behind show.
- applies_to: other: image crossfades over any background, light or dark page
- packages: none (Playwright screenshots, mean sRGB of a 1000 x 400 area)
- assumed: a crossfade is one picture going 1 to 0 while the other goes 0 to 1, as most slideshow snippets do it.
- happened: `node scripts/qa/home-measure.mjs crossfade`, two real hero layers held by hand. Light page, from 118.8 to 132.4: at the midpoint the straight line says 125.6, fading both gives 157.0 (+31.4, a white flash). Dark page, from 112.4 to 125.3: expected 118.9, both gives 94.9 (-24, a dark dip). Incoming only: 125.6 and 118.9, exactly on the line, at 25%, 50% and 75% too.
- why: opacity composites. At 50/50 the two layers cover 75% of the pixel, and the page behind supplies the rest. The hero's mask makes that page visible by design.
- fix: `.hero-layer` fades only the new layer in, the old one stays at opacity 1 under it, and a timer removes it after the fade. Nothing fades until `img.decode()` has resolved, so it never starts over an empty box.
- check: test "crossfades by fading only the incoming picture" reads the two layers mid-fade: first is 1, second under 1. `.cache/qa/p4a/motion-hero.jpg`, 8 frames through a fade at 170 ms, opened: no dip, no flash.
- evidence: the figures above, 2026-11-03.

## P4a.2 — cobe 2's README passes width x 2 and devicePixelRatio 2: that's four times the pixels, 2196 backing for a 549 px box
- kind: not-in-docs
- rule: If a cobe 2 globe is slow on a high-DPI screen, check `canvas.width`: cobe multiplies `width` by `devicePixelRatio` itself. Pass CSS pixels in `width` and the ratio in `devicePixelRatio`.
- applies_to: cobe@>=2 <3
- packages: cobe@2.0.1
- assumed: from its Quick Start (`devicePixelRatio: 2, width: 1000, height: 1000` on a 500 px canvas) that `width` was the backing size, so I passed `size * ratio`.
- happened: `node scripts/qa/home-measure.mjs globe`: DPR 1: canvas 549 css, 549 backing. DPR 2: 549 css, 2196 backing. DPR 3, capped at 2: 2196 again. 4.8 million pixels through a fragment shader, where 1.2 million are all a 2x screen can show.
- why: the backing store is `width * devicePixelRatio`, read from the measurement.
- fix: `width: size, height: size, devicePixelRatio: Math.min(devicePixelRatio, 2)`, and the same in `update()`.
- check: the same run after the fix: DPR 2, 549 css, 1098 backing; DPR 3, capped at 2, 1098. DPR 1 unchanged at 549.
- evidence: before and after: the figures above, 2026-11-03.

## P4a.3 — What a globe costs: cobe 5.8 KB gzip against 452 KB and a tile server for MapLibre, and an off-screen stop you must write yourself
- kind: design
- rule: If a page needs a globe with dots, not streets, use cobe: 5.8 KB gzip, no network. cobe 2 has no loop: your own rAF is the only one, so stop it off-screen and with the tab hidden.
- applies_to: cobe@>=2 <3, maplibre-gl@>=6 <7
- packages: cobe@2.0.1, maplibre-gl@6.16.0
- assumed: a WebGL globe would be the heavy part of the page.
- happened: gzip of what ships: `cobe/dist/index.esm.js` 5.8 KB (with its land texture inside). `maplibre-gl.mjs` 295.0 KB, worker 147.2 KB, CSS 10.2 KB: 452.4 KB, then a style and tiles from a server. Draw calls per second with the globe in view: 121 at any DPR (two programs at 60 fps). Off-screen: 0.
- why: the land is one 256 x 128 texture and the dots are computed in the fragment shader, so what it costs is fill, which is why the pixel bug in P4a.2 mattered.
- fix: cobe, loaded as the section comes near, on screens of 1024 px and up. A phone gets tabs and a rail and never asks for it.
- check: tests "loads in view on a desktop, stops off-screen", "a phone gets tabs and a rail". Main-thread time per second in headless Chrome with software GL was noise, not a finding: in view 376 ms against 343 away in one run, 581 against 653 in another.
- evidence: `home-measure.mjs globe`, 2026-11-03. Not measured on a real GPU or a phone.

## P4a.4 — A hover that changes a box's height counts as layout shift: the style cards' reveal cost 0.0014 CLS during a plain scroll
- kind: design
- rule: If CLS rises during scrolling with nothing loading, look for hover effects: a `grid-template-rows` reveal under a resting pointer is a layout shift, since hover isn't input. Move the words with `transform`.
- applies_to: other: Chrome's layout-shift metric, hover reveals
- packages: none
- assumed: a change inside a card with a fixed aspect ratio can't move the page, so it can't count.
- happened: `home-weight.mjs` with the pointer resting mid-page: CLS 0.00142 at 1440 en, and the sources named `SPAN.mt-auto flex flex-col gap-1`, the style card's text, at 9 s, as cards slid under the pointer. Nothing outside the card moved.
- why: layout-shift counts any box whose position changes between frames without recent input, and a mouse hover isn't input to it.
- fix: the text is translated down by the height of what's hidden, and rises by `transform`. The hidden part keeps its height all the time, so no layout changes. It also runs on the compositor.
- check: the same run after the fix: CLS 0 at 1440 en, with the pointer resting in the middle of the page.
- evidence: `.cache/qa/p4a` weight runs, before and after.

## P4a.5 — A resting mouse prefetches every link that scrolls under it: 10 RSC requests per scroll, 4 with a 140 ms dwell
- kind: not-in-docs
- rule: If an intent-prefetching link still fetches during a scroll, Chrome is sending hover to what slides under a still pointer. Require the pointer to stay about 140 ms before counting it as intent.
- applies_to: next@>=16.4 <17, other: hover-intent prefetch
- packages: next@16.4.3
- assumed: `mouseenter` means someone reached for the link (P3's IntentLink).
- happened: scroll through `/` by wheel with the pointer resting mid-page: RSC requests 10 at 1440 en, 6 at 1440 fa. On load: 0. They came from cards passing under the pointer.
- why: Chrome updates hover after a scroll, so `mouseenter` fires on each link as it arrives.
- fix: `IntentLink` sets intent 140 ms after `mouseenter` and cancels on `mouseleave`. Focus and touch stay immediate.
- check: the same run after the fix: 4 at 1440 en, 3 at 1440 fa. With the pointer at the page's edge, 0 at 1440 en and 390 en.
- evidence: `node scripts/qa/home-weight.mjs`, before and after, 2026-11-03.

## P4a.6 — `.glass` is unlayered, so it beat `absolute` on the same element: hearts sat at the wrong end of the card and the stats at the top of the photo
- kind: my-mistake
- rule: If `absolute` or `end-*` seems ignored on a `.glass` element, it is: unlayered CSS beats Tailwind 4's layers, and `.glass` sets `position: relative`. Use `absolute!`, or `!important` in the layered class.
- applies_to: tailwindcss@>=4 <5
- packages: tailwindcss@4.3.3 through @tailwindcss/postcss
- assumed: a utility on the element wins over a class in a stylesheet, as it did in Tailwind 3 by source order. P3.5 had recorded the same trap for a different file and I still walked into it.
- happened: on the 1440 sheet the heart on every Destination Card sat at the start corner with an `end-2.5` class, and the Why Karvan stats panel sat at the top of the photograph, in the flow, with `inset-block-end`.
- why: `utilities.css` is imported plain, so `.glass { position: relative }` outranks everything in `@layer`.
- fix: `absolute!` on the two buttons, `position: absolute !important` in `.why-stats` and `.explorer-preview`.
- check: the next section frames: hearts at the end corner in both directions, stats at the foot of the photo.
- evidence: `.cache/qa/p4a/scroll-1440-light-en.jpg` (first run) against `sections-a.jpg`.

## P4a.7 — Setting the night's tokens on the hero section turned the console's labels white on its white glass
- kind: design
- rule: If a light-glass component sits inside a photo section and its text fades out, the section set `--foreground` or `--muted-foreground`: scope those to the words on the photo, not to the section.
- applies_to: other: CSS custom properties as design tokens, components with their own surface inside a themed section
- packages: none
- assumed: `.home-hero { --foreground: var(--night-foreground) }` was the tidy way to make everything on the photograph light, as `.band-night` does.
- happened: in the hero frames at 1440 light, the console read as pale grey on pale glass: "Where to", "Anywhere", "2 travelers". In dark mode it looked fine, so a dark-only check would have missed it.
- why: custom properties inherit into the console, which draws its text with `text-foreground` over `--glass-fill`, and it has no reason to reset them.
- fix: the section sets `color` only; `--primary-text` is set on the `h1` alone; the pause button names its colour. That wasn't enough: at full size the labels were still pale, because plain `color` inherits too and the console's fields don't set their own. The console's wrapper now says `text-foreground`.
- check: `first-1440-light.jpg`, opened at full size, after removing the tokens: still pale. A contact sheet had hidden it. After `text-foreground`: dark on the glass.
- evidence: the sheets, 2026-11-03.

## P4a.8 — A dark veil over the whole hero turned five good photographs to mud: dark only where the words are
- kind: design
- rule: If a hero's text is safe but the photo looks dull, split the scrim: an eased foot plus a reading-edge gradient from 1024 px, leaving the far side clear. Measure the brightest 5% behind each block of words.
- applies_to: other: text over photographs
- packages: sharp@0.35.5 (measurement only)
- assumed: one bottom-weighted mask from 56% to 100% of an 80% night, because that's the simple way to pass contrast on every photograph.
- happened: on `hero-1440-en.jpg` the balloons, the sunset and the Andes all looked underexposed, though the text was very readable. With the foot fading to zero by the top and a side gradient: `node scripts/qa/home.mjs contrast`, the brightest 5% behind the words, 5 photos x 2 modes x 2 widths: h1 lowest 4.08:1 (3:1 is the bar for this size), sub-copy lowest 6.96:1. At 390, where the words span the width, the side gradient becomes a tint from the top.
- why: the words only occupy the reading side above the console. The rest of the photograph has nothing to protect.
- fix: `.hero-scrim::before` (foot) and `::after` (edge), each one eased mask reaching zero inside the box. The mask's direction flips by `[dir="rtl"]`, since a mask has no logical direction.
- check: the contrast run above and `motion-hero.jpg`, opened. The same recipe on the signature section.
- evidence: `contrast` output, 2026-11-03. One reading to treat with care: an indicator's label at 390 shows 4.15:1 on one photo, and the active dot and bar fall inside that clip.

## P4a.9 — A photograph's quality on the page depends on what the page leaves showing: hero-4's beauty was under the console
- kind: design
- rule: If a hero photo looks wrong on the page though fine on a contact sheet, look at what the console and scrim leave visible. Judge each slot with the page's own overlay, not as a bare picture.
- applies_to: other: art direction of hero photographs
- packages: none
- assumed: the five photos chosen in P2b would work in any hero, since each looked good on its sheet.
- happened: `hero-4` on its sheet is lit arcades with a dome above. On the page the console covers the arcades, so what's left in the open is the scaffolding on the dome, large and in the middle. `dest-maldives-cover`, picked automatically for the signature section because its tour has the most reviews, went soft and dark at full bleed.
- fix: Isfahan's slide became the bridge at night (`dest-isfahan-landmark`), and the signature became the Shiraz windows, dark at the edges with the colour in the middle, on the Persian Heartland tour.
- check: `hero-1440-en.jpg` frames and `sections-a.jpg`, opened.
- evidence: `.cache/qa/p4a/hero-options.jpg`, `signature-options.jpg`. Ramin decides at the review: one line in `HERO_SLIDES`.

## P4a.10 — Four seals all saying "up to 20%" read as invented, though each was true
- kind: design
- rule: If computed badges come out identical across a row, they read as typed. Show a figure tied to something beside it: the saving on the tour whose price the tile quotes, not the set's maximum.
- applies_to: other: marketing figures computed from data
- packages: none
- assumed: "up to X%" per tile, the largest in each set, was the honest figure.
- happened: every deal tile showed "up to 20%", because each set of tours happens to contain one at the book's top discount. It was true, and on the sheet it looked like a placeholder.
- fix: the seal is the saving on the cheapest tour, the one whose price the tile shows: 19% and 20% across the tiles today. They agree with each other because they're the same tour.
- check: `scroll-768-light-en.jpg`, opened.
- evidence: `lib/site/home-data.server.ts`, `tile()`.

## P4a.11 — A card's "next departure" was one nobody can book: Kyoto said Nov 9 with 0 seats, and the next open one was Nov 16
- kind: design
- rule: If a card shows a next date, make it the next one with seats. A date with 0 seats beside a Book button is an ad for a trip you can't take.
- applies_to: other: booking data on listing cards
- packages: none
- assumed: P2a's `nextDeparture`, the first upcoming, was what a card wants, because its comment said urgency comes from data.
- happened: the facts I printed before designing the card: `kyoto-autumn-colours 2026-11-09 0`.
- fix: `tourCard()` finds the first upcoming departure with `seatsLeft > 0`. `tourStats().nextDeparture` stays the first upcoming, for the admin.
- check: after the change: `kyoto-autumn-colours 2026-11-16 4`. `pnpm seed:check`: every number agrees.
- evidence: the output before and after, 2026-11-03.

## P4a.12 — Three small tiles in two columns left a hole at tablet width; the last one takes the full row
- kind: design
- rule: If a bento is 1 large + 3 small, check the width where it falls to two columns: 3 leaves a hole. Let the last run full width there, and reset it where the bento becomes 4 columns.
- applies_to: other: CSS grid bentos
- packages: none
- assumed: a grid that looks right at 1440 and 390 is right between them.
- happened: on the 768 sheet "Weekend getaways" sat alone with an empty cell beside it. Ramin's rule is no unequal cards leaving holes.
- fix: `.deals-bento > li:last-child { grid-column: 1 / -1 }` between 640 and 1024.
- check: the next 768 sheet.
- evidence: `.cache/qa/p4a/scroll-768-light-en.jpg`, first run.

## P4a.13 — Fourteen reviews in one column were five screens of thumb travel on a phone: a rail takes them out of the way
- kind: design
- rule: If a masonry wall collapses to one column on a phone, it becomes the longest thing on the page. Make it a snap rail below 640 px, so the next section is one flick away.
- applies_to: other: masonry and CSS columns on phones
- packages: none
- assumed: CSS columns going to one column was the responsive behaviour a wall needs.
- happened: on the 390 sheet the wall took about 5 of the 29 frames of the page, each 86% of a screen.
- fix: `.review-wall` is a flex rail with snap below 40rem and CSS columns above it. The filter keeps working, since it only toggles `hidden`.
- check: the final 390 sheets: the wall is one screen high, and the page went from 29 frames to 24 at 390 dark fa. A short review in the rail got a blank end: the author's line now sits at the foot, so the spare room falls between the words and the name.
- evidence: `.cache/qa/p4a/scroll-390-dark-fa.jpg`, first run and last.

## P4a.14 — A coupon's perforation works as two pieces with their own edges, and its outline can only be a drop-shadow
- kind: design
- rule: If a ticket must tear, draw two masked pieces meeting at half circles from the same tile origin, not one shape with a line. Outline it with `filter: drop-shadow` on a wrapper: a border can't follow a mask.
- applies_to: other: CSS masks, RTL, ticket and coupon UI
- packages: none
- assumed: P1's `.ticket`, one masked shape and a dashed line, would do. It can't tear: the stub has no edge of its own.
- happened: with two pieces, each edge is three masks intersected (a notch at each end and a repeating half circle), and tearing the stub leaves scallops on both. A mask has no logical direction, so the side comes from `--is-rtl` (`--edge-main`, `--edge-stub`). The tear's swing comes from `--dir`, so it falls away to the left in Persian. The confirmation first sat over the chips, which showed around its edges: chips now hide while it's up.
- fix: `.ticket-coupon-main`, `.ticket-coupon-stub` in cards.css. A `drop-shadow(0 0 0.5px ...)` is the hairline, and it follows every hole in both modes.
- check: `motion-coupon-en.jpg`, `motion-coupon-fa.jpg`: 10 frames through the tear, opened in both directions. Presets on `presets.jpg`.
- evidence: the sheets, 2026-11-03.

## P4a.15 — A sticky stage and one view timeline make a scrollytelling with no script: no pin to release, no wheel to trap, nothing to load
- kind: design
- rule: If a section tells a story on scroll, try `position: sticky` plus `view-timeline`, with `animation-range: contain 0% contain 100%` as the held period. The frame comes from the scroll position, so it can't be blank.
- applies_to: other: CSS scroll-driven animations, Chrome, Safari 26; Lenis scrolls natively, so it just works
- packages: lenis@1.3.27
- assumed: a horizontal scrollytelling means a JS pin (GSAP-style), and everything that goes wrong with one: a jump on release, a trapped wheel, a section left blank after a fast scroll.
- happened: `.how` is 240vh, `.how-stage` is sticky, and the line and the four steps run on one named timeline. Scripts added: 0 bytes. Where scroll timelines don't exist the line is drawn and all four steps are lit. Steps wait at 32% opacity, never 0. Below 1024 px, or under 41rem tall, it's a vertical line beside the steps with no sticky at all.
- fix: home.css, section 7. The reveals (`.rise`) and the signature's parallax use `view()` the same way.
- check: `motion-how.jpg`, 16 frames through it by wheel, opened: the line draws, steps light in order, and the stage leaves with the page. Test "the scrollytelling doesn't trap the wheel".
- evidence: `home-weight.mjs`: no script loads for it. Not tried in Safari or Firefox on this machine.

## P4a.16 — A server-rendered page pays twice: 462.9 KB of markup and 257.3 KB of RSC, and a client card's HTML dwarfs its props
- kind: tools
- rule: If a document's weight surprises you, split it: markup, RSC, per section. Server components are sent as HTML and again as flight, so keep lists as client components with small props.
- applies_to: next@>=16.4 <17
- packages: next@16.4.3, react@19.3.1
- assumed: pure server components cost nothing but their HTML.
- happened: `node scripts/qa/home-measure.mjs doc`, English: 723.5 KB raw, 90.0 KB gzip. RSC 257.3 raw, 43.2 gzip; markup 462.9 raw, 46.2 gzip. Largest raw: the tour rail's 8 cards 105.4 KB (6.9 gzip), the review wall 95.4 KB (6.3 gzip), styles 40.6 KB (3.8 gzip). Persian: 97.0 KB gzip, because Persian text compresses worse than Latin.
- why: React needs the tree to hydrate, so a server component's output is in the flight data as well. A client component's flight is only its props.
- fix: rails, cards and tabs are client components with small props (`TourCardData`, about 350 bytes). The FAQ and wall are HTML, with a late enhancer adding behaviour. Destinations and styles read from `useShellData()`, which is already in the document.
- check: at the end of the phase, 92.7 KB (en) and 99.3 KB (fa) on the wire against a target of 100. Scripts +51.2 KB against a target of 60.
- evidence: the figures above, 2026-11-03. Those per-section figures were taken with 14 reviews; the wall ended at 12.

## P4a.17 — A nested NextIntlClientProvider replaces the messages, it doesn't add to them: every card failed with MISSING_MESSAGE: shell.tour
- kind: not-in-docs
- rule: If `MISSING_MESSAGE` names a namespace the layout does provide, a nested provider is replacing them: pass the union, or add the namespace at the layout instead of nesting one.
- applies_to: next-intl@>=4 <5
- packages: next-intl@4.14.9
- assumed: the page's `<NextIntlClientProvider messages={cards}>` would add to the layout's `common` and `shell`.
- happened: `next build` printed `Error: MISSING_MESSAGE: shell.tour (en)` for every card's heart, and exited 0, so a look at the exit code alone would have passed it.
- fix: `cards` goes in the (site) layout's provider, since every public page shows a card, and the page has no provider of its own.
- check: `grep rror .cache/p4a-build.log` is empty after the fix.
- evidence: the build log, 2026-11-03.

## P4a.18 — A Persian font swap moved the header and the chips by 0.00086: 96.5% size-adjust holds for a paragraph, not for a short label
- kind: design
- rule: If Persian pages show a tiny CLS at load, check short labels: a size-adjusted fallback tuned on paragraphs doesn't match a one-word chip, and `nowrap` rows move as each word changes width.
- applies_to: other: Vazirmatn with a Segoe UI fallback, font-display: swap
- packages: @fontsource-variable/vazirmatn@5.3.0
- assumed: P1's measured fallback (a paragraph is 96.5% as wide) meant no shift at all, and on a light page the font did arrive before first paint.
- happened: `/fa` at 1440: CLS 0.00086 at about 700 ms, sources the header nav and three discovery chips. `/fa` at 390: 0. English: 0. On the holding page the same font arrived before first paint, so it never showed.
- why: the page is heavier now, first paint comes first, and short words differ from the average.
- fix: none shipped. It's far under anything a person sees, and the honest options cost more: preloading on Persian only needs a build-time URL. Reported as it is.
- check: `home-weight.mjs`: the only shift left on the page.
- evidence: its `shifts` line, 2026-11-03.

## P4a.19 — `useEffectEvent` can't be passed as a prop, and a client-only island can read the device in useState's initialiser
- kind: tools
- rule: If the compiler lint says a useEffectEvent function "cannot be assigned to a variable or passed down", use `useCallback` and read refs. For a client-only island, use a lazy `useState`, not setState in an effect.
- applies_to: eslint-plugin-react-hooks through eslint-config-next@16.4, react@19.3
- packages: eslint-config-next@16.4.3, react@19.3.1
- assumed: `useEffectEvent` was the tidy way to hand a stable callback to a child's effect.
- happened: `pnpm lint`: "`onDecoded` is a function created with React Hook "useEffectEvent", and can only be called from Effects and Effect Events in the same component." And in the globe: "Calling setState synchronously within an effect can trigger cascading renders" for the WebGL check.
- fix: `useCallback` over refs in the parent; the child wraps it in its own `useEffectEvent`. The globe's mode is `useState(() => …)`: that file only ever loads in the browser, through `lazyInView`, so no hydration is at stake.
- check: `pnpm lint`: 0 problems.
- evidence: the lint output, 2026-11-03.

## P4a.20 — The stretched link that makes a whole card clickable also takes every hover from the photo: the carousel never started
- kind: my-mistake
- rule: If a hover effect on part of a card never fires, check for a stretched link (`::after` with `inset-0`): the pointer is over the link, not the part. Listen on the card, whose pointerenter still fires.
- applies_to: other: stretched-link card pattern
- packages: @playwright/test@1.64.1 (how it showed)
- assumed: `onPointerEnter` on the media box would fire when the mouse was over the photo. It looked right on every screenshot, because a still picture can't show a dead carousel.
- happened: test "hover fetches the next photo only then" timed out at 120 s: `<a href="/tours/kyoto-autumn-colours" …>` intercepts pointer events, 239 retries. The second photo never loaded for anyone.
- why: the `::after` lies above the photo and isn't its descendant, so to the browser the pointer never enters the media box.
- fix: a listener on the `[data-tour-card]` ancestor, added in an effect, with the carousel state where it was.
- check: the same test, after the fix: one `img` before the hover, more than one after.
- evidence: the test log, 2026-11-03.

## P4a.21 — A scrollytelling's dimmed steps failed axe at 2.04:1, because a sticky stage holds them on screen while they're dim
- kind: design
- rule: If steps wait dimmed in a scroll-driven section, they're on screen and meant to be read. Keep the words at full contrast and show the waiting state with position, grey on pictures, and the marker.
- applies_to: other: scroll-linked opacity, WCAG 1.4.3
- packages: @axe-core/playwright@4.14.0
- assumed: a step at 32% opacity is in passing, so contrast doesn't apply, and that it looked right on the frames.
- happened: axe at 1366, 1440 and 1600, both languages: `color-contrast` serious, 2.04 in light (`#b0b2b3` on `#fcfaf7`) and 1.78 in dark, on the steps' text. It only failed at widths with the sticky stage: phones stack the steps.
- why: axe measures what's composited, and a sticky stage is exactly a place where dim text sits on screen for many wheel turns.
- fix: `how-light` animates only `transform`. The art goes from grey and flat to colour with a shadow. The number goes from muted to primary. The words never fade.
- check: `tests/fixtures/home.spec.ts`, axe at 1366, 1440 and 1600 in both languages: no serious or critical.
- evidence: the test log, 2026-11-03.

## P4a.22 — Structured data is paid for twice too: an FAQPage of 20 answers put the Persian document over its budget by itself
- kind: tools
- rule: If you add JSON-LD in a server component, measure the document: the script's text is in the HTML and again in the RSC payload. Keep it to what earns it: here 5 questions, not 20.
- applies_to: next@>=16.4 <17
- packages: next@16.4.3
- assumed: placed beside the questions it repeats, gzip would find the repeats and it would cost almost nothing. I wrote that in a comment before measuring.
- happened: `home-weight.mjs`, the document on the wire: 90.8 KB (en) and 97.7 KB (fa) before; 95.1 KB and 103.0 KB after, over the 100 KB target. RSC went from 257.3 KB raw to 266.9 KB.
- why: gzip's window is 32 KB, the HTML copy and the RSC copy sit far apart, and Persian compresses worse.
- fix: the first question of each topic in `FAQPage`, and the wall from 14 reviews to 12.
- check: 92.7 KB (en) and 99.3 KB (fa) after the fix.
- evidence: the runs above, 2026-11-03.

## P4a.23 — A route line eyeballed onto the row of dots ran through the names: the contrast script read 2.15:1 on a label that looked fine
- kind: design
- rule: If an element is meant to sit on a row, compute its offset from the row's own geometry. And if a contrast figure looks wrong, look at what's in the clip before dismissing it: here a moving dot.
- applies_to: other: SVG over HTML, contrast measured from pixels
- packages: sharp@0.35.5 (measurement only)
- assumed: `inset-block-end: calc(100% - 1.5rem)` put the SVG's baseline on the dots. It looked right at a glance on the sheets, and I had already written off a low reading from `contrast` as the dot being in the clip.
- happened: `node scripts/qa/home.mjs contrast` at 390: the active label 2.15:1 to 4.12:1 on two photographs, 15:1 and up on the others. A full-size frame showed why: the line started 17 px below the dots, at the height of the names, so the accent dot crossed the label.
- why: the row's dots are 4 px down from its top, the SVG's baseline is 3 px up from its foot, so the foot belongs at 7 px, not 24.
- fix: `inset-block-end: calc(100% - 0.4375rem)`. The arc now leaves from the middle of the dot.
- check: the same `contrast` run, and `motion-hero.jpg`, after the fix.
- evidence: `city.jpg` before, 2026-11-03.

## P4a.24 — `navigator.clipboard` doesn't exist on a LAN link, so a copy button that only catches a rejection throws on the review link
- kind: not-in-docs
- rule: If a copy button must work on plain http (a phone on your Wi-Fi, a LAN review), check `navigator.clipboard` exists first and fall back to `execCommand("copy")`. `try` around the await catches it, but the code must go on to a second way.
- applies_to: other: Clipboard API, secure contexts, Chrome
- packages: none
- assumed: P1's `CouponTear`, which wraps `writeText` in a `try` and confirms regardless, was enough: "a denied clipboard only costs the paste". It says "copied" when nothing was.
- happened: on this machine's LAN address over http, `isSecureContext` is false and `typeof navigator.clipboard` is `undefined`. Ramin's review is a LAN link (`pnpm start:lan`), so that's where this button gets judged.
- fix: `copyText` tries the Clipboard API if it exists, then a hidden textarea with `execCommand("copy")`. If both fail, the card selects the code, says to press Ctrl+C, doesn't tear and doesn't celebrate.
- check: on the LAN address: `data-status="copied"`, "WELCOME10 copied. Paste it at checkout." Tests: blocked clipboard, and no `navigator.clipboard`.
- evidence: `{ secure: false, clipboard: 'undefined' }`, 2026-11-03.

## P4b.1 — In a react-pdf Persian paragraph, `textAlign: right` looks right until a line ends in a full stop or holds a Latin word
- kind: not-in-docs
- rule: If a Persian line in @react-pdf/renderer shows its full stop on the wrong end or its Latin words out of order, set `direction: "rtl"` on the Text: `textAlign: "right"` only moves an LTR paragraph.
- applies_to: @react-pdf/renderer@>=4.9 <5
- packages: @react-pdf/renderer@4.9.0, Vazirmatn 33.0.3 (TTF)
- assumed: Persian in a PDF would break at the letters: they wouldn't join, or would run left to right. And right alignment would do for the direction.
- happened: Letters joined and ZWNJ and «هٔ» were correct from the first run, with a plain TTF and no setting at all. What broke was the paragraph: with `textAlign: "right"` the last line read «.این مسیر» with the stop on the right, and a line with a code and a price came out as «.است (USD) ساعت ۱۴:۳۰ … TRV-A2B3C4 کد رزرو», its clauses in reverse order.
- why: The Text's base direction stays LTR unless `direction` says otherwise, so the bidi run order is computed for an LTR paragraph. Alignment doesn't touch it.
- fix: `direction: "rtl"` on every Persian Text. Note `direction: "rtl"` on a View does nothing to a flex row (`اول` stayed on the left): write `flexDirection: "row-reverse"` yourself. Both live in the PDF kit's helpers.
- check: `node scripts/qa/pdf-png.mjs spike.pdf`, then opened the PNG: with `direction: "rtl"` the stop ends the sentence on the left and the paragraph's last line sits at the right; without it, it doesn't. Text extraction would not have shown either.
- evidence: One spike PDF, 17 KB, rendered in 214 ms, three paragraphs side by side, 2026-11-03.
- snippet:
```tsx
// before: looks right on one line with no punctuation
<Text style={{ textAlign: "right" }}>{persian}</Text>
// after
<Text style={{ direction: "rtl" }}>{persian}</Text>
// a row: direction on a View doesn't flip it
<View style={{ flexDirection: locale === "fa" ? "row-reverse" : "row" }}>…</View>
```

## P4b.2 — `formatRange` puts thin spaces around the dash in Node and plain spaces in Chrome: every date range is a hydration error
- kind: not-in-docs
- rule: If React 19 reports error #418 (text) on a page full of date ranges, compare `formatRange` output on both sides: Node's ICU uses U+2009 and Chrome's doesn't. Normalise it to one kind of space.
- applies_to: other: Intl.DateTimeFormat.prototype.formatRange, server rendering with Node + a browser
- packages: Node 22.23.1 (ICU 78.2), Chrome 156
- assumed: `formatDay` had been safe through P2a to P4a, with both sides pinned to UTC and one locale, so `formatDayRange` was too.
- happened: The first tour page logged "Minified React error #418; args[]=text" in installed Chrome. The two sides' words looked identical on screen. A text diff of the server's HTML against the hydrated DOM listed all 12 departures as different, while everything else matched.
- why: "Nov 21 – 30, 2026" is spaces `20 2009 2009 20` in Node 22.23.1 and `20 20 20 20` in Chrome 156. `format` isn't affected, only `formatRange`, so nothing had hit it before a page rendered ranges on the server.
- fix: One line in `formatDayRange`: `.replace(/[  ]/g, " ")`.
- check: `hydration-diff`: same text nodes with JavaScript off and on; the tour page's console has no #418 in en or fa.
- evidence: char codes above, measured on this machine 2026-11-03. Persian ranges use plain spaces on both sides here, which is why the first Persian look wouldn't have shown it.
- snippet:
```ts
// before
dayFormat(locale, style).formatRange(from, to)
// after
dayFormat(locale, style).formatRange(from, to).replace(/[  ]/g, " ")
```

## P4b.3 — I wrote a scroll handler because changing a sticky's `top` "counts as layout shift". Measured: it doesn't, and one CSS rule replaces it
- kind: design
- rule: If a sticky bar must sit under a header that hides, change its `top` with `:has()` and a transition: Chrome counts no layout shift for a sticky's offset. Measure with a positive control before writing a scroll handler.
- applies_to: other: position: sticky, Layout Instability API, Chrome
- packages: Chrome 156
- assumed: P3.3 measured 0.087 CLS for a moved box in a fixed layer, so a sticky's `top` must count too. I built a 60-line hook that read a sentinel on every scroll frame and wrote `translate`, with a comment saying so as fact.
- happened: On a bare page with a 52 px nav and four toggles of 64 px: a `position: relative` control added 0.02054 CLS in 4 entries; a sticky's `top` added 0 in 0 entries, instantly or with `transition: top 340ms`; `translate` also 0. A first run without the control showed three zeros, which proves nothing (P2a.15).
- why: A sticky's offset is applied at paint rather than as a layout change of the box, and the shift tracker doesn't report it. Not documented that I can find: this is the measurement, in Chromium only. Safari and Firefox don't report layout shifts at all.
- fix: Deleted the hook. `body:has([data-site-header]:not([data-hidden])) { --below-header: calc(var(--header-h) - var(--header-shrink)) }`, and each bar has `top: calc(var(--below-header) + …); transition: top 340ms var(--ease-karvan)`, the header's own timing. The native sticky also handles the stretch where the bar is coming unstuck, which the hook needed code for.
- check: `tests/fixtures/tours.spec.ts`: an anchor lands under both bars going down and up; the nav's top stays at or under the header's bottom after a scroll up; CLS through a whole scroll with hover, in `scripts/qa/tours.mjs weight`.
- evidence: the four-mode experiment above, 2026-11-03; the hook is gone, about 1 KB less to load and no work on a scroll frame.
- snippet:
```css
body:has([data-site-header]:not([data-hidden])) { --below-header: calc(var(--header-h) - var(--header-shrink)); }
.tour-nav { position: sticky; top: var(--below-header, 0px); transition: top 340ms var(--ease-karvan); }
```

## P4b.4 — A table with `sr-only` isn't 1 px wide: it stayed 435 px and scrolled a Persian phone page 86 px sideways
- kind: my-mistake
- rule: If a page scrolls sideways only in RTL or only on a phone, look for `sr-only` on a table: tables ignore `width: 1px`. Put `sr-only` on a wrapping div. Measure against the page's box, not the viewport.
- applies_to: tailwindcss@>=4 <5, other: `<table class="sr-only">`
- packages: tailwindcss@4.3.3, Chrome 156
- assumed: `sr-only` makes anything a 1 px box. It's how the weather chart's numbers reach a screen reader.
- happened: `/fa/tours/persian-heartland` at 390: `scrollWidth` 86 px over. My first overflow script blamed the dates table, because in RTL the whole page sits shifted when something overflows to the left, so everything in it looks out of place. Measured against `main`'s box instead, it named `TABLE.sr-only [-85..350] of 390`, and the fixed dock `[-170..306]`, which is why the booking bar answered "element is outside of the viewport" to a click.
- why: Table layout computes its width from content whatever `width` says; `position: absolute` and `clip` hide it but don't shrink its box, so it still extends the scrollable area. In LTR the same box hangs off the right of a section that has room, which is why it showed in Persian first.
- fix: `<div className="sr-only"><table>…</table></div>`: a div honours the 1 px, and its `overflow: hidden` holds the table in.
- check: `node scripts/qa/overflow.mjs /fa/tours/persian-heartland 390`: 0, and the booking bar takes a tap. The script stays in the repo, measuring against the page's own box.
- evidence: 86 px before, 0 after; the output lines above, 2026-11-03.
- snippet:
```tsx
// before
<table className="sr-only">…</table>
// after
<div className="sr-only"><table>…</table></div>
```

## P4b.5 — react-pdf can't take WebP, and Next's optimizer answers 400 to any width but its own: the PDF came out at 35 KB, with no pictures and no error
- kind: not-in-docs
- rule: If a PDF's photographs are silently missing, ask the optimizer for one of its own widths (256, 640, 1080, 1920), draw the result on a canvas and pass a JPEG data URL. Test the file's size, not only that it downloads.
- applies_to: @react-pdf/renderer@>=4.9 <5, next@>=16.4 <17
- packages: @react-pdf/renderer@4.9.0, next@16.4.3
- assumed: `/_next/image?w=1100` and `w=240` would simply give me those widths.
- happened: The PDF downloaded, opened and was 35,358 bytes. `photoForPdf` swallowed the 400 by design, since a PDF without one picture is better than no PDF, so nothing complained. The size assertion in the test, 50 KB, was the only thing that noticed.
- why: The optimizer accepts only `deviceSizes` and `imageSizes`. Everything else is 400 "url parameter is not allowed". react-pdf itself takes JPEG and PNG only, so even a right width would need the canvas step for the book's WebP.
- fix: Widths 1080 and 256; `createImageBitmap` → canvas → `toDataURL("image/jpeg", 0.82)`, cropped around the photo's own focal point; and the test now asks for over 150 KB.
- check: `tests/fixtures/tours.spec.ts`, the PDF tests; `node scripts/qa/pdf-png.mjs .cache/qa/p4b/itinerary-fa.pdf` shows the cover and every day's picture.
- evidence: 35,358 bytes before.

## P4b.6 — `requestAnimationFrame` never fires inside a `startViewTransition` callback: my wait for the next page froze the screen for 4 s
- kind: not-in-docs
- rule: If "Transition was aborted because of timeout in DOM update" appears after a view transition, the update callback is waiting on a frame. Rendering is paused until it resolves: poll with a timer, and cap the wait yourself.
- applies_to: other: document.startViewTransition, Chrome
- packages: Chrome 156, next@16.4.3
- assumed: Waiting for the new route's gallery in a rAF loop was the polite way to wait for a DOM change.
- happened: Clicking a tour card held the old page still for about four seconds, then the console said "Transition was aborted because of timeout in DOM update. DOM update timed out", and the page changed with no transition at all.
- why: The browser suppresses rendering opportunities while the update callback's promise is pending, so frame callbacks don't run, and the loop that would have resolved the promise never ran.
- fix: `setTimeout(check, 16)`, resolving when the target is in the DOM or after 700 ms, so a slow route lets the old frame go and simply navigates. The skeleton in `loading.tsx` carries the same `view-transition-name`, so a slow page still has somewhere to land.
- check: `node scripts/qa/tours.mjs motion` reports no console error, and `.cache/qa/p4b/motion-shared-element.jpg` shows the card's photo growing into the gallery over 10 frames.
- evidence: the console line above on the first run; none after, 2026-11-03.
- snippet:
```ts
// before: never runs while the transition waits
const check = () => (ready() ? resolve() : requestAnimationFrame(check))
// after
const check = () => (ready() || late() ? resolve() : setTimeout(check, 16))
```

## P4b.7 — What a sticky booking widget needs: at 1440 x 900 the total was the first thing cut off, and the floating buttons sat on its own
- kind: design
- rule: If a sticky form can outgrow the screen, pin the total and the button in a foot and scroll only the form. Check it against the page's floating corner buttons at the widths where the column reaches them.
- applies_to: other: a sticky booking or checkout column
- packages: none
- assumed: The whole panel could scroll inside a max-height, with the button pinned at the bottom.
- happened: In the first section screenshots the scroll region ended on "Total $4,79…", cut through the number at a dashed line: the one figure the widget exists for. And at 1440 the dock's back-to-top button covered the WhatsApp button, because the page's column runs to 32 px from the edge and the corner buttons reach 76 px in.
- why: A sticky column has a fixed budget, 900 minus 68 for the nav minus 80 for a returning header, about 750 px, and departure, party, add-ons and coupon take most of it. Whatever comes last in the scroller is what gets cut, and I had put the most important thing last.
- fix: Total, today's payment and the balance moved into the pinned foot, above the button; only the lines that add up to them scroll, and they fade out under the foot through a mask rather than meeting a hard edge. Add-ons and the coupon are folds with their answer showing. The column got `--dock-room`, only as much room as the centred page doesn't already leave (UpFork L-H59E), and `max-height` subtracts `--dock-h`, so the compare tray doesn't land on it either.
- check: `tests/fixtures/tours.spec.ts`, "the sticky column": panel top never under the nav, bottom never past the screen or into what follows, one position through every section. Section screenshots at 1366, 1440 and 1600.
- evidence: `.cache/qa/p4b/s1-overview.jpg` before; the matrix sheets after.

## P4b.8 — What a map does when tiles fail: nothing grey, because nothing was ever waiting for it
- kind: design
- rule: If a live map might not load, render a real picture first and fade the map in over it only after its first `idle` with tiles drawn. Count a style failure and repeated tile errors as failure. Show one line and a retry; never a spinner in a grey box.
- applies_to: maplibre-gl@>=6.15 <7
- packages: maplibre-gl@6.16.0, OpenFreeMap positron and dark
- assumed: A fallback is something you switch to after detecting failure, so the job is to detect failure quickly.
- happened: From this network `positron`'s style took 6.5 s to answer once and 2 s another time, so any timeout short enough to feel fast also kills maps that were about to work. And MapLibre's container is blank from creation until tiles arrive, so with the map on top the visitor stares at the empty box for all of that time, working or not.
- why: Detecting failure is the wrong order. A slow map and a dead map look the same for the first ten seconds, so what's on screen in those ten seconds has to be good by itself.
- fix: The still (SVG route, or the world in dots with the price pills) is the map until proven otherwise, `.map-live` is `opacity: 0` and takes no pointer until the first `idle` with a tile, then fades over 500 ms. Give up after 20 s, four tile errors with none loaded, a failed style, or no WebGL; a line says so with a retry, and the pills and day marks keep working. On a phone the itinerary's live map waits to be asked at all.
- check: `tests/fixtures/tours.spec.ts`: with `tiles.openfreemap.org` aborted, and with WebGL refused, on `/tours?view=map` and on the itinerary: `[data-map-failed]` visible, `.map-live-ready` absent, the still's SVG over 200 px tall, a pill opens its tours, no console error. With tiles reachable, the matrix sheets show the live map over the same frame.
- evidence: style times by `curl` on 2026-11-03: 6.50 s and 1.94 s.

## P4b.9 — A filter sheet under a thumb: my 88 dvh lost to `h-auto`, and the panel grew past the screen with its button out of reach
- kind: design
- rule: If a bottom sheet's height is set in your own layered CSS, check it on a phone: shadcn's Sheet sets `h-auto` as a utility, which outranks your layer. Keep actions at the bottom edge, 44 px rows, and let the panel scroll alone.
- applies_to: shadcn@>=4.22 <5, tailwindcss@>=4 <5
- packages: shadcn@4.23.0, tailwindcss@4.3.3
- assumed: `.filters-sheet { height: 88dvh }` set the height, since I could see the class on the element.
- happened: Playwright reported "element is outside of the viewport" 273 times for a checkbox in the sheet. The Popup was as tall as all of its filters, about 3,000 px, anchored to the bottom edge, so its top half, its title and the first groups were above the screen and nothing could scroll to them. It would have looked fine on a desktop preview, where the panel fits.
- why: Tailwind 4's utilities layer comes after `components`, so `data-[side=bottom]:h-auto` wins over my rule (the opposite trap to P3.5, where unlayered CSS beat utilities).
- fix: `!important` on the height, on both sheets, with a comment saying why. What a thumb needs came after: the list filters behind the sheet as you go, so "Show 16 tours" is always true and closing changes nothing; Clear and Show sit in the footer at the bottom edge, 48 px tall; rows are 44 px on a coarse pointer and 36 with a mouse; the panel scrolls with `overscroll-behavior: contain`, Lenis off.
- check: `tests/fixtures/tours.spec.ts`, "the phone's sheet": choose a style, the button says its count, it closes, the list shows that many, focus is back on Filters. Frames in `.cache/qa/p4b/motion-filter-sheet.jpg`.
- evidence: 273 retries in the first run's call log.

## P4b.10 — `Number("")` is 0: a URL with no `ages` at all made the console start with a child of nought
- kind: my-mistake
- rule: If you split an optional query parameter and validate each piece with `Number`, drop empty strings first: `"".split(",")` is `[""]`, and `Number("")` passes as 0.
- applies_to: other: parsing a list from URLSearchParams
- packages: none
- assumed: P3's `parseTripQuery` was tested and finished. It was, for URLs that have `ages`.
- happened: A round-trip test of console links, written for this phase: `tripHref(parseTripQuery("dest=kyoto"))` came back as `dest=kyoto&ages=0`. Nothing called `parseTripQuery` before this phase, so no visitor had seen it, and on /tours it would have opened the console saying one child.
- fix: `.filter(Boolean)` before the `flatMap`.
- check: `tests/unit/listing.spec.ts`, "what it writes is what the list reads", for eight kinds of link: the words come back exactly.
- evidence: the failing assertion above, 8 of 8 links before, 0 after.

## P4b.11 — One `<details>` can fold on a phone and stay open from 768: `::details-content` does what used to take two sets of markup
- kind: design
- rule: If a section should be open cards on a wide screen and folding on a phone, use `<details>` and, from the wide width, `::details-content { content-visibility: visible; display: block }` inside `@supports selector(::details-content)`.
- applies_to: other: `::details-content`, Chrome
- packages: Chrome 156
- assumed: P3's footer needed its wide layout as a second list, because a `<details>` at desktop leaves dead tab stops and something closed. I expected to do that again, and to double the document's text doing it.
- happened: "Know before you go" is eight blocks. As accordions at 1440 it was the long stack of accordions this page must not be. Written twice, one for each layout, it would have put about 3 KB of text in the document twice over, on a page with a budget. With the rule, every block reads open from 768 in one markup, and the first is open on a phone.
- why: A closed `<details>` hides its slot with `content-visibility: hidden`, and the pseudo-element exposes exactly that box. `pointer-events: none` on the summary keeps a click from closing something that isn't closable up there. It must sit inside `@supports`, or a browser without it gets dead summaries.
- fix: As in the rule, on `.tour-know-item`.
- check: The Persian and English sheets at 768, 1366 and 1600 show all eight open; at 390 they fold. Text in the document once.
- evidence: `.cache/qa/p4b/s1-know.jpg`, `.cache/qa/p4b/generated-390-light-en.jpg`.

## P4b.12 — How a long page holds attention: 14,865 px at 1440 needs a shape, and a route down its side turned out to be the cheapest one
- kind: design
- rule: If a page runs past ten screens, give each section a different form and one thing that keeps moving as you read. A line along the page, drawn by a scroll timeline, costs no script and can't be blank after a jump.
- applies_to: other: `view-timeline`, long detail pages
- packages: Chrome 156
- assumed: A sticky section nav is what makes a long page navigable, and that would be enough.
- happened: The flagship is 14,865 px at 1440, 16.5 screens, and my first sheet of it read as evenly spaced grey blocks with the same title style. The nav tells you where you are, not why to go on.
- why: Attention follows change. Nothing was changing but the words.
- fix: The sections differ on purpose: facts as a joined grid, the designer's note as a letter on the contour paper, a mosaic of photographs, two columns with a map beside the days, a table, stacked cards, one huge numeral for the score, a drawn chart, a coloured line for the cancellation tiers. And a thin line down the column's start edge, with a stop at each section, draws as you read, so the page has somewhere to get to. `view-timeline: --tour-main block` on the column, `scaleY` on a pseudo-element, a mask for its end. With no support it's simply there.
- check: Scroll-through sheets at every width; the line is in each frame at the right length after a nav jump as well as a wheel, and absent below 1024, where it would eat a phone's width.
- evidence: `.cache/qa/p4b/flagship-1366-light-en.jpg`. No reading-time data: this is judgement from the sheets, not a measured outcome.

## P4b.13 — A Persian word in a react-pdf row, with `direction: "rtl"` and no `textAlign`, draws nothing: the brand's name was missing from every Persian page and no check saw it
- rule: If a react-pdf `Text` has `direction: "rtl"`, always set `textAlign` on it too, and look at the rendered page: a text search of the file, a file-size check and a console with no errors can't tell you a word wasn't drawn.
- applies_to: package: @react-pdf/renderer
- packages: @react-pdf/renderer 4.9
- assumed: `Brand` had the same `direction: "rtl"` as every other Persian `Text` in the kit, so it would behave like them.
- happened: On the rendered Persian PDF the mark sat in the corner with no "کاروان" beside it; the English page had "Karvan". The test passed: a real file, 344 KB, no console error. Reduced to a page with one row each: no `textAlign` gave an empty box, and adding `textAlign: "right"`, or `width: 44`, or `direction: "ltr"` each brought the word back.
- why: Not traced into the library. What's measured is the table above: the kit's other Persian text all has `textAlign` through its shared `body` style, and `Brand` was the one `Text` written without it.
- fix: `textAlign` on `Brand`'s text. The kit's `Line`, which P5a's invoice will use, was tested in the same reduced page with one-word labels and values, and draws.
- check: `scripts/qa/pdf-png.mjs` renders the PDF to PNG; opened at 1.1x, both languages, all pages.
- evidence: `.cache/qa/p4b/pdf/itinerary-fa-1.png`, and the reduced test in the transcript of this phase.

## P4b.14 — Playwright's click scrolled the element itself when its first hit test landed mid-slide, and Lenis then started from a stale position: an error of exactly half a screen plus 20 px
- rule: If a test clicks a link that starts a Lenis scroll, and the page is still moving, wait for it to stop or call the element's own `click()`: Playwright's retry calls `scrollIntoView`, which no finger does.
- applies_to: package: lenis, package: @playwright/test
- packages: lenis 1, @playwright/test 1
- assumed: A failing nav-jump test meant my anchor code was wrong somewhere.
- happened: The section nav test failed on some links and not others, always by viewport / 2 + 20 px, which is what `scrollIntoView` with `block: center` leaves plus the nav's own margin. Lenis was animating from where it believed the page was, not where Playwright had just put it.
- why: Playwright retries a click whose hit test failed by scrolling the target into view, natively and instantly, and Lenis only learns of a native scroll on its next event.
- fix: `locator.evaluate((node) => node.click())` in the test. No change in the product: a person's click has no such step.
- check: `-g "section nav"`: 4 passed, in both languages, including a shared link.
- evidence: `tests/fixtures/tours.spec.ts`.

## P4b.15 — `departure?.seats ?? 0` told a sold-out tour "this date has only 0 seats left": no date to measure against isn't a date with no seats
- rule: If a value can be absent because nothing is chosen, don't default it to the number that means "none left". Write what absence means, or skip the check.
- applies_to: other: booking widgets, any quantity check against an optional selection
- packages: none
- assumed: The test for a full tour asserted what must be there: the all-full line, the waitlist, no Reserve. That felt complete.
- happened: The contact sheet of the sold-out fixture showed two messages in the widget, one in red saying the date had 0 seats left, on a tour with no date selected, above the correct "all dates are full". 151 tests had passed with it there.
- why: `partyProblem` compares the party with the seats it's given, and `?? 0` gave it a real-looking number. A fixture test that only asserts presence can't see an extra message.
- fix: `Number.POSITIVE_INFINITY` when there's no departure, so the adult and age rules still run and the seat rule can't fire. The test now asserts `[data-party-problem]` has count 0.
- check: `tests/fixtures/tours.spec.ts`, "a tour with every date full", en and fa.
- evidence: `.cache/qa/p4b/soldout-1440-light-en.jpg` shows it before the fix.

## P4b.16 — The contact sheet of the longest list stopped before its end: it read the page's height once, and a listing grows as you scroll
- rule: If a scroll-through captures a page that adds content on the way down, read its height again each screen. Then check that the last frame of each sheet is the footer.
- applies_to: other: QA scroll-through scripts, infinite lists
- packages: none
- assumed: A sheet with no console error and no sideways scroll had seen the whole page.
- happened: `/tours` at 1440 gave 6 frames and no footer. I read that as a short sheet until I opened it and saw cards still coming in the last frame. The bottom of the list and the footer below it had never been looked at, at any width.
- why: `scrollHeight` at load counts only the first cards; my loop compared against that number.
- fix: The loop asks for the height each screen, with a limit of 40 frames.
- check: Sheets regenerated after the fix end in the footer.
- evidence: `scripts/qa/tours.mjs`, `scroll()`.
