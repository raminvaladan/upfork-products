# Meridian — lessons

Real surprises met while building Meridian, recorded the moment each was solved and checked. One entry per
lesson; the fields map 1:1 onto UpFork's `draft_lesson`. Phase numbers follow `docs/BRIEF.md` §15.

<!--
## <phase>.<n> — <the surprise in one line, ≤120 chars>
- kind: newer | not-in-docs | my-mistake | tools
- rule: If you see <symptom as it shows>, do <what>. (≤200 chars)
- applies_to: <npm name@range, …; or "other: <what>">
- packages: <exact name@version used>
- assumed: <what you believed before>
- happened: <what really happened, exact error text>
- why: <if known>
- fix: <what you did>
- check: <command/action + the result that proves it, ≤400 chars>
- evidence: <output, commit, before/after measurement>
- snippet: <minimal before/after with code fences, ≤1,500 chars>
-->

## 0.1 — typescript@latest is 7.0 (the native port), but typescript-eslint 8.72 accepts only TypeScript below 6.1
- kind: newer
- rule: If `pnpm view typescript version` says 7.x and the project lints with typescript-eslint 8 (eslint-config-next), install typescript ~6.0 instead: typescript-eslint peers <6.1.0.
- applies_to: typescript@>=7 <8, typescript-eslint@>=8.72 <9, eslint-config-next@>=16.4 <17
- packages: typescript@6.0.3, typescript-eslint@8.72.1, eslint-config-next@16.4.3
- assumed: "latest stable" for TypeScript means the `latest` dist-tag, as for every other package in the brief.
- happened: `pnpm view typescript version` → 7.0.2 (published 2026-07-08). `pnpm view typescript-eslint peerDependencies` → `"typescript": ">=4.8.4 <6.1.0"`, and eslint-config-next 16.4.3 depends on `typescript-eslint ^8.56.0`.
- why: TypeScript 7 is the Go rewrite; typescript-eslint drives the type checker through the JavaScript compiler API of the 5.x/6.x line.
- fix: `"typescript": "~6.0.3"` (the newest 6.0 release, 2026-04-16) in devDependencies.
- check: `pnpm typecheck` (tsc --noEmit) exit 0; `pnpm lint` exit 0; `pnpm build` runs "Running TypeScript … Finished TypeScript in 9.4s"; `pnpm peers check` → "No peer dependency issues found".
- evidence: install summary `+ typescript 6.0.3`; peer range quoted above from the registry on 2026-10-28.
- snippet:
  ```json
  // package.json, devDependencies
  - "typescript": "^7.0.2"
  + "typescript": "~6.0.3"
  ```

## 0.2 — pnpm 12 adds too-new releases to minimumReleaseAgeExclude in pnpm-workspace.yaml by itself
- kind: newer
- rule: If pnpm-workspace.yaml gains minimumReleaseAgeExclude entries after `pnpm install`, pnpm 12 wrote them for versions under a day old; keep them, or set minimumReleaseAgeStrict to be asked first.
- applies_to: other: pnpm@>=12 <13 with its default minimumReleaseAge
- packages: pnpm@12.8.1, @hookform/resolvers@6.0.2, lucide-react@1.63.0, motion@14.7.1
- assumed: from an earlier UpFork lesson (L-ZWCJ), pnpm refuses a release under a day old and you pin the version before it or add an exclusion by hand.
- happened: the install succeeded and printed `Added 5 entries to minimumReleaseAgeExclude in pnpm-workspace.yaml (set minimumReleaseAgeStrict to true to gate these updates with a prompt):` — @hookform/resolvers@6.0.2, framer-motion@14.7.1, lucide-react@1.63.0, motion-dom@14.7.1, motion@14.7.1 — and rewrote the file.
- why: likely because each caret range's floor was the fresh version itself (`^6.0.2` published 2026-10-28T07:01Z, `^1.63.0` 2026-10-28T06:10Z, `^14.7.1` 2026-10-27T11:42Z), so no older version could satisfy it; with minimumReleaseAgeStrict off, pnpm 12 lets them through and records the exception.
- fix: kept the entries (the brief asks for the latest stable versions). They can be deleted once those versions are older than the release-age window.
- check: `pnpm install` → `Done in 17m 34.5s using pnpm v12.8.1`, exit 0, `+ @hookform/resolvers 6.0.2`, `+ lucide-react 1.63.0`, `+ motion 14.7.1`; pnpm-workspace.yaml lists the 5 entries.
- evidence: install log, 2026-10-28; publish times from `pnpm view <pkg> time --json`.
- snippet:
  ```yaml
  # pnpm-workspace.yaml, after `pnpm install` (written by pnpm)
  minimumReleaseAgeExclude:
    - '@hookform/resolvers@6.0.2'
    - framer-motion@14.7.1
    - lucide-react@1.63.0
    - motion-dom@14.7.1
    - motion@14.7.1
  ```

## 0.3 — `shadcn init` 4.23 asks for a preset (Nova, Vega, …) and never offers the new-york style
- kind: newer
- rule: If `shadcn init` asks "Which preset would you like to use?" but you need style new-york, write components.json with "style": "new-york" yourself and run `shadcn add index --yes --overwrite`.
- applies_to: shadcn@>=4.23 <5
- packages: shadcn@4.23.0 (CLI via pnpm dlx), shadcn@4.22.2 (the devDependency it installs), next@16.4.3, tailwindcss@4.3.3
- assumed: init prompts for a style (New York) and a base color, as in shadcn 2.x/3.x, and `-b radix` picks Radix primitives.
- happened: `pnpm dlx shadcn@4.23.0 init -b radix --no-monorepo` stopped at `Which preset would you like to use?` — Nova (Lucide / Geist), Vega, Maia, Lyra, Mira, Luma, Sera, Rhea, Custom. Each preset fixes style, font and icon library (Vega = "Lucide / Inter", style "vega"). With a components.json already present, init only asks `A components.json file already exists. Would you like to overwrite it?`.
- why: init in 4.x builds a project from a preset; the new-york style still lives in the registry (`styles/new-york-v4`) and is the CLI's fallback style for `add`.
- fix: hand-wrote components.json (style new-york, rsc, tsx, baseColor neutral, cssVariables true, iconLibrary lucide, the usual aliases), then `pnpm dlx shadcn@4.23.0 add index --yes --overwrite`. It installed the style's dependencies (class-variance-authority, cn, lucide-react, radix-ui, tw-animate-css, shadcn) and wrote globals.css: `@import "tw-animate-css"`, `@import "shadcn/tailwind.css"`, `@custom-variant dark`, `@theme inline`, the neutral `:root`/`.dark` variables and the base layer.
- check: `pnpm dlx shadcn@4.23.0 add button` then creates src/components/ui/button.tsx from new-york-v4; `pnpm build` → "✓ Compiled successfully"; the page renders with the neutral tokens.
- evidence: CLI prompt text above; globals.css grew from 1 line to 126.
- snippet:
  ```json
  {
    "$schema": "https://ui.shadcn.com/schema.json",
    "style": "new-york",
    "rsc": true,
    "tsx": true,
    "tailwind": { "config": "", "css": "src/app/globals.css", "baseColor": "neutral", "cssVariables": true, "prefix": "" },
    "iconLibrary": "lucide",
    "aliases": { "components": "@/components", "utils": "@/lib/utils", "ui": "@/components/ui", "lib": "@/lib", "hooks": "@/hooks" }
  }
  ```
  ```bash
  pnpm dlx shadcn@4.23.0 add index --yes --overwrite
  ```

