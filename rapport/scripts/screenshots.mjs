#!/usr/bin/env node
/**
 * Review screenshots in light and dark at 1440, 1280, 1024, 768 and 390 px: the list, grid and table views, the
 * detail with each tab, Edit and New with validation errors, select mode with the bulk bar, the filter popover and
 * the empty states.
 *
 *   npm run shots                                   (against RAPPORT_URL, default http://localhost:5500)
 *   node scripts/screenshots.mjs --widths=1440,390 --themes=dark --views=list,detail
 *
 * Uses the installed Chrome (RAPPORT_CHROME, or the usual install paths) and writes screenshots/<theme>-<width>-<view>.png.
 */
import fs from "node:fs/promises"
import { existsSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright-core"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const outDir = path.join(root, "screenshots")
const base = process.env.RAPPORT_URL ?? "http://localhost:5500"

const arg = (name, fallback) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`))
  return hit ? hit.split("=")[1].split(",") : fallback
}
const WIDTHS = arg("widths", ["1440", "1280", "1024", "768", "390"]).map(Number)
const THEMES = arg("themes", ["light", "dark"])
const HEIGHT = { 1440: 900, 1280: 800, 1024: 768, 768: 1024, 390: 844 }

function chromePath() {
  const candidates = [
    process.env.RAPPORT_CHROME,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
  ].filter(Boolean)
  const found = candidates.find((p) => existsSync(p))
  if (!found) throw new Error("Chrome not found: set RAPPORT_CHROME to its path.")
  return found
}

async function settle(page) {
  await page.waitForSelector("[data-row-button], [data-contacts-main]", { state: "attached", timeout: 60_000 })
  await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'), null, { timeout: 30_000 })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(500)
}

const openDetail = async (page, width) => {
  if (width < 1180) return
}

const VIEWS = {
  list: { url: "/" },
  grid: { url: "/?view=grid" },
  table: { url: "/?view=table" },
  detail: { url: "/?id=aron-thompson", run: openDetail },
  activity: {
    url: "/?id=aron-thompson",
    async run(page) {
      await page.getByRole("tab", { name: /Activity/ }).click()
      await page.waitForTimeout(250)
    },
  },
  notes: {
    url: "/?id=grace-hall",
    async run(page) {
      await page.getByRole("tab", { name: /Notes/ }).click()
      await page.waitForTimeout(250)
    },
  },
  edit: {
    url: "/?id=alice-johnson",
    async run(page) {
      await page.keyboard.press("e")
      await page.waitForTimeout(300)
      const email = page.getByRole("textbox", { name: /^Email/ })
      await email.fill("alice.johnson@")
      await page.getByRole("textbox", { name: /^Last name/ }).fill("")
      await page.getByRole("textbox", { name: /^Company/ }).click()
      await page.waitForTimeout(250)
    },
  },
  new: {
    url: "/",
    async run(page) {
      await page.keyboard.press("n")
      await page.waitForTimeout(400)
      await page.getByRole("textbox", { name: /^First name/ }).fill("Hannah")
      await page.getByRole("textbox", { name: /^Last name/ }).click()
      await page.getByRole("textbox", { name: /^Email/ }).click()
      await page.getByRole("textbox", { name: /^Email/ }).fill("grace.hall@example.com")
      await page.getByRole("textbox", { name: /^Company/ }).click()
      await page.waitForTimeout(250)
    },
  },
  select: {
    url: "/",
    async run(page) {
      await page.keyboard.press("x")
      const rows = page.locator("[data-row-button]")
      await rows.nth(1).click()
      await rows.nth(3).click({ modifiers: ["Shift"] })
      await page.waitForTimeout(400)
    },
  },
  filters: {
    url: "/?status=active",
    async run(page) {
      await page.getByRole("button", { name: /^Filter/ }).click()
      await page.waitForTimeout(350)
    },
  },
  empty: { url: "/?q=zzzz" },
  favourites: {
    url: "/?folder=spam",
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
          window.localStorage.removeItem("rapport:prefs")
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
