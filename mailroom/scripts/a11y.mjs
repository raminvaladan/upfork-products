#!/usr/bin/env node
/**
 * Runs axe-core (WCAG 2.2 A and AA) over the main screens, light and dark, in the installed Chrome:
 *
 *   node scripts/a11y.mjs [baseUrl]
 */
import { createRequire } from "node:module"
import { chromium } from "playwright-core"

const require = createRequire(import.meta.url)
const axePath = require.resolve("axe-core/axe.min.js")
const base = process.argv[2] ?? "http://localhost:4901"
const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe"

const scenes = [
  { name: "thread", path: "/?id=q4-campaign-review" },
  {
    name: "earlier + reply",
    path: "/?id=q4-campaign-review",
    run: async (p) => {
      await p.getByRole("button", { name: /earlier messages/ }).click()
      await p.getByRole("button", { name: /Reply to Sarah/ }).click()
      await p.waitForTimeout(600)
    },
  },
  {
    name: "selection",
    path: "/?id=team-lunch",
    run: async (p) => {
      await p.keyboard.press("x")
      await p.keyboard.press("j")
      await p.keyboard.press("x")
    },
  },
  {
    name: "compose",
    path: "/",
    run: async (p) => {
      await p.keyboard.press("c")
      await p.waitForTimeout(500)
      await p.keyboard.type("sar")
      await p.waitForTimeout(300)
    },
  },
  {
    name: "shortcuts",
    path: "/",
    run: async (p) => {
      await p.keyboard.press("?")
      await p.waitForTimeout(400)
    },
  },
  {
    name: "empty trash",
    path: "/?folder=trash",
    run: async (p) => {
      await p.keyboard.press("j")
      await p.keyboard.press("#")
      await p.waitForTimeout(200)
    },
  },
  { name: "phone", path: "/?id=project-timeline", viewport: { width: 390, height: 844 }, mobile: true },
]

const browser = await chromium.launch({ executablePath: CHROME })
let total = 0
for (const theme of ["light", "dark"])
  for (const scene of scenes) {
    const context = await browser.newContext({
      viewport: scene.viewport ?? { width: 1440, height: 900 },
      colorScheme: theme,
      reducedMotion: "reduce",
      ...(scene.mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}),
    })
    const page = await context.newPage()
    await page.goto(base + scene.path, { waitUntil: "load" })
    await page.waitForSelector("[data-thread-id], [role=status]")
    await page.waitForTimeout(700)
    if (scene.run) await scene.run(page)
    await page.waitForTimeout(300)
    await page.addScriptTag({ path: axePath })
    const result = await page.evaluate(async () =>
      axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] } }),
    )
    const issues = result.violations
    total += issues.length
    console.log(`${theme.padEnd(5)} ${scene.name.padEnd(16)} ${issues.length ? `${issues.length} issue(s)` : "clean"}`)
    for (const v of issues) {
      console.log(`   - ${v.id}: ${v.help}`)
      for (const n of v.nodes.slice(0, 4))
        console.log(`       ${n.target.join(" ")}  ${n.failureSummary?.split("\n").slice(1, 2).join(" ").trim()}`)
    }
    await context.close()
  }
await browser.close()
console.log(total ? `\n${total} issue group(s).` : "\nNo issues.")
process.exitCode = total ? 1 : 0
