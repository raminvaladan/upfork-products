#!/usr/bin/env node
/**
 * axe-core on the main screens, light and dark: node scripts/a11y.mjs [baseUrl]   (default http://localhost:5300)
 */
import { createRequire } from "node:module"
import fs from "node:fs/promises"
import { chromium } from "playwright-core"

const require = createRequire(import.meta.url)
const axeSource = await fs.readFile(require.resolve("axe-core/axe.min.js"), "utf8")
const base = process.argv[2] ?? "http://localhost:5300"
const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe"
const screens = [
  { name: "world", url: "/" },
  { name: "detail", url: "/?p=chelsea-studio" },
  { name: "filters", url: "/", run: (page) => page.keyboard.press("f") },
  { name: "list", url: "/?view=list" },
  { name: "phone", url: "/", size: { width: 390, height: 844 } },
]
const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--enable-unsafe-swiftshader"] })
let total = 0
for (const theme of ["light", "dark"]) {
  for (const s of screens) {
    const context = await browser.newContext({ viewport: s.size ?? { width: 1440, height: 900 }, colorScheme: theme })
    await context.addInitScript((t) => localStorage.setItem("theme", t), theme)
    const page = await context.newPage()
    await page.goto(base + s.url, { waitUntil: "networkidle" }).catch(() => {})
    await page.waitForTimeout(3500)
    if (s.run) {
      await s.run(page)
      await page.waitForTimeout(800)
    }
    await page.addScriptTag({ content: axeSource })
    const result = await page.evaluate(async () => {
      // The map canvas and its tiles are imagery, not content.
      const r = await window.axe.run({ exclude: [[".maplibregl-canvas"]] }, { resultTypes: ["violations"] })
      return r.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.slice(0, 3).map((n) => n.target.join(" ") + " — " + n.failureSummary?.split("\n")[1]?.trim()),
      }))
    })
    total += result.length
    console.log(`${result.length ? "✗" : "✓"} ${s.name} (${theme})`)
    for (const v of result) console.log(`   ${v.impact} ${v.id}\n     ${v.nodes.join("\n     ")}`)
    await context.close()
  }
}
await browser.close()
process.exitCode = total ? 1 : 0
