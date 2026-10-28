#!/usr/bin/env node
/**
 * Measures the WCAG 2.2 contrast of Meridian's colour tokens, read straight from src/app/globals.css, in light and
 * dark and for every theme preset (§6, §6.1). Text pairs must reach 4.5:1 (AA, normal text) and the focus ring
 * 3:1 (non-text); the build fails otherwise. Chart marks and borders are printed for information only: the brief
 * accepts chart slots below 3:1 because every chart keeps a legend with values and a table view (§8.2).
 *
 *   node scripts/check-contrast.mjs            (pnpm check:contrast)
 *   node scripts/check-contrast.mjs --all      also print the informational pairs
 */
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

import { contrastRatio, parseColor, toHex } from "../src/lib/contrast.ts"

const cssPath = fileURLToPath(new URL("../src/app/globals.css", import.meta.url))
const css = readFileSync(cssPath, "utf8").replace(/\/\*[\s\S]*?\*\//g, "")
const showAll = process.argv.includes("--all")

/** Top-level rule blocks as { selector, body }; nested blocks (@theme, @layer, @utility) are skipped whole. */
function topLevelBlocks(source) {
  const blocks = []
  let depth = 0
  let selectorStart = 0
  let bodyStart = 0
  for (let i = 0; i < source.length; i++) {
    const ch = source[i]
    if (ch === "{") {
      if (depth === 0) bodyStart = i + 1
      depth++
    } else if (ch === "}") {
      depth--
      if (depth === 0) {
        const selector = source.slice(selectorStart, bodyStart - 1).trim()
        blocks.push({ selector, body: source.slice(bodyStart, i) })
        selectorStart = i + 1
      }
    } else if (ch === ";" && depth === 0) {
      selectorStart = i + 1 // @import / @custom-variant statements
    }
  }
  return blocks
}

function declarations(body) {
  const vars = {}
  for (const match of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) vars[match[1]] = match[2].trim()
  return vars
}

const blocks = topLevelBlocks(css)
const varsOf = (selector) => {
  const block = blocks.find((b) => b.selector.split(",").map((s) => s.trim()).includes(selector))
  if (!block) throw new Error(`globals.css has no block for ${selector}`)
  return declarations(block.body)
}

const presets = ["meridian", "midnight", "graphite", "aurum"]

function environment(mode, preset) {
  const vars = { ...varsOf(":root") }
  if (mode === "dark") Object.assign(vars, varsOf(".dark"))
  Object.assign(vars, varsOf(`[data-preset="${preset}"]`))
  if (mode === "dark") Object.assign(vars, varsOf(`.dark[data-preset="${preset}"]`))
  return vars
}

function resolve(vars, name, seen = new Set()) {
  if (seen.has(name)) throw new Error(`circular token ${name}`)
  seen.add(name)
  const raw = vars[name]
  if (raw === undefined) throw new Error(`unknown token ${name}`)
  const ref = raw.match(/^var\((--[\w-]+)\)$/)
  return ref ? resolve(vars, ref[1], seen) : raw
}

/**
 * A colour from a token, optionally at an alpha: `muted/60` (Tailwind's `bg-muted/60`), `primary/hero` (at
 * --hero-strength) or `foreground/money` (at --money-minor-opacity).
 */
function color(vars, spec) {
  const [name, rawAlpha] = spec.split("/")
  const alpha =
    rawAlpha === "hero"
      ? parseFloat(resolve(vars, "--hero-strength"))
      : rawAlpha === "money"
        ? parseFloat(resolve(vars, "--money-minor-opacity")) * 100
        : rawAlpha
  const parsed = parseColor(resolve(vars, `--${name}`))
  if (!parsed) throw new Error(`cannot parse --${name}: ${vars[`--${name}`]}`)
  return alpha ? { ...parsed, a: parsed.a * (Number(alpha) / 100) } : parsed
}

/** A background, either a token or `top over bottom` (a translucent layer composited on an opaque surface). */
function surface(vars, spec) {
  const [top, bottom] = spec.split(" over ")
  if (!bottom) return color(vars, top)
  const t = color(vars, top)
  const b = surface(vars, bottom)
  return { r: t.r * t.a + b.r * (1 - t.a), g: t.g * t.a + b.g * (1 - t.a), b: t.b * t.a + b.b * (1 - t.a), a: 1 }
}

const TEXT = 4.5
const NON_TEXT = 3

// Pairs that don't depend on the preset: checked once per mode.
const neutralText = [
  ...["background", "card", "popover", "muted", "accent", "secondary", "sidebar"].map((bg) => ["foreground", bg]),
  ["card-foreground", "card"],
  ["popover-foreground", "popover"],
  ["secondary-foreground", "secondary"],
  ["accent-foreground", "accent"],
  ...["background", "card", "popover", "muted", "accent", "sidebar", "muted/60 over card", "accent/60 over card"].map(
    (bg) => ["muted-foreground", bg],
  ),
  ["sidebar-foreground", "sidebar"],
  ["sidebar-foreground", "sidebar-accent"],
  ["sidebar-accent-foreground", "sidebar-accent"],
  ["chart-axis", "card"],
  ["chart-axis", "background"],
  ["gold-foreground", "gold-soft"],
  ["gold-foreground", "card"],
  ...["positive", "negative", "warning", "info"].flatMap((tone) =>
    [`${tone}-soft`, "card", "background", "popover"].map((bg) => [`${tone}-text`, bg]),
  ),
  ["destructive-foreground", "destructive"],
  // <Money> renders the currency symbol and cents of big figures translucent (§7.4, --money-minor-opacity)
  ["foreground/money", "card"],
]
// Pairs that change with the preset.
const brandText = (mode) => [
  ["primary-foreground", "primary"],
  ["sidebar-primary-foreground", "sidebar-primary"],
  ["primary-soft-foreground", "primary-soft"],
  ["primary-soft-foreground", "card"],
  ["primary-soft-foreground", "background"],
  ["foreground", "primary-soft/60 over card"],
  // links: text-primary in light, text-primary-soft-foreground in dark (§7.2)
  ...(mode === "light" ? [["primary", "card"], ["primary", "background"]] : []),
  // surface-hero's strongest corner: the preset colour at --hero-strength over the card (§6.2)
  ["foreground", "primary/hero over card"],
  ["muted-foreground", "primary/hero over card"],
  ["foreground/money", "primary/hero over card"],
  ["muted-foreground", "hero-tint/10 over card"],
]
const brandNonText = (mode) => [
  ["ring", "background"],
  ["ring", "card"],
  ["sidebar-ring", "sidebar"],
  // dark mode: the active nav icon and switch fills are primary on a dark surface
  ...(mode === "dark" ? [["primary", "card"]] : []),
]
const informational = [
  ...["chart-1", "chart-2", "chart-3", "chart-4", "chart-5", "chart-6", "chart-other"].map((c) => [c, "card"]),
  ...["seq-2", "seq-3", "seq-4", "seq-5", "seq-6", "seq-7"].map((c) => [c, "card"]),
  ...["positive", "negative", "warning", "info", "gold"].map((c) => [c, "card"]),
  ["border", "card"],
  ["input", "card"],
]

let failures = 0
let checked = 0
const rows = []
function check(env, label, fg, bg, min) {
  const ratio = contrastRatio(color(env, fg), surface(env, bg))
  const pass = min === undefined || ratio >= min
  checked += min === undefined ? 0 : 1
  if (!pass) failures++
  rows.push({ label, pair: `${fg} on ${bg}`, ratio, min, pass, hex: toHex(color(env, fg)) })
}

for (const mode of ["light", "dark"]) {
  const base = environment(mode, "meridian")
  for (const [fg, bg] of neutralText) check(base, `${mode}`, fg, bg, TEXT)
  if (showAll) for (const [fg, bg] of informational) check(base, `${mode} (info)`, fg, bg)
  for (const preset of presets) {
    const env = environment(mode, preset)
    for (const [fg, bg] of brandText(mode)) check(env, `${mode} · ${preset}`, fg, bg, TEXT)
    for (const [fg, bg] of brandNonText(mode)) check(env, `${mode} · ${preset}`, fg, bg, NON_TEXT)
  }
}

const width = Math.max(...rows.map((r) => r.pair.length))
let lastLabel = ""
for (const row of rows) {
  if (row.label !== lastLabel) console.log(`\n${row.label}`)
  lastLabel = row.label
  const verdict = row.min === undefined ? "info" : row.pass ? "ok" : `FAIL (needs ${row.min}:1)`
  console.log(`  ${row.pair.padEnd(width)}  ${row.ratio.toFixed(2).padStart(5)}:1  ${verdict}`)
}

const lowest = rows.filter((r) => r.min === TEXT).sort((a, b) => a.ratio - b.ratio)[0]
console.log(
  `\n${checked} required pairs checked, ${failures} below AA.` +
    (lowest ? ` Lowest text pair: ${lowest.label} ${lowest.pair} ${lowest.ratio.toFixed(2)}:1.` : ""),
)
process.exit(failures ? 1 : 0)