## 0.4 — shadcn's registry components now import `cn` from the npm package "cn", not from @/lib/utils
- kind: newer
- rule: If a freshly added shadcn component imports { cn } from "cn", that is the registry now: make lib/utils.ts `export { cn } from "cn"` so your code and shadcn's use one function.
- applies_to: shadcn@>=4.22 <5, cn@>=0.5 <1
- packages: shadcn@4.23.0, cn@0.5.0
- assumed: shadcn components import `cn` from "@/lib/utils", a local clsx + tailwind-merge helper the CLI writes once.
- happened: `shadcn add button` added `"cn": "^0.5.0"` to dependencies and wrote `import { cn } from "cn"` — also after I had created src/lib/utils.ts with the clsx/twMerge helper. The registry item https://ui.shadcn.com/r/styles/new-york-v4/button.json lists `dependencies: ["cn", "radix-ui"]`, and utils.json's file is `export { cn } from "cn"`.
- why: cn (repo shadcn-ui/cn) describes itself as "Fast, small, compiled class-name merging for Tailwind CSS. Drop-in replacement for clsx + tailwind-merge." The CLI also carries a migration from clsx/tailwind-merge to cn. (Another UpFork product added on 2026-10-25 still got `@/lib/utils` imports, so the switch is recent.)
- fix: src/lib/utils.ts = `export { cn } from "cn"` (the registry's own file); removed clsx and tailwind-merge from dependencies.
- check: `head -4 src/components/ui/button.tsx` shows `import { cn } from "cn"`; `pnpm typecheck`, `pnpm lint`, `pnpm build` exit 0.
- evidence: registry JSON fetched 2026-10-28; `pnpm remove clsx tailwind-merge` → `- clsx 2.1.1`, `- tailwind-merge 3.7.0`.
- snippet:
  ```ts
  // src/lib/utils.ts
  - import { clsx, type ClassValue } from "clsx"
  - import { twMerge } from "tailwind-merge"
  - export function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)) }
  + export { cn } from "cn"
  ```

## 0.5 — A scripted shadcn command prints "Done" and exits 0 after silently declining an overwrite prompt
- kind: tools
- rule: If a shadcn command run from a script says Done but the file you expected is unchanged, a y/N prompt was declined because stdin was closed: rerun with --overwrite (and --yes).
- applies_to: shadcn@>=4.23 <5, other: pnpm dlx with no TTY
- packages: shadcn@4.23.0, pnpm@12.8.1
- assumed: `--yes` answers every prompt.
- happened: `pnpm dlx shadcn@4.23.0 add index --yes < /dev/null` installed the dependencies, then printed `? The file utils.ts already exists. Would you like to overwrite? » (y/N)` followed by `Done in 40.6s using pnpm v12.8.1`, exit 0 — and src/app/globals.css was still the single line `@import "tailwindcss";`.
- why: `--yes` only skips the confirmation prompt; the per-file overwrite question is separate and takes "no" when stdin is closed.
- fix: `pnpm dlx shadcn@4.23.0 add index --yes --overwrite` → `Skipped 1 file: (files might be identical, use --overwrite to overwrite) src\lib\utils.ts` and `✔ Updating src\app\globals.css`.
- check: globals.css afterwards starts with the three imports and holds the neutral `:root`/`.dark` variables; `pnpm build` exit 0.
- evidence: the two command outputs above, 2026-10-28.
- snippet:
  ```bash
  - pnpm dlx shadcn@4.23.0 add index --yes            # exits 0, globals.css untouched
  + pnpm dlx shadcn@4.23.0 add index --yes --overwrite
  ```

## 0.6 — eslint-plugin-tailwindcss 4 has no configs["flat/recommended"]: ESLint crashes reading 'basePath'
- kind: newer
- rule: If ESLint crashes "Cannot use 'in' operator to search for 'basePath' in undefined" in defineConfig, an extends entry is undefined: eslint-plugin-tailwindcss 4 exports only configs.recommended.
- applies_to: eslint-plugin-tailwindcss@>=4 <5
- packages: eslint-plugin-tailwindcss@4.4.0, eslint@9.39.5 (also checked on 10.13.0), tailwindcss@4.3.3
- assumed: the flat config is `configs["flat/recommended"]`, as in eslint-plugin-tailwindcss 3.x.
- happened: `pnpm lint` → `TypeError: Cannot use 'in' operator to search for 'basePath' in undefined at processExtends (@eslint/config-helpers/dist/cjs/index.cjs:457:18)`. `Object.keys(plugin.configs)` → `['recommended']`; that object is already a flat config. The README's own example hedges with `configs["flat/recommended"] || configs.recommended`.
- why: 4.x (the Tailwind v4 rewrite) dropped the legacy eslintrc presets, so the flat preset took the plain name.
- fix: `extends: [tailwind.configs.recommended]` plus the mandatory `settings.tailwindcss.cssConfigPath: "./src/app/globals.css"`.
- check: `pnpm lint` then ran and reported `No need for arbitrary 'max-w-[1440px]', use 'max-w-360' instead` (it reads the v4 theme), 0 problems after the fix.
- evidence: stack trace above; lint output after the change.
- snippet:
  ```js
  // eslint.config.mjs
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/components/ui/**"],
  - extends: [tailwind.configs["flat/recommended"]],
  + extends: [tailwind.configs.recommended],
    settings: { tailwindcss: { cssConfigPath: "./src/app/globals.css" } },
  }
  ```

## 0.7 — Claude Code's preview rejects an absolute "cwd" in launch.json for an app outside the project
- kind: tools
- rule: If preview_start says "cwd must be a relative path within the project root", the app lives outside the session's project: drop cwd and pass the folder to pnpm with "--dir".
- applies_to: other: Claude Code desktop preview (.claude/launch.json)
- packages: pnpm@12.8.1, next@16.4.3
- assumed: a launch entry `{ "runtimeExecutable": "pnpm", "runtimeArgs": ["dev"], "cwd": "C:/…/meridian" }` starts the app in that folder.
- happened: `Failed to start server: cwd must be a relative path within the project root.`
- why: the preview only runs commands from inside the session's project; `cwd` cannot leave it.
- fix: `{ "name": "meridian", "runtimeExecutable": "pnpm", "runtimeArgs": ["--dir", "C:/Ramin/irinlayer/upfork-products/meridian", "dev"], "port": 6501 }` (pnpm runs the folder's own `dev` script, so the port stays in package.json).
- check: preview_start → `Server started on port 6501`; server log `GET / 307`, `GET /dashboard/finance 200`; page title "Finance overview · Meridian"; no console errors.
- evidence: preview log, 2026-10-28.
- snippet:
  ```json
  - { "name": "meridian", "runtimeExecutable": "pnpm", "runtimeArgs": ["dev"], "cwd": "C:/Ramin/irinlayer/upfork-products/meridian", "port": 6501 }
  + { "name": "meridian", "runtimeExecutable": "pnpm", "runtimeArgs": ["--dir", "C:/Ramin/irinlayer/upfork-products/meridian", "dev"], "port": 6501 }
  ```

## 0.8 — ESLint 10 runs every eslint-config-next 16.4 rule, though three bundled plugins' peer ranges stop at ESLint 9
- kind: not-in-docs
- rule: If pnpm warns "deprecated eslint@9" and eslint-config-next's plugins peer-require ESLint ≤9, use ESLint 10 and add peerDependencyRules.allowedVersions for those plugins: their rules work.
- applies_to: eslint@>=10 <11, eslint-config-next@>=16.4 <17
- packages: eslint@10.13.0, eslint-config-next@16.4.3, eslint-plugin-react@7.37.5, eslint-plugin-import@2.32.0, eslint-plugin-jsx-a11y@6.10.2, eslint-plugin-react-hooks@7.1.1, eslint-plugin-tailwindcss@4.4.0
- assumed: eslint-config-next needs ESLint 9, because eslint-plugin-react (`^9.7`), eslint-plugin-import (`^9`) and eslint-plugin-jsx-a11y (`^9`) say so in their peer ranges.
- happened: installing eslint@9.39.5 printed `[WARN] deprecated eslint@9.39.5. 10.13.0 is not deprecated, outside the range you declared.` After `pnpm add -D eslint@^10.13.0`: `[WARN] Issues with peer dependencies found` (unmet peer eslint for those three), but `eslint` ran, and a probe file tripped react-hooks/rules-of-hooks, react/jsx-key, react/display-name, react/no-unescaped-entities, jsx-a11y/alt-text, import/no-anonymous-default-export, @next/next/no-img-element, tailwindcss/classnames-order and no-console — `✖ 10 problems (5 errors, 5 warnings)`.
- why: the plugins' rules don't use the context methods ESLint 10 removed; only their declared peer ranges lag.
- fix: `"eslint": "^10.13.0"` and, in pnpm-workspace.yaml, `peerDependencyRules.allowedVersions` for `eslint-plugin-import>eslint`, `eslint-plugin-jsx-a11y>eslint`, `eslint-plugin-react>eslint` = "10".
- check: `pnpm peers check` → `No peer dependency issues found`; `pnpm lint` exit 0 on the project; the probe file (deleted afterwards) reported the 10 problems above.
- evidence: install and lint output, 2026-10-28.
- snippet:
  ```yaml
  # pnpm-workspace.yaml
  peerDependencyRules:
    allowedVersions:
      eslint-plugin-import>eslint: "10"
      eslint-plugin-jsx-a11y>eslint: "10"
      eslint-plugin-react>eslint: "10"
  ```

## 0.9 — A Playwright "no console errors" check fails on Chrome's own /favicon.ico 404, which no response event shows
- kind: not-in-docs
- rule: If a Playwright console check fails with "Failed to load resource: … 404 (Not Found)" but no page response is a 404, it is Chrome asking for /favicon.ico: give the app an icon (Next: app/icon.svg).
- applies_to: @playwright/test@>=1.64 <2, next@>=16.4 <17
- packages: @playwright/test@1.64.1 (channel "chrome", Chrome 156.0.8078.48), next@16.4.3
- assumed: a fresh Next.js page with no images or fetches loads without a single failed request.
- happened: both page tests failed: `+ "Failed to load resource: the server responded with a status of 404 (Not Found)"`. A `page.on("response")` listener recording every status ≥ 400 recorded nothing.
- why: likely the browser's automatic favicon request, which is not one of the page's network events; the app declared no icon. Adding one made the error go away.
- fix: added src/app/icon.svg (the brand monogram); Next emits `<link rel="icon" href="/icon.svg?…">` and Chrome no longer asks for /favicon.ico.
- check: `pnpm build` lists `○ /icon.svg`; `pnpm test` → `3 passed (12.3s)` (before: `2 failed`, `1 passed (15.0s)`).
- evidence: Playwright output before and after, 2026-10-28.
- snippet:
  ```ts
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()) })
  page.on("response", (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`) }) // stays empty
  // fix: add src/app/icon.svg
  ```

## 1.1 — shadcn's `cn` reads a custom font size like `text-caption` as a colour and silently drops it
- kind: tools
- rule: If a custom `--text-*` size vanishes when merged with a text colour, register it with createCn from "cn/config", and alias "cn" in tsconfig paths so shadcn's components use it too.
- applies_to: cn@>=0.5 <1, tailwindcss@>=4 <5, shadcn@>=4.22 <5
- packages: cn@0.5.0, tailwindcss@4.3.3, shadcn@4.23.0, next@16.4.3
- assumed: a font size defined in Tailwind's theme (`--text-caption: 0.75rem` with line height, weight, tracking) merges like `text-sm`: `cn("text-caption", "text-muted-foreground")` keeps both.
- happened: probe in Node: `cn("text-caption", "text-muted-foreground")` → `"text-muted-foreground"`; `cn("text-kpi", "text-positive-text", "text-display")` → `"text-positive-text text-display"`; `cn("p-card", "p-4")` → `"p-card p-4"` (both kept, CSS order decides). The merger only knows Tailwind's built-in scales, so an unknown `text-x` lands in the text-colour group.
- why: `cn` reproduces tailwind-merge's conflict rules, which classify classes by name, not by reading your CSS; its README notes classes that "look like" utilities are treated as such. Configuring `@/lib/utils` alone isn't enough: shadcn 4.22+ components import `{ cn } from "cn"` directly.
- fix: `src/lib/utils.ts` exports `createCn({ extend: { theme: { spacing: ["card", "row"] }, classGroups: { "font-size": [{ text: ["display", "h1", …, "caption", "overline"] }], "max-w": [{ "max-w": ["content"] }], "inset-shadow": [{ "inset-shadow": ["highlight"] }] } } })`, and tsconfig `paths` maps the bare specifier `"cn"` to that file (exact match, so `"cn/config"` still resolves to the package).
- check: probe after the fix → `"text-caption text-muted-foreground"`, `"text-positive-text text-display"`, `"p-4"`; in Chrome, the shadcn Button with `className="text-caption"` renders classes `… text-primary-foreground … text-caption` (its `text-sm` merged away), computed font-size 12px; `pnpm typecheck` and `pnpm build` pass with the alias.
- evidence: Node probe output before/after; `getComputedStyle` of `[data-testid=cn-alias-check]` on /dev/tokens, 2026-10-28.
- snippet:
  ```ts
  // src/lib/utils.ts
  - export { cn } from "cn"
  + import { createCn } from "cn/config"
  + export const cn = createCn({
  +   extend: { classGroups: { "font-size": [{ text: ["display", "h1", "h2", "card-title", "kpi", "body", "body-strong", "small", "caption", "overline"] }] } },
  + })
  ```
  ```jsonc
  // tsconfig.json → compilerOptions.paths
  "cn": ["./src/lib/utils.ts"]
  ```

## 1.2 — Next.js's CSS build turns oklch() tokens into a hex fallback plus lab(): the browser reports lab(), not oklch()
- kind: not-in-docs
- rule: If getComputedStyle returns `lab(98.2% -.09 -1.13)` for a token you wrote as oklch(), the CSS build rewrote it: parse lab() (and oklab()) in any runtime colour maths.
- applies_to: next@>=16.4 <17, tailwindcss@>=4.3 <5
- packages: next@16.4.3 (Turbopack), tailwindcss@4.3.3, @tailwindcss/postcss@4.3.3, Chrome 156
- assumed: `getComputedStyle(document.documentElement).getPropertyValue("--background")` returns the value as written in globals.css, `oklch(0.985 0.003 264)`.
- happened: it returned `lab(98.248% -.0918508 -1.13485)`, so a contrast table that parsed only oklch()/rgb()/hex showed nothing. The served CSS had `:root { --background: #f9fafc; … }` followed by `@supports (color: lab(0% 0 0)) { :root { --background: lab(98.248% …) } }`; the stylesheet held 220 `lab(` and only 2 `oklch(` (both inside color-mix()).
- why: the CSS is lowered for the configured browser targets (Lightning CSS): oklch() becomes a hex fallback plus lab() behind @supports, and Chrome takes the lab() branch.
- fix: `parseColor` in src/lib/contrast.ts also reads `lab()` (CIE Lab D50 → Bradford → linear sRGB, per CSS Color 4) and `oklab()`, with numbers like `-.09` and `1e-5`.
- check: `parseColor("lab(98.248% -.0918508 -1.13485)")` and `parseColor("oklch(0.985 0.003 264)")` both give #f9fafc and the same ratio against white (1.0441); the live table on /dev/tokens then shows the same ratios as the Node check over globals.css (muted-foreground on card 5.28:1, chart-axis on card 4.85:1).
- evidence: fetched CSS chunk and probe output, 2026-10-28.
- snippet:
  ```ts
  const NUM = String.raw`(-?[\d.]+(?:e-?\d+)?)`
  const LAB = new RegExp(String.raw`^lab\(\s*${NUM}(%?)\s+${NUM}(%?)\s+${NUM}(?:\s*\/\s*${NUM}(%?))?\s*\)$`)
  // lab → XYZ (D50) → Bradford to D65 → linear sRGB → WCAG luminance
  ```

## 1.3 — Tailwind 4 generated bg-green-500 because the brief and the token-guard script mention it
- kind: tools
- rule: If banned palette classes show up in your built CSS but no component uses them, Tailwind found them in docs or scripts: add `@source not "../../docs"` (and scripts, tests) to globals.css.
- applies_to: tailwindcss@>=4.1 <5
- packages: tailwindcss@4.3.3, @tailwindcss/postcss@4.3.3, next@16.4.3
- assumed: Tailwind generates utilities from the app's source files.
- happened: the served CSS held `--color-green-500: lab(70.5521% -66.5147 45.8072)`, `--color-emerald-600` and `--color-blue-500` — exactly the classes quoted as forbidden in docs/BRIEF.md (§14.1) and in the comment of scripts/check-tokens.mjs.
- why: Tailwind 4's automatic source detection scans every non-ignored text file in the project, Markdown and scripts included.
- fix: in src/app/globals.css, `@source not "../../docs"; @source not "../../scripts"; @source not "../../tests"; @source not "../../qa";`.
- check: after a reload, none of `--color-green-500`, `--color-emerald-600`, `--color-blue-500`, `.bg-green-500`, `.text-white` occurs in any stylesheet of /dev/tokens (fetched and searched in the page).
- evidence: stylesheet search before (3 variables found) and after (0), 2026-10-28.
- snippet:
  ```css
  @import "tailwindcss";
  @source not "../../docs";
  @source not "../../scripts";
  ```

## 2.1 — A declined overwrite prompt ends a multi-component `shadcn add`: five later files were never written, yet it said Done
- kind: tools
- rule: If `shadcn add a b c` run from a script prints "Would you like to overwrite? (y/N)" then Done, check every file: the run stopped there. Back up the file, rerun with --overwrite, restore it.
- applies_to: shadcn@>=4.23 <5, other: pnpm dlx with no TTY
- packages: shadcn@4.23.0 (pnpm dlx), pnpm@12.8.1
- assumed: from lesson 0.5, a closed stdin answers the overwrite question "no" for that one file (button.tsx, which phase 1 had edited) and the rest of the components are still written.
- happened: `pnpm dlx shadcn@4.23.0 add sidebar dropdown-menu popover command dialog breadcrumb tabs avatar collapsible drawer scroll-area sonner textarea kbd separator tooltip sheet --yes < /dev/null` printed `? The file button.tsx already exists. Would you like to overwrite? » (y/N)` and `Done in 42.7s`, exit 0. 15 files were created; command.tsx, input.tsx, skeleton.tsx, sidebar.tsx and hooks/use-mobile.ts were not, and nothing said so.
- why: the prompt (asked for sidebar's dependency `button`) ends the run when stdin is closed; the files still queued behind it are dropped.
- fix: `add command input skeleton --yes` (no conflict) wrote the 3 missing files at once; for the sidebar, copied button.tsx aside, ran `add sidebar calendar --yes --overwrite`, copied it back.
- check: the second runs printed `✔ Created 3 files: input.tsx, skeleton.tsx, command.tsx` and `✔ Created 3 files: use-mobile.ts, calendar.tsx, sidebar.tsx … ℹ Updated 1 file: button.tsx`; `git diff --stat -- src/components/ui/button.tsx` empty after the restore; `pnpm typecheck` exit 0.
- evidence: `ls src/components/ui` after the first run (15 files, no sidebar/command), 2026-10-28.
- snippet:
  ```bash
  cp src/components/ui/button.tsx /tmp/button.keep.tsx
  pnpm dlx shadcn@4.23.0 add sidebar calendar --yes --overwrite < /dev/null
  cp /tmp/button.keep.tsx src/components/ui/button.tsx   # keep your edited primitive
  ```

## 2.2 — shadcn's own sidebar.tsx fails `next lint`: SidebarMenuSkeleton calls Math.random during render (react-hooks/purity)
- kind: newer
- rule: If eslint-config-next 16 fails a fresh shadcn sidebar.tsx with "Cannot call impure function during render" on Math.random, derive the skeleton width from React.useId() instead.
- applies_to: shadcn@>=4.23 <5, eslint-config-next@>=16.4 <17, eslint-plugin-react-hooks@>=7.1 <8
- packages: shadcn@4.23.0 (new-york-v4 sidebar), eslint-config-next@16.4.3, eslint-plugin-react-hooks@7.1.1, eslint@10.13.0
- assumed: components straight from the shadcn registry pass the Next.js lint preset (phase 0 only kept the Tailwind class-order rules off components/ui).
- happened: `pnpm lint` → `src/components/ui/sidebar.tsx 610:26 error Error: Cannot call impure function during render. Math.random is an impure function … react-hooks/purity`, in SidebarMenuSkeleton's `React.useMemo` that builds a random 50–90% width from `Math.floor(Math.random() * 40) + 50`.
- why: eslint-plugin-react-hooks 7 (bundled by eslint-config-next 16) ships the React Compiler rules, and purity is an error in its recommended set. A random width also differs between the server render and hydration.
- fix: the width comes from `React.useId()` (sum of its character codes, modulo 41, plus 50) — stable per instance, identical on server and client (snippet).
- check: `pnpm exec eslint --quiet` → no output, exit 0 (before: 3 errors, one of them this).
- evidence: lint output before/after, 2026-10-28.
- snippet:
  ```tsx
  - const width = React.useMemo(() => `${Math.floor(Math.random() * 40) + 50}%`, [])
  + const id = React.useId()
  + const width = `${50 + ([...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 41)}%`
  ```

## 2.3 — A hex-colour guard (`#[0-9a-f]{3,8}`) flags invoice numbers: "Invoice #5099" reads as the colour #RGBA
- kind: my-mistake
- rule: If a token guard reports "hex colour: #5099" on record numbers, match only real hex lengths (3, 4, 6, 8) and let four plain digits through: /#(?!\d{4}\b)(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/i.
- applies_to: other: grep-style colour guards over app source (§14.1 check-tokens.mjs)
- packages: node@22.23.1 (scripts/check-tokens.mjs)
- assumed: phase 1's pattern `/#[0-9a-fA-F]{3,8}\b/` only ever matches colours, so scanning all of src/ (not just components) was free.
- happened: the first fixtures with invoice numbers failed the guard: `src/lib/data/shell.ts:46:21  hex colour: #5099` … `10 raw colour(s) in 102 files`.
- why: four decimal digits are a valid CSS hex colour (#RGBA), and the old pattern also accepted 5 and 7 characters, which no colour has.
- fix: the pattern above (comment in the script says why).
- check: a probe file `"#5099 #0f0 #11182799 #e2e5eb #333 #12345 #1234567 #fff8"` → flagged exactly #0f0, #11182799, #e2e5eb, #333, #fff8; `pnpm check:tokens` → "Token guard: 102 files under src/, no raw colours."
- evidence: guard output before/after, 2026-10-28.
- snippet:
  ```js
  - { name: "hex colour", pattern: /#[0-9a-fA-F]{3,8}\b/g },
  + { name: "hex colour", pattern: /#(?!\d{4}\b)(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g },
  ```

## 2.4 — nuqs parseAsIsoDate stores react-day-picker's local-midnight dates a day early anywhere east of UTC
- kind: not-in-docs
- rule: If a date range picked in react-day-picker lands in the URL one day early (Oct 1 → 2026-09-30) through nuqs parseAsIsoDate, use a createParser that reads and writes the local calendar day.
- applies_to: nuqs@>=2.10 <3, react-day-picker@>=10 <11
- packages: nuqs@2.10.2, react-day-picker@10.0.2, next@16.4.3, Chrome 156 (machine zone Asia/Tehran, UTC+3:30)
- assumed: parseAsIsoDate round-trips a calendar day ("2026-10-01") for any Date the picker returns.
- happened: probe on this machine: `parseAsIsoDate.serialize(new Date(2026, 9, 1))` → `2026-09-30`, while `parseAsIsoDate.parse("2026-10-01")` gives local Oct 1. A custom period Oct 1 – Oct 15 would have been stored as `from=2026-09-30&to=2026-10-14`.
- why: serialize uses `toISOString().slice(0, 10)` (UTC), and react-day-picker hands back local midnight, which is the previous UTC day east of Greenwich (west of it, parse shows the previous day instead).
- fix: `parseAsCalendarDate = createParser<Date>({ parse: "YYYY-MM-DD" → new Date(y, m - 1, d), serialize: local getFullYear/getMonth/getDate, eq: same time })` in src/hooks/use-workspace.ts for `?from=` and `?to=`.
- check: Playwright "a custom period is stored as the calendar days picked, in any time zone" clicks the 1st and 15th of the current month in the range calendar and expects `from=2026-10-01&to=2026-10-15` in the URL → passed (Chrome in Asia/Tehran).
- evidence: probe output above, 2026-10-28; tests/e2e/shell.spec.ts.
- snippet:
  ```ts
  export const parseAsCalendarDate = createParser<Date>({
    parse: (value) => {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
      return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null
    },
    serialize: (date) =>
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`,
    eq: (a, b) => a.getTime() === b.getTime(),
  })
  ```

## 2.5 — Ctrl+K opens a cmdk palette but can't close it: cmdk's vim bindings take Ctrl+K and call preventDefault
- kind: not-in-docs
- rule: If Ctrl+K opens your cmdk palette but pressing it again inside does nothing (⌘K on a Mac works), handle the toggle before your defaultPrevented check, or pass vimBindings={false}.
- applies_to: cmdk@>=1.0 <2
- packages: cmdk@1.1.1 (shadcn CommandDialog), radix-ui@1.8.1, Chrome 156 on Windows
- assumed: a window keydown listener that skips `event.defaultPrevented` events sees Ctrl+K the same way inside and outside the palette.
- happened: the shell test "⌘K and Ctrl+K open the palette…" failed at `await expect(palette).toBeHidden()` after a second Control+k: the dialog stayed open. Meta+k toggled fine.
- why: cmdk's onKeyDown has `case "k": vimBindings && e.ctrlKey && prev(e)`, and prev starts with `e.preventDefault()` (it moves the selection up). vimBindings defaults to true; Ctrl+N/J/P are taken the same way.
- fix: in the shell's keydown listener the ⌘K / Ctrl+K branch now runs before `if (event.defaultPrevented) return`.
- check: the same test → passed (open with Control+k, navigate, open with Meta+k, find #5099, Control+k opens, Control+k closes).
- evidence: node_modules/cmdk/dist/index.mjs (`case"k":{j&&e.ctrlKey&&se(e)` with `se=e=>{e.preventDefault(),…}`); test output before/after, 2026-10-28.
- snippet:
  ```ts
  function onKeyDown(event: KeyboardEvent) {
  - if (event.defaultPrevented || event.isComposing) return
  + if (event.isComposing) return
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); togglePalette(); return }
  + if (event.defaultPrevented) return
  ```

## 2.6 — On shadcn's icon rail, each faded group label sits over the previous group's last icon and swallows its hover and clicks
- kind: not-in-docs
- rule: If an icon on a collapsed shadcn Sidebar won't hover or click, the next group's label (opacity-0, -mt-8) is on top of it: add group-data-[collapsible=icon]:invisible to SidebarGroupLabel.
- applies_to: shadcn@>=4.23 <5 (sidebar, collapsible="icon")
- packages: shadcn@4.23.0 (new-york-v4 sidebar.tsx), radix-ui@1.8.1, @playwright/test@1.64.1
- assumed: an `opacity-0` label is out of the way on the rail.
- happened: `locator('a[href="/transactions"]').hover()` timed out: `<div data-sidebar="group-label" …>Money management</div> … subtree intercepts pointer events`. The Payments group's only icon could not be hovered (no tooltip) or clicked; a collapsible group's label (a button) would also have been toggled by that click and stayed in the tab order.
- why: on the rail SidebarGroupLabel gets `-mt-8 opacity-0`; the 32px label moves up over the bottom of the group above it. Opacity doesn't stop hit-testing.
- fix: `group-data-[collapsible=icon]:invisible` on the label, with `visibility` added to its transition list so it still fades out before hiding.
- check: the ⌘B test then hovered the Transactions icon on the rail and read the tooltip "Transactions · 3 pending" → passed.
- evidence: Playwright call log above, 2026-10-28.
- snippet:
  ```tsx
  // components/ui/sidebar.tsx → SidebarGroupLabel
  - "… transition-[margin,opacity] duration-200 ease-linear …",
  - "group-data-[collapsible=icon]:-mt-8 group-data-[collapsible=icon]:opacity-0",
  + "… transition-[margin,opacity,visibility] duration-200 ease-linear …",
  + "group-data-[collapsible=icon]:-mt-8 group-data-[collapsible=icon]:opacity-0 group-data-[collapsible=icon]:invisible",
  ```

## 3.1 — A shadcn file copied from the registry JSON fails tsc: its imports use @/registry/new-york-v4/ui, which the CLI rewrites
- kind: tools
- rule: If you write a shadcn component from the registry JSON's files[].content (to skip the CLI), replace every "@/registry/new-york-v4/ui/" import with your ui alias, or tsc fails TS2307.
- applies_to: shadcn@>=4.23 <5 (registry styles/new-york-v4)
- packages: shadcn registry new-york-v4 (fetched 2026-10-28), recharts@3.10.1, typescript@6.0.3, next@16.4.3
- assumed: a registry item's `content` is the file the CLI would write, so saving it under components/ui is the same as `shadcn add`.
- happened: I wrote chart, form, checkbox, select, table, alert-dialog, switch, label, radio-group and card from https://ui.shadcn.com/r/styles/new-york-v4/<name>.json, because chart.json lists `"dependencies": ["cn", "recharts@3.8.0", "lucide-react"]` and `shadcn add chart` would have installed that pinned version over the project's recharts 3.10.1. `pnpm exec tsc --noEmit` then failed: `src/components/ui/alert-dialog.tsx(7,24): error TS2307: Cannot find module '@/registry/new-york-v4/ui/button' or its corresponding type declarations.` and the same for `src/components/ui/form.tsx(17,23)` with `'@/registry/new-york-v4/ui/label'`.
- why: the registry stores files with the registry's own import paths; the CLI rewrites them to the aliases in components.json when it installs. Items that depend on other items (alert-dialog → button, form → label) carry those paths.
- fix: `sed -i 's#@/registry/new-york-v4/ui/#@/components/ui/#g'` over the written files (2 imports in 10 files), then the project's usual token edits (`text-negative-text` for `text-destructive`, `bg-overlay` for `bg-black/50`).
- check: `pnpm exec tsc --noEmit` → no output, exit 0; `pnpm build` → "✓ Compiled successfully"; `grep -rn "@/registry" src` → nothing.
- evidence: tsc output above; registry JSON fields as fetched with curl on 2026-10-28.
- snippet:
  ```bash
  curl -s https://ui.shadcn.com/r/styles/new-york-v4/alert-dialog.json -o alert-dialog.json
  node -e "const j=require('./alert-dialog.json');require('fs').writeFileSync('src/components/ui/alert-dialog.tsx', j.files[0].content)"
  sed -i 's#@/registry/new-york-v4/ui/#@/components/ui/#g' src/components/ui/alert-dialog.tsx   # what the CLI would have done
  ```

## 3.2 — TanStack Table v8's getSortedRowModel() holds copies of the rows: an identity filter on the filtered rows finds none
- kind: not-in-docs
- rule: If a list built from getSortedRowModel().rows.filter(row => filtered.includes(row)) comes out empty, the sorted model holds shallow copies: use getPrePaginationRowModel().rows (filtered + sorted).
- applies_to: @tanstack/react-table@>=8 <9, @tanstack/table-core@>=8 <9
- packages: @tanstack/react-table@8.21.3, @tanstack/table-core@8.21.3, react@19.3.1
- assumed: the row models are views over the same Row objects, so the sorted rows can be intersected with the filtered rows to export "every matching row, in screen order".
- happened: the CSV export (the toolbar button and the palette's `meridian:export-table` event) wrote only the header. The Playwright test "the palette's export event downloads the filtered rows as CSV" failed: `expect(received).toBeGreaterThan(expected) Expected: > 10 Received: 0` (lines after the header).
- why: table-core's getSortedRowModel copies every row before sorting — `const sortedData = rows.map(row => ({ ...row }))` in build/lib/utils/getSortedRowModel.js — so no sorted row is `===` a filtered row.
- fix: `const rows = table.getPrePaginationRowModel().rows` — the model after filtering, grouping and sorting, before pagination.
- check: the same test → passed; the downloaded `transactions-2026-10-28.csv` has the header `Date,Merchant,Group,Category,Account,Amount,Status` and only Income rows while the Income view is active.
- evidence: tests/e2e/kit.spec.ts before/after; node_modules/@tanstack/table-core@8.21.3 source line quoted above.
- snippet:
  ```ts
  - const filtered = table.getFilteredRowModel().rows
  - const rows = table.getSortedRowModel().rows.filter((row) => filtered.includes(row)) // always []
  + const rows = table.getPrePaginationRowModel().rows // filtered and sorted, every page
  ```

## 3.3 — cmdk: a forceMount item inside a CommandGroup still disappears when nothing else in the group matches
- kind: not-in-docs
- rule: If a cmdk "Create …" item with forceMount never shows while you type a new name, its CommandGroup is hidden for having no matches: put forceMount on the group too.
- applies_to: cmdk@>=1.1 <2
- packages: cmdk@1.1.1 (shadcn new-york-v4 command.tsx), radix-ui@1.8.1, react@19.3.1, Chrome 156
- assumed: the item's docs say forceMount means "forcibly rendered regardless of filtering", so a create row in its own group appears for any search text.
- happened: in the add-transaction sheet's counterparty combobox, typing a new name left an empty list. The Playwright test timed out (180 s) at `waiting for getByRole('option', { name: /Create “Larkhaven Studio”/ })`; the page snapshot showed `combobox [expanded]: Larkhaven Studio` above an empty `listbox "Suggestions"`.
- why: cmdk decides a group's visibility from its matching items; an item that is only force-mounted doesn't make its group visible, so the item renders inside a hidden group. The Group has its own `forceMount` prop ("Whether this group is forcibly rendered regardless of filtering").
- fix: `<CommandGroup forceMount><CommandItem forceMount …>Create “{query}”</CommandItem></CommandGroup>`, rendered only while the query is non-empty and matches no option exactly.
- check: the same test then created "Larkhaven Studio", saved the transaction and found it by search (1 row, "1,250.50") → passed.
- evidence: test output and page snapshot before, test pass after, 2026-10-28 (src/components/kit/combobox.tsx).
- snippet:
  ```tsx
  - <CommandGroup>
  + <CommandGroup forceMount>
      <CommandItem value={`create ${query}`} forceMount onSelect={() => onCreate(query)}>
        Create “{query}”
      </CommandItem>
    </CommandGroup>
  ```

## 3.4 — react-hooks 7.1 warns incompatible-library on useReactTable even with "use no memo"; for RHF, useWatch clears it
- kind: tools
- rule: If `pnpm lint` warns react-hooks/incompatible-library on useReactTable, "use no memo" won't silence it: disable that line with a reason. For react-hook-form's watch(), switch to useWatch({ control, name }).
- applies_to: eslint-plugin-react-hooks@>=7.1 <8, eslint-config-next@>=16.4 <17, @tanstack/react-table@>=8 <9, react-hook-form@>=7 <8
- packages: eslint-plugin-react-hooks@7.1.1, eslint-config-next@16.4.3, eslint@10.13.0, @tanstack/react-table@8.21.3, react-hook-form@7.91.0
- assumed: the warning means "the React Compiler will skip this component", so marking the component with the opt-out directive "use no memo" answers it. (The compiler isn't even enabled in this project's next.config.ts.)
- happened: `pnpm lint` → `warning  Compilation Skipped: Use of incompatible library … TanStack Table's useReactTable() API returns functions that cannot be memoized safely  react-hooks/incompatible-library`, and in the kit's form `React Hook Form's useForm() API returns a watch() function which cannot be memoized safely`. With "use no memo" as the first statement of DataTable, the useReactTable warning stayed: `✖ 1 problem (0 errors, 1 warning)`.
- why: the rule reports the call site of a library on its list whatever the directive says; useWatch is a subscribing hook, so the form no longer calls the flagged API.
- fix: form → `const direction = useWatch({ control: form.control, name: "direction" })`; DataTable → keep "use no memo" (a buyer who turns the compiler on gets no stale rows — the parts that receive `table` carry it too) and `// eslint-disable-next-line react-hooks/incompatible-library` above useReactTable with the reason.
- check: `pnpm lint` → exit 0, nothing printed after `$ eslint` (before: 4 problems, then 1).
- evidence: lint output at each step, 2026-10-28.
- snippet:
  ```tsx
  export function DataTable<TData>(props: DataTableProps<TData>) {
    "use no memo" // the table instance is mutable; keep it uncompiled if the compiler is ever enabled
    // The lint warns even with the directive (react-hooks 7.1): the opt-out is deliberate.
    // eslint-disable-next-line react-hooks/incompatible-library
    const table = useReactTable({ … })
  ```

## 3.5 — shadcn's Radix Checkbox draws a full tick for "indeterminate": a partly selected table header looked fully selected
- kind: not-in-docs
- rule: If a select-all Checkbox shows a tick while only some rows are selected, shadcn's indicator always renders CheckIcon: add a MinusIcon and switch on data-[state=indeterminate].
- applies_to: shadcn@>=4.23 <5 (new-york-v4 checkbox), radix-ui@>=1.4 <2
- packages: shadcn registry new-york-v4 checkbox.tsx (fetched 2026-10-28), radix-ui@1.8.1, @tanstack/react-table@8.21.3
- assumed: Radix's Checkbox handles `checked="indeterminate"` end to end, so the shadcn wrapper shows a mixed state.
- happened: with 2 of 10 rows selected, the DataTable header checkbox (`checked={table.getIsSomePageRowsSelected() ? "indeterminate" : …}`) showed the same tick as "all selected" in qa/kit-table-bulk-dark-1440.png. The root's fill classes only target `data-[state=checked]`, and the indicator's only child is `<CheckIcon />`.
- why: Radix renders the Indicator for both checked and indeterminate; what it shows is up to the wrapper. UpFork lesson L-DVXR found the same gap in shadcn's Base UI checkbox; the Radix one has it too.
- fix: `group/checkbox` on the root, `data-[state=indeterminate]:` fill classes like the checked ones, and in the indicator `<CheckIcon className="group-data-[state=indeterminate]/checkbox:hidden" />` plus `<MinusIcon className="hidden group-data-[state=indeterminate]/checkbox:block" />`.
- check: qa/kit-table-bulk-*-1440.png re-shot after the change shows a filled box with a dash for 2 selected rows; the kit test still selects every row with the same box ("10 selected") → passed.
- evidence: screenshots before/after, 2026-10-28.
- snippet:
  ```tsx
  <CheckboxPrimitive.Indicator className="grid place-content-center text-current">
  -  <CheckIcon className="size-3.5" />
  +  <CheckIcon className="size-3.5 group-data-[state=indeterminate]/checkbox:hidden" />
  +  <MinusIcon className="hidden size-3.5 group-data-[state=indeterminate]/checkbox:block" />
  </CheckboxPrimitive.Indicator>
  ```

## 3.6 — shadcn's tailwind.css has its own `shimmer` (a text effect): my @utility shimmer merged into it and skeletons vanished
- kind: not-in-docs
- rule: If boxes using your own `shimmer` utility render invisible, shadcn/tailwind.css defines `shimmer` too (background-clip: text) and Tailwind merges both: give yours another name.
- applies_to: shadcn@>=4.22 <5 (the `shadcn/tailwind.css` import), tailwindcss@>=4 <5
- packages: shadcn@4.22.2 (devDependency providing shadcn/tailwind.css), tailwindcss@4.3.3, @tailwindcss/postcss@4.3.3, next@16.4.3
- assumed: a utility declared with `@utility shimmer { … }` in my globals.css is mine; the name was free because nothing in the project used it.
- happened: every skeleton (`class="shimmer rounded-md bg-muted …"`) was invisible in light and dark — the StatCard's loading state, the chart silhouettes, the table's skeleton rows — while the elements had their size (128 × 28 px) and computed `background-color` (muted). The built CSS held four `.shimmer{…}` rules: mine, and shadcn's `background-clip:text; -webkit-background-clip:text; -webkit-text-fill-color:var(--shimmer-text-fill,transparent); animation:tw-shimmer …`. With the background clipped to text and no text inside, nothing painted.
- why: `@import "shadcn/tailwind.css"` (which globals.css needs for shadcn's variants and keyframes) declares `@utility shimmer` — a text-shimmer effect — in node_modules/shadcn/dist/tailwind.css (line 547 in 4.22.2). Tailwind 4 doesn't warn about a second `@utility` with the same name; it emits both sets of declarations under one class.
- fix: renamed mine to `@utility skeleton-shimmer` (and its keyframes) and used that class in the Skeleton component.
- check: the rebuilt CSS's `.skeleton-shimmer{…}` rules contain no background-clip; re-shot qa/kit-kpis-light-1440.png and qa/dev-kit-dark-390.png show the loading card's two bars and the skeleton lines; the 8 re-run screenshot tests passed.
- evidence: `grep -o "\.shimmer{[^}]*}" .next/static/chunks/*.css` before (shadcn's rules listed above) and `grep -o "\.skeleton-shimmer{[^}]*}"` after, 2026-10-28.
- snippet:
  ```css
  /* globals.css — after @import "shadcn/tailwind.css"; */
  - @utility shimmer {            /* merges with shadcn's text shimmer: background-clip: text */
  + @utility skeleton-shimmer {
      background-image: linear-gradient(90deg, transparent, color-mix(in oklch, var(--card) 55%, transparent), transparent);
      background-size: 200% 100%;
      animation: skeleton-shimmer 1.2s var(--ease-in-out) infinite;
    }
  ```

## 4.1 — shadcn's SidebarInset renders a <main>: a shell that wraps each page in its own <main id="main"> has two mains
- kind: not-in-docs
- rule: If `page.locator("main")` hits 2 elements in a shadcn sidebar layout, SidebarInset is already a <main>: scope to your own id, and make one of the two a div.
- applies_to: shadcn@>=4 <5 (the new-york-v4 `sidebar` registry item), @playwright/test@>=1.40
- packages: shadcn@4.22.2 (sidebar.tsx from the new-york-v4 registry), next@16.4.3, react@19.3.1, @playwright/test@1.64.1
- assumed: `SidebarInset` was a styled wrapper, so the shell's `<main id="main">` (the skip link's target) was the page's only main landmark.
- happened: `expect(page.locator("main")).toContainText("Company-wide performance for this month.")` failed: "strict mode violation: locator('main') resolved to 2 elements: 1) <main data-slot="sidebar-inset" class="relative flex w-full flex-1 flex-col bg-background …"> 2) <main id="main" tabindex="-1" class="flex-1 px-4 py-6 …">". The phase 3 axe spec (serious and critical only) had never flagged it.
- why: the registry's `function SidebarInset({ className, ...props }: React.ComponentProps<"main">) { return (<main data-slot="sidebar-inset" …` (src/components/ui/sidebar.tsx:305–307). shadcn's Sidebar page says to use SidebarInset "to wrap your main content" without saying the wrapper is itself a <main>.
- fix: the phase 4 specs and the `pageReady` helper scope to `#main`; the nested landmark itself is left for the phase 8 accessibility pass (SidebarInset as a div, or the inner one as a div with the id).
- check: `document.querySelectorAll("main").length` is 2 on every shell route; tests/e2e/overview.spec.ts passes 16/16 with `#main` locators.
- evidence: Playwright output of tests/e2e/overview.spec.ts:53 on 2026-10-28 (the strict-mode error above); sidebar.tsx:305–307.
- snippet:
  ```tsx
  // components/ui/sidebar.tsx (shadcn registry)
  function SidebarInset(props: React.ComponentProps<"main">) {
    return <main data-slot="sidebar-inset" {...props} />   // a landmark already
  }
  // app-shell.tsx
  <SidebarInset>
    <AppHeader />
    <main id="main">{children}</main>                       // a second <main>, nested
  </SidebarInset>
  // tests: page.locator("main") → 2 elements; page.locator("#main") → the page
  ```

## 4.2 — Tailwind's sr-only is position:absolute: a scroll rail without `relative` doesn't clip its cards' hidden text
- kind: not-in-docs
- rule: If a horizontal `overflow-x-auto` rail of cards still widens the page, give the rail `relative`: the cards' `sr-only` spans are absolute and clip only inside their containing block.
- applies_to: tailwindcss@>=3 <5 (`sr-only` = position: absolute; 1px box), any CSS overflow container
- packages: tailwindcss@4.3.3, next@16.4.3, @playwright/test@1.64.1 (installed Chrome, `channel: "chrome"`)
- assumed: an element with `overflow-x: auto` clips everything inside it, so three 85%-wide insight cards on a 390px phone only scroll inside their rail.
- happened: the full-page 390px screenshot of /dashboard/finance came out 710 × 3821 px instead of 390 wide; with the shell panel opened up for the shot (`overflow: visible`, as `screenshotFullPage` does), `document.documentElement.scrollWidth` was 710. Every element past the right edge sat inside the rail; the only ones not clipped by it were the cards' `span.sr-only` (position: absolute). The live page showed no sideways scroll (the panel's own overflow hid it), so the overflow check passed.
- why: an overflow container clips an absolutely positioned descendant only when it is, or contains, that descendant's containing block. The rail had no `position`, so the spans were placed against the nearest positioned ancestor (SidebarInset, `relative`) — outside the rail.
- fix: `relative` on the rail (features/finance/finance-kpis.tsx).
- check: re-shot qa/page-finance-light-390.png and …-dark-390.png are 390 px wide (were 710); the phone test asserts the rail scrolls inside itself (`scrollWidth > clientWidth`) and the page doesn't.
- evidence: probe on 2026-10-28 — "doc 710 body 710", "span.sr-only right=393 pos=absolute" for the second card; PNG headers 710×3821 before, 390×3821 after.
- snippet:
  ```tsx
  // a phone rail of cards that each hold sr-only text (an InsightCard's "Why?" label, <Money>'s "Amount hidden")
  - <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 scrollbar-none md:grid md:grid-cols-3">
  + <div className="relative -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 scrollbar-none md:grid md:grid-cols-3">
  ```

## 5.1 — `next dev` 16.4 writes an AGENTS.md into the project root on start; a template folder picks it up untracked
- kind: newer
- rule: If `git status` shows an untracked AGENTS.md after `next dev` (log: "Generated AGENTS.md for AI agents"), set `agentRules: false` in next.config and delete the file, unless you want it shipped.
- applies_to: next@>=16.4 <17
- packages: next@16.4.3
- assumed: `next dev` only writes inside `.next/`; the project folder stays as committed.
- happened: the dev log printed "✓ Generated AGENTS.md for AI agents. Set `agentRules: false` in next.config to disable." and `git status --short meridian` showed `?? meridian/AGENTS.md` (679 bytes, a "This is NOT the Next.js you know" block between `<!-- BEGIN:nextjs-agent-rules -->` markers). The block says `next dev` re-adds it if it is removed from a diff.
- why: Next.js 16.4 generates agent rules (node_modules/next/dist/server/lib/generate-agent-files.js) on dev start; the option is `agentRules?: boolean` in NextConfig (config-schema.js accepts `agentRules: z.boolean().optional()`).
- fix: `agentRules: false` in next.config.ts (with a comment), the generated file deleted.
- check: `pnpm dev -p 6501` with the setting: the log has no "Generated AGENTS.md" line, `curl /transactions` → 200, `ls AGENTS.md` → "No such file or directory"; `pnpm typecheck` exit 0 (the key is typed); `git status --short meridian` shows no AGENTS.md.
- evidence: dev log line above; config-shared.d.ts:1753 `agentRules?: boolean;`; `git status` before/after.
- snippet:
  ```ts
  // next.config.ts
  const nextConfig: NextConfig = {
    devIndicators: false,
  + // `next dev` 16.4 otherwise writes an AGENTS.md into the project root on every start
  + agentRules: false,
  }
  ```

## 6.1 — The repo root's unanchored `build/` ignore rule swallowed a source folder: src/lib/data/build was never committed
- kind: tools
- rule: If a source folder is named build/ (dist/, out/) and the repo root ignores `build/` unanchored, run `git ls-files <folder>`: empty means never committed; un-ignore it with `!/path/build/`.
- applies_to: other: git ignore rules in a monorepo (git@>=2)
- packages: git 2.52.0.windows.1
- assumed: `git status` lists every new source file, so anything the phases built was either committed or visibly untracked.
- happened: `git check-ignore -v meridian/src/lib/data/build/investments.ts` → `.gitignore:6:build/	meridian/src/lib/data/build/investments.ts`. `git ls-files meridian/src/lib/data/build` printed nothing: the eight seeded data builders (banking, context, investments, invoicing, ledger, obligations, spending, team) written in phase 3 were on disk only. Every check passed because they ran on this working tree; a fresh clone — or a ZIP made with `git archive` — has no `@/lib/data/build/*` and doesn't build.
- why: the repo-wide .gitignore (`build/`, meant for build output in every product) has no leading slash, so it matches a directory named build at any depth; ignored folders never show in `git status`.
- fix: meridian/.gitignore gained `!/src/lib/data/build/` (a deeper .gitignore's negation wins for its subtree); the eight files are committed with phase 6.
- check: after the fix `git check-ignore -v meridian/src/lib/data/build/investments.ts` exits 1, `git status --short -uall meridian/src/lib` lists the eight files as `??`, and `find meridian/src meridian/tests meridian/scripts meridian/public -type f | git check-ignore --stdin` prints nothing.
- evidence: the check-ignore line above; `git ls-files meridian/src/lib/data/build` empty on origin/main b2f9d7f.
- snippet:
  ```gitignore
  # meridian/.gitignore
  /build
  + # The repo root ignores every folder named build/; this one is source (the seeded data builders, §13)
  + !/src/lib/data/build/
  ```

## 6.2 — shadcn's FormControl hands id and aria-* to its child via Slot: a custom input that doesn't spread them loses its label
- kind: not-in-docs
- rule: If getByLabel can't find a field inside a shadcn FormItem, make the component under <FormControl> accept the rest props and spread them on the real <input> (id, aria-describedby, aria-invalid).
- applies_to: radix-ui@>=1.4 (Slot), react-hook-form@>=7, other: shadcn/ui new-york form.tsx
- packages: radix-ui@1.8.1 (@radix-ui/react-slot@1.5.0), react-hook-form@7.91.0, @playwright/test@1.64.1
- assumed: a component inside <FormControl> is labelled by the <FormLabel> above it, like Input, MoneyInput and DatePicker are.
- happened: `locator.fill: Test timeout of 120000ms exceeded. - waiting for getByRole('dialog', { name: 'Add investment' }).getByLabel('Quantity')`. The quantity field (an <input> with a unit after it, wrapped in a div) rendered without an id; the <label for> pointed at nothing.
- why: FormControl is `<Slot.Root id={formItemId} aria-describedby=… aria-invalid=… {...props}>`: Slot merges those props into its single child element — here the QuantityInput component, whose props type didn't take them, so they never reached the <input>.
- fix: QuantityInput takes `Omit<React.ComponentProps<"input">, "value" | "onChange" | "onBlur">` plus its own props and spreads the rest on the <input>.
- check: the same spec, rebuilt: `getByLabel("Quantity").fill("10")` works and "add investment: validates, buys…" passed; the axe run over the sheet with validation shown reports no label violation.
- evidence: the timeout above, then "4 passed (38.4s)" for the tests that use the field.
- snippet:
  ```tsx
  - export function QuantityInput({ value, onChange, onBlur, invalid, decimals, unit }: { … }) {
  + export function QuantityInput({ value, onChange, onBlur, invalid, decimals, unit, className, ...props }:
  +   Omit<React.ComponentProps<"input">, "value" | "onChange" | "onBlur"> & { … }) {
      return (
        <div className={…}>
  -       <input inputMode="decimal" value={raw} … />
  +       <input {...props} inputMode="decimal" value={raw} … />
  ```

## 6.3 — react-hooks 7.1 fails lint on useCallback/useMemo whose deps it can't prove immutable (`primary?.id`, a helper's result)
- kind: newer
- rule: If lint says preserve-manual-memoization "This dependency may be modified later", derive the primitive first (`const id = obj?.id ?? ""`) or drop the manual memo: a plain function is fine.
- applies_to: eslint-plugin-react-hooks@>=7 <8
- packages: eslint-plugin-react-hooks@7.1.1, eslint-config-next@16.4.3, react@19.3.1
- assumed: a useCallback that builds form defaults, with every dependency listed, is lint-clean (exhaustive-deps was satisfied).
- happened: `pnpm lint` → 6 errors "Compilation Skipped: Existing memoization could not be preserved … This dependency may be modified later, which could cause the value to change unexpectedly" on `}, [book, funds, mode, position, preset, primary?.id])` (trade sheet) and on `[latest, primary?.id]`; after hoisting `primaryId`, two more on `const schema = React.useMemo(() => makeSchema(earliest), [earliest])` where `earliest = addDays(latest, 1)` — while phase 5's identical `useMemo(() => makeSchema(latest), [latest])` with `latest = workspaceDay(today())` passes.
- why: the React Compiler's validation (run by the lint rule even with the compiler off) only keeps a manual memo whose dependencies it can prove don't change after the memo; a property read through `?.` on an object from a query, or a value it treats as possibly mutable, fails that proof. Why `addDays` differs from `workspaceDay` here is not clear.
- fix: `const primaryId = (active.find(…) ?? active[0])?.id ?? ""`; the defaults became plain functions and the two schemas `const schema = makeSchema(earliest)` (rebuilt per render, cheap).
- check: `pnpm lint` → exit 0, 0 problems; `pnpm typecheck` exit 0; the sheets' validation tests pass.
- evidence: lint output quoted above (6 errors → 2 → 0).
- snippet:
  ```tsx
  - const primary = active.find((account) => account.primary) ?? active[0]
  - const defaults = React.useCallback((): Values => ({ …, accountId: primary?.id ?? "" }), [latest, primary?.id])
  - const schema = React.useMemo(() => makeSchema(earliest), [earliest])
  + const primaryId = (active.find((account) => account.primary) ?? active[0])?.id ?? ""
  + const defaults = (): Values => ({ …, accountId: primaryId })
  + const schema = makeSchema(earliest)
  ```

## 6.4 — Playwright's expect() costs ~3 ms a call: 160,000 checks in a loop ran a test past 5 min; one check after it: 7 s
- kind: tools
- rule: If a Playwright test checks an invariant over thousands of steps, track the worst case in the loop and call expect once after it: each expect call costs milliseconds.
- applies_to: @playwright/test@>=1.40
- packages: @playwright/test@1.64.1, node 22
- assumed: a synchronous `expect(x).toBeLessThanOrEqual(y)` costs about as much as the comparison, so 4 symbols × 20,000 ticks × 2 checks is nothing.
- happened: `pnpm test:unit` was killed by its 400 s timeout; run alone, the spec ended with "the walk is bounded … Error: worker process exited unexpectedly (code=143, signal=null)" after 4.9 min while the other 8 tests had passed.
- why: not traced into Playwright's source. Measured on its own: 20,000 `expect(Math.abs(Math.sin(i))).toBeLessThanOrEqual(1)` calls took 58,080.8 ms, the same loop without expect 9.1 ms — about 2.9 ms per call (with other specs running on the machine). The per-call bookkeeping (each expect is reported as a step) is the likely cost.
- fix: the loop keeps `widestStep` and `widestDrift` and asserts them once (plus a check that the walk uses the band).
- check: `pnpm exec playwright test --config playwright.unit.config.ts tests/unit/investments.spec.ts` → "10 passed (7.0s)"; the whole unit suite → "52 passed (14.0s)".
- evidence: 4.9 min and killed → 7.0 s for the spec; the micro-measurement above (a throwaway spec, deleted after).
- snippet:
  ```ts
  - for (let tick = 1; tick <= 20_000; tick++) {
  -   const next = nextPrice(anchor, price, walkStep(symbol, tick))
  -   expect(Math.abs(next / price - 1)).toBeLessThanOrEqual(MAX_STEP + 1e-12)
  -   price = next
  -   expect(Math.abs(price / anchor - 1)).toBeLessThanOrEqual(BAND + 1e-12)
  - }
  + let widestStep = 0, widestDrift = 0
  + for (let tick = 1; tick <= 20_000; tick++) { /* …track the maxima… */ }
  + expect(widestStep).toBeLessThanOrEqual(MAX_STEP + 1e-12)
  + expect(widestDrift).toBeLessThanOrEqual(BAND + 1e-12)
  ```

## 7.1 — Adding loading.tsx to a route turned its notFound() into a 200: the page now calls it after the stream has started
- kind: not-in-docs
- rule: If a route with a loading.tsx answers 200 for a bad param, call notFound() in that segment's layout.tsx (outside the loading Suspense boundary), not in page.tsx.
- applies_to: next@>=15 <17 (App Router, loading.js streaming)
- packages: next@16.4.3, react@19.3.1, @playwright/test@1.64.1
- assumed: notFound() in a server page.tsx always gives the 404 status, as it did before the route had a loading.tsx; only the HTML would differ.
- happened: after every (app) route got a loading.tsx (route-level skeletons, §12.23), `page.goto("/settings/nope")` returned `Expected: 404 Received: 200` — the designed 404 rendered, but with status 200. An unmatched URL (`/no-such-page`) still returned 404.
- why: loading.tsx wraps page.tsx in a Suspense boundary; Next flushes the shell (layouts + the loading fallback) with a 200 before the page renders, so a notFound() thrown inside the page can only swap the HTML (Next adds a robots noindex meta), not the status already sent. The docs describe this for streaming in general; nothing on loading.js warns that it moves a page's notFound() behind the flush.
- fix: the tab check moved to `settings/[[...tab]]/layout.tsx` (and the invoice id check to `invoices/view/[id]/layout.tsx`); a layout renders before the loading boundary, so its notFound() lands before the first byte.
- check: `pnpm build`, then tests/e2e/phase7.spec.ts "system pages…": `/settings/nope` and `/invoices/view/abc` → `response.status()` 404 and the 404 page's h1; `/no-such-page` → 404.
- evidence: phase7.spec run 1: "Expected: 404 Received: 200" at `expect(unknownTab?.status()).toBe(404)`; after the layout check, rebuilt: "2 passed (14.7s)" with both statuses 404.
- snippet:
  ```tsx
  // src/app/(app)/settings/[[...tab]]/layout.tsx — outside the route's loading.tsx boundary
  export default async function SettingsLayout({ children, params }: { children: React.ReactNode; params: Promise<{ tab?: string[] }> }) {
    const { tab } = await params
    if ((tab && tab.length > 1) || !settingsTabs.some((t) => t.slug === (tab?.[0] ?? "general"))) notFound()
    return children
  }
  // page.tsx: the same check there came after the 200 (loading.tsx streams first)
  ```

## 8.1 — Every visible Link prefetched its dynamic route: 27 RSC requests per page view, and prefetch={false} also kills hover
- kind: newer
- rule: If each page view fires ~20+ `_rsc` requests for visible links on dynamic routes, prefetch on intent: prefetch={false} until mouseenter/focus/touchstart, then null.
- applies_to: next@>=15 <17 (App Router)
- packages: next@16.4.3, react@19.3.1, @playwright/test@1.64.1
- assumed: the default Link costs little (a dashboard's routes are cheap to prefetch), and `prefetch={false}` keeps the hover prefetch, as in the Pages Router.
- happened: every route is dynamic (the root layout reads the appearance cookie) and has a loading.tsx, so each Link in the viewport prefetched its route up to that boundary: 27 RSC requests on loading /dashboard/finance, 26 on /investments/equities — the sidebar's ~20 links plus card and row links. next/link's typings: "`false`: Disable prefetching on both viewport and hover."
- why: in the App Router, a dynamic route is partially prefetched (to the nearest loading.js) for every visible Link; since Next 15 `false` turns the hover prefetch off too, so turning off viewport prefetch alone needs the prop to change on intent.
- fix: components/kit/intent-link.tsx, a drop-in for next/link used everywhere: `prefetch={false}` until hover, keyboard focus or touch, then the default (`null`).
- check: tests/e2e/phase8.spec.ts "links prefetch on intent": ≤ 2 RSC requests after loading Finance; more than before after hovering a sidebar link; the click lands on Cash flow.
- evidence: qa script (production build, 1440): RSC requests on load 27 / 26 → 0 / 0 (Finance / Equities); sidebar click → next page's h1 475 / 438 ms → 304 / 265 ms (hover-prefetched). 2026-10-30.
- snippet:
  ```tsx
  // before: import Link from "next/link" — every link in view prefetches its (dynamic) route
  export default function IntentLink({ prefetch, onMouseEnter, onFocus, onTouchStart, ...props }: React.ComponentProps<typeof NextLink>) {
    const [intent, setIntent] = React.useState(false)
    return (
      <NextLink
        {...props}
        prefetch={prefetch === false ? false : intent ? (prefetch ?? null) : false}
        onMouseEnter={(event) => { setIntent(true); onMouseEnter?.(event) }}
        onFocus={(event) => { setIntent(true); onFocus?.(event) }}
        onTouchStart={(event) => { setIntent(true); onTouchStart?.(event) }}
      />
    )
  }
  ```

## 8.2 — Recharts clipped the last X label ("Oct 2043") with explicit ticks and interval={0}; only preserve* fits edge labels
- kind: not-in-docs
- rule: If a Recharts XAxis with an explicit `ticks` list cuts its last label at the plot's edge, set interval="preserveStartEnd" instead of 0: only the preserve* intervals move edge labels inside.
- applies_to: recharts@>=2 <4
- packages: recharts@3.10.1
- assumed: with explicit ticks, interval={0} simply shows all of them, and Recharts keeps tick labels inside the chart as it does by default.
- happened: the prepayment simulator's balance chart (MultiLine, 5 even ticks, right margin 12px) drew "Oct 2043" centred on the last point, half past the plot's right edge, where the sheet clipped it (orchestrator's review, light 1440).
- why: recharts/lib/cartesian/getTicks.js returns `getNumberIntervalTicks(ticks, interval)` for a numeric interval (each label centred on its coordinate, no fitting); for "preserveStart" / "preserveStartEnd" it measures each label and sets `tickCoord = coordinate - gap` when it would overflow the view box.
- fix: the chart kit's XAxis uses `interval="preserveStartEnd"` together with its even `ticks` (MultiLine and TimeSeriesArea).
- check: the simulator sheet at 1440 (qa/p8/c-emis_sheet_simulator-light-1440x1400-part.png): "Oct 2043" ends at the plot's right edge, fully drawn.
- evidence: before — the orchestrator's screenshot with "Oct 2043" touching / clipped; after — the shot above; getTicks.js lines 138–141 (numeric interval) and 172–173 (preserve*).
- snippet:
  ```tsx
  // before: every even tick drawn centred on its point; the last label hangs past the plot
  <XAxis dataKey="label" ticks={evenTicks(data, maxXTicks)} interval={maxXTicks ? 0 : "preserveStartEnd"} />
  // after: the same ticks, and Recharts slides the edge labels inside
  <XAxis dataKey="label" ticks={evenTicks(data, maxXTicks)} interval="preserveStartEnd" />
  ```

## 8.3 — shadcn's Drawer header stayed centred though FormSheet passed text-left: the centring is a group-data variant
- kind: not-in-docs
- rule: If a shadcn bottom Drawer's header stays centred despite className="text-left", it centres with group-data-[vaul-drawer-direction=bottom]/drawer-content:text-center: override that same variant.
- applies_to: shadcn@>=3 (new-york drawer.tsx), vaul@1
- packages: shadcn@4.22.2, vaul@1.1.2, cn@0.5.0, tailwindcss@4.3.3
- assumed: `cn("… group-data-[…]:text-center …", "text-left")` lets the later text-left win, like any other conflicting utility.
- happened: on phones FormSheet (the create / edit sheets as a full-height drawer) showed its title and description centred while the desktop sheet had them left-aligned (phase 5 gap, the orchestrator's review).
- why: cn (tailwind-merge rules) only treats classes as conflicting when their variants match; `text-left` and `group-data-[vaul-drawer-direction=bottom]/drawer-content:text-center` both stay, and the variant's selector (an ancestor attribute plus the class) out-ranks the plain class.
- fix: FormSheet's DrawerHeader adds `group-data-[vaul-drawer-direction=bottom]/drawer-content:text-left` (and the sheet's 20px padding).
- check: /transactions?sheet=new at 390 px: the "Add transaction" title and its description start at the drawer's left padding (qa/p8/c-transactions_sheet_new-light-390-part.png).
- evidence: drawer.tsx line 79's class list; the 390 px shot after the fix, 2026-10-30.
- snippet:
  ```tsx
  // before — still centred on a bottom drawer
  <DrawerHeader className="border-b text-left">
  // after
  <DrawerHeader className="border-b px-5 text-left group-data-[vaul-drawer-direction=bottom]/drawer-content:text-left">
  ```

## 8.4 — git archive of a subfolder kept an empty docs/ and the tracked qa/README.md: export-ignore the folders themselves
- kind: not-in-docs
- rule: If `git archive HEAD:<dir>` still lists an empty `docs/` after its files got export-ignore (or a tracked qa/README.md), put `export-ignore` on the folder: `docs export-ignore`.
- applies_to: other: git archive with .gitattributes (git@>=2)
- packages: git 2.52.0.windows.1
- assumed: marking BRIEF.md, PROGRESS.md, LESSONS.md and palette-preview.png export-ignore (phase 6) kept docs/ out of the buyer's ZIP, and qa/ (gitignored but for its README) wasn't in it.
- happened: `git archive HEAD:meridian | tar -t` listed `docs/` (an empty folder entry), `qa/` and `qa/README.md`. Testing a fix with `git archive --worktree-attributes HEAD:meridian` changed nothing at all: even docs/BRIEF.md came back.
- why: export-ignore on files drops the files but not the tree entry of their folder; a folder is skipped whole only when the folder itself has the attribute. `--worktree-attributes` reads the working tree's .gitattributes against the archive's paths, which for a `HEAD:meridian` archive lack the `meridian/` prefix, so meridian/.gitattributes never matched; test with `git archive --worktree-attributes HEAD meridian` instead.
- fix: meridian/.gitattributes adds `docs export-ignore` and `qa export-ignore` (the file lines stay).
- check: `git archive --worktree-attributes HEAD meridian | tar -t | grep -E "^meridian/(qa|docs)"` prints nothing before the commit; after it, `git archive HEAD:meridian | tar -t` lists no docs/ or qa/ (PROGRESS, "Clean-copy build").
- evidence: before — `git archive HEAD:meridian` gave 411 entries including `docs/`, `qa/` and `qa/README.md`; the worktree test of the fix gave 408, none of them, 2026-10-30.
- snippet:
  ```gitattributes
  # before: the files go, an empty docs/ stays; qa/README.md ships
  docs/BRIEF.md export-ignore
  docs/PROGRESS.md export-ignore
  # after: the folders are skipped whole
  docs export-ignore
  qa export-ignore
  ```

## 9.1 — A 1440×900 listing shot sliced the next row's text on 11 of 21 routes; scroll to where no edge cuts a line box
- kind: tools
- rule: If a listing screenshot's fold or sticky header runs through a line of text, scroll the panel to the nearest offset where no text line box or control crosses either edge (±4 px), not to a guessed one.
- applies_to: other: viewport screenshots of a dashboard whose panel scrolls under a sticky header (Playwright page.screenshot)
- packages: @playwright/test@1.64.1, next@16.4.3, Google Chrome stable
- assumed: like Wayline's, each picture could be the page's first screen as it loads; a card running past the fold reads as "more below".
- happened: Cash flow's first screen cut "$6,800 of $10,000" and the "Pay" button in half; Equities cut the "Geographical distribution" and "Dividends" titles. A scan of every route's first screen found the fold inside text on 11 of 21 (Cash flow, Net worth, Transactions, Monthly analytics, Budget, Equities, F&O, Bonds, Insurance, Invoices, #5099).
- why: three rows of cards fill 900 px on only some pages; where a third row starts at ~750 px its title and first figures sit right on the fold. With a ±3 px margin #5099 failed on a line box that only grazed the fold, and the fit scrolled its title away.
- fix: scripts/listing-shots.mjs `fit()`: collects Range.getClientRects() of every text node plus buttons, links, inputs, sliders and small SVGs in the shell's scroller, then tries offsets from 0 (or from a named card just under the header) until neither the fold nor the header's lower edge is more than 4 px inside any box. Sheets use their own scrolling body. Cash flow is framed from its chart card down.
- check: the seven desktop pictures at full size: no text line or control cut at either edge; #5099 back at offset 0 with its title.
- evidence: fold scan of 21 routes at 1440×900 (scratch script), 2026-10-30; the before/after Cash flow and Equities shots.
- snippet:
  ```js
  // a line box is cut only when the edge runs well inside it (glyphs sit inside the box)
  const cuts = (edge) => bands.some(([a, b]) => a < edge - 4 && b > edge + 4)
  const clean = (at) => !cuts(at + scroller.clientHeight) && (at === 0 || !cuts(at + header))
  ```

## 9.2 — UpFork's built-in tag `finance` (Mobile → Finance & Payments) can't be a new Templates category's tag
- kind: not-in-docs
- rule: If you propose a new category in Admin → Categories, check its tag against BUILT_IN_TAGS in irinlayer's frontend/src/lib/categories.ts first; a taken tag is dropped from the menu without an error.
- applies_to: other: UpFork Admin → Categories (custom categories, 2026-10)
- packages: upfork.dev as served on 2026-10-30
- assumed: a "Finance" category under Templates → By industry would take the tag `finance`, as Logistics took `logistics`.
- happened: the live /landing-pages menu shows Real estate, Restaurants and Logistics under By industry, and Mobile → Screens by app type → Finance & Payments links to /mobile/finance.
- why: `withCustomCategories()` leaves out a custom category whose tag is in BUILT_IN_TAGS ("should the site have taken it since") or already used by another.
- fix: LISTING.md proposes label `Finance`, tag `fintech`, group `By industry`.
- check: `grep -n '"finance"' frontend/src/lib/categories.ts` → line 204, `mobile("Finance & Payments", "finance")`; `fintech` appears nowhere in the file.
- evidence: categories.ts lines 406 and 419–424; the live menu fetched 2026-10-30. GET /api/v1/site/categories isn't public (404 on upfork.dev; the frontend reads it on 127.0.0.1:5090).

## 9.3 — Git Bash turned a node script's "/investments/equities" argument into "C:/Program Files/Git/investments/equities"
- kind: tools
- rule: If a script run from Git Bash gets a path argument starting with "/" prefixed by "C:/Program Files/Git", run it with MSYS_NO_PATHCONV=1 (or pass the path without its leading slash).
- applies_to: other: Git for Windows bash (MSYS2 path conversion) passing arguments to native programs
- packages: git 2.52.0.windows.1, node v22.23.1
- assumed: arguments reach node as typed.
- happened: page.goto failed with "Cannot navigate to invalid URL" for "http://localhost:6500C:/Program Files/Git/investments/equities".
- why: MSYS converts arguments that look like POSIX absolute paths into Windows paths for non-MSYS programs.
- fix: `MSYS_NO_PATHCONV=1 node scripts/… /investments/equities`; the listing scripts themselves take no route arguments.
- check: the same command with MSYS_NO_PATHCONV=1 shot all four pages.
- evidence: the error above and the rerun, 2026-10-30.

## 9.4 — The tour showed "Refreshing…" and grey chart placeholders: the ready check passed on the old page before the route changed
- kind: my-mistake
- rule: If a recorded click or Enter navigates, do it under the cover and wait for the new pathname before checking for skeletons; click a page's toggles once off the record (staleTime Infinity keeps them).
- applies_to: other: recording a Next.js app with TanStack Query (placeholderData, staleTime Infinity) via Playwright
- packages: @playwright/test@1.64.1, @tanstack/react-query@5.105.0, next@16.4.3
- assumed: `settle()` (shell ready, no `[aria-busy]` or `[data-slot=skeleton]` in main) after pressing Enter in the palette meant the Budget page had loaded.
- happened: the first cut (91.8 s) showed, at 57 s, Budget with its "Budgeted vs actual" chart as grey placeholder bars and "Refreshing…" in the header line; Cash flow's Weekly switch and Net worth's 1Y switch each showed "Refreshing…" for about a second.
- why: right after Enter the frame still held the Loans page, which was ready, so the check returned before the client navigation began. The toggles change a query key; placeholderData keeps the old figures on screen while the new key fetches (250–600 ms of simulated latency), and UpdatedMeta says "Refreshing…" meanwhile.
- fix: scripts/listing-video.mjs: `settle(f, ms, "/money-management/budget")` waits for `f.waitForURL(...)` first and also for no "Refreshing…" in main; `warm(f, names)` clicks each toggle behind the cover before the scene, then the default again. The second cut still showed #5099's "Loading the invoice…" skeleton for about half a second: the click had started the route before the cover faded in. Now the tap's ripple plays on the link and the click itself happens inside `cut()` (cover on, recording paused).
- check: the third cut (92.1 s) every 2 s throughout and at 5 fps around both navigations: no skeleton, no placeholder bars and no "Refreshing…".
- evidence: contact sheets of all three cuts (scratch), 2026-10-30.
- snippet:
  ```js
  // before: returns at once — the old page is still "ready"
  await page.keyboard.press("Enter")
  await settle(desk, 600)
  // after: the navigation happens under the cover
  await cut(async () => {
    await page.keyboard.press("Enter")
    await settle(desk, 600, "/money-management/budget")
  })
  ```

## 9.5 — Two raw NUL characters made git store chart-utils.ts as binary, so its CRLFs shipped in the ZIP whatever core.eol said
- kind: not-in-docs
- rule: If a release ZIP still holds CRs after `git -c core.eol=lf archive`, run `git ls-files --eol`: an `i/-text` source file is stored byte for byte; remove its NULs and commit it as LF.
- applies_to: other: Git for Windows (git archive, ls-files --eol), TypeScript sources
- packages: git 2.52.0.windows.1
- assumed: per UpFork lesson L-83P9, archiving with `-c core.eol=lf` would bring the CR count of the unzipped ZIP to 0.
- happened: the 1.0.0 ZIP made with `-c core.autocrlf=false` held 103 CRs, all in src/components/charts/chart-utils.ts. Archives made with core.eol=lf, crlf or unset were byte-identical; the other 334 text files were LF in every one. `git ls-files --eol` showed `i/-text w/-text` for that one file. In Git Bash, `cat -A` printed its lines without `^M` and `grep -l $'\r'` matched 327 files; only `tr -cd '\r' | wc -c` and Python counted right.
- why: `keys.join("␀")` and `signature.split("␀")` were typed with a literal NUL character (phase 6). A NUL makes git treat the file as binary, so it is never converted on add or archive and its CRLF went in as committed. L-83P9 holds where files are text (Sponsor Bot has `* text=auto`); Meridian has no text attribute, so core.eol never applies to it.
- fix: the two NULs became `"\u0000"` escapes (the same string at runtime) and the file was committed as LF (d85598e); `git ls-files --eol` → `i/lf w/lf`.
- check: the ZIP remade with `git -c core.autocrlf=false -c core.eol=lf archive …`: `find … | xargs -0 cat | tr -cd '\r' | wc -c` → 0, and 0 NULs; typecheck, lint 0 problems, unit 63 passed, frozen install + build from the unzipped copy exit 0.
- evidence: four archives (eol unset / lf / crlf / no -c) compared, 2026-10-30; commit d85598e.
- snippet:
  ```ts
  // before: a literal U+0000 between the quotes, invisible in most editors
  const signature = keys.join("␀")
  // after
  const signature = keys.join("\u0000")
  ```

## 9.6 — `min-w-0` on a KPI tile's text column let "this month" run under the sparkline: it removed the column's floor
- kind: my-mistake
- rule: If nowrap text in a flex row runs under a fixed-width sibling (a chart), drop `min-w-0` from the text column and give the sibling `min-w-0` instead, so the graphic shortens, never the words.
- applies_to: other: CSS flexbox (min-width: auto of flex items), tailwindcss@4
- packages: tailwindcss@4.3.3, Google Chrome stable
- assumed: `min-w-0` on the delta column was the usual guard for truncation inside a flex row, and the `shrink-0` sparkline (w-40 in the hero) always had room.
- happened: four KPIs across at 1280–1440 px left the hero's column 5–45 px wide; its "this month" (whitespace-nowrap) spilled 40–55 px into the sparkline on Equities, Crypto and Mutual funds. On Finance at 1280 px, "vs September" ended against Payment volume's chart (column 69 px for 80 px of words, the 12 px gap absorbed it).
- why: a flex item's automatic minimum width is its min-content width; `min-w-0` replaces it with 0, so the column shrank below its words while the `shrink-0` chart kept all of its 160 px.
- fix: stat-card.tsx (398da7e): the column has no `min-w-0` and `shrink-100` (it gives way first: the comparison wraps under the pill), the chart `min-w-0` (it shortens after). Where everything fits (1920, tablets) nothing moves.
- check: a probe of every tile with a chart on 19 routes at 1280/1440/1920 (1× and 2×), 1024, 768 and 390 (the five KPI pages also in dark): the column's text rects never meet the chart (the old build overlapped in every 1280/1440 capture of Equities, Crypto and Mutual funds). Hero sparkline 100 px at 1280, 140 at 1440, 160 at ≥1920.
- evidence: before/after crops of the Equities and Crypto tiles in light and dark at 1440 @2×; investments.spec "four KPIs across at 1280 and 1440px" fails on the old build ("text ends 55px into the sparkline").
- snippet:
  ```tsx
  // before
  <div className="flex min-w-0 flex-col gap-1.5">{delta}</div>
  <div className="shrink-0 h-12 w-40">{chart}</div>
  // after
  <div className="flex shrink-100 flex-col gap-1.5">{delta}</div>
  <div className="min-w-0 h-12 w-40">{chart}</div>
  ```

## 9.7 — A chart card's "…" menu wrapped alone under its description: the last item of a flex-wrap row breaks first
- kind: my-mistake
- rule: If a header's trailing control must stay on the title's row, don't make it a sibling in the same flex-wrap row; wrap the title and actions in a column of their own that wraps, and keep the control outside it.
- applies_to: other: CSS flexbox (flex-wrap line breaking), tailwindcss@4
- packages: tailwindcss@4.3.3, Google Chrome stable
- assumed: the listing shoot reported the wrap only "in a 2× capture", so device pixel ratio looked like the cause.
- happened: Equities' "Sectorial distribution" put its "…" 48 px (1280) and 66 px (1440) under the title at 1× and 2× alike; at 1920 it fit. The 1× capture that looked fine was at another width.
- why: the header was one `flex-wrap` row: title (`basis-40`), Bars/Donut, menu. Lines break before the first item that doesn't fit, and with title + actions just fitting, that was the menu.
- fix: chart-card.tsx (398da7e): from 640 px the title and actions sit in their own `flex-1 flex-wrap` column, the menu outside it with the row `sm:flex-nowrap`; on phones that column is `display: contents`, so the old `order` trick still puts the actions on a row of their own.
- check: every chart card on 19 routes at 9 widths: menu top above the title's bottom on all; 203 of 207 headers measured identical to the old build; the 4 that moved are Sectorial distribution at 1280/1440 (actions under the description, menu on the title row).
- evidence: probe reports before/after (scratch), 2026-10-30; the investments.spec test above also checks every chart card's menu.

## 9.8 — The floating scroll-to-top button sat on the footer's "Support" link at the end of every page from 768 to ~1600 px
- kind: my-mistake
- rule: If a floating corner button covers a footer link at a page's end, reserve its footprint in the footer row only where the centred row reaches the panel edge: `margin-right: max(0px, calc(<footprint> - (100cqw - 100%) / 2))`.
- applies_to: other: CSS container query units (cqw) with percentage margins, tailwindcss@4
- packages: tailwindcss@4.3.3, Google Chrome stable
- assumed: the button, 20 px above the panel's bottom and 32 px in from its edge, cleared the one-line footer.
- happened: at a page's end it covered "Support" (37 px into the footer band) at 768, 1024, 1280 and 1440 px in the Compact layout and at every width in Full; at 1920 Compact the centred 1440 px row ended 80 px from the edge, so nothing touched.
- why: the footer row is `max-w-content mx-auto`; it reaches the edge whenever the panel is narrower than 1440 px plus its padding, or the layout is Full.
- fix: app-footer.tsx (398da7e): the footer is `@container`; the links' nav has `mr-[max(0px,calc(3.75rem-(100cqw-100%)/2))]`: the button's 2.25rem + its 2rem inset + a 1rem gap − the footer's 1.5rem padding, less the centring margin (100cqw = the footer's width, 100% = the row's).
- check: at the page's end: no footer link under the button at 1440/1024/768 in Compact and Full and at the XL scale; "Support" → button 31 px (16 + the 15 px scrollbar gutter); at 1920 Compact and on phones the crops are byte-identical to the old build. shell.spec "at a page's end scroll-to-top sits clear" fails on the old build.
- evidence: before/after crops at 1440 @2× light and dark; a Full-layout probe (old: −29 px, new: +31 px).

## 9.9 — Stopping a background `pnpm exec next start` left node serving the old build on Windows
- kind: tools
- rule: If you stop a background `pnpm exec next start` from Git Bash on Windows, check the port answers nothing before rebuilding; kill the node child by its command line if it still does.
- applies_to: other: Git for Windows bash → pnpm.exe → cmd.exe → node process tree
- packages: pnpm@12.8.1, next@16.4.3, git 2.52.0.windows.1
- assumed: stopping the background shell task ended the server it had started on :6502.
- happened: after the stop, :6502 still answered 307 and `next build` ran under it. Get-CimInstance Win32_Process showed sh.exe → pnpm.exe → cmd.exe → node "…\next\dist\bin\next" start -p 6502 still alive.
- why: on Windows the shell's termination doesn't reach the grandchild node process.
- fix: `Stop-Process` on the four PIDs found by `CommandLine -match '6502'`, then rebuilt and restarted.
- check: the process query returned 0 matches; the fresh server served the new build (probe 0 faults).
- evidence: the 307 and the process list, 2026-10-30.

## 9.10 — `git archive … HEAD:meridian` run inside meridian/ made a 134-byte ZIP with no files
- kind: tools
- rule: If `git archive <rev>:<folder>` gives an empty or tiny archive, run it from the repository root: from a subdirectory git also filters by that subdirectory's path inside the tree you named.
- applies_to: other: git archive with a `rev:path` tree-ish, run from a subdirectory
- packages: git 2.52.0.windows.1
- assumed: the recorded command, whose `-o ../dist/…` reads as if run from meridian/, works from there.
- happened: from upfork-products/meridian it exited 0 and wrote dist/meridian-1.0.0.zip at 134 bytes; `unzip -l` → "0  1 file". From upfork-products with `-o dist/meridian-1.0.0.zip`: 828,529 bytes, 337 files.
- why: git archive limits itself to the current directory's path; inside the tree `HEAD:meridian` there is no meridian/ folder, so nothing matched.
- fix: run from the repo root, `-o dist/meridian-1.0.0.zip`; LISTING.md's "The ZIP" now says so.
- check: `unzip -Z1 dist/meridian-1.0.0.zip | grep -v '/$' | wc -l` → 337; clean copy: CR 0, NUL 0, frozen install and build exit 0.
- evidence: the two archives, 2026-10-30.
