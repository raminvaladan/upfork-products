#!/usr/bin/env node
/**
 * axe-core on the main screens, light and dark: node scripts/a11y.mjs [baseUrl]   (default http://localhost:5500)
 */
import { createRequire } from "node:module"
import fs from "node:fs/promises"
import { chromium } from "playwright-core"

const require = createRequire(import.meta.url)
const axeSource = await fs.readFile(require.resolve("axe-core/axe.min.js"), "utf8")
const base = process.argv[2] ?? "http://localhost:5500"
const CHROME = process.env.RAPPORT_CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe"
const screens = [
  { name: "list", url: "/" },
  { name: "detail", url: "/?id=aron-thompson" },
  { name: "notes", url: "/?id=grace-hall", run: (page) => page.getByRole("tab", { name: /Notes/ }).click() },
  { name: "grid", url: "/?view=grid" },
  { name: "table", url: "/?view=table" },
  { name: "filters", url: "/", run: (page) => page.getByRole("button", { name: /^Filter/ }).click() },
  { name: "select", url: "/", run: async (page) => (await page.keyboard.press("x"), await page.locator("[data-row-button]").nth(1).click()) },
  { name: "edit", url: "/?id=alice-johnson", run: (page) => page.keyboard.press("e") },
  { name: "new", url: "/", run: (page) => page.keyboard.press("n") },
  { name: "spam", url: "/?folder=spam" },
  { name: "phone", url: "/", size: { width: 390, height: 844 } },
]
const browser = await chromium.launch({ executablePath: CHROME, headless: true })
let total = 0
for (const theme of ["light", "dark"]) {
  for (const s of screens) {
    const context = await browser.newContext({ viewport: s.size ?? { width: 1440, height: 900 }, colorScheme: theme, reducedMotion: "reduce" })
    await context.addInitScript((t) => localStorage.setItem("theme", t), theme)
    const page = await context.newPage()
    await page.goto(base + s.url, { waitUntil: "networkidle" })
    await page.waitForSelector("[data-row-button]", { timeout: 60_000 })
    await page.waitForTimeout(600)
    if (s.run) {
      await s.run(page)
      await page.waitForTimeout(600)
    }
    await page.addScriptTag({ content: axeSource })
    const result = await page.evaluate(async () => {
      // nextjs-portal is the dev overlay, not the product.
      const r = await window.axe.run({ exclude: [["nextjs-portal"]] }, { resultTypes: ["violations"] })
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
