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

## P4c.1 — A "last minute" tile counted tours leaving soon, and 11 of its 21 were at full price: the sale was on another date
- kind: design
- rule: If a deal page or tile filters tours by a tour-level "next date" and "has a deal", check they're the same departure. Choose the sale's departure first, then show its date, price and countdown together.
- applies_to: other: any catalogue where a sale price belongs to one departure
- packages: none
- assumed: P4a's tile: a tour with a deal whose next date is within 21 days is a last-minute deal, and it ends when that date leaves.
- happened: of 38 tours with a deal on 2026-11-03, the next open departure was on sale for 12 and at full price for 26. The tile's rule said 21 tours were last minute; only 10 had a departure on sale in those 21 days. The other 11 would have promised a discount and shown its date beside a price that date doesn't have.
- why: `wasPriceCents` comes from the cheapest departure with seats and `nextDeparture` from the soonest, and on a card they sit side by side as if they were one.
- fix: `lib/site/deals.ts`: each kind picks one of the tour's sale departures (`saleFor`), and `dealCard` takes price, old price, date and seats from that one. The home's tiles read the same function, so a tile's count is what the page shows.
- check: `tests/unit/discover.spec.ts` holds each kind's rule against the book. `tests/fixtures/discover.spec.ts` checks each link's tab count against the grid.
- evidence: `.cache/qa/p4c/book3.ts`: `{ deals: 38, nextIsOnSale: 12, nextIsFullPrice: 26, oldLastMinute: 21, trueLastMinute: 10, oldLastNotOnSale: 11 }`.

## P4c.2 — `aspect-ratio` with `min-height` widened a map past its column: 18 px of sideways scroll on a Persian phone only
- kind: my-mistake
- rule: If a box with `aspect-ratio` and `min-height` makes a phone page scroll sideways, the ratio is computing the width from the minimum height. Drop the `min-height`, or set `aspect-ratio: auto` below the width where it applies.
- applies_to: other: CSS `aspect-ratio` with `min-height` on a block in a narrow column
- packages: none
- assumed: `min-height` only ever makes a box taller, and a block's width comes from its container.
- happened: `.dest-map { aspect-ratio: 4 / 3; min-height: 18rem }` at 390: 18rem x 4/3 = 384 px wide in a 358 px column. `node scripts/qa/overflow.mjs` reported `DIV.route-map dest-map [-18..366] of 390`. The English sheet showed nothing wrong to the eye.
- why: with `aspect-ratio`, a `min-height` that wins is transferred to the inline axis as a minimum width.
- fix: removed the `min-height`. Below that width the ratio alone gives 268 px of map, which is enough.
- check: the same script reports nothing on the page, and the sweep reports no sideways scroll on any destination.
- evidence: `scripts/qa/overflow.mjs /fa/destinations/norwegian-fjords 390`, before and after.

## P4c.3 — A list query filtered on a computed field returned nothing, silently, and the page showed a heading over a blank wallet
- kind: my-mistake
- rule: If a list service filters raw rows and adds computed fields afterwards, a filter on a computed field matches nothing and throws nothing. Filter after the view is built, and hide a section when its list is empty.
- applies_to: other: `paginate` in this template's services, and any service that decorates rows after querying
- packages: none
- assumed: `marketingApi.coupons({ filter: { status: "active" } })` would filter on the status the result carries.
- happened: 0 coupons. `status` is added by `couponView` after `paginate`, so no raw row had it. The type system had told me, and I had silenced it with `as never`. The sheet showed "Keep a code in your pocket" with nothing under it, found by looking at the 1440 montage, with no test or console error to point at it.
- fix: filter on the view, and render the section only when the list has something, because a heading over nothing is what this page must never show.
- check: `tests/fixtures/discover.spec.ts`: the wallet shows coupons, copies, and shows the rest on request.
- evidence: `.cache/qa/p4c/a-deals-1440.jpg`, frame 4, before the fix.

## P4c.4 — P1.12's fix, tested on a countdown: dropping tabular-nums cures the gaps and makes the digits jump 3 px every second. Each digit hugging a fixed centre line does neither
- kind: design
- rule: If Persian digits tick in a box, don't choose between tabular-nums (gaps) and centred proportional (jitter). Put each digit in half the box: the first aligned to the middle's left, the second to its right. Measure the tens digit between ticks.
- applies_to: other: any two-digit Persian counter ticking in a fixed box, in Vazirmatn
- packages: @fontsource-variable/vazirmatn@5.3.0
- assumed: what I had written in the component's comment and the CSS: proportional digits in a box of fixed width "move nothing but the digits", so P1.12's proposal was the whole fix.
- happened: 60 ticks at 26 px, 600 weight, in Chrome. A tabular: pair 35.1 px always, nothing moves, «۱۱» reads as two separate strokes. B proportional centred, my first version: the look is right, pair 15.8 to 35.1 px, and the tens digit moves up to 3.06 px on a plain second tick, because the pair re-centres as the units digit changes width. That's a twitch, and no layout-shift metric sees it. C proportional in narrow per-digit cells of 0.6em: no shift, but the gaps are still there. D pair anchored to its left: no shift, natural spacing, and «۱۱» sits visibly off-centre. E each digit in half the box, hugging the centre line: tens shift 0, each digit's inner edge never moves, natural spacing, worst off-centre 4.81 px.
- why: Vazirmatn's digits run from 0.289em (۱) to 0.659em (۳), so any layout that centres the pair moves both digits whenever one changes.
- fix: E, in `.countdown-pair`. Only two-digit Persian values use it; Latin stays tabular, and a three-digit day count stays centred, since it changes once a day. P1.12's ticker, which rolls and then rests, is a different case and is still P8's.
- check: `.cache/qa/p4c/digits-test.mjs` printed the numbers; `digits-variants.png` and `digits-variant-e.png` opened at full size. `tests/fixtures/discover.spec.ts` asserts the tens digit's x doesn't change across a Persian tick on the real page.
- evidence: tabular `{tens 0, width 35.1}`; centred `{tens 3.06, width 15.8–35.1}`; narrow cells `{tens 0, width 31.2–33.1}`; anchored `{tens 0, edge 6.11}`; centre line `{tens 0, inner edges 0, off-centre 4.81}`.
- snippet:
  ```css
  .countdown-pair { display: grid; grid-template-columns: 1fr 1fr; width: 100%; direction: ltr; }
  .countdown-pair > :first-child { text-align: right; }
  .countdown-pair > :last-child { text-align: left; }
  ```

## P4c.5 — What a form must do with Persian digits: `Number("۲")` is NaN, and `\d` doesn't match them even with the `u` flag
- kind: design
- rule: If a form takes numbers from Persian keyboards, keep the text exactly as typed and read it through one normaliser when you validate or send. `\d` and `Number` both fail on ۰-۹. `\p{Nd}` matches them. Fold ي and ك in names too.
- applies_to: other: JavaScript number parsing and regular expressions on Persian input
- packages: none
- assumed: a form with `inputMode="numeric"` would give me digits I could read.
- happened: in Node 22 and Chrome: `Number("۲")` NaN, `parseInt("۲", 10)` NaN, `/^\d+$/.test("۰۹۱۲")` false, `/^\d+$/u.test("۰۹۱۲")` false, `/^\p{Nd}+$/u.test("۰۹۱۲")` true, `Number("۰۹۱۲ 345")` NaN. So a good number is reported as an error, in the visitor's own digits. And `"احمدي" === "احمدی"` is false: a name typed with an Arabic keyboard layout doesn't match the same name in Persian letters, so a last-name lookup would miss it.
- fix: `lib/digits.ts`: `toLatinDigits`, `parseWhole` (any digits, any thousands separator: `۱۵۰٬۰۰۰٬۰۰۰`), `normalizePhone`, `normalizeName`. Fields keep what was typed and don't rewrite it under the thumb, and the value is read at validation and at submit.
- check: `tests/unit/discover.spec.ts` for each form. `tests/fixtures/discover.spec.ts` types ۰۹۱۲ alone (refused, focus stays on the field), then `۰۹۱۲ ۳۴۵ 67۸۹`, `۱۵۰٬۰۰۰٬۰۰۰`, ۲, ۱ and ۱۰ through the wizard and reads the lead row: `09123456789`, 150000000, 2, 1, 10.
- evidence: `.cache/qa/p4c/digits-test.mjs`, last block.

## P4c.6 — `flex-wrap` never wraps a `flex-1` child: my call-to-action's words got 87 px and eight lines on a phone, one word a line
- kind: design
- rule: If text beside a button is one word wide at phone width in a wrapping flex row, its `flex: 1` has a basis of 0, so the row thinks everything fits. Give the text a real basis, `flex: 1 1 16rem`, and the button wraps under it.
- applies_to: other: CSS `flex-wrap: wrap` with `flex: 1` children
- packages: none
- assumed: `flex-wrap` means the button drops to its own line when there isn't room.
- happened: `.dest-plan` at 390: icon, text with `flex-1 min-w-0`, and a `white-space: nowrap` button, in a 358 px row. Seen in the Persian phone sheet: the sentence stacked word by word in a column beside the button. Measured in a reduction: `flex: 1 1 0%` gives the text 87 px and 8 lines; `flex: 1 1 16rem` gives it 266 px and 3 lines, with the button on the next line.
- why: a line breaks on each item's hypothetical size, and with a basis of 0 the text's is 0.
- fix: `flex-[1_1_16rem]` on the words, and no media query, so it's right at any width.
- check: `.cache/qa/p4c/flex-test.mjs`, and the phone sheets of a destination and a style page after the fix.
- evidence: `.cache/qa/p4c/dest-fjords-390-fa.jpg`, frame 9, before.

## P4c.7 — Axe at the top of a page with scroll reveals passes what isn't visible yet: 0 findings on the home, 4 serious ones after scrolling through it
- kind: tools
- rule: If a page reveals sections on scroll, an axe run at the top is testing an empty page: text at `opacity: 0` is skipped by the rules that read visible text. Scroll through first, then run it.
- applies_to: @axe-core/playwright@4.14
- packages: @axe-core/playwright@4.14.0, axe-core
- assumed: P4a's check, "no serious or critical at 5 widths", meant the coupon's button was fine.
- happened: same build, same page, 1440: at the top, `TicketCoupon`'s stub has a computed opacity of 0 (its section's `.rise` hasn't started) and axe reports nothing serious. After scrolling through and back, opacity 1 and `label-content-name-mismatch` x4, serious: `aria-label="Copy the code WELCOME10"` over visible text "Copy code". /deals, where the coupons aren't behind a reveal, reported the same 4 straight away, which is how it was found. My first fix, "Copy code {code}", still failed on /deals: the stub's visible text is the code and then "Copy code", so the name has to read in that order.
- why: the rule compares the name with the element's visible text, and text at opacity 0 isn't visible, so there's nothing to mismatch. Colour contrast skips it for the same reason.
- fix: no `aria-label` at all: the button's own words are its name, in both languages. And the suite's axe test and `scripts/qa/discover-axe.mjs` scroll through each page first.
- check: `opacity` and findings printed per run: `home top {opacity: 0} serious: none`, `home scrolled {opacity: 1} serious: label-content-name-mismatch x4`, `deals top {opacity: 1} serious: label-content-name-mismatch x4`.
- evidence: scratch run against the fixture build, 2026-11-03.
- snippet:
  ```ts
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
      window.scrollTo({ top: y, behavior: "instant" })
      await new Promise((done) => setTimeout(done, 40))
    }
  })
  await new AxeBuilder({ page }).analyze()
  ```

## P4c.8 — A comparison table on a phone: a sticky `th` can't stick to the page from inside its scroller, so the heads are a second strip that follows `scrollLeft`
- kind: design
- rule: If a table scrolls sideways in its own box and its heads must stay in view on a page scroll, a sticky `th` won't do it. Keep the real heads for assistive tech and add an `aria-hidden` strip outside the scroller, moved by `translateX(-scrollLeft)`.
- applies_to: other: CSS `position: sticky` inside `overflow-x: auto`
- packages: none
- assumed: I'd have to test which of two ways worked. I wrote it the strip way first and measured the sticky way afterwards, to be able to say so.
- happened: in a reduction at 390, a `th` with `position: sticky; top: 0` inside `overflow-x: auto`: top 300 px before, -600 px after scrolling the page 900. It scrolled away: the scroller is its sticky container, and the scroller doesn't scroll vertically. The labels' `inset-inline-start: 0` does work, because that is the axis the scroller scrolls. Horizontal, in both directions, the head moved by exactly `-scrollLeft`: LTR scrollLeft 150, moved -150; RTL scrollLeft -150, moved +150. So one line serves both, with no RTL branch.
- fix: `.compare-strip`, sticky under the header and zero height, holds a grid with the table's own column widths. Two bugs of mine on the way, both found by tests: the attribute went on the inner window while the CSS read it on the strip, so it never showed; and with `pointer-events: none` only on the window, its invisible wrapper took the clicks on the table's Remove buttons, which Playwright reported as `<div class="container-marketing"> from <div data-compare-strip> subtree intercepts pointer events`.
- check: `tests/fixtures/discover.spec.ts`, at 390 in `/compare` and `/fa/compare`: no page-level sideways scroll, the label's x doesn't move when the scroller does, the strip turns on past the heads, its transform equals `-scrollLeft`, and the table has 3 `th[scope=col]` and more than 10 `th[scope=row]`.
- evidence: scratch reduction, 2026-11-03; the two test runs before and after.
- snippet:
  ```ts
  const follow = () => { strip.style.transform = `translateX(${-scroller.scrollLeft}px)` }
  scroller.addEventListener("scroll", follow, { passive: true })
  ```

## P4c.9 — A climate table stored by Gregorian month, and a Jalali month straddling two: choose one mapping, and put the chart's year in the reader's order
- kind: design
- rule: If data is per Gregorian month and the reader's calendar is Jalali, name each column for the Jalali month that covers most of it, use one list for every picker, say so on the page, and use real days for any date filter.
- applies_to: other: monthly data shown in the Persian calendar
- packages: none
- assumed: P4b's chart was the thing to match, as it stood. It labels each Gregorian month with a Jalali name correctly, and laid out January first it started the Persian year at «دی».
- happened: the mapping by most days is one to one: 12 Gregorian months give 12 different Jalali names, so a picker can't have two chips for one column. «مهر» is October (1 to 22 Oct is Mehr) and «اسفند» is March. But it is a statement about the figures, not the dates: Mehr really runs 23 Sep to 22 Oct, so a link to tours "in Mehr" built from October would miss a week of Mehr and include a week of Aban.
- fix: `monthOrder(locale)` starts at April in Persian, فروردین, and the chart, the destination's chips and the index's picker all read it. A sentence under the figures in Persian says they're October's, the month Mehr mostly falls in. The tours link scans real days for the month's name in the visitor's calendar, so its range is the true Mehr.
- check: `tests/unit/discover.spec.ts`: 12 distinct names, first is فروردین. `tests/fixtures/discover.spec.ts` on the Persian page: chips «مهر» and «اسفند» show the book's October and March figures, the chart has one column of each and runs from فروردین to اسفند, and the link is `from=YYYY-09-2x&to=YYYY-10-2x`.
- evidence: the test above, against `isfahan`'s climate in the book.

## P4c.10 — `react-hooks/set-state-in-effect` follows a `useEffectEvent`: calling one that sets state from an effect is still an error
- kind: not-in-docs
- rule: If lint says "Calling setState synchronously within an effect" on `useEffect(() => event(), [])` where `event` is a `useEffectEvent`, the rule traces through it. For a one-time read after hydration, `useEffect(() => queueMicrotask(event), [])` passes.
- applies_to: eslint-config-next@16.4
- packages: eslint-config-next@16.4.3, eslint@10.14.0
- assumed: moving the state change into a `useEffectEvent` is exactly what that hook is for, so the rule wouldn't apply.
- happened: `Error: Calling setState synchronously within an effect can trigger cascading renders`, pointing at `useEffect(() => restore(), [])`, where `restore` read the session and called `setRef` and a lookup that sets state.
- fix: `queueMicrotask(restore)`. It's a real if small change, the state update leaves the effect's own tick, and I saw no flash from it. A `useSyncExternalStore` is still right for anything that keeps changing; this reads once.
- check: `pnpm lint`, 0 problems after.
- evidence: the lint run before and after, on `src/components/site/track/track-page.tsx`.

## P4c.11 — A "nothing heavy on load" test passed while the page was loading the book: it looked 300 ms after the page was ready, and the response hadn't finished
- kind: tools
- rule: If a test asserts a large file did not load, wait for network idle before reading the list. A response handler that reads the body runs late, so a fixed short wait passes whatever the page does. Prove the test can fail.
- applies_to: @playwright/test@1.64
- packages: @playwright/test@1.64.1
- assumed: `page.on("response")`, a body-size check and a 300 ms wait was the pattern from the earlier phases, and it had passed on every one of my routes.
- happened: in the fixture build, demo mode is on, and the sample list on /track-booking called `bookingsApi.trackSamples()` on mount, which fetches the book. The test passed anyway. I found it only because another test counted 11 heavy responses over 11 visits to the same page with `?samples=1`.
- fix: the product: the list now waits to be asked in demo mode, and `?samples=1` itself counts as asking. The test: `waitForLoadState("networkidle")` and then 400 ms.
- check: a new test asserts no heavy script before the click on "Show the sample bookings" and the list after it.
- evidence: the first run's `every state in the book` failure, `Received: 11`, beside a pass on `nothing fetches the book on mount`.

## P4c.12 — What makes a destination hero hold across 31 photographs: the block highest up needs its own chip, because a scrim strong enough for it turns the photograph to mud
- kind: design
- rule: If a stack of words sits on a photograph, measure each block against the brightest 5% behind it on every photo. The top block gets the least scrim: give it a small chip of its own, not a stronger scrim over the whole picture.
- applies_to: other: words over a set of photographs of unknown brightness
- packages: none
- assumed: one eased scrim, strong enough for the name, would carry the whole block of words.
- happened: 1432 blocks measured on the real page: 39 photographs (31 covers, 8 styles) x 2 widths x 2 languages x 2 modes, each block against the brightest 5% of what's behind it with the words hidden. With the first scrim the name and the tagline held nearly everywhere, and the breadcrumb at the top of the stack fell to 2.63:1 on Cape Town, 2.82 on Amalfi and 2.85 on Santorini: 63 failures at 1440 and 390. One tagline was 4.01 on Wildlife at 390.
- why: an eased scrim is weakest at its top, and the breadcrumb is the highest and the smallest thing in the stack.
- fix: the crumbs get the chip the destination cards' months already have, night at 45%, and the scrim's lower stops went from 0.86/0.80/0.62 to 0.90/0.85/0.66. The top of each photograph stays clear. P4a.8's warning is why the chip won over a stronger scrim.
- check: `node scripts/qa/discover.mjs hero`, after: 1432 blocks, none under 3:1 for the name or 4.5:1 for text. Lowest: name 3.80 (the Beach style at 1440), crumbs 6.39 (Santorini), other text 7.95.
- evidence: `.cache/qa/p4c/hero.log`, before and after.

## P4c.13 — A name that fits one line at any width: its size comes from how many letters it has, and Persian needs a different constant
- kind: design
- rule: If a huge name must never wrap or clip across a set of lengths, cap its font size by `room / (letters x a width per letter)` measured on your own font. Don't reach for `fit-text` code. Keep the check: read the widest line across all of them.
- applies_to: other: a display heading over names of varying length, in two scripts
- packages: @fontsource/instrument-serif@5.3.0, @fontsource-variable/vazirmatn@5.3.0
- assumed: a `clamp()` on viewport width would do it, as it does for a headline.
- happened: "Norwegian Fjords" has 16 letters and "Bali" 4, and they share one rule. With the letter count passed as a custom property the name is as large as its row allows and stops growing at the clamp's top. The constants are 0.46em per letter in Instrument Serif and 0.56em in Vazirmatn. Over all 39 names, both languages, 390 and 1440: one line every time, the fullest line 84% of its row in English and 89% in Persian. No sideways scroll, and letter spacing is 0 in Persian.
- fix: `.dest-name { font-size: min(clamp(...), calc(var(--room) / (var(--name-len) * var(--per-letter)))) }`, in container units on the hero. `overflow-wrap: anywhere` is there for a name nobody has written yet.
- check: `node scripts/qa/discover.mjs sweep` counts the line boxes of every name and compares its width with the row: 156 page loads, none over. `tests/fixtures/discover.spec.ts` at 390 on the longest names.
- evidence: `page loads 156 fullest name line: { en: 0.841, fa: 0.894 }`.
- snippet:
  ```css
  .dest-name {
    --room: calc(100cqw - 2 * var(--gutter));
    font-size: min(clamp(2.75rem, 16cqw, 11.5rem), calc(var(--room) / (var(--name-len) * 0.46)));
  }
  ```

## P4c.14 — A width that transitions from 0 on load counts as layout shift: the tab pill grew on every page, 0.0013 on a Persian phone, and nobody had asked it to move
- kind: design
- rule: If a measured indicator (a tab pill, a slider) has a CSS transition, keep the transition off until it has been placed once. Otherwise it animates in from nothing on every load, and Chrome reports a shift per frame on a width change.
- applies_to: other: JavaScript-measured indicators with `transition: width`
- packages: none
- assumed: P4a's pill only moved when a tab changed. Its comment says "the first paint is already correct and nothing jumps". That's true of the tab behind it: the pill itself still grew.
- happened: `/fa/destinations` at 390: seven `layout-shift` entries from `SPAN.pill-tabs-pill`, its width going 18, 39, 76, 89, 99, 106, 112, 115 px over about 100 ms, totalling 0.00135 CLS. Found by listing each entry's sources, not by the total. English reported 0 at the same width in the same run, and I did not find out why.
- fix: a `data-settled` attribute set two frames after mount, and the transition moved under it. The pill now lands where it belongs, and still slides between tabs. This touches P4a's component, so the home and /tours benefit too.
- check: `node scripts/qa/discover.mjs weight`: `/fa/destinations` at 390 went from 0.00135 to 0.00000, `/fa/deals` at 390 from 0.00133 to 0.00000.
- evidence: `.cache/qa/p4c/weight.log`, before and after, and the sources printed by the scratch script.

## P4c.15 — A hidden child still un-hides its `:empty` parent: a phone-only bar moved the desktop's corner buttons 20 px on load
- kind: my-mistake
- rule: If a `:empty` wrapper reserves no space until it's filled, a child hidden with `lg:hidden` still fills it. Hide the wrapper too at that width, and read the layout-shift sources: the total won't tell you it's the dock.
- applies_to: other: CSS `:empty` with a portal into it
- packages: none
- assumed: `lg:hidden` on the summary bar meant nothing happened at 1440.
- happened: `/plan-a-trip` at 1440: `DIV.dock-column 880->860`, 0.00062 CLS, in English where there's no font swap to blame. The bar portals into `#dock-page-bar`, whose `empty:hidden` stopped applying as soon as the bar was there, display none or not, and the grid gap came with it.
- fix: `.dock-bar { display: none }` from 64rem, as P4b's `tours.css` already does for its own bar. I'd read that rule and not seen why it was there.
- check: `/plan-a-trip` at 1440: 0.00062 to 0.00000 in English, 0.00190 to 0.00000 in Persian.
- evidence: `.cache/qa/p4c/weight.log`.

## P4c.16 — A page whose content is known only after hydration needs a body a screen tall: a skeleton swapping for a shorter empty state moved the footer, 0.0196 CLS
- kind: design
- rule: If a skeleton gives way to something of another height, a shift is counted only for what's in view. Make the body at least a screen tall, so the footer stays out of sight while it decides, and put the empty state inside that height.
- applies_to: other: client-only pages with several end states of different heights
- packages: none
- assumed: replaced elements don't count as a shift, so swapping a skeleton for anything was free.
- happened: they don't count, but what follows them does. `/compare` at 390 with an empty store: 0.0196, five times what anything else on these pages costs, because the footer moved up when the skeleton became the short "nothing to compare" state. A table is a different height again, so no skeleton could match both.
- fix: `.compare-route { min-height: 100svh }`. The states change inside it. A table taller than that pushes the footer down off-screen, where a shift isn't counted.
- check: `tests/fixtures/discover.spec.ts`, reduced-motion test at 390 and 1440; `node scripts/qa/discover.mjs weight`: `/compare` 0.00000 in both languages at both widths.
- evidence: the first run's failure: `/compare at 390, Expected: < 0.01, Received: 0.01961708`.

## P4c.17 — Two stylesheets each defined `.filter-chip`: on the one page that loads both, the selected chip's words vanished at 1.07:1
- kind: my-mistake
- rule: If two page stylesheets define one class and each sets half of a colour pair, a page loading both gets one's text on the other's fill. Grep a class before reusing it, and set text and fill together in every rule.
- applies_to: other: per-route CSS with shared class names
- packages: none
- assumed: `.filter-chip` was one component. Home and destination pages both use it, and moving it into `sections.css` looked like removing a duplicate.
- happened: `home.css`, now `sections.css`, has `[aria-pressed="true"] { background: var(--foreground); color: var(--background) }`. `tours.css`, written a phase later, has its own `.filter-chip` with `[aria-pressed="true"] { background: var(--primary-soft) }` and no colour. The destination page imports both for the map's styles. Result: #fbf8f3 on #e3f4f2 in light, 1.07:1, on the "All 2" chip of any place whose tours can be filtered. A montage shows a chip with a pale label and doesn't look wrong enough to stop at; axe found it. No page before this loaded both.
- fix: the tours rule now sets the text too. The two chips still differ in shape, and a page that loads both takes the later one's: that's reported for P8 rather than merged here, since `/tours` and the home were approved as they are.
- check: `node scripts/qa/discover-axe.mjs dialogs` on `/destinations/kyoto`, light and dark: `color-contrast` gone.
- evidence: axe: `.filter-chip[type="button"]:nth-child(1) insufficient color contrast of 1.07 (foreground #fbf8f3, background #e3f4f2)`.

## P4c.18 — A flex gap isn't a space: "3" and "125 million" were one number to a screen reader, and axe caught it in Persian and not in English
- kind: not-in-docs
- rule: If two spans sit side by side with a flex gap and hold numbers, add a real space between them. The gap is only visual, so text extraction joins them: ۳ and ۱۲۵ read as ۳۱۲۵. Axe's name check may catch it only in some scripts.
- applies_to: @axe-core/playwright@4.14
- packages: @axe-core/playwright@4.14.0, axe-core
- assumed: P4b's map pills had passed axe, so their names were fine.
- happened: `<span class="map-pill-count">۳</span><span>۱۲۵ میلیون تومان</span>` under `aria-label="۳ ۱۲۵ میلیون تومان: ..."`. `label-content-name-mismatch`, serious, 6 pills at 1440 and 2 at 390, on `/fa/tours?view=map`. English passes the same markup, I think because `$` already separates the two: I didn't test that further. P4b's axe list has the map view once, and I can't say from its report which language that ran in.
- fix: one space, in the JSX and in the string the live map writes. No visible change, since a flex container ignores it.
- check: `node scripts/qa/discover-axe.mjs tours`.
- evidence: the axe log before and after.
- snippet:
  ```tsx
  <span className="map-pill-count">{formatNumber(locale, count)}</span>{" "}
  {money(from, { compact: true })}
  ```

## P4c.19 — A parent's `loading.tsx` also wraps its child routes: a destination's document opened with the index's skeleton, and the page jumped 64 px when the real one's marker arrived. I had called it a cold server
- kind: react
- rule: A `loading.tsx` covers every route below it, in the document as well as on navigation. A list with its own skeleton and a detail route under it need a route group, `list/(index)/{page,loading}.tsx` beside `list/[slug]/`. And a number that comes back identical isn't noise: it has one cause, so find it before writing the test around it.
- applies_to: next@16.4
- packages: next@16.4.3
- assumed: my first explanation, written down here as a finding and reported as a known gap: the shift was a cold server pausing on its first request, because it showed up only then, and slow 3G and fast 3G didn't show it. So I made the test request each page first, and it passed.
- happened: the whole suite failed on that test, on a page it had just warmed, with the same 0.0712 to four places. Three separate measurements agreeing that closely can't be a server's mood. I wrote a proxy that holds the document at a chosen byte while everything else comes through. Held just inside `<main>`: nothing, because there's nothing yet to move. Held just before the marker: 0.0712 at 390 and 0.0478 at 1440, every time, on `/destinations/[slug]` only. The document said why: inside `<main>` came `/destinations/loading.tsx`'s skeleton, with no marker, and only after it, inside a `hidden` div, the destination's own skeleton with `<span data-header-tone="photo">`. The bug was mine, the moment I gave both a skeleton. Two more things it was doing: a click from the home went through the wrong page's skeleton, and `body:has()` matches a marker inside `hidden`, so a boundary that hasn't been revealed yet already moved the header. Throttling hid it because a slow line holds the blocking CSS back as well, so nothing paints until the parser is past the marker. A returning visitor with the CSS cached on slow 3G: also nothing, since the marker fits in the first bytes that arrive. It takes a pause in the document on a fast line, which is what a busy or just-woken server does.
- fix: `destinations/(list)/page.tsx` and `loading.tsx`. The marker is now 156 bytes after `<main>` opens instead of 46,553, and the document is 3.2 KB lighter. Of those 46 KB only about 3 were the skeleton: the rest was inline data the server had already written by then.
- check: `node scripts/qa/paused-document.mjs` on 14 pages at both widths, and two tests: the marker within 1,000 bytes of `<main>` on every page that has one, and no index skeleton between the home and a destination.
- evidence: before `MAIN.outline-hidden y116->52`, 0.0712 at 390 on kyoto, ha-long-bay and the Persian kyoto, `y112->40`, 0.0478 at 1440. After, all three 0.0000, and no test warming anything. `/travel-styles/[slug]` and `/tours/[slug]` were never affected: the first has no parent skeleton, and the second's document holds none.

## P4c.20 — Forty-five browser tests passed while a pending booking told its traveler "your seats are confirmed": read each state's words, because no check does
- kind: design
- rule: If copy is chosen by a state, read it once for every state with the page's own text dumped from the browser, and add one assertion per state on what it says. A test that a panel is visible passes whatever the panel claims.
- applies_to: other: status pages, wizards, anything choosing a sentence from a state
- packages: none
- assumed: 11 sample states each reaching a designed page, in two languages, with axe, sheets and a test per state, meant they said the right thing.
- happened: I dumped `innerText` for the first time after everything was green. Pending said "Your seats are confirmed", and it is the one state where they aren't: the words were keyed by the step being waited on, and I'd written that key's copy about the step just finished. Completed said "Have a good trip": a stray `?? "completed"` fallback where I meant "done". A deposit-paid booking listed "Expected Oct 22" on a day already past, with its balance still owed. On a destination page the empty select read "From Choose your city" («از شهرتان را انتخاب کنید»). A Persian countdown read digit by digit: `۰ ۳ days`. "A honeymoon with a beach" drafted a trip to Cappadocia. Each is obvious to a reader, and none shows on a montage.
- why: a montage shows that a block is there, and every assertion I had was about structure. The orchestrator's note about P4b's "0 seats left" said exactly this. I'd still left reading to the end.
- fix: all six, and one regular expression per state in the test, so it fails on the wrong sentence. In the scratch script: `document.querySelector("main").innerText` for each state, on both languages, read top to bottom.
- check: `tests/fixtures/discover.spec.ts`, "every state in the book has a page", asserts each state's words. `tests/unit/discover.spec.ts` asserts a past date isn't called expected.
- evidence: the dumps before the fix: `=== pending pending | WHAT HAPPENS NEXT | Your seats are confirmed`, `=== completed completed | WHAT HAPPENS NEXT | Have a good trip`.

## P4c.21 — A dot that appears on a toggle went beside the label's words, and every toggle pushed them 14 px sideways, on a label a phone had no room to spare
- kind: design
- rule: A mark that comes and goes with a state belongs in space that's already there, such as padding or an absolutely placed slot. Beside the words it takes their room and moves them whenever the state changes.
- applies_to: other: comparison tables, tabs, lists, anything that marks a row on a toggle
- assumed: `display: flex` with a gap, an 8 px dot and the row's name, is how you put a dot beside a word.
- happened: The compare tests and 226 axe runs passed, because neither looks at where words sit. I only found it while working out why my motion sample of the toggle showed four identical frames. That was the sample's fault, since the rows change at once and it had no frame before the click, but reading the markup to find out showed the dot's `display: none` taking 14 px when it came on. So rows with a difference sat 14 px in from rows without one, in the same column, and reserving the space wasn't free either: a label is 108 px on a phone, and "Instant confirmation" already wraps there.
- fix: the dot is `position: absolute` in the label's 12 px padding, 6 px wide, against `inset-block-start: calc(0.625rem + 0.5lh - 0.1875rem)` so it lines up with the first line of a label that wraps.
- check: a test reads the label's text node with a `Range` before and after the toggle and wants the same `left`. The motion sample now has a frame before the click.
- evidence: `.cache/qa/p4c/motion-compare.jpg`, frames 1 and 2.

## P4c.22 — A test's title is a claim: two of mine promised a keyboard, an error state and blocked storage, and their bodies checked none of them
- kind: tools
- rule: Before calling a phase's tests finished, read each title against its body. What a title says and the body doesn't check is worse than no test, because the next reader, and the report, will believe the title.
- applies_to: other: any test suite
- assumed: I had written those cases, since the titles said so.
- happened: "On a phone... a keyboard hides the bar and leaves the field and Next in sight" never opened a keyboard or stubbed one, and DECISIONS said "the test stubs `visualViewport`". "Wrong input in the form, an error state, and blocked storage" only tested wrong input. Both had been green for hours. The real keyboard test's first version failed too, on my own numbers: a 720 px keyboard on an 844 px phone leaves 124 px, which no field under a sticky header fits. The honest case is a phone on its side, 390 tall with a 200 px keyboard. That's also the only case where the field and Next can't both fit.
- fix: `stubKeyboard` is a fake `visualViewport` under `hasTouch` and `isMobile`, with three tests: the last field and Next stay in sight and uncovered, a phone on its side keeps the field, and a short desktop window with no coarse pointer isn't taken for a keyboard. Track got a chunk failure that keeps what was typed and works on retry, and blocked storage. The titles now say what the bodies do. It proves the page's answer to the event, and not that a real keyboard sends it.
- check: `elementFromPoint` on the field and the button, so "in sight" also means nothing sits on them.
- evidence: `tests/fixtures/discover.spec.ts`, "with a phone's keyboard".

