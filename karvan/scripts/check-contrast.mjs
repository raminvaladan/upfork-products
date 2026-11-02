#!/usr/bin/env node
/**
 * Measures WCAG 2.2 contrast for every theme preset in light and dark, read straight from src/styles/themes/*.css.
 * Text pairs must reach 4.5:1, non-text marks and the focus ring 3:1; the command fails otherwise. It also simulates
 * the three colour-vision deficiencies on the chart palette and fails if two series collapse into one (brief §5.1).
 *
 *   node --no-warnings scripts/check-contrast.mjs           (pnpm check:contrast)
 *   node --no-warnings scripts/check-contrast.mjs --all     also print every pair, not only each preset's lowest
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

import { contrastRatio, parseColor } from "../src/lib/contrast.ts"
import { PRESETS } from "./themes/presets.mjs"

const showAll = process.argv.includes("--all")
const dir = fileURLToPath(new URL("../src/styles/themes/", import.meta.url))

function blocksOf(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "")
  return [...clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    selectors: m[1].split(",").map((s) => s.trim()),
    vars: Object.fromEntries([...m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((d) => [d[1], d[2].trim()])),
  }))
}

function environment(presetId, mode) {
  const blocks = blocksOf(readFileSync(`${dir}${presetId}.css`, "utf8"))
  const selector = mode === "dark" ? `.dark[data-preset="${presetId}"]` : `[data-preset="${presetId}"]`
  const block = blocks.find((b) => b.selectors.includes(selector))
  if (!block) throw new Error(`${presetId}.css has no block for ${selector}`)
  return block.vars
}

function color(vars, spec) {
  const [name, alpha] = spec.split("/")
  if (name === "white") return { r: 1, g: 1, b: 1, a: 1 }
  if (name === "black") return { r: 0, g: 0, b: 0, a: 1 }
  const raw = vars[`--${name}`]
  if (raw === undefined) throw new Error(`unknown token --${name}`)
  const parsed = parseColor(raw)
  if (!parsed) throw new Error(`cannot parse --${name}: ${raw}`)
  return alpha ? { ...parsed, a: parsed.a * (Number(alpha) / 100) } : parsed
}

/** A background: a token, or `top over bottom` (a translucent layer composited on an opaque surface). */
function surface(vars, spec) {
  const [top, ...rest] = spec.split(" over ")
  if (!rest.length) return color(vars, top)
  const t = color(vars, top)
  const b = surface(vars, rest.join(" over "))
  return { r: t.r * t.a + b.r * (1 - t.a), g: t.g * t.a + b.g * (1 - t.a), b: t.b * t.a + b.b * (1 - t.a), a: 1 }
}

const TEXT = 4.5
const NON_TEXT = 3

const onSurfaces = (fg, surfaces) => surfaces.map((bg) => [fg, bg])
const textPairs = [
  ...onSurfaces("foreground", [
    "background",
    "card",
    "popover",
    "muted",
    "primary-soft",
    "accent-soft",
    "highlight-soft",
    "sidebar",
    "sidebar-accent",
  ]),
  ...onSurfaces("muted-foreground", ["background", "card", "popover", "muted"]),
  ...onSurfaces("primary-text", ["background", "card", "popover", "muted"]),
  ["card-foreground", "card"],
  ["popover-foreground", "popover"],
  ["secondary-foreground", "secondary"],
  ["primary-foreground", "primary"],
  ["primary-soft-foreground", "primary-soft"],
  ["accent-foreground", "accent"],
  ...onSurfaces("accent-text", ["accent-soft", "background", "card"]),
  ["highlight-foreground", "highlight"],
  ...onSurfaces("highlight-text", ["highlight-soft", "background", "card"]),
  ["lapis-foreground", "lapis"],
  ...onSurfaces("lapis-text", ["lapis-soft", "background", "card"]),
  ...["success", "warning", "destructive", "info"].flatMap((s) => [
    [`${s}-foreground`, s],
    ...onSurfaces(`${s}-text`, [`${s}-soft`, "background", "card", "popover"]),
  ]),
  ...onSurfaces("night-foreground", ["night", "night-card"]),
  ...onSurfaces("night-muted", ["night", "night-card"]),
  ...onSurfaces("night-primary", ["night", "night-card"]),
  ["sidebar-foreground", "sidebar"],
  ["sidebar-accent-foreground", "sidebar-accent"],
  ["sidebar-primary-foreground", "sidebar-primary"],
  ["map-marker-foreground", "map-marker"],
  // Glass over the page, and over the worst photo there can be: white and black behind it (brief §5.3).
  ...onSurfaces("foreground", [
    "glass-fill over background",
    "glass-fill over black",
    "glass-fill over white",
    "glass-solid",
  ]),
  // The header's bar once scrolled (src/styles/shell.css, --header-fill) over the worst there can be, and its light text over
  // the top scrim (--header-scrim) on pure white. `pnpm images:header` measures the same scrim on the real photographs.
  ...onSurfaces("foreground", ["background/80 over white", "background/80 over black"]),
  ["night-foreground", "night/82 over white"],
  ["night-foreground", "night/62 over white"],
  ["night-foreground", "night/62 over black"],
]
const nonTextPairs = [
  ...onSurfaces("ring", ["background", "card", "muted"]),
  ...onSurfaces("input-strong", ["background", "card"]),
  ...onSurfaces("primary", ["background", "card"]),
  ...onSurfaces("success", ["card"]),
  ...onSurfaces("warning", ["card"]),
  ...onSurfaces("destructive", ["card"]),
  ...onSurfaces("info", ["card"]),
  ["map-marker", "background"],
]

