#!/usr/bin/env node
/**
 * Token guard (§14.1): components may only colour things through design tokens. Fails when a source file under
 * src/ contains a hex colour, a colour function (oklch/rgb/hsl/…) or a Tailwind palette class such as
 * `bg-green-500`, `text-emerald-600` or `text-white`. Colours belong in src/app/globals.css.
 *
 *   node scripts/check-tokens.mjs        (pnpm check:tokens)
 */
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("..", import.meta.url))
const scanned = ["src"]
// The contrast maths parses colour strings for a living; it holds no colours of its own.
const allowed = new Set(["src/lib/contrast.ts"])

const palette =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose"
const colorUtilities =
  "bg|text|border|border-[xytrblse]|ring|ring-offset|outline|fill|stroke|from|via|to|decoration|divide|shadow|inset-shadow|inset-ring|accent|caret|placeholder"

const rules = [
  { name: "hex colour", pattern: /#[0-9a-fA-F]{3,8}\b/g },
  { name: "colour function", pattern: /\b(?:oklch|oklab|lch|lab|rgba?|hsla?|hwb)\(/g },
  {
    name: "Tailwind palette class",
    pattern: new RegExp(`(?<![\\w-])(?:${colorUtilities})-(?:${palette})-\\d{2,3}\\b`, "g"),
  },
  { name: "Tailwind palette class", pattern: new RegExp(`(?<![\\w-])(?:${colorUtilities})-(?:white|black)\\b`, "g") },
]

function* sourceFiles(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) yield* sourceFiles(path)
    else if (/\.(tsx?|jsx?|mdx)$/.test(entry)) yield path
  }
}

const problems = []
let files = 0
for (const dir of scanned) {
  for (const path of sourceFiles(join(root, dir))) {
    const rel = relative(root, path).split(sep).join("/")
    if (allowed.has(rel)) continue
    files++
    const lines = readFileSync(path, "utf8").split("\n")
    lines.forEach((line, index) => {
      for (const { name, pattern } of rules) {
        for (const match of line.matchAll(pattern)) {
          problems.push(`${rel}:${index + 1}:${match.index + 1}  ${name}: ${match[0]}`)
        }
      }
    })
  }
}

if (problems.length) {
  console.error(problems.join("\n"))
  console.error(`\n${problems.length} raw colour(s) in ${files} files. Use a token (bg-card, text-positive-text, var(--chart-1)…).`)
  process.exit(1)
}
console.log(`Token guard: ${files} files under ${scanned.join(", ")}/, no raw colours.`)
