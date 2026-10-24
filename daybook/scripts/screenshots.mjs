#!/usr/bin/env node
/**
 * Review screenshots in light and dark at 1440, 1280, 1024, 768 and 390 px: Month, Week (the demo's busy week),
 * Day, Agenda, the "+N more" popover, the quick view, quick create, the full editor, search and settings.
 *
 *   npm run shots                                   (against DAYBOOK_URL, default http://localhost:6300)
 *   node scripts/screenshots.mjs --widths=1440,390 --themes=dark --views=month,week
 *
 * Uses the installed Chrome (DAYBOOK_CHROME, or the usual install paths) and writes screenshots/<theme>-<width>-<view>.png.
 * The demo moves its busiest week (Oct 18–24, 2026) to the current week, so dates in the URLs are worked out here.
 */
import fs from "node:fs/promises"
import { existsSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright-core"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const outDir = path.join(root, "screenshots")
const base = process.env.DAYBOOK_URL ?? "http://localhost:6300"

const arg = (name, fallback) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`))
  return hit ? hit.split("=")[1].split(",") : fallback
}
const WIDTHS = arg("widths", ["1440", "1280", "1024", "768", "390"]).map(Number)
const THEMES = arg("themes", ["light", "dark"])
const HEIGHT = { 1440: 900, 1280: 800, 1024: 768, 768: 1024, 390: 844 }

function chromePath() {
  const candidates = [
    process.env.DAYBOOK_CHROME,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
  ].filter(Boolean)
  const found = candidates.find((p) => existsSync(p))
  if (!found) throw new Error("Chrome not found: set DAYBOOK_CHROME to its path.")
  return found
}

// The demo's week of Oct 18, 2026 lands on the current week: the same shift, in days, for the URLs.
const pad = (n) => String(n).padStart(2, "0")
const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const today = new Date()
today.setHours(0, 0, 0, 0)
const sunday = new Date(today)
sunday.setDate(today.getDate() - today.getDay())
const anchor = new Date(2026, 9, 18)
const shift = Math.round((sunday - anchor) / 864e5 / 7) * 7
const demo = (md) => {
  const [m, d] = md.split("-").map(Number)
  const date = new Date(2026, m - 1, d)
  date.setDate(date.getDate() + shift)
  return key(date)
}

async function settle(page) {
  await page.waitForSelector("[data-calendar]", { state: "attached", timeout: 60_000 })
  await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'), null, { timeout: 30_000 })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(600)
}

const VIEWS = {
  month: { url: `/?view=month&date=${demo("10-20")}` },
  week: { url: `/?view=week&date=${demo("10-20")}` },
  day: { url: `/?view=day&date=${demo("10-20")}` },
  agenda: { url: `/?view=agenda&date=${demo("10-15")}` },
  more: {
    url: `/?view=month&date=${demo("10-20")}`,
    async run(page) {
      const more = page.getByRole("button", { name: /more$/ }).first()
      if (await more.count()) await more.click()
      await page.waitForTimeout(400)
    },
  },
  quickview: {
    url: `/?view=week&date=${demo("10-20")}`,
    async run(page) {
      const ev = page.locator('[data-occurrence-key="team-meeting-b"]').first()
      if (await ev.count()) await ev.click({ position: { x: 12, y: 8 } })
      await page.waitForTimeout(500)
    },
  },
  create: {
    url: `/?view=week&date=${demo("10-20")}`,
    async run(page) {
      await page.keyboard.press("c")
      await page.waitForTimeout(500)
      await page.getByRole("textbox", { name: "Title" }).fill("Roadmap review")
      await page.getByRole("button", { name: "Add video call" }).click()
      await page.waitForTimeout(700)
    },
  },
  edit: {
    url: `/?view=month&date=${demo("10-20")}`,
    async run(page) {
      const ev = page.locator('[data-occurrence-key="marketing-strategy"]').first()
      if (await ev.count()) await ev.dblclick()
      await page.waitForTimeout(900)
    },
  },
  hover: {
    url: `/?view=month&date=${demo("10-20")}`,
    async run(page, width) {
      if (width < 700) return
      const ev = page.locator('[data-occurrence-key="lunch-client"]').first()
      if (await ev.count()) await ev.hover()
      await page.waitForTimeout(1100)
    },
  },
  settings: {
    url: `/?view=week&date=${demo("10-20")}`,
    async run(page) {
      await page.getByRole("button", { name: "Calendar settings" }).click()
      await page.waitForTimeout(400)
    },
  },
  search: {
    url: `/?view=month&date=${demo("10-20")}`,
    async run(page) {
      await page.keyboard.press("/")
      await page.waitForTimeout(300)
      await page.keyboard.type("team")
      await page.waitForTimeout(400)
    },
  },
}

const VIEW_NAMES = arg("views", Object.keys(VIEWS))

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
          window.localStorage.removeItem("daybook:prefs")
        } catch {}
      }, theme)
      for (const view of VIEW_NAMES) {
        const step = VIEWS[view]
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
