#!/usr/bin/env node
/**
 * Review screenshots of the chat in light and dark at 1440, 1280, 1024, 768 and 390 px: the list, an open DM,
 * an open group, the details panel (or sheet) and the composer in Internal note mode.
 *
 *   npm run shots                         (against PARLEY_URL, default http://localhost:5200)
 *   node scripts/screenshots.mjs --widths=1440,390 --themes=dark --views=dm,note
 *
 * Uses the installed Chrome (PARLEY_CHROME, or the usual install paths) and writes screenshots/<theme>-<width>-<view>.png.
 */
import fs from "node:fs/promises"
import { existsSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright-core"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const outDir = path.join(root, "screenshots")
const base = process.env.PARLEY_URL ?? "http://localhost:5200"

const arg = (name, fallback) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`))
  return hit ? hit.split("=")[1].split(",") : fallback
}
const WIDTHS = arg("widths", ["1440", "1280", "1024", "768", "390"]).map(Number)
const THEMES = arg("themes", ["light", "dark"])
const VIEWS = arg("views", ["list", "dm", "group", "details", "note"])
const HEIGHT = { 1440: 900, 1280: 800, 1024: 768, 768: 1024, 390: 844 }

function chromePath() {
  const candidates = [
    process.env.PARLEY_CHROME,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
  ].filter(Boolean)
  const found = candidates.find((p) => existsSync(p))
  if (!found) throw new Error("Chrome not found: set PARLEY_CHROME to its path.")
  return found
}

async function settle(page) {
  await page.waitForSelector("[data-row-button]", { state: "attached", timeout: 30_000 })
  await page.waitForFunction(() => document.querySelectorAll('[data-slot="skeleton"]').length === 0, null, { timeout: 30_000 })
  await page.waitForTimeout(900)
  await page.evaluate(() => document.fonts.ready)
}

const VIEW_STEPS = {
  list: { url: "/" },
  dm: { url: "/?c=sarah-johnson" },
  group: { url: "/?c=product-team" },
  details: {
    url: "/?c=sarah-johnson",
    async run(page, width) {
      if (width >= 1280) return
      await page.getByRole("button", { name: "Open contact info for Sarah Johnson" }).click()
      await page.waitForTimeout(500)
    },
  },
  note: {
    url: "/?c=sarah-johnson",
    async run(page) {
      await page.getByRole("tab", { name: "Internal note" }).click()
      await page.getByRole("textbox", { name: "Internal note" }).fill("Leadership slot moved to **Friday 3 PM** — tell Sarah after the sync.")
      await page.waitForTimeout(300)
    },
  },
}

await fs.mkdir(outDir, { recursive: true })
const browser = await chromium.launch({ executablePath: chromePath() })
const written = []
try {
  for (const theme of THEMES) {
    for (const width of WIDTHS) {
      const phone = width < 640
      const context = await browser.newContext({
        viewport: { width, height: HEIGHT[width] ?? 900 },
        deviceScaleFactor: phone ? 2 : 1,
        isMobile: phone,
        hasTouch: phone,
        colorScheme: theme,
        reducedMotion: "reduce",
      })
      await context.addInitScript((t) => {
        try {
          window.localStorage.setItem("theme", t)
        } catch {}
      }, theme)
      for (const view of VIEWS) {
        const step = VIEW_STEPS[view]
        const page = await context.newPage()
        await page.goto(base + step.url, { waitUntil: "networkidle" })
        await settle(page)
        if (step.run) await step.run(page, width)
        const file = path.join(outDir, `${theme}-${width}-${view}.png`)
        await page.screenshot({ path: file })
        written.push(path.relative(root, file))
        await page.close()
      }
      await context.close()
    }
  }
} finally {
  await browser.close()
}
console.log(written.join("\n"))