## P4c.23 — A format example that could be a real value trips the test against real values: choose one the format can't produce
- kind: design
- rule: When an input's placeholder shows a format, make the example impossible in that format, so it can't be anyone's real value and a "no real data on this page" test can stay strict.
- applies_to: other: reference numbers, codes, any generated identifier with a restricted alphabet
- assumed: `TRV-ABC234` is obviously an example.
- happened: the plain-build test that no booking reference appears on `/track-booking` failed on the placeholder, the first time e2e ran on this page. It isn't a seeded booking, but it matches the reference pattern exactly, so the test couldn't tell it from one. Loosening the pattern would have blinded the test. The generator's alphabet is `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`: no 0, 1, I or O, the characters people misread.
- fix: `TRV-ABC123`. The `1` can never appear in a reference, the example reads naturally, and the test now also asserts it's there, so the pattern's strictness is checked against something.
- check: `tests/e2e/track-samples.spec.ts`.
- evidence: `src/lib/mock/rng.ts:73`.

## P4c.24 — The first 64 KB of a document holds a route's skeleton and the footer: a pause there paints a footer the real page then pushes away, and a test catches it one run in three
- kind: design
- rule: Treat a route's skeleton and footer as painted together, and the real page as arriving later. The page's main column should be a screen tall (less the header) on every route, so the footer starts below the fold before and after. And nothing the page says about itself may move a box that's already there: let the page pull itself into place.
- applies_to: next@16.4
- packages: next@16.4.3
- assumed: after P4c.19 I had a proxy that held the document before the header's marker, and 28 readings of 0.0000, so I reported the pause as dealt with. I'd tested one place a pause can land, and I chose the one that matched the bug I'd just found.
- happened: the orchestrator ran my own CLS test with `--repeat-each` and it failed about one run in three, on a different page each time: 0.0344, 0.0329, 0.0233. The `<div hidden id="S:0">` holding the real page starts at byte 64,381 on `/track-booking` and 64,721 on `/plan-a-trip`, which is where Node's first 64 KB ends. So I held the document there as well, and got those three numbers to four places, every time: `FOOTER.site-footer y598->746` and `y810->` out of view. `/compare` was the worst, 0.2908 at 390, with `<main>` moving 20 px too because a first child's margin collapsed through it. My first fix, `min-height` and `flow-root` on `<main>`, cleared all of those and put 0.0712 back on the home and every destination: with a height, `<main>` became a box Chrome tracks (P4c.27), and `body:has(marker) .site-header { margin-block-end: -64px }` was moving it. So P3.1's way of sliding a page under the header had always been the weak point: it moved everything to make room for one thing. The page should move itself.
- fix: `.site-main { display: flow-root; min-height: calc(100svh - var(--header-h)) }`. `.site-main > :has([data-header-tone="photo"]), .site-main > [data-header-tone="photo"] + * { margin-block-start: calc(var(--header-h) * -1) }`, in place of the header's negative margin. The colour rules stay on `body:has()`, since a colour can't shift anything. Compare's own `min-height: 100svh` (P4c.16) went, and its `loading.tsx` got the heading's box. A short page now has its footer just below the fold, which looks calmer, and the 404 is its own layout.
- check: `scripts/qa/paused-document.mjs` holds at both places, on 18 pages at 2 widths. A test does the same on nine pages at each width, so this no longer depends on the machine pausing. `--repeat-each=10` on the test that caught it.
- evidence: before, 0.0344, 0.0329, 0.0233, 0.0626, 0.2908. After, on 18 pages at 2 widths and both places, 72 readings: all 0.0000 in one run, and in the last, 70 at 0.0000 and two at 0.0001 on `/fa/deals` at 390, `#text` moving sideways, which is the Persian font swap and no box arriving.

## P4c.25 — Freezing "today" for a test run: what looked like one environment variable needed two tests moved, because `NEXT_PUBLIC_` is inlined and a browser clock can't move it
- kind: tools
- rule: A run long enough to cross a day boundary must not depend on the day. Freeze it for the build and the run together, and carry the value beside the build so a run that doesn't rebuild reads the same one. Then look for what needed the day to move, and give that a build where it still can. A test that passes because the thing it tests can no longer happen is worse than a failure.
- applies_to: next@16.4
- packages: next@16.4.3
- assumed: the frozen day already existed, for screenshots, and `nowInstant()` already honoured it (P3.22), so setting it in `run-fixtures.mjs` looked like the whole job.
- happened: three failures on the orchestrator's run all came from crossing 21:00 UTC: static pages from one day and a browser on the next. Reading what would change, two tests set `page.clock` and expect the app's day to follow it. Frozen, `demoToday()` returns the inlined value whatever the clock says, so "a page built long ago" and "a kind with nothing in it today" would fail, or worse, keep passing for the wrong reason if rewritten carelessly. The countdown tests also use `page.clock`, and they're fine: `useSecondNow` reads the real clock, not the day. Nothing else relied on it: the time zone hydration tests still check formatting, and `nowInstant` stamps records on the frozen day as P3.22 intended, so a booking still counts in the KPIs. I also didn't want tests importing the book in Node to read a different day from the build, however they're started, so the day is a file in `.next-fixtures/` that `playwright.fixtures.config.ts` reads too. `next build` wipes that folder, so an unfrozen build can't inherit an old day.
- fix: `scripts/run-fixtures.mjs` freezes to the operator's day. `tests/e2e/earlier-day.spec.ts`, on the plain build where the day can move, holds what needs it: real pages rendered on an earlier day with the browser on the next day and on the day a tour's first date leaves, checking hydration, what's offered and layout shift. `useSeededQuery` given an old seed got its own fixture, `/fixtures/seeded-stale`.
- check: `tests/e2e/earlier-day.spec.ts`, and the suite's first line prints the fixture build's day.
- evidence: `data.spec.ts:259`, `tours.spec.ts:747`, `tours.spec.ts:316` on the crossing, and all three green since. What a stale tour page costs, measured for P8: the book's script on mount, 339 KB raw, where today's page loads none, and a date that has left stays on screen for 0.6 to 0.8 s on localhost, fast 3G and slow 3G, then goes.

## P4c.26 — A shared link put one tour in a three-column table, then the rest: 0.2989 on most loads, and my CLS test had only ever opened the page empty
- kind: design
- rule: A table whose columns are shared among what has arrived must wait for everything it was asked for, or show each column's final width from the start. And a page's CLS test must open it in its fullest state, with the data a real visitor brings. An empty state is the page's easiest case.
- applies_to: other: anything that fills in from several requests
- assumed: `/compare` read 0 at 390 and 1440 in my weight run and my CLS test, and I reported that.
- happened: I found it only while measuring something else, with fresh contexts and a link. `TH.compare-col-head y324->324 h576->362`, tbody `y0->686`: with one tour of three in, `table-layout: fixed` gave that one column everything, so its 4:3 photo stood 576 px tall, then shrank as the others came. 0.0911 with two tours and 0.2989 with three at 1440, 0.1149 at 390. The two tours arrive by separate fetches, so sometimes they land in one frame: 0 on one load and 0.0975 on the next at 390. The `free` slots were counted from what was asked for, not what had arrived, which is why the table had too few columns at all.
- fix: the skeleton stays until all of them are in on first load, and after a visitor has changed the table it stays up while one more comes. `free` counts from the tours present. The CLS test now opens `/compare?tours=` too.
- check: `tests/fixtures/discover.spec.ts`, "reduced motion", which now opens the filled page, and `--repeat-each=10` on it.
- evidence: before 0.0911, 0.2989, 0.1149, 0.0975. After 0.0000 on all, 16 readings across 2 widths, fresh and decided.

## P4c.27 — Chrome tracks a box's top edge whether it paints anything or not: an invisible flex column growing upward cost 0.0744, and `visibility: hidden` is the one thing that stops it
- kind: tools
- rule: A layout container with nothing painted still counts as moving if its start edge moves. If it must grow, either pin its start edge or set `visibility: hidden` on it and `visible` on its children: Chrome's tracker skips hidden boxes, and the children paint and take focus as usual.
- applies_to: other: Chrome's Layout Instability API
- assumed: P3.3 had dealt with the dock: the corner buttons ride on a transform for exactly this reason, and the column is empty on most pages.
- happened: on a first visit at 390, on any page with a bar in the dock: `DIV.dock-column y732->576 h112->268`, 0.0744, when the consent card arrived at about three seconds. Nothing visible moved: the bar stayed put, and the card arrived above it. Only the transparent column's top edge changed. On other pages the column was empty, so it had no area and didn't count, which is why every page without a bar read 0. All of this phase's tests set consent as decided, so they couldn't see it. The same rule explains P4c.24: an empty `<main>` with no height was never tracked, and giving it a height made it count.
- fix: `.dock-column { visibility: hidden }`, `.dock-column > * { visibility: visible }`.
- check: a test with no consent decided, on two pages with a bar, waiting for the card.
- evidence: 0.0744 before on `/plan-a-trip` and a tour page at 390, 0.0000 after.

## P4c.28 — `truncate` on the date, in the row that exists to show dates, and I opened the sheet that showed it and passed it
- kind: design
- rule: In a chip holding two facts, decide which one the row is for and never cut that one. If a column can't hold both on a line, stack them, on every chip in the row so one long value can't make its chip taller than the rest.
- applies_to: other: comparison tables, date pickers, any narrow column with two values
- assumed: `truncate` on the flexible part and `shrink-0` on the price is the standard way to fit a row.
- happened: at 390 in Persian the "next departures" chips read «۳۰ آ…», «۲۲ ا…», «۷ فر…» while the price kept its room: a date you can't read, in a row whose only job is the date. Long Jalali months make it worst, but it wasn't only Persian. It's in `compare-390-light-fa.jpg`, which I opened at full size and reported as fine. The orchestrator saw it in the same picture. I was looking at the sticky strip and the labels, and a sheet shows what you look for. The text dump wouldn't have helped either: an ellipsis from CSS isn't in the text, so the page's words read whole.
- fix: stacked below 1024, date above price, on every chip at one height. From 1024 a column is at least 227 px and both fit on a line. No `truncate`.
- check: a test at 390 and 768 in both languages: the text equals `formatDay` of the date in the departure's id, the words' `Range` is inside the chip, nothing overflows, and every chip is one height. Looked at in `chips-390-fa.png` and `chips-1024-fa.png`.
- evidence: 12 chips at each width, 0 cut, one height: 52 px in English, 53 in Persian, 44 from 1024.

## P4c.29 — I explained two odd contrast readings as "a frame with no hero painted". When the script finally kept the picture, the hero was perfect: it had read the words against themselves
- kind: tools
- rule: When a measurement looks wrong and won't repeat, make the tool keep what it measured before you explain it. A guess written down reads like a finding, and the next reader can't tell the difference.
- applies_to: other: any measuring script that changes the page first
- assumed: two runs read about 1.0 on every block of one page and then of three, and I wrote in the report that a value that low "can't be a photo, so a frame with no hero", and that it might be the skeleton bug. Fixing that bug seemed to help, since the next run had none.
- happened: I'd changed the script to save the picture and read the page again. On a later run it caught one: Kyoto, the first page in the run, 1.26, 1.00, 1.03, then "all clear" on the second reading. The picture shows the hero fully painted, the scrim right, and the words still there. The script hides the words, waits 60 ms and shoots what's behind them. This time they hadn't gone, so white was read against white. So the skeleton had nothing to do with it, the page was never wrong, and my sentence was wrong twice. The one thing the guess got right was that it was too low to be a real reading. The second reading is what kept the result honest, and the saved picture is what told me why.
- fix: no `transition` while measuring, and wait until the words' computed colour really is transparent, then two frames, instead of 60 ms.
- check: the script still reports any low first reading and keeps the picture. The run after the fix had none.
- evidence: `.cache/qa/p4c/hero-odd-1.png`. 1432 blocks: lowest name 3.80:1, crumbs 6.39, text 7.95.

## P4c.30 — A background run reported "stopped" and kept going for 42 more minutes: two proofs shared one port, and 8 e2e tests failed on a server that wasn't the one they were written for
- kind: tools
- rule: A stop is a claim, not a fact. Before a long run, look for the process, by command line, and refuse to start if one is there. A run that starts its own server must then prove it's talking to that server: a failed start in the background is silent, and the run goes on against whatever answers.
- applies_to: other: any chain of steps run in the background on Windows
- assumed: after the laptop slept I stopped the old chain, the tool said "Successfully stopped task", and I started a new one that opened with `stop-6602`.
- happened: only the first steps of the new run could be believed. The old script was still alive. When my `stop-6602` took its server away, its axe step died and it went on to its next step, a whole fixture suite, whose own server took :6602. Five minutes later the new run's `pnpm start:test` died with `EADDRINUSE` into a log nobody was reading, and its next line waited until :6602 answered, which it did. So the pause test, the weight run and e2e all ran against a fixture build. The paused test still looked fine. e2e read 8 failures, and those were the clue: `[data-demo-trigger]` on the plain page, demo references in `/track-booking`, and all six tests that move the day, because a frozen build can't move it. Each one is true of the wrong server and none of the right one. Had I read only the count, I'd have gone looking for a bug in the app. Then the new run's `stop-6602` took the old suite's server away, and its own suite got 76 passed, 140 failed, mostly `ERR_CONNECTION_REFUSED`, in a log both had opened. I didn't establish what stopped the second server. I have one guess, that the old run's exit at 09:38 took it down, and I'm writing it down as a guess.
- fix: the final run lists processes by command line first and aborts if another is alive, aborts if :6602 answers before it starts a server, checks the server's own log says Ready with no `EADDRINUSE`, and checks a plain server has no `/fixtures/blank`. Its logs have a folder of their own. And the guard needed the same doubt: my first version printed "alone" without having looked, because `powershell.exe` isn't on this bash's path and an empty answer reads as nobody there. It uses the full path now, refuses if it can't look, and I checked that its query does find a run that's going. Stopping that first try with `taskkill /T` left its `eslint` child alive, so after a stop, look again.
- check: `.cache/qa/p4c/final/`: that run's first line says "alone", and nothing in it was refused.
- evidence: `server-plain.log` at 09:01:57, `EADDRINUSE`. The old chain's output: "suite 08:56, exit 1 09:38", after a stop at 08:55:44. The same `src/` alone on the port, an hour later: e2e 46 passed, the suite no refused connection.

## P4c.31 — "The shell is ready" says nothing about the page: a test measured where to scroll while the page was still in React's hidden div, read 0, stayed at the top, and waited 30 s on a map nobody had asked for
- kind: tools
- rule: Before reading a position, wait for that element to be visible, not just attached. `locator.evaluate` waits only for the element to exist, and a streamed page exists in a `<div hidden>` for a few hundred ms before it's on screen, where every rect reads 0 and no error says so. A signal from the shell can't stand in for it: the shell hydrates on its own.
- applies_to: next@16.4
- packages: next@16.4.3, @playwright/test@1.64.1
- assumed: `visit` waits for `[data-dock][data-ready]`, and P4b's tests took that to mean the page had arrived. Three of them then read `#itinerary`'s top, and a fourth `[data-tour-after]`'s, to know where to scroll.
- happened: "no WebGL: the still, a note, and nothing broken" failed once in a whole suite, `[data-map-failed]` not found, then passed 15 times of 15 when repeated. That could have been called a flake and left. The code said the note appears the moment the map mounts, so the map had never mounted, so `useMapWanted` had never fired, so the box had never come near the screen. I wrote a probe that does what the test does: 1 load of 25 read `top: 0` from inside `[hidden]`, against 1732 on the rest, and the page stayed hidden for 226 to 345 ms after the element existed. None in 75 more loads, on a cold cache or with the CPU slowed, so plain slowness isn't what brings it. Then I followed it on the same pages: the test's value is -100, the wheel doesn't move, and after 30 s it's `scrollY: 0`, `data-status: still`, no note, the exact failure. On that same page, scrolling to the value read after waiting for "visible" brought the note straight away. Three loads of six did this on a server just started, so it's more likely early in a server's life, and I don't have a figure for how much. The app is fine: a person can't scroll to a hidden page. And the sticky column's test had a quieter version: it scrolls in a loop up to that top, so a read of 0 would have run no loop and checked nothing.
- fix: `topOf(page, selector)` in `tests/fixtures/tours.spec.ts`, waiting for visible and then reading, at all four places. The other tests that measure a place are safe for a reason I checked rather than assumed: the home and the fixtures have no `loading.tsx` to stream past, and `discover.spec.ts` scrolls with `scrollIntoViewIfNeeded`, which waits.
- check: the four tests with `--repeat-each=10`, each on a server just started.
- evidence: `.cache/qa/p4c/final/hidden-chain.log`, `.cache/qa/p4c/hidden-rect.mjs`. Afterwards, with `topOf`, the tests that read a place or wait on the map, ten times each: 99 passed, 1 skipped on its guard for the tile server..

## P4c.32 — `([entry]) =>` on an IntersectionObserver reads the oldest change, not the current one: a visitor who scrolled during hydration got a still map for good, and only a repeated test that wasn't about this caught it
- kind: not-in-docs
- rule: An `IntersectionObserver` callback gets every change since its last delivery, oldest first, even for one target. Never destructure the first. Use `entries.some((entry) => entry.isIntersecting)` for "has it been in view" and `entries.at(-1)` for "is it in view now". An observer that disconnects or waits on `isIntersecting` has only this one chance: it reports changes, so a missed "in view" isn't said again while the thing stays in view.
- applies_to: other: IntersectionObserver in any browser
- assumed: one target gives one entry, so `([entry])` is just shorter. Every example I remembered reads that way, and I wrote it, or kept it, in ten places since P3.
- happened: I repeated four tests ten times each to prove another fix (P4c.31), and "the live map" failed two of ten with the tile server answering. The trace showed no tile request and no map chunk at all, on a page scrolled right to the map, with no failure note: `wanted` had stayed false. So I ran the test's steps in a loop with `IntersectionObserver` wrapped, and on run 33 of 40 had it: `observed` route-map, `fired: [{ hit: [false, true] }]`, never disconnected. One delivery with two changes, because the wheel moved the page before the first was delivered. `([entry])` read `false`. It never fired again, since the box stayed in view, and a wide screen has no button for the map, so the visitor keeps the still one until the box has gone more than 600 px off screen and come back, which follows from how the observer reports and which I didn't test. React had the node, so it wasn't hydration. Once I knew what to look for it failed every time, by delivering "not in view" only with the next change: the map stayed still, and `/tours` stayed at 12 cards with the sentinel in view. I reproduced those two. The same line in the other eight reads the same way and I fixed them from reading them: the hero or the globe paused while on screen (or, `[true, false]`, left running off it), the count-up never counting, a footer's and a lazy section's load never starting, compare's strip and the search console left in the wrong state. The whole suite had passed 216 of 216 an hour before. It passes most of the time: 1 run in 40 in the loop.
- fix: all ten, by what each one means. An ESLint `no-restricted-syntax` selector on `new IntersectionObserver(([...]) => ...)` so the next page can't write it. `ResizeObserver`'s `([entry])` is fine and stays: it gives one entry per target per delivery, the latest.
- check: two tests in `tests/fixtures/tours.spec.ts`, "an observer that reports two changes at once", both of which fail on the old build, and the rule, tried on a file that breaks it.
- evidence: `.cache/qa/p4c/final2/live-probe.log`, `.cache/qa/p4c/final2/observer-old-build.log`. After the fix, 32 runs of the loop reached the tour's map and all 32 were ready, but none happened to get a delivery of two and the rate was 1 in 40, so that loop alone proves little: the two tests are the proof.

## P4d.1 — `lang="fa-Latn"` on one italic word set it in the sans: `[lang^="fa"]` took it for Persian
- kind: design
- rule: If a foreign word in a heading looks like the wrong font, ask CDP `CSS.getPlatformFontsForNode`. A `lang` on an inline word can match your language rules: don't tag it with one your CSS keys on.
- applies_to: other: per-language type rules on `[lang^=...]`
- packages: next@16.4.3, @fontsource/instrument-serif@5.3.0
- assumed: `<em lang="fa-Latn">kārvān</em>` was the honest markup for a Persian word in Latin letters, and it would inherit the heading's font.
- happened: the word rendered in Geist, 6 glyphs, in the middle of an Instrument Serif title, and pulled the whole Persian font file onto an English page. On a contact sheet it read as "a bold word".
- why: `globals.css` sets type per language on `[lang^="fa"]` (P1), and BCP 47's `fa-Latn` starts with `fa`. The rule is right for every Persian block and wrong for a romanised word.
- fix: no `lang` on the word. The heading's language is the page's.
- check: `CSS.getPlatformFontsForNode` on the word and on the title, in `tests/fixtures/editorial.spec.ts`: every glyph from Instrument Serif or its accented file, and no Vazirmatn file fetched on `/about`.
- evidence: before: `word fonts [["Geist",true,6]]`, `title fonts [["Instrument Serif",true,15],["Geist",true,6]]`, and `vazirmatn_arabic_wght_normal` in the page's font requests.
- snippet: <em lang="fa-Latn">kārvān</em> → <em>kārvān</em>

