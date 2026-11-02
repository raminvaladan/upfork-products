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
