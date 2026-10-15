#!/usr/bin/env node
/**
 * Review screenshots in the installed Google Chrome, light and dark, at the sizes the layouts switch at:
 *
 *   node scripts/screenshots.mjs [baseUrl] [scene…]
 *
 * baseUrl defaults to http://localhost:5300. Pictures land in .review/<scene>-<width>x<height>-<theme>.png
 * (git-ignored), and console errors are printed. SIZES / THEMES narrow the run, e.g. SIZES=1440x900 THEMES=dark.
 */
import fs from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright-core"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const out = path.join(root, ".review")
const [base = "http://localhost:5300", ...wanted] = process.argv.slice(2)
const sizes = (process.env.SIZES ?? "1440x900,1280x720,1024x768,768x1024,390x844").split(",").map((s) => s.split("x").map(Number))
const themes = (process.env.THEMES ?? "light,dark").split(",")
const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe"
const favourites = ["chelsea-studio", "soho-loft", "williamsburg-apartment", "palm-jumeirah-villa", "jordaan-canal-house"]

const settle = (page, ms = 2500) => page.waitForTimeout(ms)
const openVisit = async (page) => {
  await page
    .getByRole("button", { name: /Request a Visit/ })
    .last()
    .click()
  await page.waitForTimeout(700)
}

const SCENES = {
  world: { url: "/" },
  city: { url: "/?city=New+York&ll=40.7295,-73.9900&z=12.2" },
  selected: { url: "/?p=chelsea-studio" },
  filters: { url: "/?types=villa", run: async (page) => (await page.keyboard.press("f"), settle(page, 900)) },
  location: { url: "/?p=soho-loft", run: async (page) => (await page.getByRole("tab", { name: "Location" }).click(), settle(page, 2500)) },
  reviews: {
    url: "/?p=palm-jumeirah-villa",
    run: async (page) => (await page.getByRole("tab", { name: "Reviews" }).click(), settle(page, 800)),
  },
  similar: {
    url: "/?p=chelsea-studio",
    run: async (page) => (await page.getByRole("tab", { name: "Similar" }).click(), settle(page, 800)),
  },
  "visit-errors": {
    url: "/?p=notting-hill-victorian",
    run: async (page) => {
      await openVisit(page)
      await page.locator("#rl-name").fill("A")
      await page.locator("#rl-phone").fill("12ab")
      await page.locator("#rl-email").fill("not-an-email")
      await page.locator("#rl-message").click()
      await page.locator("#rl-name").scrollIntoViewIfNeeded()
      await settle(page, 600)
    },
  },
  "visit-success": {
    url: "/?p=notting-hill-victorian",
    run: async (page) => {
      await openVisit(page)
      await page.locator("#rl-name").fill("Alex Morgan")
      await page.locator("#rl-phone").fill("20 7946 0958")
      await page.locator("#rl-email").fill("alex@example.com")
      await page.locator("#rl-date").click()
      await page.waitForTimeout(400)
      await page.locator("[data-slot=popover-content] button:not([disabled])[data-day]").nth(3).click()
      await page.getByRole("radio", { name: /Afternoon/ }).click()
      await page.getByRole("button", { name: "Submit Request" }).click()
      await settle(page, 1800)
    },
  },
  empty: { url: "/?q=zzzz" },
  compare: {
    url: "/?fav=1",
    run: async (page) => {
      for (const id of favourites.slice(0, 3)) await page.locator(`[data-id="${id}"] button`, { hasText: "Compare" }).first().click()
      await page.getByRole("button", { name: /^Compare \d$/ }).click()
      await settle(page, 900)
    },
  },
  shortcuts: { url: "/", run: async (page) => (await page.keyboard.press("?"), settle(page, 500)) },
  list: { url: "/?view=list&types=apartment" },
  // vaul's handle steps through the snap points when tapped.
  "sheet-half": { url: "/", mobileOnly: true, run: async (page) => (await page.locator("[data-vaul-handle]").click(), settle(page, 900)) },
  "sheet-full": {
    url: "/",
    mobileOnly: true,
    run: async (page) => {
      await page.locator("[data-vaul-handle]").click()
      await page.waitForTimeout(700)
      await page.locator("[data-vaul-handle]").click()
      await settle(page, 900)
    },
  },
  "sheet-cards": {
    url: "/?ll=48.8700,2.3400&z=12.6",
    mobileOnly: true,
    run: async (page) => (await page.locator(".maplibregl-marker button[aria-pressed]").first().click(), settle(page, 1800)),
  },
}

const scenes = wanted.length ? wanted : Object.keys(SCENES)
await fs.mkdir(out, { recursive: true })
const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
})
let failures = 0
for (const name of scenes) {
  const scene = SCENES[name]
  if (!scene) throw new Error(`Unknown scene ${name}`)
  for (const [width, height] of sizes) {
    if (scene.mobileOnly && width >= 768) continue
    for (const theme of themes) {
      const context = await browser.newContext({
        viewport: { width, height },
        colorScheme: theme,
        deviceScaleFactor: 1,
        hasTouch: width < 768,
      })
      await context.addInitScript(
        ([favs, theme]) => {
          localStorage.setItem("theme", theme)
          localStorage.setItem("roofline-favourites", JSON.stringify({ state: { favourites: favs }, version: 1 }))
        },
        [favourites, theme],
      )
      const page = await context.newPage()
      const errors = []
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()))
      page.on("pageerror", (e) => errors.push(String(e)))
      await page.goto(base + scene.url, { waitUntil: "networkidle" }).catch(() => {})
      // The map is ready when its tiles are in: the style button stops spinning.
      await page
        .waitForFunction(
          () => document.querySelector("[aria-label^='Map style']") && !document.querySelector("[aria-label^='Map style'] .animate-spin"),
          null,
          { timeout: 20000 },
        )
        .catch(() => {})
      // Software WebGL in headless Chrome paints a few seconds behind the camera.
      await settle(page, 5000)
      if (scene.run) await scene.run(page)
      const file = path.join(out, `${name}-${width}x${height}-${theme}.png`)
      await page.screenshot({ path: file })
      if (errors.length) {
        failures += 1
        console.log(`✗ ${path.basename(file)}\n   ${errors.slice(0, 4).join("\n   ")}`)
      } else console.log(`✓ ${path.basename(file)}`)
      if (process.env.DEBUG) console.log("   url:", page.url())
      await context.close()
    }
  }
}
await browser.close()
process.exitCode = failures ? 1 : 0