## P4d.2 — A serif's Latin file has no `ā`, `ğ` or `ş`: those letters come from Georgia, one by one, with no error
- kind: design
- rule: If a headline has an accented letter, check it's in the file you load: fontsource's `latin` stops at U+00FF. Add `latin-ext` as its own `@font-face` with a `unicode-range`, so only pages using it pay.
- applies_to: other: subsetted web fonts, @fontsource/*
- packages: @fontsource/instrument-serif@5.3.0, next@16.4.3
- assumed: "Instrument Serif" covers Latin, and `ā` is Latin.
- happened: the template loads only `instrument-serif-latin-*.woff2` through next/font. `ā` (U+0101) and `ğ` (U+011F, in `Beyoğlu`) aren't in that range, and the stack's next family drew them.
- why: fontsource splits a face by Google's unicode ranges. `latin` is U+0000-00FF plus a few symbols; Extended-A is in `latin-ext`.
- fix: `"Instrument Serif Ext"` in globals.css, normal and italic, from `public/fonts`, added after the main family in `--app-display`, with `unicode-range` on it. `/about` preloads the italic on the English page only, with React's `preload()`.
- check: `/tours` fetches no `instrument-serif-latin-ext` file and `/about` does, and the word's glyphs report Instrument Serif. Tested in `tests/fixtures/editorial.spec.ts`.
- evidence: the two files are 11.6 KB and 12.4 KB. Font requests on `/tours` list four files, none of them `latin-ext`.
- snippet: @font-face { font-family: "Instrument Serif Ext"; src: url("/fonts/instrument-serif-latin-ext-400-italic.woff2"); font-style: italic; unicode-range: U+0100-02BA, ...; }

## P4d.3 — Hiding a grid's first child with `:empty` moves the next into its track: a story ran in a 17rem strip
- kind: design
- rule: If a sidebar can be empty, change the grid when it is (`.grid:has(.side:empty)`). `display: none` on the sidebar alone auto-places the main column into the sidebar's narrow track.
- applies_to: other: CSS grid with an optional sidebar
- packages: next@16.4.3
- assumed: `.article-side:empty { display: none }` was all a post with no table of contents needed.
- happened: a post with one heading has no contents list, so the text fell into the 17rem first track at 1440, and every other column stayed empty beside it. It also showed the second bug at once: `.longform ul` reached into the gallery's and the tour cards' lists and drew a bullet beside each photograph.
- fix: `.article-grid:has(.article-side:empty) { grid-template-columns: minmax(0, 1fr) }` with a centred 56rem column; list rules scoped to `.longform > ul`.
- check: the sheet of `/journal/three-days-in-isfahan` at 1440, before and after. The sweep reports the fullest line at 1440 in each language.
- evidence: `.cache/qa/p4d/j2.jpg`, from the first build: a column about a quarter of the screen wide, with bullets beside the gallery.
- snippet: .article-grid:has(.article-side:empty) { grid-template-columns: minmax(0, 1fr); }

## P4d.4 — A count-up caught mid-run read 4.0 against the footer's 4.5: compare numbers from the HTML, not a screenshot
- kind: tools
- rule: If a page's number disagrees with another's in a screenshot, read the HTML first: a count-up shows every value on its way. Test agreement on the server's text, which holds the final digits.
- applies_to: other: count-up animations and contact sheets
- packages: next@16.4.3
- assumed: the sheet showed About's stats as they were, so `summary.average` must differ from the footer's weighted rating.
- happened: frames taken as the band scrolled in showed `578`, `4.0` and `16`. `curl /about` said 644, 4.5 and 18, the same as the home and the footer.
- why: `CountUpLite` starts when it comes into view and runs for 1.4 s, and the sheet's 600 ms wait lands inside that.
- fix: no product change. The test reads `page.request.get(path)` with tags stripped, for About and the home, and compares digits.
- check: `tests/fixtures/editorial.spec.ts`, "its numbers are the home's and the footer's, to the digit".
- evidence: `curl -s /about`: `644 travelers on our trips 4.5 average from 880 reviews 18 guides of our own 26 countries, across 31 places`.
- snippet: const text = (await (await page.request.get("/about")).text()).replace(/<[^>]+>/g, " ")

## P4d.5 — Legal text stays true when its tables come from the code and a test reads the source
- kind: design
- rule: If a legal page lists what the code does (keys, hosts, refund tiers), draw that part from the code and test it against the source. Have the rest written by someone who must open each file.
- applies_to: other: privacy and cookie pages in a template
- packages: next@16.4.3
- assumed: "Press Reset and your demo data is gone" and "195 photographs are CC BY-SA", as my brief to the writer said.
- happened: Reset clears only `karvan:demo-data`, so a trip being planned and an alert's address survive it. `karvan:tours-position` and `karvan-saved-searches` keep the search words from the URL, so they count as a person's own words. `credits.json` says 194, not 195. The consent card says Preferences "remembers your currency and language", and neither depends on that switch.
- why: a brief is a summary, and a summary of code goes stale the moment it's written. Only reading the code for each sentence caught these.
- fix: Privacy and Cookies say what's true, the refund, storage and third-party tables are generated, and `tests/unit/legal.spec.ts` fails if a `karvan-*` key or a fetched host in `src/` isn't listed, or if `document.cookie` or an analytics call appears.
- check: `pnpm test:unit`, `legal.spec.ts`: "every key the template writes is listed, and every listed key exists".
- evidence: 21 keys listed, 8 of them marked as holding a person's words; one outside host.
- snippet: for (const match of text.matchAll(/["'`](karvan[-:][a-z-]+)["'`]/g)) found.add(match[1])

## P4d.6 — A table of contents with nothing to list: 12 of 18 posts had one heading, 29 of 30 help articles none
- kind: design
- rule: Before building a reader's tool on content, count what it will read. A contents list needs about three headings a page. If the writing wasn't done for it, add the headings as data.
- applies_to: other: long-form pages with a table of contents
- packages: next@16.4.3
- assumed: the brief asks for a table of contents, the posts have headings, so it would appear.
- happened: `ArticleToc` returns nothing under two entries, correctly, and the first sheets looked fine, because a page without one simply has no contents list. The test for a short last section reported `skipped` on the post I'd chosen, which is what made me count.
- why: the posts were written in P2a for reading, about 400 words each, before anything needed to navigate them.
- fix: section headings written into every post (at least 3) and help article (at least 2), in both languages, as data. A unit test now requires them, with words under each.
- check: `tests/unit/legal.spec.ts`, "every story and help article has a contents list worth having".
- evidence: heading counts per post before: 1 on 12 posts, 2 on 6. Help articles: 0 on 29, 2 on 1.
- snippet: for (const post of journalPosts) check(post.slug, post.blocks, 3)

## P4d.7 — A page's `noindex` and the registry disagreed: `sitemap.xml` listed /compare and /track-booking
- kind: my-mistake
- rule: If a sitemap comes from a route registry, test it against each page's real meta tag, not against the registry. Follow every URL to a 200 whose canonical agrees and which has no `noindex`.
- applies_to: next@>=15, other: sitemap.ts from a route list
- packages: next@16.4.3
- assumed: `sitemapRoutes()` filters on `noindex`, and P4c had marked those two as `noindex` in `pageMeta`, so they couldn't be in the sitemap.
- happened: P4c set `noindex: true` in the pages' metadata and nothing in `routes.ts`, which still said `noindex: false` for the whole Site group. Both sources were each right about themselves.
- fix: `noindex: true` on the two registry rows. `node scripts/qa/editorial.mjs map` fetches each URL on `next start` and reports status, canonical and any `noindex`.
- check: `sitemap.xml` has no `/compare` or `/track-booking`, and the map mode reports 0 bad.
- evidence: `tests/fixtures/editorial.spec.ts`, first run: `Expected pattern: not /\/fixtures|\/compare|\/track-booking|.../`.
- snippet: site({ id: "site.compare", path: "/compare", phase: "P4c", status: "built", noindex: true })

## P4d.8 — A hero's words ran through the caravan it was about: the crop and the lead's width decide where it lands
- kind: design
- rule: If a photo's subject is a band across the middle, put the words below it on purpose: crop to lift it, and widen the lead so the block is shorter. Judge the first screen, not the contact sheet.
- applies_to: other: text over a photograph
- packages: next@16.4.3
- assumed: the destination hero's approach, words at the foot over a scrim, was enough for any wide landscape.
- happened: at 1440 the title sat exactly on the camels, each letter crossing one, and it looked like two pictures fighting.
- fix: `object-position: 50% 100%` lifts the caravan, and a lead 54rem wide takes four lines instead of five. The hero uses `.dest-hero`'s one mask and scrim, so it also fades into the page in either mode. On a phone the block is too tall for this, so the words keep to the scrim.
- check: `node scripts/qa/editorial.mjs hero`, the brightest 5% behind each block: title 7.41 and lead 12.99 at 1440; title 5.00 and lead 11.06 at 390, in English.
- evidence: `.cache/qa/p4d/z-about-hero.png` before, `y-about-en.png` after.
- snippet: .about-hero-photo { object-position: 50% 100%; }

## P4d.9 — "On approach" was on load on a short page: a 600 px margin put 315 KB of map on /contact
- kind: my-mistake
- rule: If code loads on approach with a generous margin, measure a short page too: the margin may already include the section at load. A map nothing depends on should wait until it's in view.
- applies_to: maplibre-gl@>=5, other: IntersectionObserver rootMargin
- packages: maplibre-gl@6.16.0, next@16.4.3
- assumed: `useMapWanted`'s margin was right for any page, as it had been for tours and destinations, whose maps are thousands of pixels down.
- happened: `/contact` at 1440: JS +315.5 KB against +22.2 at 390.
- why: a 900 px screen plus 600 px of margin reaches 1500 px, and the map's section starts above that. On a phone the hook waits to be asked, so only the wide screen showed it.
- fix: `useMapWanted(box, ahead)`, default unchanged, and `ahead="0px"` on contact, on About and in stories. The still is there the whole time, so waiting costs nothing to look at.
- check: `node scripts/qa/editorial.mjs weight`, `/contact` at 1440, before and after: `docs/PROGRESS.md`, P4d.
- evidence: before: `/contact 1440 js + 315.5`, `/contact 390 js + 22.2`.
- snippet: const [wanted, setWanted] = useMapWanted(box, "0px")

## P4d.10 — A Persian lead wrapping one line more after the font swap moved a page 28 px: 0.0167, cold loads only
- kind: design
- rule: If a Persian page's CLS is large on some fresh loads and zero on others, look for a short block whose line count changes at the swap. Hold it with `min-height: 2lh`. Measure with the cache off.
- applies_to: other: Persian web fonts with font-display swap
- packages: next@16.4.3, @fontsource-variable/vazirmatn@5.3.0
- assumed: P4a.18's and P4c's font swap, about 0.003, was the whole cost of Persian text.
- happened: `/fa/legal/terms` at 1440: 0.0167 on two of four loads with the cache off, nothing on the others. Sources: the article grid 398→426, and the row under the lead 306→338.
- why: Vazirmatn isn't preloaded, and the fallback is narrower on this lead, so it fits one line and then needs two. Which load shows it depends on whether the font lands before first paint.
- fix: `[lang^="fa"] .article-dek { min-height: 2lh }`.
- check: the same four cold loads: `[[],[],[],[]]`, no shifts at all.
- evidence: `{"v":0.0167,"s":["DIV.container-marketing arti 398→426 h502→474","DIV.flex flex-wrap items-cen 306→338"]}`.
- snippet: [lang^="fa"] .article-dek { min-height: 2lh; }

## P4d.11 — Printing a dark page: black margins and an announcement bar, though I'd listed everything to hide
- kind: design
- rule: If a printed page has dark margins, set the `html` background white as well as the body. Hide everything beside `main` with `body > :not(main, :has(main))`, not a list of what you know about.
- applies_to: other: @media print on a themed site
- packages: next@16.4.3
- assumed: `body { background: white }` and a list of the header, the footer and the dock were a print stylesheet.
- happened: looking at the real PDF in dark mode: black margins on all four sides of every sheet, the announcement bar across the top of page one, and Persian letters cut where they met the box's edge. `emulateMedia("print")` and a check of those selectors had passed.
- why: `@page` margins show the root's background, and the announcement isn't inside the header. Zero inline padding put connected letters on the edge of the clip.
- fix: `html:has(.legal-page), body:has(.legal-page) { background: white }`, `body:has(.legal-page) > :not(main, :has(main)) { display: none }`, `padding-inline: 1.5mm`.
- check: `node scripts/qa/editorial.mjs print`, four PDFs from dark and light in both languages, rendered through `scripts/qa/pdf-png.mjs` and opened.
- evidence: `.cache/qa/p4d/print-sheet.jpg`.
- snippet: body:has(.legal-page) > :not(main, :has(main)) { display: none !important; }

## P4d.12 — What long Persian reading needed, measured: its own size, far looser leading and a shorter measure
- kind: design
- rule: If Persian long-form reads cramped, don't flip the English: set size, leading and measure per language through custom properties on `[lang]`, and measure characters per line in both.
- applies_to: other: Persian long-form type, Vazirmatn
- packages: @fontsource-variable/vazirmatn@5.3.0, next@16.4.3
- assumed: a slightly smaller Persian size on nearly the English measure would read the same, as 37rem to 41rem looked proportional.
- happened: the sweep's reading of the fullest paragraph at 1440: English 76 characters a line on 41rem, Persian 82 on 37rem. Persian letters are narrower once joined, so a line that looks the same length holds more. Also: no italic to lean on (P1.11), no drop cap, since a joined letter can't be lifted, and quote marks that must be « » with no hanging indent.
- fix: `--lf-measure: 34.5rem` for Persian, leading 2.05 against 1.7, quote marks from `--lf-quote-open`, `text-indent` only in English, a drop cap only when the page asks for one, and it asks on English.
- check: `node scripts/qa/editorial.mjs sweep` prints the fullest line per language, over all 18 posts and 30 articles: see `docs/PROGRESS.md`, P4d, for the final figures.
- evidence: before: `fullest characters per line at 1440: en 76, fa 82`. After: `en 76, fa 76`, over all 192 loads.
- snippet: [lang^="fa"] { --lf-size: 1.0625rem; --lf-leading: 2.05; --lf-measure: 34.5rem; --lf-quote-open: "\00AB"; --lf-quote-close: "\00BB"; }

## P4d.13 — `map.remove()` with a request out throws "The workers were terminated while a message was in flight"
- kind: not-in-docs
- rule: If a page error says "The workers were terminated while a message was in flight", `map.remove()` rejected what was pending. It's harmless: filter that one message on `unhandledrejection`.
- applies_to: maplibre-gl@>=5
- packages: maplibre-gl@6.16.0
- assumed: `map.remove()` after a failed style or a page leaving is clean.
- happened: one load in 192 in the sweep, with the tile server blocked: `pageerror: The workers were terminated while a message was in flight`. UpFork's lessons have nothing on it (`search_lessons` with the exact text: total 0).
- why: inferred from the message and from when it appears. The worker's actor rejects pending calls when it's torn down, and the promise belongs to MapLibre.
- fix: a module-level `unhandledrejection` listener in `karvan-map.tsx` that calls `preventDefault()` for exactly this message and nothing else. From reading it, not from reproducing it on demand: one in 192 doesn't repeat on request.
- check: the sweep's problem list on the final build: see `docs/PROGRESS.md`, P4d.
- evidence: `.cache/qa/p4d/final/sweep.log`, first run: `1440-light-fa: The workers were terminated while a message was in flight.`
- snippet: window.addEventListener("unhandledrejection", (event) => { if (String(event.reason?.message ?? event.reason).includes("workers were terminated")) event.preventDefault() })

## P4d.14 — Axe's one finding in 360 runs was a moment: the logo halfway through the header's slide back, with 2 px of it on screen
- kind: tools
- rule: If axe reports target-size on a sticky header's logo only sometimes, read the box at the moment axe ran. After a scroll to the top the header slides in for about 300 ms. Wait until it's on screen and still before running axe.
- applies_to: @axe-core/playwright@>=4.10
- packages: @axe-core/playwright@4.14.0
- assumed: `waitForTimeout(350)` after scrolling back was long enough, as it had been for P4c's run, one page at a time.
- happened: with three contexts in parallel: `target-size .site-header__logo: partially obscured (smallest space is 97.4px by 2px)`, on one page at 390.
- why: reproduced by waiting 0, 100, 200, 350, 500, 800 and 1500 ms after the jump: at 100 ms the logo's top is at y=-2 and clean again from 200 ms on, where it's on its way to y=62. A loaded machine stretches that past a fixed wait.
- fix: no product change. The script and the suite wait until the logo is on screen (`y >= 0`) and at the same place 200 ms apart. My first version only asked for stillness, and the second full run reported the same finding: on a loaded machine the header can sit hidden, perfectly still, before it starts to move. So the wait had to say what "finished" looks like.
- check: `node scripts/qa/editorial-axe.mjs`, the whole matrix again: see `docs/PROGRESS.md`, P4d.
- evidence: `{"y":-2,"over":"SPAN.line-clamp-2"}` at 100 ms, `{"y":62,...} clean` from 350 ms.
- snippet: await page.waitForFunction(() => new Promise((done) => { const y = () => logo.getBoundingClientRect().y; const first = y(); setTimeout(() => done(first === y() && first >= 0), 200) }))

## P4d.15 — On Windows the server's command line says `next" start`, so "stop whatever matches next start" stopped nothing, and the next run tested an old server over a new build
- kind: tools
- rule: Before a run, check the server's own log for Ready and no EADDRINUSE. On Windows pnpm's shim quotes the path, so `next start` doesn't match the process that holds the port: match `next.{0,6}start`, and prove nothing answers before starting.
- applies_to: next@>=15, other: Windows, pnpm's shim
- packages: next@16.4.3
- assumed: my runner's `$_.CommandLine -match "next start|playwright"` was the same guard as P4c.30's, and it printed nothing, which read as nothing to stop.
- happened: the command line is `node "...\node_modules\.bin\\..\next\dist\bin\next" start -p 6602`. The old server lived on through a rebuild, the new `next start` failed with `EADDRINUSE` in a log nobody read, and the sheets came back with `500 /_next/static/chunks/2a1ssauxzjmna.css` and pages that looked fine.
- why: an old `next start` keeps its old manifest in memory and reads the new `.next` from disk (P1.5), so its HTML answers 200 and asks for chunks it can't serve.
- fix: the pattern above, an abort if anything answers on the port before the server starts, and an abort unless this run's own log says Ready. Only what the run's `PROBLEMS` line caught: the first version of the script reported success on the server it wasn't talking to.
- check: `.cache/qa/p4d/final2/status.log`: `server is this run's`, and no 5xx in any proof's problem list.
- evidence: `.cache/qa/p4d-server.log`: `Error: listen EADDRINUSE: address already in use :::6602`. Process list: PID 12880 from 7:23 PM holding the port at 8:30 PM.
- snippet: $_.CommandLine -match "next.{0,6}start|playwright"

## P4d.16 — A drawer's text opened already scrolled: focus landed on the first control, halfway down, and the role's first lines had gone before anyone read them
- kind: design
- rule: If a drawer or dialog holds text above its controls, give it an initial focus at the top. A focus trap sends focus to the first focusable thing, and focusing it scrolls the panel, so a reader opens the page in the middle.
- applies_to: @base-ui/react@>=1, other: dialogs with text above a form
- packages: @base-ui/react@1.9.0
- assumed: removing the scroller's `tabIndex`, which had drawn a focus ring round the text, left the top in view.
- happened: the burst of frames through the role drawer showed its list half-gone behind the header, from the first frame, on every width. A screenshot from before that change had looked right, and no test measured it.
- fix: `initialFocus` on the popup, returning the close button.
- check: `tests/fixtures/editorial.spec.ts`: the close button has focus, and the scroller's `scrollTop` is 0.
- evidence: `.cache/qa/p4d/motion-drawer.jpg`.
- snippet: <SheetContent initialFocus={() => document.querySelector('[data-role-drawer] [data-slot="sheet-close"]')} />

## P4d.17 — A reading bar that never moved: `timeline-scope` on a nearer ancestor hid the view timeline from it, with no error, and a frame-by-frame sheet didn't show a 3 px bar missing
- kind: not-in-docs
- rule: If a scroll-driven animation sits at its start with no error, check where `timeline-scope` is declared. A named timeline resolves to its nearest scope, so a scope that holds the subject but not the animated element hides it. Keep one, above both.
- applies_to: other: CSS scroll-driven animations, Chrome 115+
- packages: next@16.4.3
- assumed: declaring `timeline-scope: --article` on the grid as well as on the page's main was harmless, and belt and braces.
- happened: `new DOMMatrix(getComputedStyle(bar).transform).a` read 0 at the middle of a story, in a test that had only failed before for a mistake of its own. The bar is 3 px of colour at the top of a 900 px frame, and I had looked at the burst and passed it.
- why: the view timeline on `.article-main` attaches to the nearest ancestor declaring its name, `.article-grid`. The bar is outside that grid, so for it the name resolves to nothing and an inactive timeline holds it at its start.
- fix: one scope, on `.site-main`, which holds both.
- check: `tests/fixtures/editorial.spec.ts`, "reading progress...": under 0.03 at the top, 0.4 to 0.6 halfway, over 0.99 at the end, in both directions, with the origin on the start side.
- evidence: first full run: `Expected: > 0.4, Received: 0`.
- snippet: body:has(.reading-progress) .site-main { timeline-scope: --article; }

## P4d.18 — A sentence only a browser can finish needs its own line: the desk's open-or-closed text grew a block by a line on a phone at night, 0.0165, and passed all day
- kind: design
- rule: If text known only after hydration shares a line with text the server knows, split them. Server-known words go in the first paint, and the rest arrives in a box already its size. Test both states: the closed one here is longer, and it only shows outside working hours.
- applies_to: other: clock-dependent copy on a static page
- packages: next@16.4.3
- assumed: a `min-height` of two lines, and then three on a phone, held one sentence with a clock in it.
- happened: `/fa/contact` at 390: 0.0165 in the suite's evening run, when the desk was closed and the long sentence appeared. The same test had passed in the afternoon.
- fix: the reply time prints always, and the desk's state has a second line whose box is reserved. Nothing above the fold changes height whichever state it finds.
- check: `tests/fixtures/editorial.spec.ts`, layout shift at 390 and 1440, and `docs/PROGRESS.md`, P4d, for the cold readings.
- evidence: `Error: /fa/contact at 390, Expected: < 0.01, Received: 0.016459031379746462`.
- snippet: <p>{t("replyOnly")}</p><p className="contact-desk">{desk ? ... : null}</p>

## P4d.19 — A view timeline's time moves with a rendered frame: `scrollY` was right, `currentTime` still read -82%, and only the second test in a run showed it
- kind: tools
- rule: If a test reads a scroll-driven animation and gets its start value though `scrollY` is right, wait for frames, not the clock. Timelines update when Chrome renders. Two or three `requestAnimationFrame` after the jump make it deterministic.
- applies_to: other: Playwright with CSS scroll-driven animations, Chrome 115+
- packages: @playwright/test@1.64.1
- assumed: `waitForTimeout(150)` after an instant `scrollTo` gave Chrome time to update anything that depended on it.
- happened: the whole suite passed, and `--repeat-each=10`, as the brief asks, failed 9 runs in 10: never the first test in the worker, every later one. `{"y":3118,"anims":[["running","-82.4572%","ViewTimeline","route-draw"]],"tf":"matrix(1, 0, 0, 0, 0, 0)"}`, with the route at the right place on screen. A loop reading the same page in one test always came back right.
- why: inferred, not traced in Chrome: the timeline's time is sampled when a frame is produced, and a window Playwright opened later wasn't producing them by the clock alone. `requestAnimationFrame` asks for one. The product wasn't at fault: sheets taken with a real wheel and screenshots showed the line drawn.
- fix: `jumpTo(page, y)` in the spec: `scrollTo` and three animation frames, in place of a timed wait.
- check: `node scripts/run-fixtures.mjs --no-build tests/fixtures/editorial.spec.ts -g "route draws|reading progress" --repeat-each=10`: before, 10 of those 20 failed; after, 20 passed.
- evidence: `.cache/qa/p4d/final3/repeat.log`.
- snippet: window.scrollTo({ top, behavior: "instant" }); requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done)))

## P5a.1 — A card-icon package says MIT in package.json and carries an Apache-2.0 LICENSE file, and the project already had the marks
- kind: my-mistake
- rule: Before installing assets, grep your own repo and credits for them. And if you do take some from npm, read the LICENSE file as well as package.json's field: they can disagree.
- applies_to: other: third-party assets from npm
- packages: react-svg-credit-card-payment-icons@6.0.4
- assumed: `npm view` said MIT, so an MIT set, and that a card kit was still to be found.
- happened: `npm pack`, then the LICENSE at the root of the tarball opens "Apache License, Version 2.0", while `package.json` has `"license": "MIT"`. I generated 27.8 KB of six brands' full-colour marks and a token-guard exemption for them, and only then saw in docs/CREDITS.md that P1 had Visa, Mastercard, American Express, PayPal, Apple Pay, Google Pay and Tether as CC0 single-colour paths in `components/icons/marks`. My brief had pointed at that note.
- why: I read the brief's "card marks: check the licence of whatever set you use" as "choose a set".
- fix: Deleted the generated file and the exemption and used `BrandMark`. Single-colour marks also fit the rule that nothing here may look like a third party's own page. Discover, JCB and UnionPay have no mark, so they get the card icon and their name. Simple Icons' CC0 covers the drawing, not the trademark, so they're shown only to say which card is in use.
- check: `npm pack react-svg-credit-card-payment-icons@6.0.4 && tar xzf *.tgz && head -3 package/LICENSE && grep '"license"' package/package.json`; `grep -rn "visa" src/components/icons/marks`.
- evidence: LICENSE line 1 "Apache License"; package.json line 3 `"license": "MIT"`.

## P5a.2 — A middle dot beside a Persian digit is a Persian zero: "۲ بزرگ‌سال · ۱ اتاق" read as ten rooms
- kind: design
- rule: In Persian, don't separate items with "·" or "•" next to a digit: ۰ is a dot, so "· ۱" reads as ۱۰. Use the Persian comma, and check every list that can start with a number.
- applies_to: other: Persian typography, any UI with a separator
- packages: Vazirmatn 5.3.0
- assumed: A middle dot is neutral punctuation. It's what the English side uses, and I'd used it in eleven places at checkout.
- happened: The party's summary at 390 in Persian read «۲ بزرگ‌سال ۱۰ اتاق» on the contact sheet: two adults, ten rooms. The dot sits at the same height and the same size as a Persian zero, and bidi puts it hard against the digit that follows.
- why: The Persian zero is drawn as a small dot on the middle line. Nothing in a font or a browser can tell them apart at reading size.
- fix: `separator(locale)` in lib/i18n/locales.ts: "، " in Persian and " · " in English. The checkout uses it everywhere. Older pages still use the dot, and that's listed for P8.
- check: Opened travelers-390-light-fa before and after: «۲ بزرگ‌سال ۱۰ اتاق» became «۲ بزرگ‌سال، ۱ اتاق».
- evidence: .cache/qa/p5a/tall-travelers-390-light-fa.jpg, first build against the last.

## P5a.3 — A checkout that rounds to whole dollars says $872 while the booking holds $872.10, so "agree to the cent" needed its own rounding
- kind: design
- rule: If a screen sells the same number a payment row records, print the row's own precision there. Show cents where the money has cents, and make one rounded-to-a-step function for parts paid in turn.
- applies_to: other: any checkout with tax on a converted price
- packages: none
- assumed: `shareForDisplay` then `formatMoney` would do, as on the tour page: lines add up in whole units.
- happened: 8% tax gives cents on nearly every total. The tour widget's "$1,560" was a payment of 156060 cents, and `chargedAmount` wrote 1561 whole dollars: three numbers for one charge, each correct by its own rule. In tomans, the largest-remainder share of a deposit changed with how many parts stood beside it, so "due today" could read 1,000 tomans differently on tracking, which has two parts, than on the review, which has three.
- why: Largest remainder is right for lines that must sum on one screen. It isn't stable across two different decompositions of the same total.
- fix: `exactShares` for a booking's lines (largest remainder to the cent, or the thousand for tomans) and `exactParts` for parts paid in turn, each part its own nearest step and the last what's left, so a part reads the same whatever stands beside it. `chargedUnits` writes that same figure on the payment. The tour page keeps its rounded form, since nobody pays that number.
- check: tests/unit/checkout.spec.ts "what's shown adds up in every currency" over six currencies, three plans and four totals, and the browser test comparing the summary, review, success, tracking and the invoice's text.
- evidence: "$1,560.60" on all of them; `chargedAmount` 1560.6.

## P5a.4 — Comparison cards in a grid looked right with six extras and left a hole with one: a group of one was a third of a row
- kind: design
- rule: If a list's length comes from data, design for one item first. Cards in a fixed grid leave a hole with few; a row (photo, words, price and action) fills its width at any count, and every button lands in the same place.
- applies_to: other: add-on lists, extras, any grid fed by data
- packages: none
- assumed: Photo cards, three across, because the brief says comparison cards with a photo.
- happened: At 1440 the Persian Heartland has one transfer and one upgrade, and each sat alone with two-thirds of the row empty, and the page ran to 2,500 px. The button's label, "Add Cooking class in an Isfahan home", also ran past its button.
- why: Tours offer 1 to 3 of each kind. Only insurance really is a comparison.
- fix: Insurance stays cards, with `auto-fit` so two tiers and "none" fill the row. Everything else is a row, with the action in a column of its own, a label of one word, and the name in its `aria-label`.
- check: tall-extras-1440 before and after: no empty cells, and all "Add" buttons share one x.
- evidence: .cache/qa/p5a/tall-extras-1440-light-en.jpg.

## P5a.5 — A photo swallowed the boarding pass: a component's `size-full` is a utility, so my `@layer components` sizes lost, and I blamed load order first
- kind: my-mistake
- rule: If a wrapper's width or height in your component CSS does nothing on a shared component, read its computed classes: a Tailwind utility inside it beats any @layer components rule. Put your own box around it. Measure before writing down a cause.
- applies_to: tailwindcss@>=4 <5
- packages: tailwindcss@4.3.3
- assumed: `.boarding-pass-photo { width: 16rem; height: auto }` sizes a `KarvanImage`, since I passed it as `className`. When the photo filled the pass, I decided cards.css was loading after checkout.css, fixed the selector, and recorded that as this lesson.
- happened: At 1440 and 390 the photo took the whole pass and the title, route, dates and total were clipped. No error: the page rendered a picture of a mosque and a reference. The selector "fix" changed nothing, and the next sheet still showed it. `KarvanImage` with `ratio="fill"` adds `size-full`, in the utilities layer, which outranks anything in components whatever its specificity or order.
- why: Cascade layers decide before specificity. Tailwind 4's utilities layer comes after components.
- fix: `<div className="boarding-pass-photo"><KarvanImage ratio="fill" /></div>`, and the same on the extras' rows.
- check: tall-success-card-1440 and tall-success-usdt-390: title, route, dates, lead and total all visible beside the photo.
- evidence: A selector change with no effect, then this one. This entry replaces one that named load order and quoted a computed value I had not measured.

## P5a.6 — `router.refresh()` on a page whose address moved by pushState remounts it: a card held in memory was gone
- kind: not-in-docs
- rule: If a client page moves its query with history.pushState and keeps state in memory, don't refresh it with router.refresh(): the page segment's key holds the search params, so the tree remounts. Fetch what you need from a small route.
- applies_to: next@>=15 <17
- packages: next@16.4.3
- assumed: `refresh()` re-reads server data and "preserves client state", as its documentation says, so it would be the honest way to re-check a date when a hold ran out.
- happened: At zero the page refreshed, and the visitor on the review step landed on the payment step, told their card wasn't kept. The test's `[data-confirm]` was "element(s) not found". The page had rendered with `step=payment`, then `pushState` went to `step=review`.
- why: Next keys a page segment by its search params (`__PAGE__?{...}`). The refresh fetched the tree for the current address, a different key from the one mounted, so React replaced it. I inferred this from the remount, whose signs were the provider's state reset and the guard re-running; I didn't read Next's source to confirm the key.
- fix: `GET /api/checkout/seats/<id>`, dynamic, and the page keeps its own state.
- check: tests/fixtures/checkout.spec.ts "at zero it says so": after Hold again the review is still there, with "Visa •••• 4242".
- evidence: failed on the first build, passes on the fix.

## P5a.7 — `Intl.DisplayNames` calls it Türkiye now: a country search for "turkey" found nothing, and "turkiye" nothing either
- kind: not-in-docs
- rule: If a country picker searches names from Intl.DisplayNames, fold diacritics and add the names people still type: Chrome's English says Türkiye, so "turkey" and "turkiye" both miss. Rank a whole word first, so "uk" isn't Ukraine.
- applies_to: other: Intl.DisplayNames in Chrome and Node
- packages: Chrome installed, Node 22
- assumed: The browser's names are what anyone would type.
- happened: The journey test typed "turkey" into the nationality list and timed out at 240 s on `[data-country-list] [role="option"]`: the list said "No country matches". "Türkiye" matched, and "turkiye" didn't, since `normalizeName` keeps the ü.
- why: CLDR renamed it. Similar traps: Czechia for Czech Republic, Eswatini for Swaziland, Myanmar (Burma).
- fix: `searchForm` strips combining marks after NFD, which also lets «المان» find «آلمان» and lets the English search find Persian names. A short `ALSO_KNOWN_AS` map adds old names. A whole word ranks first, because "uk" prefix-matched Ukraine.
- check: tests/unit/checkout.spec.ts "Arabic and Persian spellings find the same country": turkey, turkiye, Türkiye, المان, uk, ايران, تركيه.
- evidence: journey test en: card failed at 4.1 min on the first build, passes in 52.9 s.

## P5a.8 — The second react-pdf document in a tab lost letters with no error: «صورتحساب به نام» came out «ورتحساب به نام»
- kind: not-in-docs
- rule: If a react-pdf document in the browser is missing a letter that the same text has in a fresh tab, it's the fonts the last document left: drop your own families from Font.getRegisteredFonts() and register them again before each pdf(). Read the words back with pdf.js.
- applies_to: @react-pdf/renderer@>=4.9 <5
- packages: @react-pdf/renderer@4.9.0, fontkit@2.0.4
- assumed: Fonts registered once are fine for every document, as the kit's `registered` flag said, and a word that's wrong would show as a wrong word in all of them.
- happened: Opening the Persian invoice's picture at 300%, the label read «ورتحساب به نام». The string, the font's glyph (`uniFEBB`, 35 commands in Medium), Node's renderer and a probe of the same style were all fine. Downloading only the invoice gave the whole word. Downloading the voucher first, then the invoice, lost the «ص» every time, and pdf.js's text had lost it too.
- why: Not established. It looks like state on the shared fontkit objects across documents: it's order-dependent and clears when the fonts are registered afresh.
- fix: `freshFonts()` in `downloadPdf`: only Vazirmatn and InstrumentSerif, registered again. The browser has the files cached, so the cost is parsing them again.
- check: tests/fixtures/checkout.spec.ts "the words are all there" presses voucher, invoice, e-ticket in that order, and reads every label back with pdf.js.
- evidence: .cache/qa/p5a/pdf3/crop-bill.png; the probe's "invoice missing: صورتحساب به نام" after "voucher", and its absence with the invoice first. See P5a.9 for what my first fix did.

## P5a.9 — My fix for lost letters stopped every PDF: Font.clear() also removes react-pdf's built-in Courier and Helvetica, and my catch showed "try again"
- kind: my-mistake
- rule: Don't use react-pdf's Font.clear() to refresh your fonts: it empties the store's own Courier, Helvetica and Times, and any Text in those fails with "Font family not registered". Font.reset() keeps each source's finished load, so nothing loads again. Run a download after every change to the kit, and log what a catch swallows.
- applies_to: @react-pdf/renderer@>=4.9 <5
- packages: @react-pdf/renderer@4.9.0
- assumed: `Font.clear()` clears what I registered, since I'd registered it. I wrote the fix, then wrote in the last lesson that it passed, before running the test again.
- happened: The next fixture run: `page.waitForEvent("download")` timed out at 60 seconds on every document in both languages. The page said "That didn't work. Try again." and the console was empty, because `DocumentButton` caught the error and only set a state. The reference and invoice number are in Courier-Bold, so all three documents failed.
- why: FontStore's constructor registers the standard families as ordinary entries, and `clear()` sets `fontFamilies = {}`. `reset()` sets each source's `data` to null, but `load()` returns its stored promise, so the data stays null.
- fix: Delete only our two families from `Font.getRegisteredFonts()`, register them again. `console.error` in the button's catch.
- check: The "the words are all there" and "agree" tests download each document and read it back. To find the error without a rebuild: CDP `Debugger.setPauseOnExceptions({ state: "all" })`, logging `event.data.description` from `Debugger.paused`: "Font family not registered: Courier-Bold".
- evidence: new-tests2 run, two timeouts, then the same tests after this fix. The earlier version of P5a.8 said "After: all present" for a run that hadn't happened; that line is gone.


## P5a.10 — A PDF's table looked fine in a text check and wrong to the eye: Persian descriptions sat beside the numbers, and a picture I read too small nearly cost a second fix
- kind: my-mistake
- rule: Open every PDF at reading size in each language after any change: pdf.js text can't see which edge a cell sits on. Before fixing what a shrunken picture seems to show, crop it at 4x. In react-pdf, a run with no strong letters ("**** 4567") follows the Text's own `direction`: "ltr" keeps it, "rtl" gives "4567 ****".
- applies_to: @react-pdf/renderer@>=4.9 <5
- packages: @react-pdf/renderer@4.9.0
- assumed: `textAlign: end === ui.rtl ? "right" : "left"` reads as "end goes right, unless RTL".
- happened: In the Persian invoice, «بزرگ‌سال» stood in the middle of the page, beside its quantity, with a wide empty strip to its right. In English, amounts stood left in their column, not under the total they add up to. The tests passed all of it: every word was present. Then, in the page at 828 px, passports seemed to read "4567 ****", and I wrote a component and half this lesson for it. A crop at 4x, and the same text rendered alone in both directions, showed the code had been right: `Latin` sets `direction: "ltr"`.
- why: With `end` undefined, `undefined === true` is false, so a start cell got "left" in Persian, and the two sides were swapped in both languages.
- fix: `Boolean(end) === ui.rtl ? "left" : "right"`. The component came out again.
- check: invoice-success-card-fa-1.png: descriptions at the page's right edge under «شرح», amounts at the left edge above the totals. English: amounts right-aligned above the totals. .cache/qa/p5a/mask/mask-1.png: the two directions, side by side.
- evidence: .cache/qa/p5a/pdf/, read at full size, and crop-passport.png.

## P5a.11 — What makes a long form feel short: one person open at a time cut a party of four from 2,611 px to 1,327, and from 4,609 to 2,035 on a phone
- kind: design
- rule: A form that repeats per person: open one at a time, close the rest to a row that says who they are and whether they're done, and move to the next with a button. Measure the page both ways before deciding on anything cleverer.
- applies_to: other: multi-person forms, passenger details
- packages: none
- assumed: The length of the form is the number of fields, so the only way to shorten it is to ask for less. Passport fields can't be dropped.
- happened: For four adults, each open card is 490 px at 1440 and 920 px at 390; a closed one is 62 px. One open: the page is 1,327 and 2,035 px. All open it would be 2,611 and 4,609 px. The same seven inputs show at any moment, whoever's turn it is.
- why: What tires people is how much is ahead, more than how much is typed. A closed row with a name and a date is also the proof that this person's done.
- fix: An accordion with one key, a "next traveler" button in each, and a closed row that shows the name and birth date. An error on a closed person opens them.
- check: Measured with getBoundingClientRect on `[data-traveler-index]` for adults=4; "errors focus the first; a closed traveler opens for its error" holds the last part.
- evidence: Cards 490,62,62,62 at 1440; 920,62,62,62 at 390.

## P5a.12 — A card that closes itself when complete shuts under the hand: the open one is chosen once, on arrival, and after that only by a press
- kind: design
- rule: Don't derive which section is open from whether it's complete. Choose it once on arrival, then let only the person move it, or the field they're in vanishes when their last keystroke makes it valid.
- applies_to: react@>=19 <20
- packages: react@19.3.1
- assumed: Open = the first incomplete traveler, computed on every render. That's one line and always right.
- happened: Typing the last digit of a passport, or choosing the expiry, made that traveler complete, so the card closed mid-field and the next one opened. Focus was lost, and a person who'd wanted to fix a spelling had to reopen the card.
- why: Completeness changes with each keystroke; attention doesn't.
- fix: `useState(() => first incomplete)`, read once. "Next traveler" and the row's toggle move it, and so does a failed Continue.
- check: tests/fixtures/checkout.spec.ts fills a traveler by hand, field by field, with the card staying open until its button is pressed.
- evidence: Seen while the journey test filled a traveler; the fix is the lazy `useState` in step-travelers.tsx.

## P5a.13 — A summary that stays honest: a gift card changes what's paid today, never the price, and each number on the page is the booking's own
- kind: design
- rule: In an order summary keep three numbers apart and name them: the price, what's due today, and what's left. A gift card moves only the second and third, a coupon the price. Show cents when a decimal currency has them, or the lines won't add up to what's charged.
- applies_to: other: checkout summaries
- packages: none
- assumed: One total, with everything subtracted from it, as carts show.
- happened: With a $100 gift card on a $6,242.40 trip, one total would read $6,142.40, tax still reads 8% of the old base, and the invoice would disagree with the summary. Whole dollars also hid ten cents (P5a.3). With the three kept apart, the summary, review, invoice, voucher, track page and pass all give the same numbers.
- why: Tax is on the price; a gift card is a way of paying. Mixing them makes two documents disagree about the same booking, and that's what someone checks.
- fix: `priceBooking` for all arithmetic, `exactShares` for what's shown, `data-pay-now` apart from `data-summary-total`, and a line in the code box saying what happens with both.
- check: "summary, review, the book, the payment, invoice, voucher, tracking and success agree" in USD and IRT, with a coupon, extras, single rooms, children and infants; "a gift card pays part and says what's left".
- evidence: Those two tests.

## P5a.14 — A timer that can't lie: a stored end, only the units that can change, and nothing that claims the seats are gone before anyone has looked
- kind: design
- rule: A hold or a payment window needs one stored end time, read by every tab and every reload. Show only the units it can reach. At zero, say what you checked and what's true now, and offer the next step: don't let a timer alone be the claim.
- applies_to: other: seat holds, payment windows, countdowns
- packages: none
- assumed: The deals page's `Countdown` could be reused as it is for a 30-minute USDT window, and a timer at zero means "you lost your seats".
- happened: The USDT success page read 00 days, 00 hours, then the minutes and seconds: two pairs of zeros on a thing that can't reach a day. At zero the seats may well still be there, and saying otherwise is a false claim: the book is asked, and either offers to hold again or names other dates. And in the burst of frames, the notice, sticky but in the flow, pushed the whole form down by its own height at the moment someone might be typing.
- why: Reused timers carry the scale of what they were built for. An expired hold is an event in the browser; whether seats remain is a fact in the book, and only asking tells them apart.
- fix: `units` on `Countdown` (extended, not copied), `holdFor` with one stored end, `/api/checkout/seats/<id>` at zero, Confirm waiting until they answer. The notice hangs from a sticky mark of no height, so nothing moves when it comes or goes.
- check: "one start: it survives a reload and a second tab", "at zero it says so, re-checks the date", "if the seats went while the time ran", all on Playwright's clock, with --repeat-each=10.
- evidence: tall-success-usdt-390 before and after.

## P5a.15 — A success page worth arriving at: a truncated total on a boarding pass is the one thing it can't do, and the page's first line differs by whether the money is in
- kind: design
- rule: On a confirmation, facts wrap, never truncate. Choose the headline by status: "You're going to Shiraz" only once money has moved; a booking waiting for a transfer says what's still needed, in the same place, with the same care, and gets no confetti.
- applies_to: other: confirmation pages
- packages: none
- assumed: `truncate` on the pass's values, as on a card: it keeps the pass tidy.
- happened: At 390, with the stub beside it, the main part of the pass has about 180 px (390 less the gutters, the 9rem stub and its padding): the Persian total came out "…۷۱۷٬۸۷۶٬۰۰۰", the dates "۷ تا ۱۶ فرور…", and the lead traveler "…ex Morgan". No test noticed: `innerText` holds the whole value.
- why: `truncate` is CSS: the words are still in the DOM. Only looking at the picture finds it. On this page a clipped amount reads as a different amount.
- fix: One column on a phone, two from 640, the photo beside the words only from 960 (at 768 it left each fact 100 px, and dates wrapped), and `wrap-break-word` in place of `truncate`. Confetti only when nothing's pending: the sheet of a bank transfer read "Almost there" under a shower of it. `[data-success-title]`, `[data-step-id]` and the `[data-waiting]` panels all depend on the status.
- check: tall-success-card-390-light-fa.jpg shows the whole total. Journey tests read each method's headline.
- evidence: Same shot before and after.

## P5a.16 — A 16 px radio inside a big card fails axe's target size: make the real radio cover the card and draw the dot
- kind: design
- rule: For a card that's one big choice, stretch the real `<input type="radio">` over the whole card with opacity 0 and draw the dot as a sibling. Don't add a click handler on the card next to a small native radio.
- applies_to: other: axe-core target-size (WCAG 2.5.8)
- packages: @axe-core/playwright@4.14.0
- assumed: The label wraps the radio, so the label's area counts as its target.
- happened: axe's `target-size` flagged the 16 px plan and method radios, though clicking anywhere in the label worked.
- why: The rule measures the input's own box.
- fix: `.checkout-radio-dot` is drawn; the input is absolute, inset 0.
- check: scripts/qa/checkout-axe.mjs is clean on the payment step; keyboard test walks the same radios with arrows.
- evidence: First axe run on the payment step, then this one.

## P5a.17 — A heavy-script test that goes by size can't tell one thing from another, and a mark in the wrong place passes for the library
- kind: my-mistake
- rule: To prove a library doesn't load, read the scripts' text for a string only the library holds, and in the same test reach for it and see the mark arrive, or the mark proves nothing. Don't pick an option name your own code passes.
- applies_to: other: Turbopack chunks, hashed names; @playwright/test@>=1.50 <2
- packages: @playwright/test@1.64.1
- assumed: "No script over 250 KB" means no book, no PDF kit, no confetti, no phone metadata, as the test's title said. Then, reading the text instead, "disableForReducedMotion" marks canvas-confetti.
- happened: Phone metadata is about 37 KB, so a size limit was blind to it. An unused `big` array in the phone test was checking nothing. The new mark reported confetti on a plain reload of the success page, which would have been a real bug: the page's own chunk passes that option. `shapeFromPath` is only in the library.
- why: Chunk names are hashes, and sizes overlap.
- fix: `heavyScripts(page)` in the spec: book, pdf (GSUB), confetti (shapeFromPath), phone (country_calling_codes), each with a positive check in the same test.
- check: "no book, no PDF kit, no confetti and no phone metadata to show a step; each arrives when it's reached for".
- evidence: The reload failure with the first mark, then a pass with the second.

## P5a.18 — Rereading my own test titles against their bodies found two real bugs and five tests that promised more than they checked
- kind: my-mistake
- rule: Before a phase's final run, read each test's title and then its assertions, and fix whichever says more. A title is a claim that goes in the report.
- applies_to: other: any test suite written alongside the code
- packages: none
- assumed: A green test means what its title says.
- happened: "The checkbox writes through the overlay" only checked the checkbox was visible. Taking it through to a booking found that a signed-in traveler's bill started with no country, though their account has one. "A booking made here reloads with no book" allowed two big scripts. "Every link" tested one link, and /compare's goes to the tour page until a date's picked. Tightening the documents test found P5a.9, which had stopped every PDF.
- why: Written alongside the code, the assertion is what was true by then; the title is what I meant.
- fix: Each rewritten; a new test takes Persian and Arabic digits through every digit field to the book.
- check: tests/fixtures/checkout.spec.ts.
- evidence: The diff of this test file, and the two fixes in step-travelers.tsx and kit.tsx.

## P5a.19 — "12 Main Street" typed in a Persian form showed as "Main Street 12": an address can be in either script, so its field goes dir="auto"
- kind: design
- rule: In an RTL form, a field that could hold either script (address, city, company) takes `dir="auto"`; a field that's only ever Latin (e-mail, card, passport, phone) takes `dir="ltr"`. A value that starts with a number shows the difference at once.
- applies_to: other: RTL forms
- packages: none
- assumed: The page's direction is right for every field that isn't a code, and a Persian reader's address is Persian.
- happened: On the Persian payment step at 390, the street read "Main Street 12", and a house number moved to the other end of the line. The stored value and the invoice had it right, so no test could tell.
- why: With an RTL base, "12" is a number and "Main Street" a Latin run, and they're laid out right to left.
- fix: `dir="auto"` on city and address: the first strong letter decides, so a Persian address stays right-aligned as typed.
- check: payment-card-390-light-fa.jpg: "12 Main Street".
- evidence: The sheet before and after.

## P5a.20 — A card preview in RTL: the card stays left to right because the card in your hand does, and only the sentence on its back follows the reader
- kind: design
- rule: A preview of a physical object keeps the object's own layout in RTL. Set `dir="ltr"` on the whole card, and `dir="auto"` on the one sentence that's yours. Flip only for a code that's really on the back: American Express prints it on the front, and turning the card over would hide the very digits it asks for.
- applies_to: other: card previews, RTL
- packages: none
- assumed: On a Persian page everything mirrors, with the number reading from the right edge and the code on the back's left.
- happened: A mirrored number looked like an error, since nobody has seen a card printed that way, and it stops matching the field beside it. Opening the frames: at 620 ms the turn reads as one soft motion in both languages, and the back's sentence sits right-aligned under the strip in Persian with the digits still to the strip's right, where they're printed.
- why: The form's direction is about the reader. The card's is about the plastic.
- fix: `CardPreview` in `card-form.tsx`, `cvcSide` per brand in `lib/site/card.ts`. Under reduced motion the faces cross-fade over 260 ms with no turn.
- check: motion-card-en, motion-card-fa, motion-card-en-reduced. "the preview turns over for a code on the back, and not for one on the front".
- evidence: The three bursts, opened.

## P5a.21 — A PDF a Persian reader believes: a Persian Text in a column set to flex-end shrinks to its longest word, and the ticket ran to two pages
- kind: design
- rule: In react-pdf, don't put `alignItems: "flex-end"` on a column holding Persian paragraphs: each Text shrinks to its longest word and wraps a word to a line. Let the Text fill the column and set `textAlign`. What makes the page believable is the small things: Jalali dates, Persian digits, money at the far edge under its total, Latin names and codes kept left to right, and a line saying it's a sample.
- applies_to: @react-pdf/renderer@>=4.9 <5
- packages: @react-pdf/renderer@4.9.0
- assumed: The kit's `ui.alignStart` puts a column's contents on the reader's side, as `align-items` does for a block of text in CSS, where the text keeps the width it needs.
- happened: The Persian e-ticket's refund bullets stood one word per line down the page's right edge, and the ticket ran to a second page. English, on `flex-start`, looked fine. pdf.js read every word in order, and the test passed.
- why: In yoga, a cross-axis alignment other than stretch sizes a child to its content, and a Text's minimum there is its longest word. Long lines came out worse than short ones.
- fix: No `alignStart` on columns of running text. The bullets' Text has `flex: 1`, and amounts stay in columns of their own at the far edge. Latin text gets its own `Latin` with `direction: "ltr"` and an `end` flag.
- check: ticket-success-card-fa-1.png is one page with whole lines, and voucher, invoice and pending invoice were each opened at reading size in both languages.
- evidence: ticket-success-card-fa-2.png, left in .cache/qa/p5a/pdf from that first render.

## P5a.22 — An axe sweep that stopped on the third page, 20 times in 20: page.evaluate passes one argument, and the page saw no draft
- kind: my-mistake
- rule: Playwright's page.evaluate(fn, arg) takes one argument: to pass two, destructure an array in fn's first parameter. A sweep's last line should count what it stopped on, or a run of errors can read as a pass.
- applies_to: @playwright/test@>=1.50 <2
- packages: @playwright/test@1.64.1
- assumed: `page.evaluate(seed, [DRAFT, null])` with `seed = (draft, gift) => …`, as `Function.apply` would.
- happened: The array arrived as `draft` and went into session storage whole. `readDraft` found no such shape, so every later step went back to the first and `[data-step-body="extras"]` never came. Each run stopped there after 30 seconds and the script printed "0 distinct serious or critical" after 20 stops. With it fixed, the first width found three real things the suite's own axe test doesn't reach: a stub label at 4.21:1 under `opacity-85`, and a button showing "Done" named "Finish editing" (label-content-name-mismatch).
- why: Only one serialisable argument crosses to the page.
- fix: `([draft, gift]) =>`. The script now counts what stopped. Removed the opacity; the button's name holds its words. A colour read 350 ms into the step's fade fails for nothing, so the sweep waits it out.
- check: `node scripts/qa/checkout-axe.mjs`: runs, distinct findings, and any stops, on the last lines.
- evidence: 18 "stopped: TimeoutError" lines in the first log, then 144 runs at 390 with those findings.

## P5a.23 — A shell test that passed all week failed twice on a tired laptop, in two different ways: both were the test's timing, and neither was the menu's
- kind: tools
- rule: When a machine runs a suite at half speed, a fixed wait before reading a colour and a click that assumes hover hasn't fired yet both fail for nothing. Wait on `document.getAnimations()` before axe's colour rules, and let a menu test try its click again if hover got there first.
- applies_to: @playwright/test@>=1.50 <2
- packages: @playwright/test@1.64.1, @axe-core/playwright@4.14.0
- assumed: 350 ms is enough for a panel to open, as it had been in every run since P3.
- happened: In a full suite at 1.3 hours (36 minutes is usual; 1,100 MB of 7,858 free), "axe, /en 1440 light" timed out waiting for the tours menu's links. Run alone three times, it passed twice, and once failed color-contrast on `#mega-region-asia`, read while the panel faded in. P5a didn't touch that code.
- why: Two timings: hover's opening had already happened when the click came, so the click closed it (P3.7); and an element at partial opacity has a lower contrast than it ends with.
- fix: `openMega`, and a wait on the page's finite animations before axe.
- check: `--repeat-each=5` of that test: 5 of 5.
- evidence: Both failure messages, in the run logs.

## P5a.24 — Playwright scrolls the page itself on its third retry: a click logged as done landed on nothing, and four other tests read a moving page on a tired laptop
- kind: tools
- rule: A click that finds its target moving retries, and those retries call `scrollIntoView` on it, with `block: "end"`, then `"center"`, then `"start"`, which no finger does. In a popover that can flip, the page moves, the popover jumps to the other side of its field, and the click lands on nothing while the log says done. Wait for a list's opening animation before clicking an option. A clock that runs from first paint can't be read as "the first slide" after a slow load: hold it, then read what's showing. And "still for 200 ms" isn't "finished" when frames stall: ask the element for its running animations. And "the first option" is whatever has arrived by then: name the row you mean.
- applies_to: @playwright/test@>=1.50 <2
- packages: @playwright/test@1.64.1, @axe-core/playwright@4.14.0
- assumed: A click only moves the mouse. A carousel is on its first slide when the page is ready. A logo at y >= 0 that hasn't moved for 200 ms has landed.
- happened: A whole suite took 2.0 hours (36 minutes is usual; other sessions' servers were running, 614 of 7,858 MB free). "fa: bank_transfer" chose the year; the month's option logged "element is not stable" three times, then "click action done", with the list still open, and the test waited out 240 s for a day that never came. Frames from the trace show the page jump 50 px, the list scroll, and the calendar flip from above the field to below it, with the click at y=110 and the option drawn at y=556. Both hero tests waited for a fixed slide that had gone: the page took 12 s to be ready, a slide stays 8.4 s, and a whole round is 42 s against a 30 s wait. Two axe sweeps read the logo as obscured, with `97.4px by 22px` and `101.1px by 6.6px` left, behind a 400 ms wait and behind the position check P4d had added for this very thing. With all of that fixed, the next suite failed once more, in "en: card": the palette's first option was `data-ask-karvan`, the concierge opened, and the test waited 240 s for a tour page. The tour index was still on its way, and "Ask Karvan" is the one row that always matches.
- why: `scrollOptions` in playwright-core's `coreBundle.js`, picked by `retry % 4`, and "not stable" counts as a retry: a 140 ms fade on a slowed machine used three of them. The carousel's clock doesn't wait for the test. A page that isn't producing frames gives the same position twice. The palette fetches its index only when it opens (DECISIONS P3.2) and keeps "Ask Karvan" in every list on purpose, as a forced row (UpFork L-JEXH).
- fix: `stoppedMoving` and `headerLanded` in `tests/fixtures/settle.ts`, `showing(page)` in `home.spec.ts`, and the tour's own row by its `data-value` in `checkout.spec.ts`. None of them is a longer wait, and no assertion got weaker: the hero tests still prove the next slide comes, by key and by itself.
- check: The twelve journeys wait out each list's opening now. In the next whole suite, 11 of 12 passed; the twelfth was the palette's pick. After that fix, all 12 passed in `checkout.spec.ts` run whole (72 of 73 there; the 73rd was the hold's clock, P5a.27). The palette's pick with the index held back 5 s: the old one lands on "Ask Karvan" 6 of 6, and the tour's row reaches the tour 6 of 6. The hero's tests: 40 of 40 with `--repeat-each=10`. The axe sweeps and the anchors: in that whole suite, and the anchor 5 of 5 alone.
- evidence: The failure messages, traces and screencast frames of that run; lines 21301 to 21319 of `coreBundle.js`.

## P5a.25 — A consent card carried 70 px up by a bar that came after it: one suite in three showed it by chance, and one delayed file shows it every time
- kind: design
- rule: What floats in a shared dock should wait for the page's load event and a moment of quiet, not a fixed time after the dock wakes. A page's own bar comes with the page's code, and on a slow phone that code is later than 1.2 seconds. To test a race like this, hold back the one file that carries the late part: slowing everything slows both sides alike.
- applies_to: next@>=15
- packages: next@16.4.3
- assumed: 1.2 seconds after the dock hydrates, the page has settled. The comment beside it said so.
- happened: On a loaded machine, `/tours/kyoto-autumn-colours` at 390: `DIV.dock-consent y646->576`, 0.02634 against a limit of 0.01. It had passed in every earlier suite, so it looked like a flake. CPU throttling at 6x didn't show it in two full passes. Holding back only the chunk that holds `data-booking-bar` for five seconds gave the same source and the same number, 0.02633588643561465, on the first try.
- why: The card's timer starts when the layout's dock wakes. The tour page's bar portals into the same column from the page's code, and the column stacks from the bottom, so 70 px of bar lifts whatever is above it, under the visitor's thumb.
- fix: `whenSettled` in `dock-parts.tsx`: the load event, then 1.2 s, then an idle moment, at most 2.5 s more. Script tags hold the load event back, so the bar is in the dock by then.
- check: The consent test now runs three ways: the planner, the tour page, and the tour page with its bar's file held back 5 s. The build without the fix fails the third every time (the 0.02634 above); with it, 10 of 10 with `--repeat-each=10`, and every whole suite since.
- evidence: The test's message before the fix, on the build without it, and the run after.

## P5a.26 — A carousel whose clock is a CSS animation can finish before the page wakes, and a slide someone chose can be replaced by the one after it: both came out of fixing a test that assumed the first slide
- kind: design
- rule: An animation that starts in the server's HTML can end before hydration, and its `animationend` then reaches nobody, because React replays clicks, not these. On waking, ask the bar whether it has already finished. And anything that gets the next item ready must not throw out an item someone asked for that's still loading.
- applies_to: react@>=18
- packages: react@19.3.1, next@16.4.3
- assumed: `onAnimationEnd` on the bar is enough, since the bar and its listener are the same element (P4a). And "two photographs in memory at most" could drop any layer that isn't shown yet.
- happened: With the two hero tests changed to read what's showing (P5a.24), they failed 3 of 20. One: the page ready at 12 s, `animationPlayState` "running", the hero on its first slide for 15 s more; the bar had finished long before, a finished animation still reads "running", and the slide would have stayed for good. Two: a slide chosen during a fade, its indicator lit, and its picture never came while the old one stayed. Holding back the hero's code ten seconds, and holding back one picture four, each fail every time on the build without the fix.
- why: The bar is in the server's HTML, so its clock runs from first paint, not from hydration. And the cleanup timer of the fade before calls `prepare(next)`, which keeps only shown layers, so the layer still decoding went with them.
- fix: An effect on waking: when `.hero-timer`'s animation is already `finished`, go to the next slide. And `prepare` returns early while a wanted layer is still waiting.
- check: The two tests that came out of it ("a page that wakes after the first slide's time still moves on", "a slide chosen during a fade arrives") fail on the build without the fixes and pass 10 of 10 each with them, with "advances by itself" 10 of 10 beside them. All of `home.spec.ts`, 45 of 45, on that build, and the whole suite after.
- evidence: Those two tests' messages on the build without the fixes, in the run logs, and the trace of the first (`goto` 7.3 s, `data-ready` at 12 s, no change of slide).

## P5a.27 — A fifteen-minute hold that read 15:01: an end stored to the millisecond, read by a clock that counts whole seconds
- kind: design
- rule: When a countdown reads "now" to the second (one shared timer, so every clock on the page ticks together), store the end on a whole second too. Otherwise the first second shows one more than was promised, and the last shows 00:01 after time is up. Test it with the moment fixed at a fraction of a second, not with the clock it runs on.
- applies_to: react@>=18
- packages: react@19.3.1
- assumed: `Math.ceil` on the seconds left is the honest way round: it never shows 00:00 while time is left. P5a.14 and its tests were about the end being stored once, not about how it lines up with the tick.
- happened: In `checkout.spec.ts` run whole, "one start" read 901 seconds against a limit of 900. It had passed 10 of 10 with `--repeat-each=10`, and in three whole suites.
- why: `holdFor` stored `now + 15 minutes`, at say .400 of a second. `useSecondNow` floors the moment to the second, so the first render read 900.4 seconds left, and `Math.ceil` made it 901: "15:01" for up to a second, nearly every time. The test reads after 1.5 s of the page's clock, and normally a tick has come by then. On the loaded machine it hadn't.
- fix: `holdEndFrom` in `lib/site/checkout.ts`: the end is the start's whole second plus fifteen minutes, for `holdFor` and `renewHold`. The hold is up to a second shorter than fifteen minutes, never longer, and 00:00 and "time's up" now come on the same tick.
- check: A unit test, "the hold's clock", with `Date.now` at .400: the end is on a whole second, it reads 900, 900 half a second later, 899 on the next second, 1 a millisecond before the end and 0 on it. With the old end it fails on its first line ("Received: 400"). On the build with the fix, the three hold tests in the browser (one start, at zero, seats gone) passed 30 of 30 with `--repeat-each=10`, and the whole fixture suite 377 of 377.
- evidence: The message in the run log; the unit test's failure with the old line put back.

## P5b.1 — `next/og` joins Persian letters but measures every word unjoined, lays words left to right and splits a word at a ZWNJ
- kind: not-in-docs
- rule: If Persian in an `ImageResponse` has gaps after words, words in the wrong order or a broken «می‌»: pre-shape to presentation forms, reverse each word yourself, one text node per word in a `row-reverse` row.
- applies_to: next@>=15 <17 (next/og, its bundled satori), other: Persian or Arabic text in an OG image
- packages: next@16.4.3, @fontsource-variable/vazirmatn's TTF from public/fonts/pdf (Vazirmatn-Bold.ttf, as P5a's PDFs use)
- assumed: The brief warned that letters might not join. I expected either joined, right-to-left text, or isolated letters.
- happened: Letters joined, and each word read right to left inside itself, but "پاییز در کیوتو، سفری آرام" came out as «آرام سفری کیوتو، در پاییز»: the words ran left to right. Joined words had gaps after them that grew with their letters, «شده‌اند» came out «اندشده» (the halves either side of the ZWNJ in the wrong order), and a Latin colon or "!" at a word's end sat on its right.
- why: Measured with fontkit on the same font: «کیوتو» is 4,281 units wide shaped and 7,047 as its isolated letters, so the box the renderer lays out is 65% wider than what it draws, and the slack lands after the word. Its bidi handles letters inside a run only. Presentation forms (U+FB50 to U+FEFF), which Vazirmatn maps, need no shaping, so their measure is their drawing, but the renderer draws them left to right.
- fix: `src/lib/og/rtl.ts`: `shapePersian` gives each letter its contextual presentation form (lam-alef as one glyph), drops the ZWNJ once it has done its job, and `rtlWord` reverses each Arabic-script character while keeping a run of digits or Latin as it is, so a trailing ":" or "." lands on the left. `/api/og` puts each word in its own `div` (one text node, `paddingLeft` for the gap, `flexShrink: 0`) in a `row-reverse` row that wraps. Two text nodes in one word lost every gap on the line, so marks stay inside the word's string. On the route, `flex-wrap` on a `row-reverse` row put the title's first word alone on the second line, so lines are broken by length first (about half an em a letter in Vazirmatn's bold) and each line is its own `row-reverse` row.
- check: Seven renders opened at full size, from the raw sentence to the fix (`og-fa-raw.png` to `og-fa-shaped5.png` in the session's scratchpad), and a zoomed probe of where a mark lands; then `/api/og?locale=fa` on the build, opened. `tests/unit/auth.spec.ts` checks the forms (سلام → FEB3 FEFC FEE1), a trailing «،» and «۱۴۰۵» kept in order.
- evidence: «پاییز در کیوتو، سفری آرام در ۱۲ روز» reads right on one line with even gaps; before, «۱۲» once came out «۲۱» when digits were reversed with the letters.
- snippet:
```tsx
// before: one string, the renderer's own layout
<div style={{ display: "flex", direction: "rtl" }}>{title}</div>
// after: shaped, reversed per word, laid out right to left by flex
<div style={{ display: "flex", flexDirection: "row-reverse", flexWrap: "wrap" }}>
  {rtlWords(title).map((word, i) => <div key={i} style={{ display: "flex", flexShrink: 0, paddingLeft: 18 }}>{word}</div>)}
</div>
```

## P5b.2 — `crypto.subtle` is undefined on the LAN review server, so a demo that hashes passwords in the browser needs its own PBKDF2
- kind: tools
- rule: If a demo hashes in the browser and is reviewed at http://192.168.x.x, `crypto.subtle` is undefined there (not a secure context). Ship a JS PBKDF2 fallback; precompute the HMAC pads, or it's 5x slower.
- applies_to: other: Web Crypto in a browser on a plain-HTTP LAN address
- packages: Chrome (installed), Node 22.23.1 for the measurements
- assumed: Web Crypto is everywhere a modern browser is, so `crypto.subtle.deriveBits` is enough for the register form.
- happened: `subtle` exists only in a secure context: `https://` or `localhost`. P8's review server is `pnpm start:lan` on port 6600, which Ramin opens by its LAN address from another device: plain HTTP, so registering would have thrown there. `crypto.getRandomValues` works in any context, so salts and tokens were never the problem.
- fix: `src/lib/auth/hash.ts`: SHA-256 (its constants worked out from the primes' roots, not typed), HMAC and PBKDF2 in plain JavaScript, used only when `subtle` is missing. A first version called the HMAC each round: 2,041 ms for 100,000 rounds in Node 22 here. Working out the inner and outer pads' states once and hashing the one fixed block per round with nothing allocated: 411 ms.
- check: `tests/unit/auth.spec.ts` compares the JavaScript PBKDF2 and Web Crypto's with Node's `pbkdf2Sync` for four passwords (one Persian, one over 64 bytes) and 1 to 2,000 rounds, and SHA-256 of "abc" with its published digest.
- evidence: 2,041 ms before, 411 ms after, the same 32 bytes as `pbkdf2Sync` both times.

## P5b.3 — A strength meter that counts character classes calls `Password1!` strong; one that looks for what's guessed first calls it weak
- kind: design
- rule: If a password meter ticks "upper, lower, digit, symbol", `Password1!` passes all four. Score guesses instead: known word, its decoration, keys in a row, years, the user's name; cap a dressed-up word at weak.
- applies_to: other: password strength meters and rules checklists on sign-up and reset forms
- packages: none (own estimator, `src/lib/auth/strength.ts`, about 4 KB; zxcvbn is about 400 KB)
- assumed: The brief's "rules checklist" meant the usual four rules beside a meter, and a meter could be any entropy count.
- happened: Under the usual rules `Password1!` ticks every box and a bits-per-character count gives it about 65 bits, "strong", while it is one of the first thousand guesses in any list. The rules and the meter agreed with each other and both lied.
- why: An attacker doesn't guess characters, they guess patterns: a common word, a capital first, a number and a "!" at the end. A class count rewards exactly the decoration attackers try first.
- fix: The estimator finds the cheapest pattern for each run: a word from a ranked list (common passwords, common words, Persian names and places typed in Latin, the site's own name), with ×2 for a first capital, ×150 for a year, ×8 for one end mark; keys in a row; repeats; the person's own name and e-mail. A run with a vowel counts as a word from a list of its length, so long random letters aren't overrated. One known word with only digits and marks around it is never better than "weak". The checklist became three rules about guessing: 10 characters, not a dressed-up word, not your name or e-mail. The bars change colour, never width, and the warning line keeps its height.
- check: `tests/unit/auth.spec.ts`: `Password1!`, `P@ssw0rd2024`, `Summer2026!`, `Tehran1404!`, `Karvan2026`, `qwerty123`, `iloveyou`, twelve a's and «۱۲۳۴۵۶۷۸» all score 1 or less and are refused; `saffron-kite-harbor-lamp`, `correct horse battery staple` and `x7#kQ9!mZ2vB` pass. In the browser test the register form refuses `Password1!` with the "decorated" sentence and accepts the passphrase at score 4.
- evidence: `Password1!` 10^3.6 guesses (score 1, "A known word with a capital and a number or symbol added is still easy to guess"); `saffron-kite-harbor-lamp` 10^19 (score 4).

## P5b.4 — React writes a controlled input's typed value into its `value` attribute, so a controlled password field puts the password in the page's HTML
- kind: not-in-docs
- rule: If a password field has `value={state}`, every keystroke lands in its `value` attribute, readable by `outerHTML`, a DOM snapshot or a CSS `input[value^=…]` selector. Leave password inputs uncontrolled and read them on submit.
- applies_to: react-dom@>=16 <20, other: password and one-time-code fields
- packages: react@19.3.1, react-dom@19.3.1, next@16.4.3
- assumed: A controlled input keeps what's typed in React's state and the DOM property; the attribute is only the initial value, as in plain HTML.
- happened: On `/login`, after typing into the e-mail field (controlled) and the password field (uncontrolled): `getAttribute("value")` read "typed@example.com" for the e-mail and `null` for the password; `outerHTML` held the e-mail and not the password; `document.querySelector('input[value^="typ"]')` matched the e-mail field.
- why: React keeps a controlled input's `value` attribute in step with its value ("value attribute syncing"), a long-standing behaviour behind a flag (`disableInputAttributeSyncing`) that stable builds still leave off. The attribute is what serialisers, test snapshots and attribute selectors see.
- fix: `PasswordField` in `components/auth/kit.tsx` has no `value` prop: the form reads `form.elements.namedItem("password").value` on submit, and `onInput` hands the text to the strength meter only. Show and hide switches `type` and keeps the caret.
- check: A probe script against the build (results above), and in `tests/fixtures/auth.spec.ts` "Persian digits and a capitalised address sign in…": `page.content()` after typing the password doesn't contain it. The register test also looks for the password in every request, both storages and the overlay, and finds it in none.
- evidence: `{"emailAttr":"typed@example.com","passwordAttr":null,"htmlHasEmail":true,"htmlHasPassword":false,"cssMatches":true}`
- snippet:
```tsx
// before: the password is in the attribute after each keystroke
<Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
// after: uncontrolled; read on submit
<Input type="password" name="password" onInput={(e) => meter(e.currentTarget.value)} />
const typed = (form.elements.namedItem("password") as HTMLInputElement).value
```

## P5b.5 — A zod `superRefine` on the form's object never ran while another field was empty, so a weak password went unmentioned until the country was chosen
- kind: my-mistake
- rule: If a field's check needs other fields (a password against the name and e-mail), don't put it in an object-level refine: zod skips it while any field fails. Check it on its own and merge its problem into the rest.
- applies_to: zod@>=4 <5
- packages: zod@4.6.7
- assumed: `registerSchema.superRefine(…)` adds the password's problem to the others, so one press shows every field's problem and focus goes to the first.
- happened: The register test typed `Password1!`, left the country empty and pressed Create account. Focus went to the country, and the password said nothing: `expect(locator('#register-password')).toBeFocused()` received "inactive" for 30 s.
- why: An object's refinements run only after its own shape has parsed. With `country` and `terms` failing, the refinement that judges the password never ran, so a person would fix the country, press again, and only then hear the password is weak: two rounds for one form.
- fix: `newPasswordProblem(password, { name, email })` in `lib/auth/forms.ts`, called beside the schema, its problem merged into zod's in the form's order (`ORDER`); the same for the reset form (`resetProblems`). One press shows the password's problem, the country's and the terms' together, and focus goes to the first in reading order.
- check: The register test in `tests/fixtures/auth.spec.ts` on the rebuilt fixture build: after one press, `#register-password` is focused and `#register-password-error` shows "This is easy to guess…", with the country and terms errors on screen too.
- evidence: The first run's failure message, quoted above; passing after the change.

## P5b.6 — A mount effect that used a `useSyncExternalStore` value got the server snapshot: the magic link signed in and forgot where it was going
- kind: my-mistake
- rule: If a value comes from `useSyncExternalStore` with a server snapshot, an effect that runs on mount sees the hydration render's value, which is the server's. Read the source directly in that effect.
- applies_to: react@>=18 <20
- packages: react@19.3.1, next@16.4.3
- assumed: `useNext()` (the address's `?next=`, read through `useSyncExternalStore` with `null` on the server) is the client's value by the time an effect runs.
- happened: Opening `/magic-link?token=…&next=%2Fabout` spent the token and signed in, then went to `/`: the test's `waitForURL(/\/about$/)` timed out, its log reading "navigated to …/magic-link?next=%2Fabout", then "navigated to http://localhost:6602/".
- why: During hydration React renders with `getServerSnapshot` so the HTML matches, and re-renders with the client snapshot afterwards. The `useEffect(…, [])` that handles the token belongs to the hydration render, so the `next` it closed over was the server's `null`. Handlers that run on a press later see the client value, which is why sign-in and register were right.
- fix: The arrival path reads `safeNext(new URLSearchParams(location.search).get("next"))` itself, inside the effect (`components/auth/magic-link.tsx`).
- check: The magic link test in `tests/fixtures/auth.spec.ts` lands on `/about` on the rebuilt fixture build.
- evidence: The navigation log quoted above.

## P5b.7 — Base UI's Checkbox gives its `id` to a hidden 1 px input pinned at the top-left of the window, not to the box people see
- kind: not-in-docs
- rule: If `<Checkbox id="x">` (Base UI) won't take a click or focus by `#x`, the id is on its hidden `<input>` (fixed, 1 px, top-left). Target the `role="checkbox"` span: a data attribute on the Root lands there.
- applies_to: @base-ui/react@>=1.0 <2
- packages: @base-ui/react@1.9.0 (through shadcn's `checkbox.tsx`)
- assumed: `id` on the Root is the box's id, like any other control, so `document.getElementById(id).focus()` after an error and Playwright's `locator("#id").click()` reach the box.
- happened: The register test timed out at 2.0 min with the terms unticked. A probe found `#register-terms` is `<input tabindex="-1" type="checkbox" aria-hidden="true" style="…position:fixed;top:0;left:0;width:1px;height:1px">`, and the click waited out 30 s because "`<div class="auth-photo-content">` … subtree intercepts pointer events": the input sat under the photograph in the window's corner. The visible box is a `<span role="checkbox" id="base-ui-…">` with a generated id.
- why: The Root renders a span for the box and a visually hidden native input for forms and labels; `id` goes to the input so `<label htmlFor>` works natively. Focusing the input after an error moves focus to something nobody can see.
- fix: `CheckRow` puts `data-check-row={id}` on the Root (it lands on the span); `focusFirst` looks for `[role='checkbox']` first and skips `aria-hidden` inputs; the form's focus target for the terms is the row's wrapper (`register-terms-field`); tests click `[data-check-row="register-terms"]` and read `aria-checked`.
- check: The register, claim and two-factor tests in `tests/fixtures/auth.spec.ts` on the rebuilt fixture build; after an unticked submit, focus is on the visible box.
- evidence: The probe's printout and the click's call log, quoted above.

## P5b.8 — `error.tsx` and the client parts of `not-found.tsx` ride in every page's first load: a designed error page cost every page 18.7 KB
- kind: not-in-docs
- rule: If a blank page's JS grows when you design the error or 404 page, it's because their client components load with every page. Keep `error.tsx` light and `React.lazy` the designed view; lazy-load any heavy client part of `not-found.tsx`.
- applies_to: next@>=15 <17 (App Router)
- packages: next@16.4.3 (Turbopack build), react@19.3.1
- assumed: The error page's code loads when an error happens, and the 404's client parts when a 404 is shown.
- happened: `shell.spec.ts`'s weight test measures `/fixtures/blank` and `/fixtures/shell`. With the designed `ErrorView` (photograph, logo, copy button, toasts) imported by `error.tsx`, and `RouteGuard` imported by the 404's `GuardedNotFound`, the blank page read 292,696 bytes of gzipped JS. Making both `React.lazy` behind a `Suspense` (a plain sentence and Try again as the error's fallback; the guard's own hiding markup as the 404's) brought it to 273,952: 18,744 bytes less, on every page, the shell's page by the same amount.
- why: A segment's `error.tsx` is a client component the layout renders as its error boundary, so it's in the segment's bundle before any error; the 404's element is part of the segment's tree too, and its client components are referenced with it.
- fix: `app/[locale]/error.tsx` lazy-loads `ErrorView` (its id helpers moved to the tiny `components/system/error-id.ts`); `GuardedNotFound` lazy-loads `RouteGuard` only for a private prefix.
- check: The `SHELL_WEIGHT` line of `tests/fixtures/shell.spec.ts` on two fixture builds, before and after: `"blank":{"gzip":292696}` then `"blank":{"gzip":273952}`. `/500` and the guard tests in `tests/fixtures/auth.spec.ts` still pass.
- evidence: The two `SHELL_WEIGHT` lines.

## P5b.9 — In `next/og`, an overlay placed with `inset: 0` has no size: the scrim behind the title was never drawn
- kind: not-in-docs
- rule: If a full-size overlay in an `ImageResponse` doesn't show, give it `top`, `left`, `width` and `height`: the renderer doesn't size an absolute box from `inset`.
- applies_to: next@>=15 <17 (next/og, its bundled satori)
- packages: next@16.4.3
- assumed: `position: absolute; inset: 0` fills the parent, as in a browser.
- happened: The first OG images, opened from the build, showed white serif and Persian titles straight on the bright sky of `hero-1`: the dark gradient meant to sit under them wasn't there at all, and the column meant to put the title at the bottom had its title near the top.
- why: The renderer's layout reads the longhand offsets; with `inset` alone the box kept no width or height, so its background had nothing to fill and `justify-content: space-between` had no height to spread over.
- fix: One `fill` style, `{ position: "absolute", top: 0, left: 0, width: 1200, height: 630 }`, on the photograph, the scrim and the content column in `src/app/api/og/route.tsx`.
- check: `/api/og` rendered in both languages and opened: the gradient darkens the reading side, the title sits above the tagline at the foot, white text reads on it.
- evidence: `.cache/qa/p5b/og-en.png` and `og-fa.png` from the build before the fix, against the same route rendered after it.

## P5b.10 — A dark scrim drawn as a masked layer banded over a smooth sunset sky; the same curve as a gradient of the dark colour didn't
- kind: design
- rule: If a scrim over a photograph's smooth sky shows vertical bands, check it isn't a solid layer under `mask-image`: a gradient of the scrim colour with the same stops draws smoothly. Masks stay for fades into the page.
- applies_to: other: CSS scrims over photographs in Chrome (mask-image vs background gradient)
- packages: Chrome (installed, through Playwright 1.64.1)
- assumed: The house rule (fades are masks, never gradients in the background colour) applies to every scrim, and more stops would smooth any banding.
- happened: On `/fa/coming-soon` at 1440, the sunset sky behind the title showed vertical bands about 30 px apart through a nine-stop masked night layer. A sixteen-step cosine mask left them a little finer and still visible. With the scrim hidden the sky is smooth, so the bands were the scrim's.
- why: Not established; the masked layer is composited through an alpha mask, and the same curve painted as the layer's own gradient isn't. The house rule exists because a gradient in the page's colour seams on the other theme; a scrim over a photograph is the night colour in both themes, so it can't.
- fix: `.system-hero-scrim` is a `background-image` of `color-mix(in oklab, var(--night) …%, transparent)` stops along the same cosine curve, from the reading edge and at the foot (`src/styles/system.css`).
- check: Crops of the same 500 x 300 sky at 1440, opened at full size: `.cache/qa/p5b/scrim-mask-9-stops.png` and `scrim-mask-17-stops.png` banded, `scrim-gradient-17-stops.png` smooth, `scrim-none.png` the sky alone.
- evidence: The four crops.

## P5b.11 — The frames after an OTP sent itself showed "no sign-in is waiting" for a moment: the success cleared the state the page was drawing
- kind: design
- rule: If a step's success clears the state its own page renders from (a pending sign-in, a draft), set a "leaving" state first and draw that, or the page flashes its empty or error state before the next one arrives.
- applies_to: other: multi-step sign-in flows driven by a client store and a router navigation
- packages: next@16.4.3, react@19.3.1
- assumed: `router.replace()` after a successful code moves the visitor on before anything re-renders.
- happened: Six frames through the Persian two-factor step typing a real code, 150 ms apart: on the sixth digit the form vanished and the page read «در این زبانه ورودی منتظر کد نیست…» ("there's no sign-in waiting for a code in this tab"), with its Sign in button, until the home page arrived. No test saw it: each waits for the next URL.
- why: `finishSignIn` removes `pending` from this tab's flow, the flow's subscribers re-render at once, and the navigation's new page comes a frame or more later.
- fix: `TwoFactor` and `VerifyEmail` set `leaving` before they finish, and draw a calm "Signing you in…" status meanwhile.
- check: The same frames, taken again on the rebuilt final build: `.cache/qa/p5b/motion-otp-before-leaving-fix.jpg` against `motion-otp.jpg`.
- evidence: The two contact sheets.

## P5b.12 — On a phone the sign-in photo band grew to twice its height while the form was still arriving, then jumped back
- kind: design
- rule: A one-column grid with `min-height: 100svh` and auto rows hands a short page's spare height to every row: give the rows their intent (`grid-template-rows: auto 1fr`, header first, content takes the rest) so a band of fixed height can't grow while the content below it is still empty.
- applies_to: next-app-router, css
- packages: next@16.4.3
- assumed: `.auth-photo { height: clamp(11rem, 30svh, 15rem) }` fixes the band's height, so nothing below it can move.
- happened: `scripts/qa/paused-document.mjs` at 390 × 844, document held just inside `<main>`: `DIV.auth-panel y474->240` on every sign-in page, a shift of 0.12 to 0.28 (limit 0.01). At 1440 nothing moved. Every finished page looked right, so no sheet showed it.
- why: The band keeps its own height, but its grid row doesn't: rows of `auto` stretch to fill the container's minimum height, so with an empty `<main>` the first row took half the 470 px left over and the form started at 474. The form's content arriving used up the spare height and the row shrank back.
- fix: `.auth-root { grid-template-rows: auto 1fr }` below 64rem, `none` above it (one row, where both columns are the window's height anyway).
- check: The same paused-document run on the rebuilt final build.
- evidence: `.cache/qa/p5b/paused-before-rows-fix.log` and `.cache/qa/p5b/paused.log`.

## P5b.13 — The maintenance and offline pages carried all of zod, for one helper that cleans typed text: P2a.5 again, from a file its guard didn't cover
- kind: my-mistake
- rule: A helper imported from a schema file brings the whole validation library with it. Keep helpers that pages share out of files that import a library, list each page's own chunks with the libraries in each before guessing, and in the browser use `zod/mini`. A lesson's guard covers the folders it names: when a new folder starts importing the library, widen the guard in the same change.
- applies_to: next-app-router, zod
- packages: next@16.4.3, zod@4.6.7
- assumed: zod is in the browser only where a form validates; the status pages' notify form only cleans its e-mail. P2a.5 said exactly this about the schema files, and I didn't read it again before putting `readTyped` beside the sign-in schemas.
- happened: The final build's weights over the shell (gz): maintenance and offline +43.6 KB against a 25 KB target, login +78.2 and register +90.8 against 70. The status pages' only route to zod was `readTyped`, a two-line helper in `lib/auth/forms.ts` beside the schemas. P2a.5's ESLint rule watches `lib/mock`, `lib/api`, `lib/*` and `stores`, not `lib/auth` or `components`.
- why: A module import brings the module's own imports: `forms.ts` imported `zod`, and zod's classic API (methods on every schema) can't be tree-shaken, so one helper cost the whole library.
- fix: `readTyped` moved to `lib/digits.ts`; the schemas use `zod/mini` (the same rules as functions: `z.string().check(z.minLength(1, "emailRequired"))`, `z.pipe(z.string(), z.transform(…))`), with the same messages, checked case by case (DECISIONS P5b.16). ESLint now fails a classic `zod` import, or a value import from a schema file, in `components`, `app`, `features`, `lib/auth` and `lib/site`: a probe file with both imports gave two errors. Also, Google, Apple and Facebook's step became a lazy `social-step.tsx` that loads on the first hover, focus or press, and the sign-in marks left the file of every brand's paths (`icons/marks/sign-in.tsx`).
- check: The same weight run on the final build: maintenance and offline +10.5, forgot and reset +43.0, login +43.1, register +62.6. The first two changes went into one build together, so I can't say how much each saved.
- evidence: `.cache/qa/p5b/chunks.txt` from `node scripts/qa/page-chunks.mjs` (each page's chunks beyond `/checkout/failed`'s, with the libraries found in each: zod is only on the form pages now); the weight table in PROGRESS.

## P5b.14 — `safeNext` checked the address as typed, then let `URL` resolve it: `/x/..//evil.example` came out as `//evil.example`, and signing in left the site
- kind: my-mistake
- rule: Check a redirect target in the form it will be used, after every step that changes it: run the check again on what the parser hands back (dot segments resolved, a locale or base taken off), never only on the raw string. Then test it by signing in and watching where the browser goes, with the other site's host answered by the test.
- applies_to: next-app-router, next-intl, security
- packages: next@16.4.3, next-intl@4.14.9
- assumed: One slash and then not a slash or a backslash, checked on the decoded string, means a path on this site; `new URL(…, BASE)` and taking off `/fa` only tidy it.
- happened: The orchestrator ran `safeNext` on my commit: `/x/..//evil.example`, `/fa//evil.example`, `/fa%2F%2Fevil.example`, `/%2E%2E//evil.example`, `/a/%2e%2e//evil.example`, `/fa/.//evil.example`, `/tours/../..//evil.example` all returned `//evil.example`, and `/fa///evil.example` `///evil.example`; `loginHref` built `/login?next=%2F%2Fevil.example` from them. The refused-next fixture test, given four of them on the build of that commit, with requests to `evil.example` answered by the test: after the demo chip and Sign in, the browser was at `http://evil.example/` for all four, and the six values it already had stayed on the site. My own first attempt at this proof was wrong: I routed `/evil\.example/` against the whole address, which also caught the site's own `/login?next=…evil.example`, and read that as the browser leaving. Routing by `url.hostname` fixed the proof.
- why: The leading-slash test ran on the decoded string. `URL` then resolved `..` and `.` (`/x/..//evil.example` has the path `//evil.example`), and the locale was taken off after that (`/fa//evil.example` became `//evil.example`). The router reads a path that starts with two slashes as protocol-relative: another host.
- fix: `safeNext` runs the same check (`ONE_SLASH`) again on the path it returns, after resolving and after the locale is off, and gives null otherwise; `finishSignIn` passes `next` through `safeNext` once more, the one place a sign-in leaves from. Everything accepted before still is (`/tours/../deals` → `/deals`, `/fa/tours/./kyoto?x=1` → `/tours/kyoto?x=1`, `/fa` → `/`).
- check: `tests/unit/auth.spec.ts` with ten such values, each null and each giving a plain `/login`; the refused-next fixture test with four of them and the host answered by the test, which also fails if any request reaches the other host.
- evidence: `.cache/qa/p5b/safe-next-before-fix.txt` and `.cache/qa/p5b/refused-next-before-fix.log` (before); the test runs after, in PROGRESS.

## P6a.1 — A world map from world-atlas's TopoJSON drew two lines straight across the world: Russia's and Fiji's rings cross 180°
- kind: not-in-docs
- rule: If a plate carrée world map from Natural Earth / world-atlas shows hairlines across the whole width, a ring crosses the antimeridian. Detect a step of more than 180° in a ring and add 360° to its negative longitudes, so it runs off the right edge instead.
- applies_to: other: world-atlas@2 (Natural Earth 1:110m countries) drawn as SVG paths without d3-geo
- packages: world-atlas@2.0.2 (countries-110m.json, read as data by scripts/build-world-map.mjs)
- assumed: Natural Earth is cut at the antimeridian, so projecting each ring's points straight onto x = (lon + 180) × k is safe.
- happened: The first PNG of the map (1400 px wide) had a pale horizontal line across the full width at about 62°N and another at about 55°S. Every country was otherwise right.
- why: Some rings in countries-110m.json run from 179.x° to −179.x° within one ring (Russia's Chukotka, Fiji), so the path's next point is drawn 999 units to the left. d3-geo clips these for you; drawing the paths yourself, nothing does.
- fix: In `ring()`, if any two neighbouring points differ by more than 180° of longitude, every negative longitude in that ring gets +360°: the piece past 180° falls outside the viewBox and is clipped by the SVG, and nothing crosses the map.
- check: `node scripts/build-world-map.mjs …countries-110m.json`, the paths rendered to PNG with sharp at 1000 px: no line at any latitude, Russia's east ends at the right edge, Fiji is off the map (two specks lost at this scale).
- evidence: `.cache/qa/p6a/world-after-unwrap.png`; the file is 110,517 bytes, 32,051 gzipped, for 177 countries and Antarctica left out.
- snippet:
  ```js
  // before: points.map(project)
  const crosses = points.some(([lon], i) => i > 0 && Math.abs(lon - points[i - 1][0]) > 180)
  return points.map(([lon, lat]) => project([crosses && lon < 0 ? lon + 360 : lon, lat]))
  ```

## P6a.2 — My Karvan's overview carried 16.8 KB of password-strength and PBKDF2 code, for a function that ranks tours
- kind: my-mistake
- rule: Before a page imports a helper from a module that also writes, list the page's chunks and look for that module's neighbours. A read path and a write path in one file travel together: split the read side into its own light file and re-export it.
- applies_to: next-app-router, other: a shared helper file whose other exports import heavy code
- packages: next@16.4.3 (Turbopack)
- assumed: `pickTours` and `readPreferences` are a few lines over the tour index; importing them from `lib/auth/preferences.ts` costs those lines.
- happened: Listing the overview's scripts on `next start` (a session in storage, every script's text searched for marks): one chunk of 16.8 KB gzipped held both the strength meter's word lists (`unleet`, `qwerty`) and the PBKDF2 code. Nothing on the overview hashes a password.
- why: `preferences.ts` also holds `savePreferences`, which imports `patchCustomer` from `lib/auth/accounts.ts`, which imports the hashing and the password rules. The bundler keeps a module's imports when any of its exports is used.
- fix: The read side (`BUDGETS`, `readPreferences`, `pickTours`) moved to `lib/auth/picks.ts`, which imports only the overlay's reader; `preferences.ts` re-exports it, so onboarding and the home are unchanged. The overview imports `picks.ts`.
- check: The same listing on the rebuilt build: no chunk carries the strength or PBKDF2 marks any more, and the overview's scripts came to 337.6 KB gzipped in all against 342.2 before (the rest of that chunk was shared code that stays).
- evidence: `.cache/p6a-marks.mts /account`, before: `16.8 KB 2zdqnw7dp58li.js strength,pbkdf2,query`, 29 scripts, 342.2 KB; after: no such line, 29 scripts, 337.6 KB.

## P6a.3 — The trip page took the whole checkout success page, tour cards and all, to draw one boarding pass
- kind: my-mistake
- rule: When you reuse one component from another page's file, check the chunks: a page component file brings its imports along. Move the reused piece into a file of its own that both import.
- applies_to: next-app-router, other: reusing a component exported from another page's component file
- packages: next@16.4.3 (Turbopack)
- assumed: Exporting `BoardingPass` from `success-page.tsx` and `Timeline` from `track-status.tsx` reuses only those two functions.
- happened: The trip page's first tab came to +91.5 KB of JavaScript over the shell against a target of 90. Its scripts, beside My Trips', held a 16.8 KB chunk with the success page's share button and document buttons, and a 10.9 KB chunk of `TourCard` from its upsell rail.
- why: Each module is kept whole when any export is used, with everything it imports; the success page imports the tour cards, the rail and the document kit's buttons.
- fix: `BoardingPass` moved to `components/site/checkout/boarding-pass.tsx` (with the success page's own lazy QR) and `Timeline` to `components/site/track/timeline.tsx`; the success page, `/track-booking` and the trip page import them from there.
- check: `npx tsx scripts/qa/account.mts weight 289.2` on the rebuilt build: the trip page's first tab went from +91.5 KB to +63.9 KB of JavaScript over the shell, in both languages and at both widths; the success page's own weight test is in the whole fixture run.
- evidence: the two `weight` runs' lines for `/account/trips/TRV-W4CA9N` (PROGRESS, P6a, "Weight"), and the chunk listing that named the success page's marks (`navigator.share`, `checkout-doc`, `TourCard`) in a script the trip page loaded and My Trips didn't.

## P6a.4 — A boarding pass beside an eight-step status line squeezed the trip's name into four lines; the steps read better across, under the pass
- kind: design
- rule: When a page's header is a ticket (photo, facts, a QR stub) and a status line, don't put them side by side below about 1600 px: the ticket's middle column is what's left over and the title breaks into four lines. Run the steps across under the ticket from 1024 px, down the card on a phone.
- applies_to: other: a header made of a boarding pass and a multi-step status line, in an app shell with a sidebar
- packages: next@16.4.3, the checkout's `BoardingPass` and P4c's `Timeline`
- assumed: A 22rem column for the eight steps beside the pass, as on `/track-booking`, where the page is one column of 720 px and the line goes under the pass anyway.
- happened: At 1440 inside the shell (a 264 px sidebar), the pass's words had about 240 px between the 16rem photo and the 12rem stub: "Istanbul and Cappadocia: From the Bosphorus to the Fairy Chimneys" took four lines, the facts wrapped in pairs, and the steps' column was a tall strip beside a short pass.
- why: A ticket has two fixed parts (photo, stub) and gives the rest to its words, so every pixel taken by a neighbouring column comes out of the title.
- fix: The pass takes the full width; the status line is its own card under it, `grid-template-columns: repeat(8, minmax(0, 1fr))` from 64rem with each step's dot on top and the connecting line drawn across (`.account-trip-steps`), and the same vertical list below that.
- check: The itinerary sheet at 1440, before and after: the title on one line, the facts in one row of four, eight steps in one row, and the tabs above the fold; the same in Persian, steps running right to left.
- evidence: `.cache/qa/p6a/before-header-payments-1440.jpg` and `.cache/qa/p6a/after-header-itinerary-1440.jpg`.

## P6a.5 — A test read the stored booking right after "Move to these dates" and found nothing: "not empty" was already true before the write
- kind: my-mistake
- rule: After a press that writes through a simulated (or real) network, wait for the page to show the new value, captured as "different from what it was", never for a condition that was already true. Then read storage.
- applies_to: @playwright/test@>=1.40, other: an app whose writes pass a simulated latency before they land
- packages: @playwright/test@1.64.1
- assumed: `await expect(dates).not.toHaveText("")` after the click waits for the move to finish.
- happened: `TypeError: Cannot read properties of undefined (reading 'bookings')`: the overlay had no `bookings` collection yet when the test read it.
- why: The boarding pass's dates were never empty, so the assertion passed at once; the mutation was still inside `withBook`'s 150 to 600 ms simulated wait.
- fix: Read the dates' text before the press and wait for `not.toHaveText(was)`.
- check: `-g "change dates|each tier|blocked storage"` on the same fixture build: 3 passed (50.6 s), the stored patch's `departureId` and total equal to what the card showed.
- evidence: `.cache/p6a-fix1.log`, failure 1.

## P6a.6 — A refund-per-tier test chose its tour by name, and that tour has free cancellation: 75 days out gave 100%, not 90%
- kind: my-mistake
- rule: Choose a test's record by the property the test is about (here `freeCancellation === false` and a date inside each tier's window), found from the data, not by a name you remember.
- applies_to: other: tests over seeded data whose records differ in policy
- packages: @playwright/test@1.64.1
- assumed: `persian-heartland`, the tour the checkout's tests book, has the 90/50/0 tiers.
- happened: `Expected: "90" Received: "100"` on the cancel card's `data-refund-pct`, with a refund of the whole deposit.
- why: That tour has free cancellation (100% to 7 days before, nothing after), so its tiers aren't the three the test was about. The card was right; the test was wrong.
- fix: The test finds a tour without free cancellation that has a date with two seats in each window (60 days and more, 31 to 58, 2 to 28) and books one in each, then checks the card against `refundPct` and that each window really is 90, 50 and 0.
- check: The same run: the three windows read 90, 50 and 0, and each stored refund equals `Math.round(paid × pct / 100)` (none for 0).
- evidence: `.cache/p6a-fix1.log`, failure 2.

## P6a.7 — "No personal data in any address" failed on every avatar: the seed spells ids from the invented person's name, and the avatar's address is its id
- kind: design
- rule: If records' ids are made from names (`cus-sara-ahmadi`, `trv-sara-kaveh`), they end up in addresses wherever an id is used as a key (an avatar's `src`, a link). Make ids opaque, or hash the id before it becomes a URL.
- applies_to: other: seeded demo data with readable ids, avatars served by id
- packages: next@16.4.3, @dicebear/core@10.7.0 (through /api/avatar/[seed])
- assumed: Only typed values (e-mail, names, card numbers) could reach an address, and the pages never put those there.
- happened: The check found `http://localhost:6602/api/avatar/cus-sara-ahmadi.svg`, twice per page: the header's and the shell's avatar (P3's pattern), and the trip cards ask for `trv-sara-kaveh.svg` the same way.
- why: P2a's seed gives the demo people readable ids, and every avatar since P3 is drawn from the record's id as its seed.
- fix: None in P6a: the person is invented and the id is the seed's. The test now leaves `/api/avatar/` out and still refuses an e-mail, a name, a card's digits or a passport number anywhere else; P8 should hash the seed in the avatar's address (Known gaps).
- check: The same run: blocked storage goes to sign-in with no error, Persian digits throughout the payments tab, and no typed data in any address.
- evidence: `.cache/p6a-fix1.log`, failure 3.


## P6a.8 — A file input hidden with `sr-only` behind an "Attach" button failed axe's `label` rule, serious
- kind: my-mistake
- rule: A visually hidden `<input type="file">` opened by a visible button is still in the accessibility tree and the tab order. Name it (`aria-label`, the button's words) and take it out of the tab order (`tabIndex={-1}`); the button is what people reach.
- applies_to: other: custom file pickers, @axe-core/playwright@4
- packages: @axe-core/playwright@4.14.0
- assumed: `className="sr-only"` plus a labelled button beside it is enough.
- happened: `messages 390 en: label #trip-attach … Element does not have an implicit (wrapped) <label> … aria-label attribute does not exist or is empty`.
- why: `sr-only` only hides the box; the input stays focusable and nameless. The review's photo input had the same fault.
- fix: Both inputs got `tabIndex={-1}` and the button's own words as `aria-label`.
- check: The axe test on the rebuilt fixture build: those inputs pass at 390 and 1440 in both languages. It then found the top bar's search button named "Search" while it shows "Search tours, places and help" (`label-content-name-mismatch`, a rule P4a already wrote down); named by its own words, the whole spec passed, 24 of 24.
- evidence: `.cache/p6a-fix1.log`, failure 4.

## P6a.9 — `next start` gzips every page but sends `force-static` route handlers' JSON uncompressed: 67.5 KB where 9.6 KB would do
- kind: not-in-docs
- rule: If a "static file" served by an App Router route handler (`export const dynamic = "force-static"`) looks heavy on the wire, check its `Content-Encoding`: `next start` sends a cache HIT of it without one, while pages get gzip. Measure with `Accept-Encoding: gzip`; compress in front (nginx, a CDN) or emit the file into `public/`.
- applies_to: next@16.4 (next start, route handlers with dynamic = "force-static")
- packages: next@16.4.3
- assumed: `next start`'s compression covers everything it serves, as it does the documents (P5b's and P6a's document figures are gzipped).
- happened: With `Accept-Encoding: gzip, br`, `/fa/account` and `/account/trips` came back `Content-Encoding: gzip`; `/api/account/en/catalog` and P3's `/api/shell/en/index` came back with `x-nextjs-cache: HIT` and no encoding at all. Bytes on the wire against the same body gzipped: `/api/account/me` 67,501 against 9,609; the catalog 24,848 against 5,624; a tour's `trip` file 11,964 against 4,200; P3's tour index 22,682 against 6,857. `public/maps/world.json`, a real static file, was compressed: 31,357 of 110,517.
- why: Not established. The cached route-handler response is written out without passing the compression the page responses get.
- fix: None in P6a: a deployment normally has a compressing proxy in front (UpFork's demos sit behind nginx and Cloudflare), and the fixture and QA runs are the only uncompressed readers. Recorded for P8 (Known gaps), which can move these files into `public/` at build time or check them behind the real proxy. The account pages' "data" column in PROGRESS is the uncompressed figure.
- check: `curl -s -D - -o /dev/null -H "Accept-Encoding: gzip, br" http://localhost:6602/<path>` for each path above, and `curl -s <path> | gzip -9 | wc -c` for the gzipped size.
- evidence: The two curl runs' output, copied into PROGRESS, P6a, "Weight".

## P6a.10 — A 2.6-second "typing" state passed nine runs in ten: on a loaded machine Playwright never polled while it was there
- kind: tools
- rule: To prove a state that lasts a moment (a typing line, a toast, a flash), install a MutationObserver before the action that sets a flag when the element appears, and assert the flag after the lasting state. Don't `toBeVisible()` a transient: it races the CPU.
- applies_to: @playwright/test@>=1.40
- packages: @playwright/test@1.64.1
- assumed: `await expect(locator).toBeVisible()` right after the press catches something on screen for 2.6 s.
- happened: With `--repeat-each=10 --workers=3`, CPU near 100% from other builds: one run failed `locator('[data-typing]') … element(s) not found` for 30 s, while its page snapshot showed the message sent and "Delivered. Parisa Karimi usually replies within one working day.", the state that follows the typing line.
- why: The line was shown and taken away between two of Playwright's checks; under load those checks were further apart than the state lasted.
- fix: The test observes the DOM from before the press (`window.__typing = true` when `[data-typing]` appears), waits for "Delivered", then asserts the flag.
- check: The same test with `--repeat-each=10 --workers=3` on the same fixture build: 10 passed (3.0 m).
- evidence: `.cache/p6a-repeat.log` (39 passed, 1 failed, before) and `.cache/p6a-repeat2.log` (10 passed, after).

## P6a.11 — A trip opened at `?tab=payments` on a phone showed Itinerary, Documents and Travelers in the tab strip, and no tab chosen
- kind: design
- rule: A tab strip that scrolls sideways must bring the chosen tab into its own view whenever the choice comes from outside a press (the address, a link, a reload). Scroll the strip itself (`scrollLeft` by the difference of the two boxes); `scrollIntoView` also scrolls the page to the strip, which on a phone is a screen down.
- applies_to: any horizontally scrolling tablist (here the shared `PillTabs`)
- packages: react@19.3.1
- assumed: The arrow keys already scrolled the strip (`scrollIntoView` in the key handler), so a deep link would too.
- happened: The final build's sheets at 390: the payments tab's panel under a strip showing the first three of seven tabs, with the pill out of sight on the right in English and half cut on the left in Persian. The overview's "Pay balance" and the trip cards' next actions open exactly these addresses.
- why: Only the keyboard path scrolled. A tab chosen by the address is chosen at the first render, with no press to follow.
- fix: `PillTabs` measures the chosen tab after each change of value and moves the strip's `scrollLeft` until it is inside, in either direction; the page itself doesn't move.
- check: `tests/fixtures/account.spec.ts`, "on a phone, a tab opened from the address is in view in its strip": payments and manage, English and Persian, at 390, the tab's box inside the strip's and `scrollY` 0.
- evidence: `.cache/qa/p6a/before-tab-strip-payments-390.jpg` (the build before the fix: the strip's first three tabs) and `payments-390.jpg` from the final build.

## P6a.12 — A server-rendered list sorted by what's on sale "today" re-sorts in a browser a day ahead: the deals grid's cards slide one place (CLS 0.040)
- kind: design
- rule: A list whose order depends on the day must not re-sort under the reader after hydration. Either keep the server's order and mark what changed (a sale that ended says so in its card), or sort only on a press. Test it on the day a listed item's date passes, not only on an ordinary day.
- applies_to: any server-rendered list ordered by a date-dependent value, here P4c's `dealsFor(tours, kind, today)` (`src/lib/site/deals.ts`)
- packages: next@16.4.3, react@19.3.1
- assumed: P4c's earlier-day test passing in P5a's and P5b's runs at 1440 meant `/deals` holds with the browser a day ahead.
- happened: On P6a's final build (rendered on operator day 2026-11-07), P4c's `earlier-day.spec.ts` "with the browser on the next day, at 1440" failed 5 of 5 alone: four times on `/deals`, CLS 0.040, once on `/` (a DIV from y 847 to 381, 0.046). On `/deals` the server's first card, "Queenstown to Sydney", went last in the browser, the other three cards of the row each moved 349 px left, and the banner's clock narrowed from 510 to 424 px.
- why: The browser runs `dealsFor` with its own day; on 2026-11-08 the first card's sale is a different departure, and the list is sorted by the sale, so the order changes after the server's HTML is on screen. On a day when no listed card's sale changes, nothing should move, which is probably why it passed in P5a's and P5b's runs (not checked on those days).
- fix: None in P6a; P6a doesn't touch the deals page or its data (no change under `components/site/deals` or `lib/site/deals*`). Recorded for P8 in PROGRESS, P6a, Known gaps.
- check: `.cache/p6a-deals-shift.mts 2026-11-08 1440` against the plain build: the server's and the browser's card order, and each shift's source with its rectangles.
- evidence: `.cache/qa/p6a/deals-next-day-shift.txt`, `.cache/p6a-earlier-day.log` (5 failed alone), `.cache/p6a-e2e.log` (45 passed, 1 failed).

## P6a.13 — A countdown test expected "22 days" and the page said 23: the test was written in the evening and run after midnight, before 09:00
- kind: tools
- rule: A test of a countdown to a time of day computes what it expects from the same instant and the same clock as the page (`instantOn(day, hour) - Date.now()`), never from the day's difference minus one. A day count to 09:00 changes at 09:00, not at midnight.
- applies_to: any test of a live countdown, here the overview's (`Countdown` to `instantOn(startDate, 9)`)
- packages: @playwright/test@1.64.1
- assumed: "The trip starts in 23 days, so the countdown shows 22 and some hours", true from 09:00 operator time onwards, when I wrote and first ran the test (21:36 and 23:39).
- happened: In the whole fixture suite at 02:04 (01:34 operator time on 2026-11-07, the fixture build's day), `[data-unit='days']` read "23days" for 30 s against an expected "22". The page was right: 23 days and 7.4 hours to 09:00 on day one.
- why: The expectation was `diffDays(today, start) - 1`, which holds only after 09:00.
- fix: The test takes `Math.floor((Date.parse(instantOn(start, 9)) - Date.now()) / 86_400_000)`, the countdown's own sum, and still checks the trip is 23 days out.
- check: The test alone on the same fixture build, `--repeat-each=5`, before 09:00 operator time.
- evidence: `.cache/qa/p6a/whole-run-countdown-error-context.md` (the whole run's failure) and `.cache/p6a-countdown-fix.log` (after the fix).

## P6a.14 — axe read a clipped, decorative phone as the background of a press wordmark sliding past: 2.41:1 that nobody can see
- kind: tools
- rule: Keep a decorative element's box inside the box of the parent that clips it. axe's colour-contrast check can take an element hidden by an ancestor's `overflow: hidden` (with rounded corners) as the background of text that passes over its box, so a reading against a moving marquee depends on where the marquee is at that instant.
- applies_to: @axe-core/playwright@4.14 with a marquee or any moving text near a clipped decoration; here P4a's home, `.app-band` and its `.app-phone-back`
- packages: @axe-core/playwright@4.14.0
- assumed: An element that `overflow: hidden` hides isn't anyone's background.
- happened: In P6a's whole fixture run, P4a's `home.spec.ts` "axe and no sideways scroll on / at 390" failed, and alone 5 of 5: `color-contrast` on the press marquee's 4th wordmark, `#5b6670` on `#222c37`, 2.41, with axe naming the back phone's ticket card (`home-sections-c.tsx:391`) as what's behind it. At 390 the back phone's box runs from y 13988 to 14450 and the band clips at 14260; the press marquee sits at 14364 to 14403. A screenshot shows the band's rounded bottom with nothing over the marquee. Without Playwright's "Desktop Chrome" device the wordmark was elsewhere at that moment and axe found nothing.
- why: The phone's box, clipped but present, overlaps where the wordmark is; which wordmark is there depends on the marquee's time. It passed in P5b's whole run.
- fix: None in P6a, which doesn't touch the home (no change under `components/site/home` or in `home.css`). For P8: keep `.app-devices` inside the band's box at 390 (or clip the phones themselves), so no box reaches the next section.
- check: `.cache/p6a-press.mts` (axe on the home at 390 with the test's device, printing the related node) and `.cache/p6a-press-shot.mts` (the boxes and a screenshot).
- evidence: `.cache/qa/p6a/whole-run-home-axe-error-context.md`, `.cache/qa/p6a/home-axe-alone.log` (5 failed), `.cache/qa/p6a/press-overlap-390.png`.

## P6b.1 — A floating button lifted by a measured CSS variable sat on the phone's tab bar for 1 to 4 s of every load, until hydration measured it
- kind: design
- rule: If a fixed layer is lifted above other floating parts by a variable that JS measures, give it a CSS default from the same parts (here the tab bar's height) and let JS add only the rest: before hydration the default is what shows.
- applies_to: other: floating corner buttons positioned over a measured dock (a CSS custom property set by a ResizeObserver after hydration)
- packages: next@16.4.3, react@19.3.1, @axe-core/playwright@4.14.0, Chrome (installed, through Playwright 1.64.1)
- assumed: The orchestrator saw axe's `target-size` fail 2 of 5 on My Karvan's first tab at 390 ("partially obscured (smallest space is 77.6px by 11px)") and thought of load. The dock was built so nothing lands on anything: its corners ride `translateY(-var(--dock-lift))`, measured from the column of floating parts.
- happened: Recorded every animation frame from the first paint at 390 (English, signed in): `--dock-lift` was unset until the dock's effect measured it, 1.1 to 2.1 s after navigation here (5 loads), and all that time the Demo pill was at y 844–888, on the Home tab at y 835–899 (overlap 2,930 px²); then it slid up 320 ms to 778–822. The 11 px axe reported is exactly the tab's strip below the pill (888 to 899). axe ran after `[data-next-trip]` and a wait for running animations; whenever the page's data arrived before the dock had measured (or before the slide began), axe met the pill on the tab. A visitor meets it on every load: on `/deals` as a member the site's own dock measured at 6.1 s, so the same pill sat on its Explore tab for 3.7 s.
- why: The measured value only exists after hydration, and the default `0px` means "nothing below me", which is false whenever the tab bar is in the column from the first paint (the boot script's `data-role` shows it before any script runs).
- fix: `src/styles/shell.css`: `--dock-base` on `.dock`, set to `calc(4rem + 2px + env(safe-area-inset-bottom))` (the bar's 4rem tab and glass's two 1px borders) under 48rem when a member's `[data-bottom-tabs]` is in the column, and `.dock-corners { inset-block-end: var(--dock-base) }`. `useDockMeasure` lifts by the column's height minus the base it reads back from the corners' computed style, so a pixel of difference is corrected, not kept. One rule for My Karvan's `FocusedDock` and the site's `Dock`.
- check: The same frame log on the rebuilt fixture build: the pill at 778–822 from the first painted frame (211 to 408 ms), overlap 0 in every frame, the measure arriving as `0px` with no slide; Persian the same at the right edge (pill 301–378, tab 311–389). `account.spec.ts:709` alone `--repeat-each=10`: 10 passed (30.4 m), where the orchestrator saw 2 of 5 fail.
- evidence: `.cache/p6b/cover-before.log`, `.cache/p6b/cover-after.log`, `.cache/p6b/cover-after-fa.log`, `.cache/p6b/cover-after-site.log`, `.cache/p6b/cover-fix-run.log`; the script `.cache/p6b/cover.mts` with `cover-init.js`.
- snippet:
```css
/* before: 0 until JS has measured, so the corners start on the tab bar */
.dock-corners { inset-block-end: 0; transform: translateY(calc(var(--dock-lift, 0px) * -1)); }
/* after: the bar's own height in CSS from the first paint; JS adds only what floats above it */
@media not (min-width: 48rem) {
  html:is([data-role="traveler"], [data-role="admin"]) .dock:has(> .dock-column > .dock-tabs [data-bottom-tabs]) {
    --dock-base: calc(4rem + 2px + env(safe-area-inset-bottom, 0px));
  }
}
.dock-corners { inset-block-end: var(--dock-base); }
```

## P6b.2 — A Playwright init script written as a function and run with tsx threw `__name is not defined` in the page, silently
- kind: tools
- rule: If a function passed to `page.addInitScript` or `page.evaluate` from a tsx-run script does nothing, listen for `pageerror`: tsx's esbuild wraps named inner functions in `__name()`. Pass a string or a `{ path }` file.
- applies_to: tsx@4, @playwright/test@>=1.40 (addInitScript, evaluate with a function argument)
- packages: tsx@4.23.15, @playwright/test@1.64.1, Node 22.23.1
- assumed: A function given to `addInitScript` is serialised with `toString()` and runs in the page as written, as it does from a Playwright test file.
- happened: The frame logger for P6b.1 recorded nothing on five loads: no error in the script's output, an empty array. With `page.on("pageerror")`: `pageerror: __name is not defined`. The function's own source, printed from the same script: `()=>{const tick=__name(()=>1,"tick");return tick}`.
- why: tsx compiles with esbuild's `keepNames`, which rewrites each named function and arrow assigned to a const as `__name(fn, "name")` and defines `__name` at the top of the module. `toString()` carries the call into the page, where `__name` doesn't exist; the init script stops at its first named inner function. Playwright's own test runner doesn't use keepNames, so the same code works in a spec.
- fix: The logger moved to a plain `.js` file passed as `addInitScript({ path })` (`.cache/p6b/cover-init.js`); small ones can be a string.
- check: `.cache/p6b/name-trap.mts`: with the function, `pageerror: __name is not defined` and `log: []`; the `{ path }` logger in `.cache/p6b/cover.mts` then recorded every frame (`.cache/p6b/cover-before.log`).
- evidence: The two printed lines above; `search_lessons` for the error found nothing that fits.
- snippet:
```ts
// before (run with tsx): throws in the page, nothing logged
await page.addInitScript(() => { const tick = () => log.push(1); tick() })
// after
await page.addInitScript({ path: ".cache/p6b/cover-init.js" })
```

## P6b.3 — A script's multi-line find-and-replace changed nothing in a CRLF file, and said nothing: 68 of this repo's 664 source files are CRLF
- kind: tools
- rule: Before a scripted `replace()` of text that spans lines, normalise `\r\n` to `\n`, require exactly one match, and write the file's own endings back. With `core.autocrlf=true` some files are CRLF in the working tree.
- applies_to: other: Node scripts editing source files in a Windows checkout with git's core.autocrlf=true
- packages: git (core.autocrlf=true), Node 22.23.1
- assumed: The working tree's files have LF line endings like the repository's, so a pattern copied with `\n` from a file matches it.
- happened: Extending P6a's review composer, a `node -e` script replaced a two-line signature and threw `missing export function ReviewPrompt(...)`, only because it checked first; without the check `String.replace` returns the string unchanged and the edit is lost silently. `git ls-files --eol src` here: 68 files `w/crlf`, 572 `w/lf`, all `i/lf`; `review-prompt.tsx` and `mutations.ts` are among the CRLF ones, files written by tools since are LF.
- why: `core.autocrlf=true` converts LF to CRLF when git writes a file to the working tree (a checkout, a rebase), and back on commit. Files a tool writes afterwards keep the tool's LF, so one folder mixes both, and a `\n` in a pattern never meets a `\r\n`.
- fix: `.cache/p6b/edit.cjs`: reads the file, notes whether it has `\r\n`, matches on the `\n` form, refuses unless each pattern matches exactly once, and writes CRLF back where it found it.
- check: The same edit through `edit.cjs` applied to `review-prompt.tsx` and kept it `w/crlf`; every later edit of a CRLF file in this phase went through it or the Edit tool.
- evidence: `git ls-files --eol src | awk '{print $2}' | sort | uniq -c` → `68 w/crlf`, `572 w/lf`, `4 w/mixed`, `20 w/none`; `git config core.autocrlf` → `true`.

## P6b.4 — A document saved with its scan said "added in another browser": the row's write re-rendered the card before the file was stored
- kind: my-mistake
- rule: When a record and its file live in two stores (a row in local data, the bytes in IndexedDB), the row's subscribers render before the bytes land. Write the bytes first, or have the file store announce each save and look again.
- applies_to: other: a client store that notifies on write (useSyncExternalStore over localStorage) beside IndexedDB for files
- packages: react@19.3.1, Chrome (installed, through Playwright 1.64.1)
- assumed: `await saveDocument(...)` then `await putFile(doc.id, file)` is one save: the card that shows the file reads IndexedDB when it appears, by which time the file is there.
- happened: `account-p6b.spec.ts`, the vault: after saving a passport scan, `expect(locator('[data-doc-open]')).toHaveCount(1)` failed, `unexpected value "0"`, while the same test had just counted one file in IndexedDB. The card read "The scan was added in another browser".
- why: The mutation writes the row into the overlay, which notifies its subscribers at once; React renders the new card and its effect asks IndexedDB, which is empty, before the page's code reaches `putFile`. Nothing asks again.
- fix: `putFile` dispatches `karvan:files` when the bytes are stored, and a document's file line looks again on it (`lib/account/file-store.ts`, `travelers/vault.tsx`). The row can't wait for the file: the file is keyed by the id the row gets.
- check: The same test on the rebuilt fixture build: the card offers "PDF scan on this device… open", one file in IndexedDB, the kept name `passport.pdf`.
- evidence: `.cache/p6b/` run logs: the failing assertion above, then `ok 9 … travelers and documents …` in `spec-run2.log`.

## P6b.5 — A 6-by-4 notification matrix needs 395 px in Persian and 437 in English at 390: a card per topic, not a table, on a phone
- kind: design
- rule: If a preferences matrix (topics × channels) must fit a phone, measure the table's scrollWidth in each language first; when it overflows, make each topic a card of labelled switches in a 2×2 grid, and keep the table from 48rem.
- applies_to: other: notification preference matrices, any table of switches, in RTL and LTR at 390 px
- packages: next@16.4.3, Chrome (installed, through Playwright 1.64.1)
- assumed: Four short channel names (Email, SMS, WhatsApp, Push) leave room at 390 for a topic column, and Persian, with shorter words here, would fit if English did.
- happened: The same table forced on at 390 (`.cache/p6b/matrix-measure.mts`): in a card 356 px wide the table needs 395 px in Persian and 437 in English; each switch's cell takes 76 px, so the topic and its line get 90 px (Persian) or 111 px (English), and each row grows to 112 or 147 px of wrapped words. English is the worse of the two: its topic lines are longer.
- why: Four 44 px switches with their cell padding take about 300 px before any words; a topic name and its one-line explanation then wrap into a narrow column. The table's minimum width is the switches', not the words'.
- fix: `.matrix-wide` (the table) from 48rem; under it `.matrix-cards`: one card per topic, its name and line on top, the four channels as label-and-switch pairs in two columns. Both are rendered; CSS shows one, and `display: none` keeps the other out of the accessibility tree.
- check: The sheets at 390 in both languages: six cards, no sideways scroll, every switch labelled ("Booking updates by SMS"); the measurement above for the table.
- evidence: `.cache/p6b/matrix-measure.log`: `fa {"card":356,"table":395,"topicColumn":90,"topicHeight":112,"cell":76}`, `en {"card":356,"table":437,"topicColumn":111,"topicHeight":147,"cell":76}`.

## P6b.6 — The settings links on a phone hid the chosen one, "Privacy", past the strip's end in Persian: P6a.11 again, for links
- kind: design
- rule: A row of section links that scrolls sideways on a phone hides whichever section is last in reading order. With four or fewer, give them equal columns and drop their icons below 40rem; past that, scroll the chosen one into the strip (P6a.11).
- applies_to: other: sub-navigation link strips (settings sections) at 390 px, RTL and LTR
- packages: next@16.4.3, Chrome (installed, through Playwright 1.64.1)
- assumed: P6a.11's fix lives in `PillTabs`, and a plain list of four short links ("Profile", "Security", "Preferences", "Privacy") fits a phone anyway.
- happened: The first look at `/fa/account/settings/privacy` at 390 (`.cache/qa/p6b/look/settings_privacy-390-dark-fa.jpg`): the strip read «نمایه، امنیت، ترجیح‌ها» and then «حریم خ», cut at the left edge, on the very page it was naming. With icons and 0.875rem padding the four links need more than the 358 px a phone gives them, and in Persian the last in reading order is at the far left, where a strip that starts at the right overflows.
- why: The strip was `overflow-x: auto` with `white-space: nowrap`, sized for 1440; nothing brought the current link into view.
- fix: Under 40rem `.settings-nav ul` is `grid-template-columns: repeat(4, minmax(0, 1fr))`, links centred, icons hidden, words allowed to wrap (`styles/account-mine.css`).
- check: `.cache/p6b/phone-measure.mts` at 390 in Persian on each settings page: every link inside the strip's box (`"inView":true`), 44 px tall; the sheets at 390.
- evidence: `.cache/p6b/phone-measure.log`: privacy `{"linkLeft":17,"linkRight":106,"stripLeft":16,"stripRight":374,"inView":true}`; the first look's picture before.

## P6b.7 — Seventy notifications at once made the phone's page 11,105 px tall, with the preferences below all of them
- kind: design
- rule: If a list page also holds settings below the list, measure the page's height at 390 with real data; page the list (the latest few, then "Show older") so the settings are reachable without minutes of scrolling.
- applies_to: other: activity or notification centres with a settings section underneath, on a phone
- packages: next@16.4.3, Chrome (installed, through Playwright 1.64.1)
- assumed: Grouping by day keeps a notification centre short enough, and seventy rows is a demo's ordinary history.
- happened: The first look at `/fa/account/notifications` at 390 was a full-page picture 11,105 px tall (`.cache/qa/p6b/look/notifications-390-dark-fa.jpg`): 70 notifications in 40-odd day groups before "How we reach you".
- why: Every day group is a heading and a card; on a phone each notification takes two or three lines, so the list grew with the history while the matrix, the part a person comes to change, stayed at the bottom.
- fix: The centre shows the fifteen newest (counting within the chosen tab), then "Show older (55 more)" adds thirty at a time; "Mark all read" still marks every one in the tab.
- check: The same page at 390 in Persian on the next build: 3,964 px tall, 15 rows, the preferences starting at y 2,356.
- evidence: `.cache/p6b/phone-measure.log`: `notifications fa 390 height 3964 rows 15 prefs top 2356`; before, the picture's own height, 11,105 px.

## P6b.8 — On a desktop the Demo pill sat on the sidebar's "Fold the menu": a page's floating corners started at the window's edge, not the page's
- kind: design
- rule: In an app shell with a fixed sidebar, inset the floating corner buttons by the sidebar's width (and follow its fold), or they land on the sidebar's footer. Check each state: open, folded, the rail, and RTL.
- applies_to: other: a fixed dock of corner buttons over an app shell with a sticky sidebar (My Karvan)
- packages: next@16.4.3, Chrome (installed, through Playwright 1.64.1)
- assumed: The dock's corners (P3) and P6a's sidebar never meet: one floats over the page, the other is in the flow.
- happened: The first look at 1440 (`.cache/qa/p6b/look/wishlist-1440-light-en.jpg`): the pill at about x 20–113, y 838–878, over the fold button (x 12–251, y 844–888), its label showing only "…menu"; from 768 px it sat on the rail's lowest icons the same way, and in Persian at the right edge over the same button.
- why: `.dock-corners` spans the window (`inset-inline: 0`) with 1.25rem of padding: right for marketing pages, where nothing is at the bottom corner, wrong beside a sidebar whose footer is there.
- fix: `account.css`: from 48rem `html:has(.account-app) .dock-corners { padding-inline-start: calc(4.75rem + 1.25rem) }` (the rail), from 80rem `calc(16.5rem + 1.25rem)` unless `data-account-rail` is set, with a 260 ms transition, the fold's own.
- check: `.cache/p6b/pill-desk.mts` on the next build: the pill at x 284–378 beside a sidebar ending at 264 (1440, open), 96–190 beside 76 (folded, and the rail at 1024), 1079–1156 beside 1176 in Persian; "pill over sidebar: false" in all four.
- evidence: `.cache/p6b/pill-desk-after.log`; the first look's picture before.

## P6b.9 — The time under your own message failed contrast (3.9:1): 80% opacity on 11 px text over the teal bubble; P6a's axe never met one
- kind: design
- rule: Don't soften small text with `opacity` on a strongly coloured surface: it blends toward the surface and loses the contrast the full colour had. Use the full foreground there, and soften only on neutral surfaces; seed the state (a message of your own) that axe must see.
- applies_to: other: chat bubbles, badges and any small caption on a brand-coloured fill
- packages: @axe-core/playwright@4.14.0, Chrome (installed, through Playwright 1.64.1)
- assumed: P6a's thread passed axe at every width, so its bubbles were checked.
- happened: The P6b spec's axe at 1440 in English on `/account/messages/TCK-1001`: `color-contrast` on `.account-bubble-mine … > .opacity-80.mt-1.text-[0.6875rem]`, "insufficient color contrast of 3.9 (foreground color: #cee4e3, background color: #0c7a75, font size: 8.3pt (11px))". P6a's trip page had no message of the traveler's in its seeded thread, so its axe only ever met the coordinator's grey bubbles.
- why: `opacity: 0.8` mixes the primary foreground with the teal behind it; on the grey bubble the same 80% still passes because the foreground is dark on light.
- fix: `ThreadView` drops the opacity on the traveler's own bubbles and keeps it on the coordinator's (`components/account/thread-view.tsx`).
- check: The same spec's axe on the rebuilt build: 390 dark and 1440 light, both languages, all thirteen pages and their dialogs, nothing serious (`spec-run2.log`, 21 passed).
- evidence: The failure text above (first run of `account-p6b.spec.ts` axe), then `ok 21 … axe finds nothing serious …`.

## P6b.10 — A saved card's words beside its 13rem card picture got about 100 px at three columns: two columns until 110rem
- kind: design
- rule: Before putting a fixed-width visual (a card picture, a thumbnail) and its words side by side in a grid of N columns, work out the words' width at each breakpoint: column − padding − visual − gap. Under about 240 px, drop a column or stack the visual on top.
- applies_to: other: wallet or list items with a fixed-width picture beside text, in a multi-column grid
- packages: next@16.4.3, Chrome (installed, through Playwright 1.64.1)
- assumed: Three cards a row at 1440 makes a wallet look full, and the card picture's 13rem leaves plenty beside it.
- happened: The first look at `/account/payments` at 1440 (`.cache/qa/p6b/look/payments-1440-light-en.jpg`): "Visa ending 4242" broke over two lines, "Mastercard ending 5100" over two, "Expires in 3 months" over two and "Make default" squeezed its button. The content column there is about 1,104 px: three columns of about 357 px, minus 32 px of padding, the 208 px picture and a 16 px gap, leave about 101 px for the words.
- why: The picture is fixed (a bank card's proportions at 13rem); every px a third column takes comes out of the words.
- fix: `.wallet` is two columns from 48rem and three only from 110rem (`styles/account-mine.css`); under 30rem the picture sits on top of its words. Later the same day this was wrong at 768, beside the rail: P6b.12 replaced it with columns by the room a card needs.
- check: The review sheet at 1440 (`.cache/qa/p6b/payments-1440.jpg`): each card's name and expiry on one line, the buttons side by side.
- evidence: The first look's picture and the review sheet, same build day.

## P6b.11 — Five rewards in a grid of three left a hole at 1440; a six-column grid with spans fills every row at every width
- kind: design
- rule: If a grid's item count doesn't divide by its columns (five in three), don't leave the hole: lay it on a common multiple (six) and give items spans (three of 2 + two of 3), and at two columns let an odd last item span the row.
- applies_to: other: a fixed catalog of cards in a responsive grid (BUILD-RULES: never a hole beside equal cards)
- packages: next@16.4.3, tailwindcss@4.3.3
- assumed: Three columns from 64rem and five from 96rem would cover it, and the gap at 1440 would read as the row's end.
- happened: The first look at `/account/rewards` at 1440: three credits on the first row, then the transfer and the upgrade, and an empty third of the second row beside the upgrade.
- why: Five cards in three columns always leave a hole; equal-height cards make the empty third conspicuous.
- fix: `.redeem-grid` is `repeat(6, minmax(0, 1fr))` from 40rem: each card spans 3 (two a row), and an odd last one spans the row; from 64rem the three credits span 2 and the two extras 3, which is also how the catalog reads (credits, then things); from 96rem five equal columns.
- check: The review sheet at 1440 (`.cache/qa/p6b/rewards-1440.jpg`): two full rows; at 390, one column.
- evidence: The first look's picture and the review sheet.

## P6b.12 — The payments page scrolled sideways at 768 in both languages: its breakpoints counted the window, and beside the rail the page is 652 px
- kind: design
- rule: In an app shell with a sidebar or rail, size a page's grids and tables by the content column, not the window: at each breakpoint subtract the rail and the padding first. Prefer `repeat(auto-fill, minmax(min(100%, N), 1fr))` with N the room an item needs, and switch a table to cards by the width the table needs plus the shell. Look at 768, where the rail appears and the column is narrowest.
- applies_to: other: any page inside an app shell with a rail or sidebar (accounts, consoles), with multi-column grids or tables
- packages: next@16.4.3, tailwindcss@4.3.3, Chrome (installed, through Playwright 1.64.1)
- assumed: The review sheets at 390 and 1440 covered the layouts: a phone's cards below 48rem, the desktop's table and two wallet columns above it.
- happened: The final sheet run (`account-p6b.mts matrix`, 768 px): "payments 768 light en: scrolls sideways by 76px", 45 in Persian, the same with the dialog and the filters open. Measured (`.cache/p6b/overflow.mts`): the history `table.tx-table` 863 px wide from x 96 in a column that ends at 748, and a wallet card's "Make default" button at x 671 to 799. At 768 the rail takes 76 px and the padding 40: two wallet columns of 318 px leave 62 px beside the 13rem card picture, and the table switched from cards to columns at exactly 48rem.
- why: Both rules were written against the window (`@media (min-width: 48rem)`), but the account shell's icon rail starts at the same 48rem, so the first width with columns is the narrowest page there is. P6b.10's two columns were measured at 1440 only.
- fix: `.wallet` is `repeat(auto-fill, minmax(min(100%, 28rem), 1fr))`, so a column exists only when a card and its words fit (one at 768 and 1024, two from about 1280, three on a very wide screen); the history is a card per payment under 64rem, and from 64rem a table whose trip column takes what the others leave and truncates (`td:nth-child(2) { inline-size: 100%; max-inline-size: 0 }`, the others `nowrap`) (`styles/account-mine.css`).
- check: pending: the payments states' sheets and axe again on the rebuilt fixture build, at all five widths.
- evidence: The run's problem lines and `overflow.mts`'s output above.

## P6b.13 — A resolved thread's message list failed axe at 390 (`scrollable-region-focusable`): it scrolls, and nothing in it takes focus
- kind: design
- rule: A box with `overflow: auto` that can hold only text needs `tabIndex={0}` and a visible focus ring, or a keyboard can't scroll it. Axe flags it only when the box actually overflows and has no focusable child, so seed a state with a long thread and no links or files in it.
- applies_to: other: chat threads, logs, terms boxes, any capped-height scrolling list of text
- packages: @axe-core/playwright@4.14.0, Chrome (installed, through Playwright 1.64.1)
- assumed: P6a's thread passed axe at every width, and P6b's open thread too, so the list was fine.
- happened: The final axe run (`account-p6b.mts axe`) on `thread-resolved` at 390, both languages, light and dark: "scrollable-region-focusable ol", "Element should have focusable content. Element should be focusable". At 390 the resolved thread's messages overflow the list's 32rem; the open threads it had checked held an attachment link or were short enough not to scroll.
- why: `.account-bubbles` has `max-height: 32rem; overflow-y: auto`; a keyboard scrolls a box only through something focusable inside it or the box itself.
- fix: The `ol` takes focus (`tabIndex={0}`, its `aria-label` already names it) and shows the ring on `:focus-visible` (`components/account/thread-view.tsx`, `styles/account.css`). It reaches P6a's Messages tab too, which is the same component.
- check: pending: `thread-resolved` and `thread` in axe on the rebuilt fixture build.
- evidence: The four axe lines above.

## P6b.14 — "Make default" moved the pressed card to the first slot: the card under the pointer became another card
- kind: design
- rule: Don't re-sort a list on an action taken inside it. Sort when the page first draws the list, then hold that order: new items join at the end, removed ones leave, and a changed attribute (default, pinned, read) shows on the item where it is.
- applies_to: other: wallets, address books, any list sorted by a flag the list itself can change
- packages: react@19.3.1, Chrome (installed, through Playwright 1.64.1)
- assumed: Sorting the default card first on every render keeps the wallet tidy.
- happened: The final frames (`account-p6b.mts motion`, `.cache/qa/p6b/motion-card-1440-en.jpg`): after "Make default" on the Mastercard in the second row, the next frame drew the Mastercard first and the Visa where the Mastercard had been, so the pointer rested on the Visa's "Make default".
- why: `Wallet` sorted `[...cards]` by `isDefault` on every render, and the press changes `isDefault`.
- fix: `Wallet` keeps the order it first drew in state (the default first, then by expiry), appends new cards, drops removed ones, and never re-sorts (`components/account/payments/wallet.tsx`).
- check: `account-p6b.spec.ts`'s payments test reads the cards' order before and after "Make default" and expects it unchanged; the motion frames again on the rebuilt build.
- evidence: The frames above.

## P6b.15 — A message just sent read "in 21 seconds": a minute's clock behind a timestamp taken now
- kind: design
- rule: When relative times are drawn against a clock that ticks coarsely (a minute), anything within one tick either side of it is "now". Never print a future relative time for something that has already happened.
- applies_to: other: chat bubbles, activity feeds, notifications, "saved 2 minutes ago" lines
- packages: next-intl@4.14.9 (Intl.RelativeTimeFormat with `numeric: "auto"`), Chrome (installed, through Playwright 1.64.1)
- assumed: `formatTimeAgo` against `useNow()` reads correctly for every stamp, and a message's time can only be in the past.
- happened: The final frames (`account-p6b.mts motion`, `.cache/qa/p6b/motion-message-1440-en.jpg`): the traveler's "Thank you!" sent on `/account/messages/TCK-1003` showed "in 21 seconds" under the bubble, and kept it for the run's 2.4 s of frames.
- why: `useNow()` is a minute tick (`subscribeToMinute`, `minuteNow`), while the message is stamped by `nowInstant()` at the press; until the next tick the stamp is ahead of "now", and `formatTimeAgo` printed the difference as a future second count.
- fix: `formatTimeAgo` reads any difference under a minute, either way, as `formatRelative(…, 0, "second")`, "now" / «اکنون» (`lib/format/index.ts`). It reaches every place that uses it: the thread, the inbox, the security page's sign-ins, the overview's activity, the site's notification panel.
- check: `tests/unit/account-p6b.spec.ts` "a message stamped a moment after the minute's tick reads 'now'"; the motion frames again on the rebuilt build.
- evidence: The frames above; the unit test, 1 passed.

## P6b.16 — The travelers page carried +80.6 KB of JavaScript over the shell against a target of 70: two forms nobody had opened yet
- kind: my-mistake
- rule: A page whose forms open on a press (add, edit) should load them on intent: `lazy()` behind a `Suspense` skeleton of the form's height, preloaded on the button's `pointerenter` and `focus`. Measure on the production build before assuming a page is light; borrowed form fields bring their whole kit (dates, countries, rules, error words).
- applies_to: other: list pages with add or edit forms in place (travelers, addresses, documents)
- packages: next@16.4.3, react@19.3.1, Chrome (installed, through Playwright 1.64.1)
- assumed: The travelers page is a list and would sit near the others (47 to 65 KB over the shell).
- happened: `account-p6b.mts weight 289.2` on the plain build: "/account/travelers js 369.8 over shell 80.6", both languages, 390 and 1440. `page-chunks.mjs` (now signed in with `QA_ACCOUNT`) listed a 13.9 KB chunk with the checkout's date field, country list and error words and a 17.9 KB one with the vault and its add form.
- why: `TravelerForm` and the vault's `DocumentForm` were imported statically, so the checkout's `DateField`, `CountryPicker`, `TextField` and `travelerProblems` came with the first load, though they appear only after "Add a traveler", "Edit" or "Add a document".
- fix: `TravelerForm` is `lazy()` in `travelers-page.tsx`, and `DocumentForm` moved to its own file (`document-form.tsx`) loaded the same way from `vault.tsx`; each button preloads it on hover and focus; `mb` moved to `lib/account/file-store.ts` for both.
- check: The same measurement on the rebuilt plain build: "/account/travelers js 340.2 over shell 51.0" in both languages and widths, CLS 0.00000 to 0.00001; the travelers tests in `account-p6b.spec.ts` (add, edit, the vault with its file) in the whole fixture suite.
- evidence: The two weight lines above.

## P7a.1 — The type check ran out of memory on the console's first code: next-intl's typed keys, asked for namespaces `messages/en.json` didn't have yet
- kind: tools
- rule: Put a namespace's strings in `messages/en.json` (the type source of `src/types/next-intl.d.ts`) before, or with, the code that reads it. When `tsc` runs out of heap on new code, measure before blaming a library: take out what you suspect and compare `--extendedDiagnostics` (memory, instantiations), one change at a time.
- applies_to: package: next-intl
- packages: next-intl@4.14.9, typescript@6.0.3, @tanstack/react-table@9.3.1
- assumed: TanStack Table 9's feature-typed generics were the cost (they are deep, and the DataTable was the newest, largest piece), so I gave the table light local types and wrote that down as the cause.
- happened: The first `pnpm typecheck` on P7a's code (18:30) ended in "JavaScript heap out of memory" at about 2,040 MB after 207 s. A run that finished, before every string was in, printed "TS2590: Expression produces a union type that is too complex to represent." among its errors. With the DataTable's light types and the strings merged into the message files, it passed (1.55 GB, 52 s). Measured alone (`.cache/tsc-iso/`), the TanStack generics cost 90 MB and 0.76 s, so they were not it, and DECISIONS P7a.12 was corrected. At 23:45, on the final code: 1,120 MB, 58 s, 2.39 M instantiations. The same check with only `admin`, `adminPalette`, `adminShortcuts` and `adminInbox` taken out of `messages/en.json`, the state of the first run: out of heap again after about three minutes (exit 134).
- why: The `Messages` type is `typeof en.json` (5,753 keys). `useTranslations("admin.dashboard")` and `t("…")` with a namespace the type doesn't have make TypeScript compare the argument against the union of every key path in the file, at each of the console's hundreds of calls, and the unions it builds for that outgrow the heap.
- fix: The console's strings are in both message files (`messages/en.json`, `fa.json`, merged from `.cache/p7a-messages/` by `merge.mjs`); the DataTable keeps its light local types (they cost nothing and keep a list page away from v9's generics, DECISIONS P7a.12).
- check: `pnpm typecheck` passes; `.cache/tsc-measure.sh` reproduces both numbers and restores `en.json` byte for byte. P7b–P7g: add a page's namespace to `en.json` first; 1.1 GB is the number to watch.
- evidence: `.cache/tsc-measure.txt` (both runs), `.cache/tsc-missing.txt` (the out-of-memory run); PROGRESS, P7a.

## P7a.2 — Six KPI cards with `auto-fill, minmax(11.5rem, 1fr)` fell five and one at 1440: the last card sat alone on a row
- kind: design
- rule: When a row holds a fixed number of cards (six KPIs), don't let `auto-fill` choose the column count: give it the divisors (2, 3, 6) at container widths, so a row is never five and one.
- applies_to: other: KPI rows and any fixed set of cards in a grid
- packages: tailwindcss@4.3.3, Chrome (installed, through Playwright 1.64.1)
- assumed: `repeat(auto-fill, minmax(min(100%, 11.5rem), 1fr))` would lay the six figures out evenly at any width.
- happened: On the first review sheet (`.cache/qa/p7a/dashboard-1440.jpg`, both languages, both themes) the key figures card showed Gross bookings, Net revenue, Bookings, Travelers and Avg. order value in one row and Conversion rate alone under them, beside a hole as wide as four cards. The card's body is about 1,060 px at 1440 with the full sidebar, room for five columns of 11.5rem and a gap.
- why: `auto-fill` fits as many columns as the width allows, never a number that divides the items.
- fix: `.kpi-grid` is 2 columns, 3 from a 34rem container and 6 from 60rem, with `container-type: inline-size` on `.widget-body` (`styles/admin.css`), so it follows the card's own width, not the window's.
- check: The next sheets at 1440 (six in a row) and 390 (two by three), both languages and themes.
- evidence: `dashboard-1440.jpg` before; the sheets of the rebuilt build after (PROGRESS, P7a).

## P7a.3 — A card's own tabs beside its title squeezed "Revenue and bookings" into three lines at 390, its description into eight
- kind: design
- rule: If a card's head holds its title, a tab strip and a menu, let the head wrap and give the title a basis (about 13rem): the tabs drop to a line of their own on a phone instead of starving the words.
- applies_to: other: card or widget heads with in-card tabs
- packages: tailwindcss@4.3.3, Chrome (installed, through Playwright 1.64.1)
- assumed: The title's `flex: 1; min-width: 0` beside a fixed tab strip would be enough room on a phone.
- happened: `.cache/qa/p7a/dashboard-390.jpg`: in English the title wrapped to "Revenue / and / bookings" and the description ran down a column about 70 px wide; the same in Persian on the other side. At 1440 the head looked right.
- why: The tab strip (7D 30D 90D 12M) doesn't shrink, so everything left over went to the title, and on a 340 px card that was a sliver.
- fix: `.widget-head { flex-wrap: wrap }`, the title block `flex: 1 1 13rem`, the tabs `order: 10` and the menu `order: 11`, so on a narrow card the tabs and the menu form a second line and the title keeps the first.
- check: The sheets of the rebuilt build at 390 in both languages.
- evidence: `dashboard-390.jpg` before; after in PROGRESS, P7a.

## P7a.4 — A search hit "TRV-K7M4QZ، سارا احمدی" in one `dir="auto"` isolate read backwards in Persian: the reference's Latin set the line's direction
- kind: design
- rule: Don't join a Latin code and a Persian name into one string under `dir="auto"`: the first strong letter decides, and a Latin reference makes the whole line run left to right. Render the code and the name as two isolates, the code `dir="ltr"`.
- applies_to: other: any list row that shows an id beside a name (search hits, notifications, tables)
- packages: next-intl@4.14.9, Chrome (installed, through Playwright 1.64.1)
- assumed: `<bdi dir="auto">` around "TRV-K7M4QZ، سارا احمدی" would show the name on the right, as Persian reads.
- happened: `.cache/qa/p7a/palette-results-1440.jpg` in Persian: every booking and invoice hit read "TRV-… ، سارا احمدی" from the left, the Persian comma stranded between, while the customer hit beside it (a name alone) read correctly from the right.
- why: `dir="auto"` takes the direction of the first strong character, here the T of TRV, so the isolate is LTR inside the RTL list.
- fix: `SearchEntry.title` is the name alone; the palette draws bookings and invoices as `<bdi dir="ltr">{id}</bdi>`, `separator(locale)`, `<bdi dir="auto">{name}</bdi>` (`components/admin/shell/console-palette.tsx`).
- check: The palette's sheet of the rebuilt build in Persian.
- evidence: `palette-results-1440.jpg` before; after in PROGRESS, P7a.

## P7a.5 — "Recent activity" would never show a booking made in the browser: the overlay appends created rows, and the selector took the array's first twelve
- kind: my-mistake
- rule: Over a seed plus an overlay, never take "the latest N" by position: sort by the record's own time first. An overlay that adds created rows after the seed's breaks any selector that trusted the seed's order.
- applies_to: other: any mock backend that layers a visitor's changes over a seeded list (`applyCollection`)
- packages: none (the book's own code)
- assumed: `db.audit` is newest first, as the seed generates it, so `audit.slice(0, 12)` is the recent activity.
- happened: Reading `applyCollection` (`lib/mock/apply.ts`) while writing the test "a booking made at /checkout shows in … the activity": it returns `[...patched, ...created]`, so the `booking.created` event the checkout writes lands after the seed's 1,000 events, and `recentActivity` (P2a's `slice(0, limit)`) could never reach it.
- why: The seed sorts its events; the overlay doesn't sort, and shouldn't: it only knows rows.
- fix: `recentActivity` sorts a copy by `createdAt`, newest first, before slicing (`lib/mock/selectors/dashboard.ts`).
- check: `tests/fixtures/admin.spec.ts` "a booking made at /checkout shows in today's Bookings, the pipeline and the activity": the first activity row holds the new reference.
- evidence: PROGRESS, P7a (the spec's run).

## P7a.6 — `max-w-[44rem]` on a shadcn DialogContent did nothing above 640 px: the component's own `sm:max-w-md` still won
- kind: tools
- rule: To widen a shadcn/Base UI DialogContent, override the breakpoint class it sets (`sm:max-w-2xl`), not the plain one: `cn` merges `max-w-*` with `max-w-*`, but `sm:max-w-md` is another variant and wins from 640 px.
- applies_to: shadcn@>=4.22 <5, cn@>=0.5 <1, tailwindcss@>=4 <5
- packages: shadcn@4.23.0 (dialog.tsx), cn@0.5.1, tailwindcss@4.3.3
- assumed: `className="max-w-[min(44rem,calc(100%-1.5rem))]"` replaces the dialog's width, as `cn` drops the conflicting class.
- happened: `.cache/qa/p7a/shortcuts-1440.jpg`: the shortcuts dialog was about 300 px wide at 1440, every name wrapped ("New / booking"), in both languages and themes.
- why: `components/ui/dialog.tsx` sets `max-w-[calc(100%-2rem)] sm:max-w-md`. tailwind-merge only treats classes as conflicting within the same variant, so the plain `max-w-[…]` replaced the plain one and `sm:max-w-md` stayed, and at 640 px and up it is the one that applies.
- fix: `max-w-[calc(100%-1.5rem)] sm:max-w-2xl` on the shortcuts dialog, `sm:max-w-lg` and `sm:max-w-xl` on What's new and the diff review.
- check: The shortcuts sheet of the rebuilt build at 1440.
- evidence: `shortcuts-1440.jpg` before; after in PROGRESS, P7a.

## P7a.7 — The destinations still drew nothing: `.topo` beside `.dest-still` made an absolute layer relative, and its SVG measured 696 by 0
- kind: my-mistake
- rule: Don't put the texture utilities (`.topo`, `.glass`, `.grain`) on an element whose position a layered class sets: they're unlayered and set `position: relative`, which beats `@layer components`. Put the utility on the box around it.
- applies_to: other: Karvan's `styles/utilities.css` utilities with Tailwind v4 layers (P4a.6 is `.glass`'s case)
- packages: tailwindcss@4.3.3, next@16.4.3
- assumed: `.dest-still { position: absolute; inset: 0 }` in `@layer components` would hold with `topo` beside it, as the travel map's frame does (that frame is relative anyway).
- happened: On every review sheet the top destinations card showed an empty panel beside its ranked list, in both themes; the DOM had the outlines (`data-dest-still="ready"`, the land path present). A probe read the SVG's box: "[ 696, 0, 'absolute' ]", the still's container 0 px tall.
- why: `.topo { position: relative }` is outside any layer, so it wins over the layered `position: absolute`, and a relative box with only absolutely placed content is 0 px tall.
- fix: `topo` moved to `.dest-map` (already relative), `.dest-still` keeps its own class only (`components/admin/dashboard/destinations.tsx`).
- check: The same probe on the rebuilt build reads the SVG's height as the card's map height, and the sheets show the land and the bubbles.
- evidence: `.cache/probe-map2.mts` before; PROGRESS, P7a after.

## P7a.8 — axe failed the dashboard twice on its charts: `aria-hidden-focus` on a hidden Recharts drawing, then `nested-interactive` on a picture that held the legend's links
- kind: my-mistake
- rule: Don't hide a Recharts 3 drawing with `aria-hidden` (its layers carry `tabindex="-1"`, which axe counts as focusable inside a hidden region). Name the drawing alone as a picture (`role="img"` with the chart's name, on the Recharts container itself) and keep what sits beside it, a legend of links or a list, outside that element: a picture's children are presentational, so a link inside one is `nested-interactive`. Give the numbers a real table beside it, and take a `Pie`'s own tab stop away (`rootTabIndex={-1}`; it is 0 by default).
- applies_to: package: recharts
- packages: recharts@3.10.1, @axe-core/playwright@4.14.0
- assumed: The chart is drawn twice, once as a picture and once as "View as table", so the picture could be `aria-hidden` like any decoration; then, that the frame's whole body could be the picture.
- happened: The admin spec's axe test failed on its first combination, 1440 English light: "aria-hidden-focus figure[aria-describedby="_r_0_"] > .chart-frame-body", the revenue card's chart body. With `role="img"` on that body instead, the next two runs failed on "nested-interactive div[aria-label="Booking pipeline"]". I blamed the Pie's root tab stop first and took it away (`rootTabIndex={-1}`); the failure stayed. A probe listed the body's contents: the Recharts layers at `tabindex=-1`, and six `a.pipeline-row`, the legend, which links each status to its bookings.
- why: Recharts 3 sets `tabIndex: -1` in `lib/zIndex/ZIndexPortal.js` (its z-index layers), `lib/component/TooltipBoundingBox.js` (the tooltip's wrapper) and on each sector in `lib/polar/Pie.js`, whose own layer takes `rootTabIndex` (0 by default; the only Recharts part with one). `aria-hidden-focus` counts any `tabindex`. `ChartFrame` wrapped all its children in the body, and the pipeline card's children are the donut and its legend.
- fix: `components/charts/kit/frame.tsx`: the body is a plain box, and the frame hands its name down (`useChartPicture`); `components/charts/kit/charts.tsx` puts `role="img" aria-label` on each Recharts container (the combo, the bars, the donut with its hole), and the donut's `<Pie rootTabIndex={-1}>`. The legend, the funnel, the bar list and the heatmap are read as what they are.
- check: axe in `tests/fixtures/admin.spec.ts` and `scripts/qa/admin.mts axe` report no serious or critical issue on any state.
- evidence: `.cache/spec-run1.txt` test 10, `.cache/spec-run2.txt` and `.cache/spec-run3.txt` test 21 before; `.cache/probe-axe.mjs`; PROGRESS, P7a after.

## P7a.9 — The design system page scrolled sideways by 315 px at 390: the heatmap's hidden cell labels escaped its scroll box
- kind: design
- rule: A scroll box whose cells hold `sr-only` text must be `position: relative` itself. `sr-only` is `position: absolute`; with no positioned box between it and the page, its containing block is outside the scroller, the scroller doesn't clip it, and the page's width grows to reach it.
- applies_to: other: Tailwind's `sr-only` inside an `overflow-x: auto` wrapper (Meridian 4.2 is the same rule for a table)
- packages: tailwindcss@4.3.3
- assumed: `.kit-heat-wrap { overflow-x: auto }` around the 704 px heatmap would keep everything in it inside its 342 px.
- happened: The review sheets said "ds-table/charts/forms 390 … scrolls sideways by 315px" in both languages. Hiding the heatmap brought the page back to 390; every ancestor of its table measured 342 px or less (`.cache/probe-ds5.mjs`).
- why: Each cell's `<span className="sr-only">` label is absolutely placed. Its containing block was the first positioned ancestor, the page, so the labels sat at their cells' places 700 px across and widened the document; `overflow` clips only what the scroller contains as a containing block or as flow.
- fix: `styles/admin.css`: `.kit-heat-wrap` and `.chart-table-wrap` are `position: relative`; `styles/data-table.css`: `.dt-root` too, for the select boxes' hidden labels.
- check: the review sheets on the rebuilt build report no sideways scroll at 390 on `/design-system` in either language.
- evidence: `.cache/qa-review1.txt` before; PROGRESS, P7a after.

## P7a.10 — The phone's booking cards drew nothing: React Compiler cached `useWindowVirtualizer`'s first, empty list of rows
- kind: my-mistake
- rule: Put `"use no memo"` in any component that calls `useWindowVirtualizer` (or another TanStack Virtual hook besides `useVirtualizer`). The compiler's list of incompatible libraries names `useVirtualizer` only, so it leaves that hook's component alone and compiles this one, and the instance's methods are then read once.
- applies_to: package: @tanstack/react-virtual
- packages: @tanstack/react-virtual@3.14.24, next@16.4.3 (`reactCompiler: true`)
- assumed: L-PF6D's warning would come for every TanStack Virtual hook, and silence meant the window virtualiser was safe. The table body's `useVirtualizer` raised it; the card list's `useWindowVirtualizer` raised nothing.
- happened: The 390 sheets of `/design-system` showed the DataTable's toolbar and "320 bookings" over an empty space in both languages. A probe on the rebuilt build read `{"mode":"cards","cards":0}` with the list scrolled into view. Measuring the list's offset again on every body resize (my first guess) changed nothing.
- why: `babel-plugin-react-compiler` marks only `useVirtualizer` as `knownIncompatible` ("TanStack Virtual's `useVirtualizer()` API returns functions that cannot be memoized safely"). `useWindowVirtualizer` returns the same instance on every render, so the compiled `CardList` memoised `virtualizer.getVirtualItems()` against it and kept the first render's empty array.
- fix: `components/data-table/data-table.tsx`: `CardList` starts with `"use no memo"` and a comment. Its offset is also measured again on body and window resizes, since the kit's sections above it arrive late.
- check: `tests/fixtures/admin.spec.ts` "cards follow the table's own width" sees a card visible after narrowing the table's column; `.cache/probe-ds6.mjs` counts cards in view at 390 in both languages; the 390 sheets show them.
- evidence: `.cache/probe-ds6.mjs` before and after; PROGRESS, P7a.

## P7a.11 — "Clear all" left the status filter on: one `setFilterValue` per column, each reading the same old filters from the address
- kind: my-mistake
- rule: When a TanStack Table's filters live in the address (nuqs) and its `onColumnFiltersChange` applies the updater to the state it last rendered, never change several columns in a loop: each call starts from the same old state and the last write wins. Write the whole new state once (`f: null`).
- applies_to: package: @tanstack/react-table
- packages: @tanstack/react-table@9.3.1, nuqs@2.10.2
- assumed: `for (const spec of facets) column.setFilterValue(undefined)` clears every facet, as it does with the table's own state.
- happened: The admin spec's DataTable test: after the pending facet and "Clear all", searching "sara ahmadi" read "0 of 320 bookings" instead of 7. A probe of the same search on a fresh page read 7 in both languages.
- why: The table's state comes from the address, which updates after the render; every updater in the loop received the filters with `status~pending` still in them, the first call removed status, the second (channel) put it back with channel removed.
- fix: `components/data-table/toolbar.tsx` takes `onClearAll`; `data-table.tsx`'s `clearAll` empties the search and writes `f` and `view` as null in one `setUrl`. The no-match state's button uses the same handler.
- check: `tests/fixtures/admin.spec.ts` "multi-sort, facets with counts, search in both languages…" passes.
- evidence: `.cache/spec-run1.txt` test 8 before; PROGRESS, P7a after.

## P7a.12 — A keyboard move in dnd-kit did nothing in the test, and worked whenever I watched it: the arrow arrived before the sensor listened
- kind: my-mistake
- rule: In a test of dnd-kit's keyboard drag, wait for the lift (`aria-pressed="true"` on the handle, or the live region's "picked up" line) before the first arrow, and for the announced place before the drop. `KeyboardSensor` adds its keydown listener in a `setTimeout` after Space, so an arrow sent at once is lost.
- applies_to: package: @dnd-kit/core
- packages: @dnd-kit/core@6.3.1, @playwright/test
- assumed: `press("Space")`, `press("ArrowLeft")`, `press("Space")` is what a person does, so it is a fair test.
- happened: "drag and the keyboard rearrange" failed in both whole runs with "Expected: < 2, Received: 2": the card never moved. A probe outside the test moved it to place 1, and the same test with three page reads between the keys passed: the reads were the delay.
- why: `node_modules/@dnd-kit/core/dist/core.esm.js`, `KeyboardSensor.attach()`: `setTimeout(() => this.listeners.add(EventName.Keydown, this.handleKeyDown))`. Playwright's presses come within the same task, ahead of that timeout. A person's second key is tens of milliseconds later, so nothing is wrong in the product.
- fix: `tests/fixtures/admin.spec.ts`: after Space, `toHaveAttribute("aria-pressed", "true")` and the live region's "place 3 of 11"; after the arrow, "place 1 of 11"; after the drop, "dropped at place 1 of 11". The announcements are the console's own words (`admin.dashboard.dragOver`, `dragEnd`), so the test reads what a screen reader hears.
- check: the test alone and in the whole spec passes.
- evidence: `.cache/spec-run2.txt` test 14 before; PROGRESS, P7a after.

## P7a.13 — "Recent activity" showed "Mina Sohrabi created booking TRV-8A24WG in 39 minutes": the seed's today runs into the evening, and the clock hadn't got there
- kind: design
- rule: A list of what has happened (activity, an audit trail, "latest") filters the book by now (`nowInstant()`) before it sorts. The seed spreads today's events over the day (its own lines from 06:00 to 21:59, bookings at their own times), so until late evening some are still ahead of the clock, and newest-first puts them on top.
- applies_to: other: Karvan's mock book (`lib/mock/gen/relations.ts` `buildAudit`, bookings' `createdAt`) and every console list ordered by time
- packages: next@16.4.3
- assumed: Everything in the seed is in the past, as the seed's "today" is the demo's day.
- happened: The admin spec's checkout test failed on its last line: the activity's first row was "Mina Sohrabi created booking TRV-8A24WGin 39 minutes", a seed booking stamped later that evening, above the booking the test had just made (P7a.5's fix put the newest first, and the newest was in the future).
- why: `buildAudit` stamps each seed booking's line with the booking's own `createdAt`, and the other lines with `instantOn(day, 6..21, minute)`; the run was at about 19:50 Istanbul time (20:20 on this laptop), and that booking's seed time was 39 minutes later.
- fix: `lib/mock/selectors/dashboard.ts` `recentActivity(db, limit, until)` leaves out events after `until`; `lib/api/operations.ts` passes `nowInstant()`, the same moment the book stamps a visitor's records with, so a booking just made is never after now. Unit test in `tests/unit/admin.spec.ts`: at 09:00 the seed has later events, and none of them is shown.
- check: `tests/unit/admin.spec.ts` "recent activity is newest first and holds nothing later than now"; `tests/fixtures/admin.spec.ts` "a booking made at /checkout shows in today's Bookings, the pipeline and the activity".
- evidence: `.cache/spec-run2.txt` test 12 before; PROGRESS, P7a after. For P7b–P7g: the bookings list's "newest", the audit log (P7g) and the inbox read the same seed.

## P7a.14 — The KPI sparklines ran past their cards at 390: a fixed 5.5rem beside the delta, in a card with 126 px for both
- kind: design
- rule: A small chart beside a figure in a card that can be half a phone wide gets a flex basis, not a fixed width: `flex: 0 1 <width>; min-inline-size: 0`. `flex-shrink: 0` on it is only safe when the card's narrowest content box is known to hold both, and a two-column grid at 390 leaves about 126 px.
- applies_to: other: Karvan's console cards (KPIs, and any later card with a sparkline beside a number)
- packages: tailwindcss@4.3.3
- assumed: At 390 the KPI grid's two columns would leave the same room as one sixth of the row at 1440, where the 88 px sparkline sits beside "+25.1%" with space to spare.
- happened: The final 390 sheet of the dashboard, both languages and themes: every KPI's sparkline crossed its card's border, into the gap on the first column and to the screen's edge on the second. A 2x screenshot of the row (`.cache/qa/kpi-390.png`) showed it plainly; the page itself didn't scroll sideways, so no overflow check caught it.
- why: `.kpi-spark { inline-size: 5.5rem; flex-shrink: 0 }` in a foot row of `justify-content: space-between`: the delta takes about 55 px, the gap 8, and the 88 px sparkline needs 151 of the 126 the card's padding leaves.
- fix: `styles/admin.css`: `.kpi-spark { flex: 0 1 5.5rem; min-inline-size: 0 }`, so it is 5.5rem where there's room and shrinks beside the delta on a phone.
- check: the rebuilt build's 390 sheets show each sparkline inside its card in both languages; the 1440 sheets are unchanged.
- evidence: `.cache/qa/kpi-390.png` before, the final `.cache/qa/p7a/dashboard-390.jpg` after; PROGRESS, P7a.

## P7a.15 — ⌘K's "nothing found" failed axe at every width: a `role="status"` block inside cmdk's listbox
- kind: my-mistake
- rule: Inside a cmdk `CommandList` (a `listbox`) put only items, groups and `CommandEmpty` (cmdk renders it `role="presentation"`). A loading block, an error with a retry, or a "nothing found" with `role="status"` goes beside the list, above it, where it may be a live region; P3's palette puts plain words in `CommandEmpty`, which works when there is nothing to announce.
- applies_to: package: cmdk
- packages: cmdk@1.1.1, @axe-core/playwright@4.14.0
- assumed: The list is the palette's body, so its states belong in it, as P3's empty line does.
- happened: The final axe run, `palette-none` at 390, 768 and 1440, both languages and themes: "aria-required-children #radix-_r_1h_ … Element has children which are not allowed: [role=status]". The error block (`role="alert"` with a Retry button) was in the same place and would have failed the same way; no state showed it.
- why: `CommandList` renders `role="listbox"`, whose allowed children are `option` and `group`. My console palette filters on its own (`shouldFilter={false}`) and drew its own "nothing found" with `role="status"` so a screen reader hears it, inside the list.
- fix: `components/admin/shell/console-palette.tsx`: the loading, failed and nothing-found blocks sit above `CommandList`; the list keeps an empty `CommandEmpty`.
- check: `scripts/qa/admin.mts axe palette-none palette-results` on the rebuilt build: no serious or critical issue; the spec's ⌘K test still sees `[data-palette-none]`.
- evidence: `.cache/qa-axe.txt` before; PROGRESS, P7a after.

## P7a.16 — On a phone, /design-system's charts and forms lay 40,000 px down, under 320 booking cards: the table had a box, its cards didn't
- kind: design
- rule: A table that lives in a box on a page of other things (`maxHeight`) keeps its phone cards in that box too, virtualised against the box. Only a list page, whose list is the page, lets the window scroll its cards. Otherwise the cards' height grows the page, everything after the table moves down by it, and an anchor to a later section lands among the cards.
- applies_to: other: Karvan's DataTable (`components/data-table/`) on any page with more than the table
- packages: @tanstack/react-virtual@3.14.24
- assumed: Cards are the phone's table, and a phone page scrolls as one, so the window virtualiser was right for every card list.
- happened: The final 390 sheets of `ds-charts` and `ds-forms` showed booking cards in all four frames, in both languages: the QA script opened `/design-system#charts`, and the charts were under 320 cards of about 132 px. In table mode the same table is a 34rem box.
- why: `CardList` always used `useWindowVirtualizer`, so its total height (rows × 132 px) became the page's, while `TableBody` honoured `maxHeight` with its own scroll box. The anchor scrolled to where the charts were before the cards were measured.
- fix: `components/data-table/data-table.tsx`: `CardList` takes `maxHeight`; with it the cards scroll in a `.dt-cards-box` on `useVirtualizer` (the box as the scroll element), without it the window virtualiser as before. `styles/data-table.css` `.dt-cards-box`.
- check: the rebuilt build's `ds-charts` and `ds-forms` sheets at 390 open on their sections; `tests/fixtures/admin.spec.ts` "cards follow the table's own width" sees a card in the box.
- evidence: `.cache/qa/ds-charts-390-before.jpg` before; PROGRESS, P7a after. The window path (a list page) is P7b's to prove on its bookings list.

