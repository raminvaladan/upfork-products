#!/usr/bin/env node
/**
 * axe-core on the main screens, light and dark: node scripts/a11y.mjs [baseUrl]   (default http://localhost:6300)
 */
import { createRequire } from "node:module"
import fs from "node:fs/promises"
import { chromium } from "playwright-core"

const require = createRequire(import.meta.url)
const axeSource = await fs.readFile(require.resolve("axe-core/axe.min.js"), "utf8")
const base = process.argv[2] ?? "http://localhost:6300"
const CHROME = process.env.DAYBOOK_CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe"
const screens = [
  { name: "month", url: "/?view=month" },
  { name: "week", url: "/?view=week" },
  { name: "day", url: "/?view=day" },
  { name: "agenda", url: "/?view=agenda" },
  { name: "quick view", url: "/?view=week", run: (page) => page.locator("[data-occurrence-key]").first().click() },
  { name: "editor", url: "/?view=month", run: (page) => page.keyboard.press("c") },
  { name: "search", url: "/?view=month", run: async (page) => (await page.keyboard.press("/"), await page.keyboard.type("team")) },
  { name: "settings", url: "/?view=month", run: (page) => page.getByRole("button", { name: "Calendar settings" }).click() },
  { name: "shortcuts", url: "/?view=month", run: (page) => page.keyboard.press("?") },
  { name: "phone", url: "/", size: { width: 390, height: 844 } },
]
const browser = await chromium.launch({ executablePath: CHROME, headless: true })
let total = 0
for (const theme of ["light", "dark"]) {
  for (const s of screens) {
    const context = await browser.newContext({ viewport: s.size ?? { width: 1440, height: 900 }, colorScheme: theme, reducedMotion: "reduce" })
    await context.addInitScript((t) => {
      localStorage.setItem("theme", t)
      localStorage.removeItem("daybook:prefs")
    }, theme)
    const page = await context.newPage()
    await page.goto(base + s.url, { waitUntil: "networkidle" })
    await page.waitForFunction(() => document.querySelector("[data-calendar]") && !document.querySelector('[aria-busy="true"]'), null, { timeout: 60_000 })
    await page.waitForTimeout(600)
    if (s.run) {
      await s.run(page)
      await page.waitForTimeout(800)
    }
    await page.addScriptTag({ content: axeSource })
    const result = await page.evaluate(async () => {
      // nextjs-portal is the dev overlay, not the product.
      const r = await window.axe.run({ exclude: [["nextjs-portal"]] }, { resultTypes: ["violations"] })
      return r.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        count: v.nodes.length,
        nodes: v.nodes.slice(0, 3).map((n) => n.target.join(" ") + " — " + n.failureSummary?.split("\n")[1]?.trim()),
      }))
    })
    total += result.length
    console.log(`${result.length ? "✗" : "✓"} ${s.name} (${theme})`)
    for (const v of result) console.log(`   ${v.impact} ${v.id} ×${v.count}\n     ${v.nodes.join("\n     ")}`)
    await context.close()
  }
}
await browser.close()
process.exitCode = total ? 1 : 0
