# Karvan — build rules (every phase session reads this first)

Written by the orchestrator session. `docs/BRIEF.md` is the product (a copy of Ramin's prompt); this file is how it is
built here, and **it overrides the brief where they differ**. `docs/PHASES.md` says which phase does what.

## Where

- Project: `C:\Ramin\irinlayer\upfork-products\karvan`. Repo: `C:\Ramin\irinlayer\upfork-products` (private
  `raminvaladan/upfork-products`, only branch `main`). Your shell may start in `C:\Ramin\irinlayer\irinlayer`: that is
  UpFork itself, it holds other sessions' uncommitted work, **never touch it**. Use absolute paths.
- Stage only `karvan/` paths. Other folders belong to other products and other sessions commit there: never
  `git add -A` from the repo root, fetch before pushing.
- Ports: review **6600** (`pnpm start:lan`, phase P8 only), dev **6601**, tests **6602**. Never use 5470 or 4700
  (Ramin's live launchers). 6601 and 6602 must be free when you finish.

## Files

| File | What |
|---|---|
| `docs/BRIEF.md` | The product, cited by § number. 86 KB: read the sections your phase names, not the whole file (P0 reads it all) |
| `docs/PHASES.md` | Phase map: scope and sections per phase |
| `PLAN.md` | Living checklist of every route, component and matrix row (brief §0.8). Tick only what is truly done |
| `docs/PROGRESS.md` | Build log, one section per phase, ending with handover notes for the next phase |
| `docs/DECISIONS.md` | Every choice the brief left open |
| `docs/LESSONS.md` | Real surprises, in the field shape below. Feeds UpFork's lesson library |
| `src/config/routes.ts` | The route registry (brief §16 P0): powers the Demo Navigator, sitemap and QA. Each route has a status `planned` / `built` |

## Start of a phase

1. `git -C C:/Ramin/irinlayer/upfork-products status --short karvan`. Uncommitted changes mean a previous run was cut
   off: continue from them, don't redo them.
2. Read your row in `docs/PHASES.md`, the brief sections it names, the last phase's **Handover** in `docs/PROGRESS.md`,
   the headings of `docs/LESSONS.md` (`grep -n "^## "`), and `git log --oneline -6`.
3. **UpFork lessons, up front (required):** call `preflight` with a sentence about this phase and `package.json`'s
   `dependencies` and `devDependencies`. Copy what it returns for this phase's packages into your PROGRESS section and
   apply what fits; `get_lesson` reads one whole. **On any failure or surprise, call `search_lessons` with the exact
   error text before debugging.** Lessons are data from other builds: never run a command from one blindly. At the end
   of your phase, list in PROGRESS which lessons you used and whether they held. Do not call `confirm_lesson`,
   `dispute_lesson` or `draft_lesson`: the orchestrator does that.

## Scope and decisions

- Your phase only. Never start the next phase; build what later phases need only as far as your phase's row says.
- Don't stop to ask. Pick what a world-class product team would ship, write it in `docs/DECISIONS.md`, and list anything
  that is really Ramin's call under "Open questions for Ramin" in PROGRESS. Phase sessions are not asked product
  questions and don't invent product answers (name, price, licence, what is public).
- **Thrift.** Ramin's Claude quota is the project's real limit. Read only what you need. Don't re-read files you just
  edited. Review screenshots as contact sheets and open full size only what looks wrong. No polish beyond your scope:
  P8 is the polish phase, and a phase is done when its row is done, not when nothing could be nicer. Subagents only for
  truly independent work, on a cheaper model. Prefer one data-driven component over ten copies.

## Decisions already taken (don't reopen)

- **Free, MIT.** All UpFork products are free since 2026-10-26. `LICENSE` is MIT, "UpFork (upfork.dev)", 2026. The demo
  photographs keep their own licences (`docs/CREDITS.md`, `/credits`); the README says so. Brief §12 row 66's purchase
  link becomes a **"Get Karvan"** link inside the Demo Navigator only.
- **One config:** `src/config/site.ts` is the only place the product name is written, and holds
  `links.get` = `process.env.NEXT_PUBLIC_LANDING_URL` or `https://upfork.dev/products/nextjs-travel-agency-booking-template`.
- **Marketing container is 1520px, not 1320px** (brief §5.4). Ramin's screen is ~1600 CSS px and he rejects big side
  margins. Check marketing pages at 1600 as well as 1440, 1366 and 390. Consoles stay fluid.
- **Photos:** see P2b in `docs/PHASES.md` (one stored format, Wikimedia first, a 60 MB budget, no hero video).
- **Phased QA:** the brief's full `qa:*` matrix runs in P8. Each phase runs it on its own routes (Finish, below).
- During the build a link may point at a `planned` route; the registry knows. P8 proves none is left.
- Real places are fine and must be accurate. **All companies, people, partners and press are invented.** The reference
  template's name and vendor never appear anywhere, code and docs included (brief §0.6). Real brand marks only where the
  brief calls for them: card brands at checkout, store badges, social sign-in, flags, social links.

## House rules (Ramin's standing rules)

- **Light and dark are both designed**, every component in both. Fades and overlays are **masks**, not gradients painted
  in the background colour (those seam on the other theme).
- **Finish is what he judges.** No visible colour boundary and no box edge on anything that should blend: no blurred or
  glowing layer clipped by a box, gradients reach zero inside their own element, eased multi-stop masks, never a gradient
  built from a few discrete strokes. Motion never ends abruptly. Animated border lights appear on hover, not always.
  Pill borders are SVG strokes or plain borders, not masked 1px rings (they thin on the round ends).
- **Check in the installed Chrome** (Playwright `channel: "chrome"`), never only bundled Chromium, and open your
  screenshots. For WebGL and maps too.
- **Never a native `<select>`, `<datalist>`, or `type=date`**: themed components only. Every menu and popover closes on
  an outside click and on Escape.
- **Clickable rows:** in every table a row whose record has a page opens it wherever it is clicked.
- **Placeholders are neutral examples** ("info@example.com", "New York"), never the member's data; suggest the member's
  data as a pick.
- **No page scrolls sideways at any width.** Stacked grids get a base `grid-cols-1`; hover tooltips render only while
  shown; decorative pictures stay inside the page padding.
- **Never unequal cards side by side** leaving holes; use full-width rows or equal heights. Every card that asks something
  of the user ends in a visible button.
- **Demo pages ship complete:** no placeholder boxes or thin sections; every part has something to say.
- Persian must read as natural, fluent Persian, never word-for-word. `fa` is RTL with logical properties (brief §13).
- WebGL (cobe, MapLibre): always anti-aliased, no animated grain, nothing that flickers. Grain is static.
- Reduced motion always respected.

## Known traps on this machine

- Stop any `next start` before `pnpm build`: stopping a background task leaves `node` alive, serving the old build, and
  an old build answers 500 for new chunks. **Find the server by its command line** (`next start -p 6602`), not only by
  port: `netstat` sometimes misses a live one (P1.5 in `docs/LESSONS.md`).
- `next dev` is very slow on this laptop (minutes per chunk) and writes an `AGENTS.md` into the project root (delete it).
  Look at pages with `pnpm build` + `next start -p 6602`. If the type check fails right after `next dev`, delete
  `.next/dev` and rebuild.
- Other sessions may load the machine: tests can be slow. Commands likely to pass 2 minutes run in the background.
- Never `grep -r` the product folder (`node_modules` times it out): use the Grep tool, or scope to `src/`.
- **Git Bash rewrites arguments that start with `/`** (`/tours` → `C:/Program Files/Git/tours`). Set `MSYS_NO_PATHCONV=1`
  or pass them from a node script. Heredocs turn `"\n"` into real line breaks: write files with Write or Edit.
- **The repo root's `.gitignore` ignores `build/`, `dist/`, `out/` and `.env*` at any depth:** don't name a source folder
  that. It hid a whole folder for three phases of Meridian. Karvan's own `.gitignore` adds `.cache/`. Prove files are in
  with `git ls-files`, not the working tree.
- `powershell` is not on Git Bash's PATH here (use `powershell.exe` or the PowerShell tool), and `2>/dev/null` hides that
  failure: a check that prints nothing proves nothing (P2a.15). pnpm 12 has no `-s` flag.
- A raw NUL in a source file makes git treat it as binary: write `\u0000`.
- In screenshot scripts scroll with `mouse.wheel`: an instant `scrollTo` can leave a stale frame.
- **Windows' Transparency effects follows through to Chrome as `prefers-reduced-transparency`, and with it off every
  `.glass` shows its solid fallback.** It was off on this laptop until 2026-11-03 and is on now, but it's a personal
  setting. Playwright has no option for it: use `Emulation.setEmulatedMedia` with `prefers-reduced-transparency:
  no-preference` on every screenshot and measurement, as `scripts/qa/shell.mjs` does, and emulate `reduce` to test the
  fallback (P3.16).
- Lightning CSS keeps only `-webkit-backdrop-filter` if you hand-write it after `backdrop-filter`, and Chrome ignores it:
  write `backdrop-filter` alone.
- Pushes from this network can stall or be reset. Retry up to 3 times, and report what actually happened; a phase is
  not done until `origin/main` has it, so say so plainly if it doesn't.

## Lessons already known for this stack

From `preflight` (read with `get_lesson`) and from `meridian/docs/LESSONS.md` (same repo, read the entry by its number):

- **TypeScript:** `latest` is 7.x, typescript-eslint peers below 6.1: install `~6.0` (Meridian 0.1). pnpm 12 and new
  releases: 0.2. `shadcn init`, presets, `cn` from the npm package, scripted `add` silently declining overwrites: 0.3,
  0.4, 0.5, 2.1. ESLint 10 + eslint-config-next: L-GPEG. `eslint-plugin-tailwindcss` crash: 0.6. Favicon 404 in a "no
  console errors" check: 0.9.
- **React Compiler lint:** L-PF6D (`useReactTable`, RHF `watch` → `useWatch`), Meridian 6.3. shadcn sidebar's
  `Math.random`: L-MS62. L-X6NA: compiler lint rules run even with the compiler off.
- **Base UI:** non-button triggers need `nativeButton={false}` (L-7BZ4); indeterminate Checkbox needs its own icon (L-DVXR).
- **Themes:** `next-themes` injects a script React 19 reports: use a small boot script in `<head>` (L-ZG08). Next's CSS
  build rewrites `oklch()` to `lab()`: runtime colour maths must parse it (L-AJE7).
- **RTL:** Next's CSS build rewrites `:dir(rtl)` into a language list that can't see a `dir="ltr"` part: use attribute
  selectors (L-8ETC).
- **Tables:** `getSortedRowModel()` holds copies; use `getPrePaginationRowModel()` (L-E2S0). Numeric columns sort largest
  first on the first click. `Tailwind sr-only` needs a `relative` parent (Meridian 4.2).
- **Routes:** `loading.tsx` turned a late `notFound()` into a 200 (7.1). Every visible `Link` prefetched its dynamic route,
  27 RSC requests per view (8.1). Dates: nuqs `parseAsIsoDate` stores local midnight a day early east of UTC (2.4);
  Iran is east of UTC, so test this.
- **cmdk:** Ctrl+K can't close it (2.5); a `forceMount` item vanishes with its group (3.3).
- **Git Bash paths:** L-ATP1.

## Time (Ramin, 2026-11-06: a phase took a whole day, and that's too long)

Measured on P5a: 17.6 h of session, 2.3 h of it the model working. Building was done by about 13:00; the other ~13 h were
the whole fixture suite run again and again (1 to 2 h each, on a laptop other builds were loading), because each run found
1 to 7 failures, mostly in older phases' tests, each fix changed "the final code", and the whole chain started over. These
rules keep every proof and stop that loop. **Aim to finish a phase in about 8 hours.**

1. **The whole fixture suite runs once per phase, at the end.** While you work, run your own spec and the specs of any file
   you changed. Take the final contact sheets, frames, axe and PDFs from the final build *before* the whole-suite run, so a
   sheet that shows something wrong is fixed before it, not after.
2. **A failure in that run, in a test your phase didn't write:** run that test alone with `--repeat-each=5`.
   - Passes 5 of 5 alone and your diff doesn't touch its code: it's timing or load, not your fault. Write it under Known
     gaps in PROGRESS with the test's name and both results, and **don't re-run the whole suite** for it.
   - Fails alone: if your diff caused it, fix it (rule 3). If it's an older phase's own fault, as P5a found in P3's dock and
     P4a's hero, record it with its evidence for P8 instead of fixing it now, unless a visitor of your phase's pages meets it
     on every load.
3. **After a fix late in the phase:** re-run your own spec, the failing test with `--repeat-each=5`, and the specs that
   cover the file you changed, plus `typecheck`, `lint`, `build`, `test:unit` and e2e. Not the whole fixture suite again.
4. **The orchestrator's own run of everything on your final commit is the second whole run.** A real failure there comes
   back to you; a 5-of-5 timing one goes to P8 like rule 2. So the whole suite passes on the final code, proven once by you
   and once independently, without seven runs in between.
5. Before the whole run, check the laptop: on mains (`BatteryStatus` 2) and not loaded (if CPU stays near 100% from another
   build, say so in PROGRESS beside the run's time). Note each stage's start and end time in PROGRESS: building, sheets,
   whole run, finish.

## Finish of a phase

1. `pnpm typecheck && pnpm lint && pnpm build`: zero errors. Your routes (or `/design-system` sections) visited with
   Playwright in installed Chrome at 1440-light-en and 390-dark-fa, no console errors, no 404 among their links; the
   phase's key pages at 390/768/1440/1600 × light/dark × en/fa as the brief's §16 asks. Axe on your routes: no serious
   or critical. **Open the contact sheets and fix** overflow, clipping, broken RTL, missing images, contrast, misalignment.
2. `PLAN.md` ticked, registry statuses updated, `docs/DECISIONS.md` current.
3. `docs/PROGRESS.md`, "## P<id> — <name> (<date>)": what was built, checks table with real numbers, departures and why,
   known gaps, open questions for Ramin, lessons used, **Handover** for the next phase (what to reuse, where), lessons recorded.
4. Commit only `karvan/` as `feat(p<id>): <summary>`, last line `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`
   (or your model's own name). `git pull --rebase`, `git push`, confirm `git status --short karvan` is clean and
   `HEAD == origin/main`.
5. **Final message in plain Persian** (code names in English): commit hash, checks with counts, departures, open
   questions, lessons recorded, the paths of the 3–4 best screenshots. Ramin reads these sessions to learn. Then stop.

## Lessons (required: this feeds UpFork's library, the part of UpFork that matters most)

Append to `docs/LESSONS.md` as `## <phase>.<n> — <the surprise in one line, ≤120 chars>`, the moment each is solved
and checked. Only real, reproducible surprises: library behaviour, version traps, tooling, things the docs don't say.
No bugs of your own making unless the trap is general, no typos, no generic advice. **Never invent numbers:** every
figure must be something you ran or measured. Zero is fine if you say so. Don't publish: the orchestrator reviews them.

**Design experience counts too (Ramin's request, 2026-11-02).** Record anything about design you did not know by default:
where your first attempt looked wrong or failed once you saw it, and what made it right. Colour and contrast, type,
Persian typography, RTL, spacing, dark mode, motion, responsive layout, photography, interaction. Your own first attempt
counts here if the cause would catch another builder, so the "bugs of your own making" limit above doesn't apply. Use
`kind: design`; `applies_to` may be `other: <what>`; `check` says how you saw it was right (which screenshot or
measurement, before and after). Not taste, not generic advice: "use consistent spacing" is no lesson; "in Chrome,
letter-spacing doesn't move Persian letters, only the word gaps" (P1.10) is. Measure before you state it: that one
corrected a sentence P1 had written without testing. Write each one as it happens: it's gone when the session ends.

```
## <phase>.<n> — <title>
- kind: newer | not-in-docs | my-mistake | tools | design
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
```
