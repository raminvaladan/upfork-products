#!/usr/bin/env node
/**
 * The style switcher's previews: each basemap rendered by the explorer itself, cropped and saved as WebP.
 *   node scripts/style-thumbs.mjs [baseUrl]   (a running dev or review server, default http://localhost:5301)
 * Writes public/images/styles/{default-light,default-dark,streets,outdoors}.webp.
 */
import fs from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright-core"
import sharp from "sharp"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const out = path.join(root, "public/images/styles")
const base = process.argv[2] ?? "http://localhost:5301"
const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe"
// Central Barcelona: streets, a park, the sea and some relief, with no listing markers in the crop.
const view = "ll=41.4036,2.1744&z=13.2"
const shots = [
  { file: "default-light.webp", style: "default", theme: "light" },
  { file: "default-dark.webp", style: "default", theme: "dark" },
  { file: "streets.webp", style: "streets", theme: "light" },
  { file: "outdoors.webp", style: "outdoors", theme: "light" },
]

await fs.mkdir(out, { recursive: true })
const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
})
for (const s of shots) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: s.theme })
  await context.addInitScript((theme) => localStorage.setItem("theme", theme), s.theme)
  const page = await context.newPage()
  await page.goto(`${base}/?${view}&style=${s.style}&q=__none__`, { waitUntil: "networkidle" }).catch(() => {})
  await page
    .waitForFunction(() => !document.querySelector("[aria-label^='Map style'] .animate-spin"), null, { timeout: 30000 })
    .catch(() => {})
  await page.waitForTimeout(6000)
  const png = await page.screenshot({ clip: { x: 760, y: 330, width: 384, height: 240 } })
  await sharp(png).resize(192, 120).webp({ quality: 82 }).toFile(path.join(out, s.file))
  console.log("✓", s.file)
  await context.close()
}
await browser.close()