let failures = 0
let checked = 0
const report = []

function cvdCheck(env) {
  const series = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5", "chart-6"].map((name) => color(env, name))
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  let lowest = { value: Infinity, where: "" }
  for (const [vision, matrix] of Object.entries(VISIONS)) {
    const seen = series.map((c) => toOklab(simulate(c, matrix)))
    for (let i = 0; i < seen.length; i++) {
      for (let j = i + 1; j < seen.length; j++) {
        const value = distance(seen[i], seen[j])
        if (value < lowest.value) lowest = { value, where: `chart-${i + 1}/chart-${j + 1} (${vision})` }
      }
    }
  }
  return lowest
}

// Viénot, Brettel & Mollon (1999) in linear sRGB; normal vision is the identity.
const VISIONS = {
  normal: [1, 0, 0, 0, 1, 0, 0, 0, 1],
  protan: [0.11238, 0.88762, 0, 0.11238, 0.88762, 0, 0.00401, -0.00401, 1],
  deutan: [0.29275, 0.70725, 0, 0.29275, 0.70725, 0, -0.02234, 0.02234, 1],
  tritan: [1, 0.14461, -0.14461, 0, 0.85924, 0.14076, 0, 0.86106, 0.13894],
}
function simulate({ r, g, b }, m) {
  const dec = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  const [R, G, B] = [dec(r), dec(g), dec(b)]
  return [m[0] * R + m[1] * G + m[2] * B, m[3] * R + m[4] * G + m[5] * B, m[6] * R + m[7] * G + m[8] * B]
}
function toOklab([r, g, b]) {
  const l = Math.cbrt(Math.max(0, 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b))
  const m = Math.cbrt(Math.max(0, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b))
  const s = Math.cbrt(Math.max(0, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b))
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

for (const preset of PRESETS) {
  for (const mode of ["light", "dark"]) {
    const env = environment(preset.id, mode)
    const rows = []
    for (const [pairs, min] of [
      [textPairs, TEXT],
      [nonTextPairs, NON_TEXT],
    ]) {
      for (const [fg, bg] of pairs) {
        const ratio = contrastRatio(color(env, fg), surface(env, bg))
        const pass = ratio >= min
        checked++
        if (!pass) failures++
        rows.push({ pair: `${fg} on ${bg}`, ratio, min, pass })
      }
    }
    report.push({ label: `${preset.id} ${mode}`, rows, cvd: cvdCheck(env) })
  }
}

// Below this, two series read as one to someone with that vision. Charts also keep labels and tooltips.
const CVD_FLOOR = 0.06
let cvdFailures = 0
for (const { label, rows, cvd } of report) {
  const bad = rows.filter((r) => !r.pass)
  const lowest = rows.filter((r) => r.min === TEXT).sort((a, b) => a.ratio - b.ratio)[0]
  const cvdBad = cvd.value < CVD_FLOOR
  if (cvdBad) cvdFailures++
  console.log(
    `${label.padEnd(16)} ${String(rows.length - bad.length).padStart(3)}/${rows.length} pass · lowest text ${lowest.ratio.toFixed(2)}:1 (${lowest.pair}) · charts min ΔE ${cvd.value.toFixed(3)} ${cvd.where}${cvdBad ? " FAIL" : ""}`,
  )
  for (const row of bad) console.log(`    FAIL ${row.pair}  ${row.ratio.toFixed(2)}:1 (needs ${row.min}:1)`)
  if (showAll) for (const row of rows) console.log(`    ${row.pair.padEnd(44)} ${row.ratio.toFixed(2).padStart(5)}:1`)
}
// The figures on /design-system come from this run, so the page can never claim what was not measured.
const lowestText = Math.min(...report.flatMap(({ rows }) => rows.filter((r) => r.min === TEXT).map((r) => r.ratio)))
const tokens = Object.keys(environment(PRESETS[0].id, "light")).length
const components = readdirSync(fileURLToPath(new URL("../src/components/ui/", import.meta.url))).filter((f) =>
  f.endsWith(".tsx"),
).length
const reportPath = fileURLToPath(new URL("../src/components/design-system/contrast-report.json", import.meta.url))
const summary = {
  themes: report.length,
  pairs: checked,
  failures,
  lowestText: Number(lowestText.toFixed(2)),
  tokens,
  components,
}
writeFileSync(reportPath, JSON.stringify(summary, null, 2) + String.fromCharCode(10))
console.log(
  `\n${checked} pairs in ${report.length} themes: ${failures} below their minimum; ${cvdFailures} chart palettes under the colour-vision floor (${CVD_FLOOR}).`,
)
process.exit(failures || cvdFailures ? 1 : 0)
