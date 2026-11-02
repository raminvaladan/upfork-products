#!/usr/bin/env node
/**
 * Moves freshly added shadcn components onto Karvan's tokens (brief §3). Run it after every `shadcn add`:
 *   pnpm shadcn:restyle
 * In shadcn `accent` is the neutral hover fill; in Karvan it is Saffron (brief §5.1), so every hover and highlight moves
 * to `muted`. Focus becomes the brief's solid 2px outline with a 2px offset. Idempotent. Hand-tuned sizes stay in the files.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const dir = fileURLToPath(new URL("../src/components/ui/", import.meta.url))

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const rules = [
  [/\bbg-accent\b(?![-/])/g, "bg-muted"],
  [/\btext-accent-foreground\b/g, "text-foreground"],
  [/\bfocus-visible:ring-(?:3|\[3px\]) focus-visible:ring-ring\/50\b/g, FOCUS],
  [/ focus-visible:outline-1 focus-visible:outline-ring\b/g, ""],
  [/\bbg-destructive\/10\b/g, "bg-destructive-soft"],
  [/ dark:bg-destructive\/20\b/g, ""],
  [/ dark:hover:bg-destructive\/30\b/g, ""],
  [/\bhover:bg-destructive\/20\b/g, "hover:bg-destructive-soft"],
  [/ dark:focus-visible:ring-destructive\/40\b/g, ""],
  [/ focus-visible:ring-destructive\/20\b/g, ""],
  [/ focus-visible:border-destructive\/40\b/g, ""],
  [/\btext-destructive\b(?!-)/g, "text-destructive-text"],
  [/\bbg-white\b/g, "bg-card"],
  [/\bbg-black\/\d+/g, "bg-night/45"],
  [/\brounded-4xl\b/g, "rounded-full"],
  [/\brounded-\[4px\]/g, "rounded-[0.3125rem]"],
  [/\bvar\(--radius\)/g, "var(--radius-base)"],
]

let changed = 0
for (const file of readdirSync(dir).filter((f) => f.endsWith(".tsx"))) {
  const before = readFileSync(dir + file, "utf8")
  let after = before
  for (const [pattern, replacement] of rules) after = after.replace(pattern, replacement)
  // An element with the new focus outline can't also say outline-none. Menu items keep theirs: their focus is a fill.
  after = after
    .split("\n")
    .map((line) => (line.includes(FOCUS) ? line.replace(/ outline-none\b/g, "").replace(/\boutline-none /g, "") : line))
    .join("\n")
  if (after !== before) {
    writeFileSync(dir + file, after)
    changed++
  }
}
console.log(`Restyled ${changed} files in src/components/ui.`)
