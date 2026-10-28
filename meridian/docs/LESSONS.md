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