## P7a.17 — The bar chart's labels ran into each other at 390: "DirectOrganic searchPaid ads"
- kind: design
- rule: A category axis with `interval={0}` (every label shown) needs labels that wrap within their band. Give Recharts' `XAxis` a tick of its `Text` with `width` = the axis width over `visibleTicksCount` (both are in a custom tick's props), and room for two lines (`height`). Recharts' default tick never wraps.
- applies_to: package: recharts
- packages: recharts@3.10.1
- assumed: Five short channel names fit under five bars at any width, as they do at 1440.
- happened: The 390 sheet of `/design-system`'s charts (after P7a.16 brought them into view), and a 2x screenshot: "Direct", "Organic search" and "Paid ads" overlapped into one string under the bars.
- why: At 390 the plot is about 268 px for five bands, 53 px each, and "Organic search" is about 85 px at the axis size. `interval={0}` keeps every label, and Recharts' `Text` wraps only when given a `width`; the default tick passes the whole axis's.
- fix: `components/charts/kit/charts.tsx`: `WrappingTick` (Recharts' `Text`, width from the band, `verticalAnchor="start"`), on `BarsChart`'s x-axis with `height={44}`.
- check: a 2x screenshot of the bars at 390 on the rebuilt build shows each label under its own bar, "Organic search" on two lines; the 1440 sheet shows one line each.
- evidence: `.cache/qa/bars-390.png` before, `.cache/qa/bars-390-after.png` after; PROGRESS, P7a.

## P7a.18 — A key typed just after Ctrl K was lost now and then: the buffer stopped when the palette was marked open, before its field had focus
- kind: my-mistake
- rule: A buffer for keys typed while a dialog loads ends when the dialog's field has focus, not when the store says the dialog is open. Between the two the dialog mounts and moves focus, and a key in that moment lands on the dialog: count it as the field's (buffer before any "inside a dialog" guard).
- applies_to: other: Karvan's `PanelsHost` (`components/site/panels/panels-host.tsx`), shared by the site's ⌘K (P3.11) and the console's
- packages: next@16.4.3, cmdk@1.1.1
- assumed: P3's buffer (`paletteRequested && !panels[palette]`) covered the whole wait, since it passed P3's spec and two of my runs.
- happened: The admin spec's ⌘K test, on the build of 22:21, after passing in the two runs before: "Expected: \"TRV-Y5T\" Received: \"TV-Y5T\"", typed with a 10 ms delay right after Ctrl K. The second key was gone.
- why: `openPanel` resolves when the chunk has arrived and sets the panel open; the next keydown then saw `panels[palette]` true and stopped buffering, while focus was still on the dialog's container, and `target.closest("[role='dialog']")` returned before anything kept the key. Whether a key fell into that gap depended on the machine's load.
- fix: `components/site/panels/panels-host.tsx`: after the panel opens, the buffer stays on until an input, textarea or editable element has focus (checked each frame, a second at most); the buffer check runs before the dialog guard, for any key not in a field.
- check: `tests/fixtures/admin.spec.ts` "⌘K …" `--repeat-each=10` on the rebuilt build; `tests/fixtures/shell.spec.ts` (the site's palette) in the changed files' specs.
- evidence: `.cache/spec-run5.txt` before; PROGRESS, P7a after.

## P7a.19 — My KPI test passed alone and failed in the whole run: an earlier spec's guest booking was still in the test process's book
- kind: my-mistake
- rule: A fixture spec that computes its expectations from `live()` in the test process resets the overlay before its first test (`test.beforeAll(() => resetOverlay())`). The overlay there is one in-memory book per worker, and a spec file before yours may leave rows in it; a fresh browser context starts from the seed.
- applies_to: other: Karvan's fixture specs (`tests/fixtures/*.spec.ts`) and `lib/api/overlay-store.ts` in Node
- packages: @playwright/test
- assumed: The `test.afterAll(resetOverlay)` at the end of my file kept the book clean, as it does for the files after it.
- happened: The whole fixture suite (00:37), one worker: "KPIs and their deltas …" failed with expected `{"grossBookings":8723009,…,"bookings":10,"travelers":27,…}` and received `{"grossBookings":7727249,…,"bookings":9,"travelers":25,…}`. The same test had passed four times that evening, the last on the same build at 00:21, run on its own file.
- why: `account.spec.ts`'s `guestBooking` makes a booking with the checkout's own code in the test process and hands it to the browser as its overlay, clearing the overlay at its next call, not after its last. Files run in name order, so `account.spec.ts` comes just before `admin.spec.ts`, and my `live()` counted that guest's booking (one booking, two travelers) that no browser of mine had.
- fix: `tests/fixtures/admin.spec.ts`: `test.beforeAll(() => resetOverlay())` beside its `afterAll`.
- check: `account.spec.ts` and `admin.spec.ts` run together in one worker, the account file first: the admin file passes.
- evidence: `.cache/whole-run.txt` before; PROGRESS, P7a after. For P8: `account.spec.ts` could clear the overlay after its last guest booking too.

## P7b.1 — Seven quick actions in a page head squeezed a booking's reference to one word per line at 1440
- kind: design
- rule: If a record's page has more than three actions, give them a row of their own under the title; a head's action slot beside the title takes two or three before the title starves.
- applies_to: other: a console page head with a flexible title column beside a non-wrapping row of actions
- packages: next@16.4.3, react@19.3.1
- assumed: P7a's `PageHeader` puts actions beside the title and lets them wrap under it on a phone, so any number of buttons would fit on a wide screen.
- happened: on `/admin/bookings/TRV-W4CA9N` at 1440 the seven quick actions (Record payment, Send confirmation, Refund, Edit, Duplicate, Print, Cancel) took about 950 px; the title column kept what was left, about 120 px, and "TRV-W4CA9N", the customer, the tour and the dates came out one word per line, 700 px tall, with the tabs pushed under the fold.
- why: the head is a flex row whose title block shrinks to its minimum and whose actions don't; a reference without spaces breaks at its hyphen.
- fix: the booking's page and the manifest leave `actions` empty and draw the actions as a wrapping row (`.ops-quick`) under the head, then the tabs (`OpsTabs`, PageHeader's own tab strip on its own) after the record's summary, so the order reads title, facts, what you can do, sections.
- check: `npx tsx scripts/qa/ops.mts shot detail 1440 en light` before: title in a 120 px column; after: one line for the reference, one for the chips and facts, one for the seven buttons.
- evidence: `.cache/qa/p7b/shot-detail-1440-en-light.png` (first take, 11:12) and the sheet after the rebuild.
- snippet:
  ```tsx
  // Before: <PageHeader title={…} actions={<SevenButtons />} tabs={…} />
  <PageHeader title={ref} description={<Chips + facts />} onRefresh={…} />
  <div className="ops-quick" role="group">{/* seven buttons, wrapping */}</div>
  <OpsTabs tabs={…} tab={tab} onTab={setTab} />
  ```

## P7b.2 — Status chips inside the page's h1 took the display face and size, and their words were cut inside the pill
- kind: design
- rule: Never put a chip or badge inside a heading: it inherits the heading's face, size and line height. Keep the heading to its words and put the chips in the line under it.
- applies_to: other: a pill-shaped status chip sized in rem with `overflow: hidden`, inside a display-face heading
- packages: next@16.4.3
- assumed: the chip sets its own font size, so it would look the same anywhere.
- happened: on the booking's page "Deposit paid" and "Part paid" inside the h1 (Instrument Serif, about 2.5rem) drew as "osit p" and "rt pa": the chip's box kept its small padding and height while the text took the heading's size, and the pill clipped it. On the manifest "On sale" came out in the serif face.
- why: the chip sets colours and padding but inherits `font-family`, `line-height` and letter shapes from its parent; its fixed height and `overflow: hidden` then crop the larger text.
- fix: the title is the reference alone (in the mono face, 0.85em); the chips start the description line (`.ops-head-line`).
- check: the same shot after the fix: both chips read whole, at the table's chip size, in both languages.
- evidence: `.cache/qa/p7b/shot-detail-1440-en-light.png`, `.cache/qa/p7b/shot-manifest-1440-en-light.png` (first takes) and after.
- snippet:
  ```tsx
  // Before: title={<span><bdi>{ref}</bdi><StatusChip>…</StatusChip></span>}
  title={<bdi dir="ltr" className="ops-ref-title">{ref}</bdi>}
  description={<span className="ops-head-line"><StatusChip>…</StatusChip>…</span>}
  ```

## P7b.3 — On a phone, a list's five views and seven facets filled the whole first screen before its first card
- kind: design
- rule: If a list's controls wrap into rows on a phone, make the views one line and the facets one line, each scrolling sideways inside itself, so the first record shows on the first screen.
- applies_to: other: a data table's toolbar of wrapping chips at 390 px
- packages: next@16.4.3
- assumed: P7a's toolbar, which wraps its views and facets, would leave room on a phone; the design-system table had four facets and four views.
- happened: `/fa/admin/bookings` at 390 in dark: the title and description, the New booking button, the view switch, five views in three rows, the search and seven facets in three rows, the count and the tools; the first card's top edge sat at 690 of 844 px, under the Demo pill.
- why: each chip row wraps at about 360 px of content width, and Persian labels ("مانده‌حساب پرداخت‌نشده") are long.
- fix: `.dt-views` and a new `.dt-facets` group (`display: contents` on a wide screen, so nothing changes there) become `flex-wrap: nowrap; overflow-x: auto` under 40rem, each chip `flex-shrink: 0`; the page itself never scrolls sideways.
- check: `npx tsx scripts/qa/ops.mts shot list 390 fa dark` before (first card at 690 px) and after the rebuild; the spec's "no sideways scroll" holds at 390.
- evidence: `.cache/qa/p7b/shot-list-390-fa-dark.png` (11:20, before) and after.
- snippet:
  ```css
  .dt-facets { display: contents; }
  @media (max-width: 39.99rem) {
    .dt-views, .dt-facets { display: flex; flex: 1 1 100%; flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; }
    .dt-views > *, .dt-facets > * { flex-shrink: 0; }
  }
  ```

## P7b.4 — A list whose first view was "Upcoming" opened on every departure, past ones first: a view applied only when pressed
- kind: my-mistake
- rule: If a table's saved views live in the address, decide what an empty address means: make the first view the default state (its filters and sort apply until anything is in the address), or put "All" first.
- applies_to: other: a TanStack Table whose filters, sort and view are kept in the URL (nuqs)
- packages: @tanstack/react-table@9.3.1, nuqs@2.10.2
- assumed: highlighting the first view's tab meant its filters were on.
- happened: `/admin/departures` opened with "Upcoming 636" pressed and 713 rows listed, starting with May 2025, "Left".
- why: P7a's DataTable takes the active view from the address (empty means the first) but its filters and sort only from the address, which a view writes when pressed. With "All" first, as on the design-system table and the bookings list, the two meant the same.
- fix: with no `view` and no `f` in the address, the table reads its first view's filters and sort (by their JSON, since pages pass a new array each render). "Clear all" then returns to the first view, which is what an empty address now means.
- check: `shot departures 1440 en light` before: 713 rows from 2025; after: 636 upcoming, nearest first; the bookings list (first view All) unchanged, 320 rows.
- evidence: `.cache/qa/p7b/shot-departures-1440-en-light.png` before and after.
- snippet:
  ```ts
  const untouched = !url[`${key}view`] && !url[`${key}f`]
  const firstKey = JSON.stringify([views[0]?.filters ?? null, views[0]?.sort ?? null])
  const columnFilters = useMemo(() => {
    const [filters] = JSON.parse(firstKey)
    return untouched && filters ? Object.entries(filters).map(([id, value]) => ({ id, value })) : decodeFilters(url[`${key}f`])
  }, [url, key, untouched, firstKey])
  ```

## P7b.5 — A wizard's Continue on the step before the last submitted the form: React had already turned that button into Submit
- kind: not-in-docs
- rule: If a stepper's Next and Submit share one spot, give them different `key`s (or call `preventDefault()` in Next's handler): a state change made in a microtask after the click re-renders before the click's default action, and a reused button that became type="submit" submits.
- applies_to: react@>=18, react-hook-form@>=7 (an async `trigger` before the step changes)
- packages: react@19.3.1, react-dom@19.3.1, react-hook-form@7.91.0
- assumed: the click's default action is decided when the event starts, on a `type="button"`, so whatever the handler changes can't submit.
- happened: in the booking wizard, Continue on step 6 (Payment) went to Review and the booking was made at once; the Review's "Make the booking" sat disabled (`isSubmitting`) and the spec timed out on it (`locator.click: element is not enabled`, then `element was detached`). A probe printed step 6, then the wizard was gone: the page had navigated to the new booking.
- why: Continue's handler awaits `form.trigger()`; with a resolver that awaits nothing, it settles in the microtask checkpoint that runs after the click listener and before the button's activation behaviour. `go(at + 1)` then re-renders synchronously there, the same `<button>` node's `type` becomes "submit" (the last step's button is the same component in the same place), and the activation behaviour submits the form.
- fix: `components/forms/wizard.tsx` (P7a's kit): `key="next"` and `key="submit"`, so the clicked node is unmounted rather than retyped, and Continue's handler calls `event.preventDefault()`.
- check: the probe again: step 6, Continue, the Review step shows with "Make the booking" enabled and nothing written; the spec's wizard and edit tests then reach their own submit.
- evidence: `.cache/probe/wizard.mts` output before (the wizard gone after step 6) and after; `test-results/fixtures/ops-the-wizard-a-booking-*/error-context.md`.
- snippet:
  ```tsx
  // Before: {last ? <Button type="submit">…</Button> : <Button type="button" onClick={() => void next()}>…</Button>}
  {last ? (
    <Button key="submit" type="submit">…</Button>
  ) : (
    <Button key="next" type="button" onClick={(event) => { event.preventDefault(); void next() }}>…</Button>
  )}
  ```

## P7b.6 — axe passed the console's head on load and failed it a second later: the bell's count and the workspace's two lines weren't in their names
- kind: not-in-docs
- rule: If a button has an aria-label, every word or digit it shows must be in that label, an `aria-hidden` badge count included: axe's label-content-name-mismatch reads what's on screen. Run axe again after the page's late data, not only at load.
- applies_to: @axe-core/playwright@4.14.0, other: buttons named by aria-label that show a count or two lines of text
- packages: @axe-core/playwright@4.14.0
- assumed: a count drawn `aria-hidden` with its words in an `sr-only` span is out of the name check, and P7a's axe test on the dashboard (passing) covered the shell on every console page.
- happened: P7b's spec ran axe on `/admin/bookings` right after the list drew and found `label-content-name-mismatch` (serious) on `#base-ui-…` once in 72 runs; a probe running axe three times on the same page found nothing at 0 ms and both buttons at 800 ms and 1,600 ms: the bell (`aria-label="Notifications"` over a badge showing "7") and the workspace switcher (`aria-label="Workspace: Karvan Journeys, Istanbul, head office. Change workspace"` over two block lines, which axe joins without the comma).
- why: the badge arrives with the inbox's query after the page's own data; axe takes visible text, `aria-hidden` or not, and compares it with the accessible name.
- fix: the bell's label is "Notifications, 7 need you" when it shows a count (the count in the reader's digits, so Persian's «۷» is in its name too); the workspace switcher drops its aria-label while its lines show and is named by its content with `sr-only` words around it ("Workspace:", ", ", ". Change workspace"), keeping the label only when the rail is folded and the lines are hidden.
- check: `.cache/probe/axe.mts /admin/bookings 1440 light` (three runs, 0, 800 and 1,600 ms after the list): before 0, 2 and 2 findings; after the rebuild 0, 0, 0.
- evidence: the probe's output; `tests/fixtures/ops.spec.ts` "axe finds nothing serious on every page" failed with this one finding before.
- snippet:
  ```tsx
  <PopoverButton name="consoleInbox" label={waiting > 0 ? `${t("notifications")}, ${t("notificationsCount", { count: waiting })}` : t("notifications")}>
  // Workspace: no aria-label while its text shows
  <span className="sr-only">{t("prefix")} </span><span>{company}</span><span className="sr-only">, </span><span>{office}</span><span className="sr-only">{t("suffix")}</span>
  ```

## P7b.7 — A data table's phone cards grew past the screen with a long name: the card's grid had no column, so its track was the title's width
- kind: design
- rule: A grid container with one implicit column sizes it to its widest child's min-content: give a card that holds a nowrap title `grid-template-columns: minmax(0, 1fr)`.
- applies_to: other: CSS grid cards with a `white-space: nowrap; text-overflow: ellipsis` title inside a flex row
- packages: tailwindcss@4.3.3
- assumed: the title's `overflow: hidden; text-overflow: ellipsis` would shorten it to the card.
- happened: `/fa/admin/departures` at 390 scrolled sideways by 87 px; a probe listed each card's top row and fields at 377 to 446 px wide, following its tour's name («مسیر دبلیو و فیتز روی: از تورس دل پاینه…»). The bookings list, whose card titles are six-letter references, never showed it.
- why: `.dt-card` is `display: grid` without a template; its implicit column is `auto`, whose minimum is the min-content of the nowrap title, so the ellipsis never had a narrower box to work in.
- fix: `styles/data-table.css`: `.dt-card { grid-template-columns: minmax(0, 1fr) }` (P7a's DataTable, so every table's cards).
- check: `.cache/probe/overflow.mts /fa/admin/departures 390` before: overflow 87, cards up to 446 px; after the rebuild: overflow 0; the spec's 390 pass over every P7b page.
- evidence: the probe's output before and after.
- snippet:
  ```css
  .dt-card { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.625rem; }
  ```

## P7b.8 — A heat step's number was white on a mid teal: the steps were checked as fills, never as the background of the text they carry
- kind: design
- rule: A colour scale whose cells print a number is a set of text backgrounds: check each step's ink against it at the size it is set in, in every theme, and switch the ink where the step crosses the middle.
- applies_to: other: heatmaps and calendars whose cells are shaded steps of one colour with a figure inside
- packages: @axe-core/playwright@4.14.0
- assumed: P7a's kit chose white for steps 4 and 5 and dark ink below, so every step read; `check:contrast` passed its 1020 pairs.
- happened: the spec's axe pass flagged `a[data-heat-cell="dep_26_20261120"]` on `/admin/departures/calendar`, light, 1440, in both languages; a probe read `#ffffff` on `#5d9c97`, 3.14:1 against the 4.5:1 an 11px figure needs. Step 5 (the primary itself) was 5.2:1; in dark, step 4 already took the primary's dark ink and passed.
- why: step 4 is 74% primary over the light card, so it sits near the middle of the lightness range where white loses; the contrast check covers token pairs, not the kit's mixed steps.
- fix: `styles/admin.css` (P7a's kit, so the dashboard's occupancy heatmap too): `:root:not(.dark) .kit-heat-cell[data-step="4"] { color: var(--foreground); font-weight: 600 }`.
- check: `.cache/probe/heat.mts` printed each step's colours and axe's ratio before; after the rebuild axe finds no `color-contrast` on the heat cells in either theme or language.
- evidence: the probe's output before and after.
- snippet:
  ```css
  :root:not(.dark) .kit-heat-cell[data-step="4"] { color: var(--foreground); font-weight: 600; }
  ```

## P7b.9 — A "+3 more" popover left the chips it covered as live targets: axe's target size counts what a non-modal popup hides
- kind: design
- rule: A popup that opens over other controls either leaves them reachable and uncovered, or is modal: make a list that sits on top of clickable items modal, with its own close, so what it covers leaves the reading order and the pointer's reach until it closes.
- applies_to: other: calendars' "+N more" lists, any Base UI `Popover` whose popup lands over other buttons
- packages: @base-ui/react@1.9.0, @axe-core/playwright@4.14.0
- assumed: a popover is the user's own choice and closes on a click outside, so what it covers is not a fault.
- happened: `scripts/qa/ops.mts axe calendar-more` with the WCAG 2.2 tags flagged `target-size` at 1440 in both languages and themes: two month chips (`#base-ui-_r_3_`, `#base-ui-_r_9_`) "partially obscured", 104 by 12.6 px of safe space. The spec's axe at rest never opened the popover, so never saw it.
- why: a non-modal Base UI popover leaves the page live; the chips under it are still focusable and clickable through their uncovered strip, so they are targets smaller than 24 px.
- fix: `components/admin/bookings/calendar-page.tsx`: `<Popover modal>` with a `Popover.Close` ("Close the day's list") in the popup. Base UI's focus manager is modal only when a Close part is rendered (`modal !== false && hasClosePart` in `PopoverPopup`), and then marks the rest of the page `aria-hidden`.
- check: the same axe run on the next build: no `target-size` on `calendar-more`; the spec's Month test still opens it, finds its chips and closes it with Escape.
- evidence: `.cache/qa/p7b` axe log before and after.
- snippet:
  ```tsx
  <Popover modal>
    <PopoverTrigger render={<button type="button" className="ops-more" />}>{t("more", { count })}</PopoverTrigger>
    <PopoverContent><PopoverPrimitive.Close render={<Button size="icon-sm" aria-label={t("moreClose")} />}><X /></PopoverPrimitive.Close>…</PopoverContent>
  </Popover>
  ```

## P7b.10 — The recurrence preview's list scrolled inside its box without a way in by keyboard
- kind: my-mistake
- rule: A box with `overflow: auto` whose content has nothing focusable takes `tabIndex={0}` and a name, or a keyboard user can't scroll it.
- applies_to: other: preview and result lists capped with `max-block-size` and `overflow-y: auto`
- packages: @axe-core/playwright@4.14.0
- assumed: the dialog's own scroll would carry the list.
- happened: axe flagged `scrollable-region-focusable` on `.ops-preview-list` in "Add dates by a rule" at 390 and 1440, both languages and themes (8 of the 12 findings on the open states); a weekly rule over a year lists 52 dates, past the 22rem cap.
- why: the list's rows are text and chips, none focusable, so Tab skips the box and its hidden rows.
- fix: `components/admin/departures/dialogs.tsx`: both preview lists (recurrence and season) `tabIndex={0} aria-label={t("preview")}`.
- check: the same axe run on the next build finds none.
- evidence: `.cache/qa/p7b` axe log before and after.
- snippet:
  ```tsx
  <ol className="ops-preview-list" tabIndex={0} aria-label={t("preview")}>…</ol>
  ```

## P7b.11 — Two links imported from the list page brought the DataTable to the calendar and the board: 39.9 KB of TanStack Table and Virtual each
- kind: my-mistake
- rule: A page's small shared pieces (view tabs, a "New" button, a colour map) live in their own module, never in a page component that imports a heavy kit: a value import of the page module puts everything it imports in the importer's first load.
- applies_to: other: Next.js App Router client pages that share pieces between sibling routes
- packages: next@16.4.3, @tanstack/react-table@9.3.1
- assumed: importing `BookingsViews` and `NewBookingButton` from `bookings/list-page.tsx` costs those two components.
- happened: `page-chunks.mjs` listed `01x-crqrtd53e.js 39.9 KB tanstack table, virtual` on `/fa/admin/bookings/calendar` and `/fa/admin/departures/calendar`, neither of which draws a table; with the book (147.0 KB) set apart, the Persian calendar was 224.9 KB of code against 200, the heatmap 212.7.
- why: the calendar, the board, the heatmap and the manifest imported values from the list pages (the view tabs, `DepartureTools`, `DEPARTURE_TONES`), and the list pages import `DataTable`.
- fix: `components/admin/bookings/views.tsx` and `components/admin/departures/views.tsx` hold the shared pieces; the board keeps only `import type { BookingRow }` from the list page (erased at build).
- check: the weight run on the next plain build: the bookings calendar 291.7 KB over the shell in English and 317.1 in Persian (was 346.5 and 371.9), the board 257.4 (was 316.5), the heatmap 284.4 and 309.8 (were 334.3 and 359.7); without the book every page is 110 to 170 KB.
- evidence: `scripts/qa/ops.mts weight` and `page-chunks.mjs` before and after.
- snippet:
  ```ts
  // calendar-page.tsx
  import { BookingsViews, NewBookingButton } from "./views" // not "./list-page"
  import type { BookingRow } from "./list-page" // a type: no code
  ```

## P7b.12 — The edit wizard's rows grew 31 px each when its price summary filled in: a grid row stretches its other column
- kind: design
- rule: A two-column grid whose side column grows after load (a live summary, a price) takes `align-items: start`, and a grid inside the main column `align-content: start`, or the main column's rows share the growth.
- applies_to: other: CSS grid layouts with a form beside a summary, sticky or not
- packages: tailwindcss@4.3.3
- assumed: the form's rows are as tall as their content.
- happened: CLS 0.0138 (English) and 0.0158 (Persian) at 1440 on `/admin/bookings/TRV-W4CA9N/edit`; a probe read the step's title 52 → 83 px, its hint 26 → 57, its fields 57 → 88, the nav 63 → 94: every row exactly 31 px taller, when the summary beside it received its lines.
- why: `.kit-wizard-main` (P7a's form kit) is a grid with the default `align-items: stretch`, so the body stretched to the aside's new height, and the body, itself a grid with `align-content: normal`, spread the extra height over its auto rows.
- fix: `styles/kit-forms.css`: `.kit-wizard-main { align-items: start }`, `.kit-wizard-body { align-content: start }`; and the edit's summary shows the booking's own lines and total until the first preview returns (an unchanged preview repeats them).
- check: the next weight run: the edit page CLS 0.00000 at 1440 and 390 in English, the new-booking page 0.00000 in English.
- evidence: `.cache/probe/edit-shift.mts` (each block's top and height early and settled) and the weight runs.
- snippet:
  ```css
  .kit-wizard-main { display: grid; align-items: start; }
  .kit-wizard-body { display: grid; align-content: start; }
  ```

## P7b.13 — Whatever arrives after the first paint needs its place held at its own size: counts, "Updated now", a calendar loaded on demand
- kind: design
- rule: For each piece that fills in after load, hold its place at the size it will have: an empty pill as wide as three digits for a count, the invisible "Updated now" for the time stamp, a box of the loaded calendar's height (always six weeks) for a picker that loads on demand, and a minimum width for a count line that can read "636 of 713 departures".
- applies_to: other: console toolbars, page headers and side panels whose numbers come from a query
- packages: react-day-picker@10.0.2, @daypicker/persian@10.0.2
- assumed: a few pixels of tabs widening when their counts come in don't count, and a skeleton of any size is fine for a lazy calendar.
- happened: the bookings list moved at about 1 s (CLS 0.0047): five view tabs each 32 px wider as their counts arrived, "Updated now" pushing the page's actions 77 px, and the filters 16 px left when "320 bookings" replaced an empty count. On the Persian calendars the Jalali month arrived behind a 344 by 320 px skeleton in a 272 px column, so the filters under it moved 47 px (0.0023); the loaded calendar was 298 px wide, 26 px over its column.
- why: the counts are a second query; the time stamp waits for the data and the clock; `next/dynamic` draws P1's skeleton for the Persian calendar, sized for a popover, not this column.
- fix: `TableView.count` is `null` while counting (an empty pill, `min-inline-size: 2rem`, with a no-break space for its line); `PageHeader` keeps "Updated now" in place, invisible, until both arrive; `.dt-count` keeps 9rem from 40rem up; the mini calendars sit in `.ops-mini-box` (22.5rem tall, the skeleton filling it), with `fixedWeeks` and 36 px cells so they fit the 17rem column.
- check: the weight run on the next plain build: CLS 0.00000 on the bookings list, both calendars and the board in both languages at 390 and 1440; the probe `.cache/probe/mini.mts` reads the box 272 by 360 in both languages.
- evidence: `.cache/probe/cls.mts` (layout-shift entries with each source's rectangles) before and after.
- snippet:
  ```tsx
  {view.count === null ? <span className="dt-view-count" aria-hidden="true" /> : <span className="dt-view-count">{formatNumber(locale, view.count)}</span>}
  ```

## P7b.14 — A sort of 320 bookings took 160 to 320 ms to paint with only 21 rows drawn: the table's state changes now run as transitions
- kind: design
- rule: A press that re-renders a large client view (a sort, a filter, a saved view) sets its state inside `startTransition`, so the press paints at once and the new rows follow without holding the frame; and a formatter (`Intl.NumberFormat`, `DateTimeFormat`, `RelativeTimeFormat`, `PluralRules`) is made once per locale and options, never per call. Judge INP on several readings, never one.
- applies_to: other: React 19 data tables with URL state (nuqs), console lists with many formatted numbers
- packages: react@19.3.1, nuqs@2.10.2, @tanstack/react-table@9.3.1
- assumed: with the table virtualized (21 rows at 1440, 8 cards at 390) a sort was cheap; one INP reading per interaction was enough.
- happened: one reading of the list sort read 152 ms, the next 232, then 488; five readings each gave medians of 160 to 320 ms for the sort and 72 to 240 for the status facet, against 200. A CPU profile of one sort showed no hot spot: React's render, TanStack's row models, about 43 ms of garbage collection, and 22 ms in P1's `formatNumber`, which built a new `Intl.NumberFormat` on every call.
- why: the sort's state is the address (nuqs), and its update re-rendered the page synchronously inside the click, so the next paint waited for all of it; every number on the page also paid for a fresh formatter.
- fix: `components/data-table/data-table.tsx`: `onSortingChange`, `onColumnFiltersChange` and `applyView` call `setUrl` inside `startTransition`; `lib/i18n/format.ts` keeps each formatter in a map keyed by kind, locale and options. `scripts/qa/ops.mts inp` takes `QA_REPEAT` and prints the median and the worst.
- check: `QA_REPEAT=5 npx tsx scripts/qa/ops.mts inp` on the next plain build: the sort's medians 24 to 48 ms, the facet's 32 to 56, the timeline switch 88 to 120, every interaction's median under 125 ms in both languages at 390 and 1440.
- evidence: `.cache/probe/profile.mts` (a CPU profile of one press) and the INP runs before and after.
- snippet:
  ```tsx
  onSortingChange: (updater) => {
    const next = typeof updater === "function" ? updater(sorting) : updater
    startTransition(() => void setUrl({ sort: encodeSort(next) || null }))
  },
  ```

## P7c.1 — An exact-text edit script missed a line that was plainly there: 77 of the repo's source files are CRLF, 712 LF
- kind: tools
- rule: If a scripted replacement says "missing" for text you can see, check the file's line ends (`git ls-files --eol`): match `\r\n` when the file has it, and write it back the same way.
- applies_to: other: scripted edits (node, sed) on a Windows checkout with mixed line endings
- packages: git 2.x on Windows, node 22.23.1
- assumed: The checkout's text files all end lines the same way, so a pattern with `\n` matches any of them.
- happened: `missing:       singleSupplement: tour.singleSupplementCents,` for `src/lib/site/tour-page.server.ts`; `cat -A` even showed plain `$` line ends for that range, while `JSON.stringify(slice)` showed `\r\n`. `git ls-files --eol src` counts 77 `w/crlf`, 712 `w/lf` and 4 `w/mixed`.
- why: Files written on this machine by different tools keep the ends they were written with; Git leaves them as committed (no `.gitattributes` normalising text).
- fix: One small helper (`ed.cjs` in the session's scratchpad) that reads the file, turns the pattern's `\n` into `\r\n` when the file holds `\r\n`, insists on exactly one match, and writes it back.
- check: The same edit applied once and `pnpm typecheck` passed; `git diff --stat` shows only the intended lines, with no whole-file line-ending change.
- evidence: `git ls-files --eol src | awk '{print $2}' | sort | uniq -c` → 77 w/crlf, 712 w/lf, 4 w/mixed, 16 w/none.
- snippet:
  ```js
  const crlf = s.includes("\r\n")
  if (crlf) { a = a.replaceAll("\n", "\r\n"); b = b.replaceAll("\n", "\r\n") }
  const at = s.indexOf(a)
  if (at < 0 || s.indexOf(a, at + 1) >= 0) throw new Error("not exactly one match")
  ```

## P7c.2 — A message key built from an id passed the type check and failed the build: only the prerender's loading state asked for it
- kind: my-mistake
- rule: If a key is built from a value (`t(\`kpis.${id}Note\` as "kpis.draftNote")`), list every value it can take, including what renders before the data arrives, and have a key for each: the cast hides the gap from tsc.
- applies_to: next-intl@4.14.x, next@16.4.x static prerender of a client page
- packages: next-intl 4.14.9, next 16.4.3
- assumed: The KPI cards ask for `kpis.totalNote` never, because "total" shows the archived count instead.
- happened: `Error: MISSING_MESSAGE: adminCatalog.tours.kpis.totalNote (fa)` at `tours-list.tsx:250`, then `Export encountered an error on /[locale]/(admin)/admin/tours/page`: the "archived" branch needs the KPIs' data (`item.id === "total" && kpis`), and the prerender renders with none, so it fell to the template key. The same build also failed on `No messages at adminDepartures.tools` for `/fa/admin/tours/new`: a page-words list (`ConsoleMessages` names) naming a namespace that doesn't exist.
- why: The cast to a literal key satisfies next-intl's types for every value; nothing at type time sees which values occur. The static export renders each page's first, data-less state once, on the server, and next-intl throws there rather than printing the key.
- fix: A `totalNote` in both languages; the words list names `adminDepartures.create`. Before the next build, a node check walks every dynamic namespace and key family the pages use (styles, units, stay types, amenities, the planner's states) against both message files: 0 missing.
- check: Fixture build #4 prerendered all 456 pages; the check printed only "checked".
- evidence: Build log lines 19 and 48 of the failed build; 195 s to the failure, three and a half minutes a whole fixture build on this laptop.

## P7c.3 — A page-level nuqs value stopped the build ("useSearchParams() should be wrapped in a suspense boundary"); the fallback is the same page at its default
- kind: design
- rule: If a statically rendered page reads the address for its layout (nuqs, useSearchParams), suspend only the reader and give the boundary the same component at the default value as its fallback: same DOM, no blank, no shift.
- applies_to: nuqs@2.10.x with next@16.4.x app router, statically prerendered pages
- packages: nuqs 2.10.2, next 16.4.3
- assumed: The DataTable already has its own Suspense, so a `useQueryState("layout")` beside it in the page is covered.
- happened: `⨯ useSearchParams() should be wrapped in a suspense boundary at page "/[locale]/admin/tours"`, from `ToursList` itself (outside the table's boundary); the export stopped.
- why: The static export can't know the query; a hook that reads it bails out to client rendering up to the nearest Suspense, and there was none above the page component.
- fix: `ToursListPage` renders `<Suspense fallback={<ToursList layout="table" setLayout={noop} />}><ToursListFromAddress /></Suspense>`; only the reader calls `useQueryState`. A skeleton fallback would have drawn a different page and moved when the real one arrived; the page itself at "table" is what the address holds on almost every visit.
- check: The next build prerendered `/admin/tours` in both languages; the paused-document run on it (PROGRESS, "Weight") reads the layout's CLS.
- evidence: Fixture build #2's log; the change is `components/admin/catalog/tours-list.tsx`.

## P7c.4 — dnd-kit's sortable keyboard stayed "over day 1" when the lifted day card was open and tall; the centres' jump moved it
- kind: not-in-docs
- rule: If a sortable list's items can be expanded (tall), give its KeyboardSensor a getter that jumps by the targets' centres (P7b's `jumpCoordinates`), not `sortableKeyboardCoordinates`, or ArrowDown on an open item finds nothing below it.
- applies_to: @dnd-kit/sortable@10.x with @dnd-kit/core@6.3.x, a vertical list of items of very different heights
- packages: @dnd-kit/sortable 10.0.0, @dnd-kit/core 6.3.1
- assumed: `sortableKeyboardCoordinates` with `verticalListSortingStrategy` moves the lifted item to the next one on ArrowDown, whatever their heights; it did in the gallery's grid of equal tiles.
- happened: In the itinerary the first day card opens by default (its body some 800 px tall). After Space (lift confirmed by `aria-pressed="true"`) and ArrowDown, the live region read `Over day 1.` and the drop left the order as it was; the same keys on the gallery moved photograph 1 to place 2.
- why: Not investigated past the measurement: sortable's getter looks for the next droppable from the lifted item's own rectangle, and an item taller than the gap to the next one's top leaves no candidate that way. The jump by centres compares the targets' middles, so the next card (centre below the open card's centre) is the nearest that way.
- fix: `components/admin/catalog/builder/sortable-live.tsx`: `coordinateGetter: layout === "list" ? jumpCoordinates : sortableKeyboardCoordinates`.
- check: `catalog.spec.ts` "itinerary: a day moved by keyboard" failed with `unexpected value "Over day 1."` on build #5 and passed on build #6; the gallery's keyboard test passed on both.
- evidence: spec runs on fixture builds #5 and #6 (PROGRESS, "Time").

## P7c.5 — A plural's count passed as Persian digits printed «ناعدد» ("not a number") where the number of days should be
- kind: design
- rule: If a message has `{count, plural, …}`, pass the number itself and let ICU's `#` print it in the reader's digits; a string from `formatNumber` (e.g. "۷") isn't a number to ICU, and Persian Intl spells NaN «ناعدد».
- applies_to: next-intl@4.14.x (intl-messageformat), any ICU plural in Persian
- packages: next-intl 4.14.9
- assumed: Formatting every number with the reader's digits before handing it to a message is always right, as it is for a plain `{count}`.
- happened: The phone's builder at 390 in Persian read «ناعدد روز.» above the day cards (`t("lead", { count: formatNumber(locale, values.length) })` against `{count, plural, =0 {…} other {# روز.}}`); English read "7 days." because "7" happened to parse.
- why: The plural selector and `#` need a number; given the string "۷" the argument becomes NaN, `#` formats NaN in the locale, and fa-IR's NaN is «ناعدد».
- fix: Every plural (`lead`, `mealsShort`, `addCount`, `repriceBody`, `existing`, `missing`, the checklist's items, `blocked`) gets the number; plain `{count}` placeholders (no plural) keep `formatNumber`.
- check: the builder's day at 390 in Persian, dark, before («ناعدد روز.») and on the next build after (`.cache/qa/p7c-old/shot-builder-day-390-fa-dark.png`); the final sheet `.cache/qa/p7c/builder-day-390.jpg`.
- evidence: the shot above; the eight call sites in `components/admin/catalog/builder/`.

## P7c.6 — Eight wizard steps on `auto-fit` fell seven and one at 1440, with the longer names cut ("What's includ…")
- kind: design
- rule: A stepper with a fixed number of steps gets column counts that divide it (8 → 4 or 8), set by its container's width, and a one-line scrolling strip on a phone; never `auto-fit`, which leaves one step alone on a row.
- applies_to: other: P7a's form-kit Wizard (`.kit-steps`, `repeat(auto-fit, minmax(min(100%, 9rem), 1fr))`) with eight steps
- packages: tailwindcss 4.3.3 (container queries)
- assumed: P7b's seven-step wizard sat fine on `auto-fit`, so eight would too.
- happened: At 1440 the console's column held seven 9rem tracks: steps 1 to 7 on the first row, "Review and p…" alone on the second, and "What's includ…" and "Search and sh…" cut (`.cache/qa/p7c/shot-builder-media-1440-en-light.png`). At 768 the same rule happened to give two rows of four.
- why: `auto-fit` takes as many tracks as fit, which for eight items is rarely a divisor of eight; the labels then get a track too narrow for their words.
- fix: `styles/admin-catalog.css`: `.tb-page .kit-steps` is 4 columns, 8 from a 66rem console, and under 40rem a flex row that scrolls inside itself; the step names got shorter (Inclusions, SEO, Publish; «خدمات و قوانین»، «سئو»، «انتشار»), the step's own heading and hint keep the long words.
- check: the builder's sheets on fixture builds #9 and #10: one row of eight at 1366, 1440 and 1600, two of four at 768, a strip at 390 that scrolls inside itself (once P7c.9 kept its words inside it).
- evidence: the shot above against `.cache/qa/p7c/builder-*.jpg` (PROGRESS, "Sheets").

## P7c.7 — `run-fixtures.mjs -g "a tour made in it"` ran the whole suite (505 tests) instead of one: the script joins its arguments with spaces and hands them to a shell
- kind: tools
- rule: Through `scripts/run-fixtures.mjs`, give `-g` a pattern with no spaces or shell characters (`-g "bookable.at.the.checkout"`, dots for spaces); a `|` in it is a pipe. Read the "Running N tests" line before waiting on the run.
- applies_to: other: this repo's `scripts/run-fixtures.mjs` (any wrapper that builds a command line with `join(" ")` and `shell: true`)
- packages: @playwright/test 1.64.1
- assumed: The wrapper passes its arguments on as they came, the way `pnpm exec playwright test` would take them.
- happened: The log said "Running 505 tests using 1 worker": the shell split the title into `-g a` and four path filters (`tour`, `made`, `in`, `it`), and "in" and "it" match most spec files. Ten minutes went before I read the log; I stopped it.
- why: `process.argv.slice(2).join(" ")` loses the quoting the first shell removed, and `spawnSync(..., { shell: true })` splits the string again.
- fix: The pattern written with dots (`-g "bookable.at.the.checkout"`): "Running 1 test", 53.8 s. The wrapper is P0's and every phase calls it, so it's left as it is (P8 could pass an argument array without a shell).
- check: the same command with the dotted pattern ran 1 test.
- evidence: the two logs' "Running" lines (505 against 1), 14:38 and 14:48.

## P7c.8 — Four labelled bulk actions ran into one another at 768 ("PublishUnpublishDuplicateExport"): the dock sizes the bar, and each button's `min-inline-size` let it shrink under its words
- kind: design
- rule: A bar whose width comes from its slot, not its content, needs a rule for when its content doesn't fit: make it a container and drop to icons (words kept for screen readers) under the width its labelled actions need. An explicit `min-inline-size` on a flex item replaces `min-width: auto`, so a `nowrap` label then spills over its neighbour instead of pushing.
- applies_to: other: P7a's DataTable bulk bar in P6b's dock slot (`.dock-bar`, `min(100% - 22rem, 44rem)` from 48rem); any flex row of buttons in a fixed-width bar
- packages: tailwindcss 4.3.3
- assumed: The bar is as wide as the content column, as P7b's bookings list showed it at 1440, and labels hide only under `sm` (40rem of window).
- happened: The tours list at 768 with three rows chosen: the bar was 340 px (768 − the 76 px rail − 22rem), each action 40 px wide, and the labels of Unpublish and Duplicate overflowed their buttons onto the next; in Persian the four words sat on top of each other (`.cache/qa/p7c/list-bulk-768.jpg`, first sheet of build #8).
- why: The window is over 40rem, so the labels show; the slot is under 44rem minus 22rem; `.dt-bulk-action { min-inline-size: 2.5rem }` lets flex shrink the buttons to 40 px.
- fix: `styles/data-table.css`: `.dt-bulk { container: dt-bulk / inline-size }` and under 40rem of the bar's own width each action's words are visually hidden (the sr-only rules), so it shows icons as on a phone.
- check: a probe measuring the bar's buttons at 768 in Persian on build #8: before, 2 of 4 overflow; with the rule injected, 0 of 4, icons only (`.cache/qa/probe/bulk.png`); the final sheet after the next build.
- evidence: the probe's two readings, and `list-bulk-768.jpg` of builds #8 and #9.

## P7c.9 — The builder scrolled sideways by 406 px at 390 though its step strip scrolled inside itself: the steps' `sr-only` words escaped the scroller
- kind: my-mistake
- rule: Give a horizontal scroller that holds `sr-only` text (or anything absolutely positioned) `position: relative`. An absolute box is clipped by an `overflow` box only when that box, or something inside it, is its containing block; otherwise it overflows the page from wherever the scroll puts it.
- applies_to: tailwindcss@>=4 <5, other: `sr-only` inside any `overflow-x: auto` strip (tabs, steps, chips)
- packages: tailwindcss 4.3.3
- assumed: `overflow-x: auto` keeps everything inside the strip, as it did for the steps themselves.
- happened: The QA matrix said "builder 390: scrolls sideways by 406px" (355 in Persian); the Persian sheet showed a blank page (the RTL page opens scrolled to the far side). A probe listing what ends past 390 found the steps (inside the scroller, harmless) and their `span.sr-only` ("Step 5 of 8, not done"), the last at right = 796 = the page's `scrollWidth`.
- why: The kit's step list has no positioned box between the `sr-only` spans and the page, so their containing block is outside the scroller; they're laid out at the steps' places and the scroller doesn't clip them.
- fix: `.tb-page .kit-steps { position: relative }` in the strip's 40rem container query (`styles/admin-catalog.css`).
- check: the probe on `/fa/admin/tours/new` at 390 with the rule injected: `scrollWidth 390 client 390`; the builder's 390 sheets of the next build without the matrix's sideways line.
- evidence: the matrix log of build #8 and the probe's two readings (796 against 390).

## P7c.10 — Continue on a step with nine problems kept focus on Continue, at the foot, with every problem above it out of view: `trigger(..., { shouldFocus: true })` can't focus a field drawn through a `Controller` without its ref
- kind: my-mistake
- rule: When a form's fields are `Controller`s, either pass `field.ref` to the input or, after a failed check, focus the first `[aria-invalid="true"]` yourself, once the errors are drawn (two animation frames), and scroll it to the middle (the sticky top bar hides a field scrolled to the top edge).
- applies_to: react-hook-form@7, other: P7a's `Wizard` (`components/forms/wizard.tsx`)
- packages: react-hook-form 7.91
- assumed: `shouldFocus: true` focuses the first failing field, as it does with `register`.
- happened: A probe on build #8, `/admin/tours/new` at 1440, Continue on the empty Basics step: `document.activeElement` was the Continue button at `scrollY` 1486, with nine `[data-field-error]` above. The matrix's "invalid" sheet showed the foot of the step, the first problems off screen.
- why: React Hook Form focuses through each field's registered ref; the builder's `PairField` and `TextBox` render `Controller` and never hand `field.ref` to their inputs, so there was nothing to focus and the call did nothing, silently.
- fix: P7a's `Wizard.next`: when `trigger` fails and focus isn't already on an invalid field, the first `[aria-invalid="true"]` in the step's body takes focus (`preventScroll`) and `scrollIntoView({ block: "center" })`. P7b's wizard keeps its own behaviour (its focus is already on an invalid field).
- check: the same probe on build #9: focus on `INPUT#tb-title-en` at 1440 and at 390, in view.
- evidence: the probe's two readings, and the `builder-invalid` sheets of builds #8 and #9.

## P7c.11 — The first press on a day's "Add a stop" opened nothing: pointing at the list swapped the plain markup for dnd-kit's, and the click landed between the two
- kind: design
- rule: When a list turns interactive on intent by drawing itself again (a lazy dnd-kit), make the intent the handle itself (pointer over, touch on, or focus on the handle), and only preload the module when the pointer enters the list. A click needs its press and its release on the same node; a redraw between them loses it, with no error.
- applies_to: @dnd-kit/core@6, other: any "static until intent" component whose live version renders new DOM
- packages: @dnd-kit/core 6.3.1, @dnd-kit/sortable 10.0.0
- assumed: Loading dnd-kit when the pointer enters the list is invisible: the handles are drawn from the start, so nothing moves.
- happened: The QA matrix's pin state ("Add a stop", then wait for the picker) timed out at 768 on builds #8, #9 and #10, alone as well as in parallel. A probe: the first click on `[data-day-card="1"] [data-add-stop]` opened nothing and left the list `data-sortable="live"`; a second click opened the picker; with a 1.5 s hover first, the first click opened it.
- why: Playwright's click, like a quick hand, moves onto the button and presses at once. `onPointerEnter` on the list started the swap; React replaced every item's DOM between the press and the release, so the browser fired no click.
- fix: `Sortable` (`components/admin/catalog/builder/sortable.tsx`): `onPointerEnter` and focus only call `load()`; the swap waits for a `pointerover`, `focus` or `touchstart` whose target is inside `[data-drag-handle]`. The QA script's pointer drag waits for `data-sortable="live"` after pointing at the handle, as the spec already did.
- check: the same probe on the next build: the first click opens the picker; the pin state's sheets without the setup's timeout; the media and itinerary spec tests (keyboard and pointer) and their ten-fold runs.
- evidence: the probe's readings (first click lost, second opens; with a pause, opens) on build #10, and the matrix logs of builds #8 to #10.

## P7c.12 — Publishing a tour from the Persian builder landed on the English overview: the router came from `next/navigation`, which pushes a path as it is
- kind: my-mistake
- rule: In a next-intl app, every client navigation uses the router from `@/lib/i18n/navigation` (next-intl's `createNavigation`), never `useRouter` from `next/navigation`, whenever the path is built without its locale (`hrefFor(route, { params })`). Grep for `from "next/navigation"` with `useRouter` before a phase ends: only `notFound`, `redirect` on the server and the hooks that read belong there.
- applies_to: next-intl@4, other: any `router.push(hrefFor(...))` after a save
- packages: next 16.4.3, next-intl 4.14.9
- assumed: `router.push` on a page under `/fa/...` stays in Persian, as the console's links do (they are `IntentLink`, which is next-intl's `Link`).
- happened: The orchestrator's re-run of 1033f02 built a whole tour at `/fa/admin/tours/new` and pressed Publish: it saved and published, and the browser went to `/admin/tours/tr-orchestrator-coast-walk`, in English. The builder's two pushes (`builder-page.tsx`, after an edit and after a new tour) and P7b's wizard (`wizard-page.tsx`, after a new booking and an edit) all had it; P7b copied it first and I copied P7b's wizard shape.
- why: `next/navigation`'s router knows nothing of the locale prefix; next-intl's adds the current one to a path without it. English is the unprefixed default, so every English spec passed.
- fix: both files import `useRouter` from `@/lib/i18n/navigation` (the shell, the top bar, the palette and the dashboard's widget already did). No other `next/navigation` router is left in `src`; the console's `window.open` and `location.assign` calls already pass `locale` to `hrefFor`.
- check: two specs that save in Persian and wait for the Persian address: the builder's edit lands on `/fa/admin/tours/<id>` (`catalog.spec.ts`), P7b's wizard edit on `/fa/admin/bookings/<ref>` (`ops.spec.ts`).
- evidence: the orchestrator's screenshot `p7c-try/fa-built-overview.png` (English overview after a Persian publish) and the two specs on the fix commit's fixture build.
