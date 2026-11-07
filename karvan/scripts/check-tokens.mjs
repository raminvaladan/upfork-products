#!/usr/bin/env node
/**
 * Token guard (brief §5.1): components colour things through semantic tokens only. Fails when a file under src/ holds
 * a hex colour, a colour function (oklch/rgb/hsl/…) or a Tailwind palette class such as `bg-emerald-600` or `text-white`.
 * Colours live in src/styles/themes/*.css (generated from scripts/themes/presets.mjs).
 *
 * It also holds the logical-property line (brief §0.2): `ml-4`, `text-left`, `border-r` and friends don't flip in RTL.
 *
 *   node scripts/check-tokens.mjs        (pnpm check:tokens)
 */
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative, sep } from "node:path"
import { fileURLToPath } from "node:url"

const root = fileURLToPath(new URL("..", import.meta.url))
const scanned = ["src"]

// The token files; the contrast maths, which parses colour strings and holds none; theme.ts for <meta name="theme-color">; chart.tsx,
// whose selectors match the #ccc and #fff Recharts writes on its own elements.
const allowedColour = (rel) =>
  rel.startsWith("src/styles/themes/") ||
  // Paper has no theme: a PDF prints in one palette, whatever the visitor has on screen.
  rel.startsWith("src/lib/pdf/") ||
  // Nor does a social card: the OG picture is drawn in one palette on the photograph (P5b).
  rel === "src/app/api/og/route.tsx" ||
  rel === "src/app/manifest.ts" ||
  // A map paints in strings it can parse, resolved from the tokens at runtime (UpFork L-W0AP).
  rel === "src/components/maps/karvan-map.tsx" ||
  rel === "src/components/maps/token-color.ts" ||
  rel === "src/lib/contrast.ts" ||
  rel === "src/lib/colors.ts" ||
  rel === "src/config/theme.ts" ||
  rel === "src/components/ui/chart.tsx" ||
  // The sign-in buttons' marks in each brand's own colours, which their guidelines set (P5b).
  rel === "src/components/icons/marks/index.tsx" ||
  rel === "src/components/icons/marks/sign-in.tsx"
// A tooltip arrow on data-[side=left] really is on the left. Base UI's physical sides stay physical.
const allowedPhysical = (rel) => rel === "src/components/ui/tooltip.tsx" || rel === "src/components/ui/popover.tsx"

const palette =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose"
const colorUtilities =
  "bg|text|border|border-[xytrblse]|ring|ring-offset|outline|fill|stroke|from|via|to|decoration|divide|shadow|inset-shadow|inset-ring|accent|caret|placeholder"

const colourRules = [
  // Only the lengths a CSS hex colour can have (3, 4, 6, 8). Four plain digits are a record number, not a colour.
  { name: "hex colour", pattern: /#(?!\d{4}\b)(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g },
  // `rgb(0 0 0 / x)` is a mask's alpha stop (utilities.css), not a colour anyone sees.
  { name: "colour function", pattern: /\b(?:oklch|oklab|lch|lab|rgba?|hsla?|hwb)\((?!0 0 0 \/)/g },
  {
    name: "Tailwind palette class",
    pattern: new RegExp(`(?<![\\w-])(?:${colorUtilities})-(?:${palette})-\\d{2,3}\\b`, "g"),
  },
  { name: "Tailwind palette class", pattern: new RegExp(`(?<![\\w-])(?:${colorUtilities})-(?:white|black)\\b`, "g") },
]

// `left-1/2 -translate-x-1/2` centres, which is the same in both directions, so it stays physical.
const physicalRules = [
  {
    name: "physical class (use ms-/me-/ps-/pe-/start-/end-)",
    pattern:
      /(?<![\w\-[=/])-?(?:ml|mr|pl|pr|left|right|border-l|border-r|rounded-l|rounded-r|rounded-tl|rounded-tr|rounded-bl|rounded-br|scroll-ml|scroll-mr|scroll-pl|scroll-pr)-(?!1\/2\b)[\w./[\]-]+/g,
    tsxOnly: true,
  },
  { name: "physical class (use text-start/text-end)", pattern: /(?<![\w\-[=/])text-(?:left|right)\b/g, tsxOnly: true },
]

function* sourceFiles(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) yield* sourceFiles(path)
    else if (/\.(tsx?|jsx?|mdx|css)$/.test(entry)) yield path
  }
}

const problems = []
let files = 0
for (const dir of scanned) {
  for (const path of sourceFiles(join(root, dir))) {
    const rel = relative(root, path).split(sep).join("/")
    files++
    const lines = readFileSync(path, "utf8").split("\n")
    lines.forEach((line, index) => {
      if (!allowedColour(rel)) {
        for (const { name, pattern } of colourRules) {
          for (const match of line.matchAll(pattern))
            problems.push(`${rel}:${index + 1}:${match.index + 1}  ${name}: ${match[0]}`)
        }
      }
      if (rel.endsWith(".tsx") && !allowedPhysical(rel)) {
        for (const { name, pattern } of physicalRules) {
          for (const match of line.matchAll(pattern))
            problems.push(`${rel}:${index + 1}:${match.index + 1}  ${name}: ${match[0]}`)
        }
      }
    })
  }
}

if (problems.length) {
  console.error(problems.join("\n"))
  console.error(
    `\n${problems.length} problem(s) in ${files} files. Use a token (bg-card, text-success-text, var(--chart-1)) and logical classes.`,
  )
  process.exit(1)
}
console.log(`Token guard: ${files} files under ${scanned.join(", ")}/, no raw colours, no physical direction classes.`)
