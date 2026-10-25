#!/usr/bin/env node
/**
 * The raw screenshots for the UpFork listing, from a running production build: desktop at 2× (1440×900 →
 * 2880×1800), phones at 3×. scripts/listing-media.py then makes the eight pictures.
 *
 *   WAYLINE_URL=http://localhost:6400 node scripts/listing-shots.mjs [--out=.review/listing/raw] [--only=map,ops]
 *
 * Needs playwright-core and Google Chrome; playwright-core is taken from a sibling product (not a template dependency).
 */
import { createRequire } from "node:module"
import { existsSync, mkdirSync } from "node:fs"
import { join, resolve } from "node:path"

const base = process.env.WAYLINE_URL ?? "http://localhost:6400"
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1]
const out = arg("out") ?? join(process.cwd(), ".review", "listing", "raw")
const only = arg("only")?.split(",")
mkdirSync(out, { recursive: true })

const from = [process.env.PLAYWRIGHT_FROM, resolve("../sofreh"), resolve(".")].filter(Boolean).find((d) => existsSync(join(d, "node_modules", "playwright-core")))
const { chromium } = createRequire(join(from, "package.json"))("playwright-core")
const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome"].find((p) => existsSync(p))
const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--hide-scrollbars", "--enable-gpu-rasterization", "--ignore-gpu-blocklist"] })

// Toasts and the Next.js route announcer come and go; they'd sit in the corner of a picture.
const HIDE = "[data-sonner-toaster]{display:none!important}"

async function open(path, { dark = false, phone = false, wait = 0 } = {}) {
  const context = await browser.newContext({
    viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    deviceScaleFactor: phone ? 3 : 2,
    colorScheme: dark ? "dark" : "light",
    isMobile: phone,
    hasTouch: phone,
  })
  await context.addInitScript((css) => {
    addEventListener("DOMContentLoaded", () => {
      const s = document.createElement("style")
      s.textContent = css
      document.head.append(s)
    })
  }, HIDE)
  // Map tiles load from the map's worker after the page settles: count them so a shot waits for the basemap.
  let tiles = 0
  let lastTile = Date.now()
  const isTile = (r) => /openfreemap|\.pbf/.test(r.url())
  context.on("request", (r) => isTile(r) && (tiles++, (lastTile = Date.now())))
  const done = (r) => isTile(r) && (tiles--, (lastTile = Date.now()))
  context.on("requestfinished", done)
  context.on("requestfailed", done)
  const page = await context.newPage()
  page.setDefaultTimeout(15_000)
  await page.goto(`${base}${path}`, { waitUntil: "networkidle", timeout: 120_000 })
  await page.waitForFunction(() => !document.querySelector("[data-slot=skeleton], .skeleton-shimmer"), null, { timeout: 30_000 }).catch(() => {})
  await page.waitForTimeout(2000 + wait)
  for (let t = 0; t < 60 && (tiles > 0 || Date.now() - lastTile < 1500); t++) await page.waitForTimeout(500)
  return { page, close: () => context.close() }
}

const shot = async (page, name) => {
  await page.waitForTimeout(600)
  await page.screenshot({ path: join(out, `${name}.png`) })
  process.stdout.write(`${name} `)
}

const SHOTS = {
  // The live map with TRK-208 selected: the inspector, its route and the stops at risk.
  map: async () => {
    const { page, close } = await open("/live-map?v=TRK-208", { wait: 6000 })
    await shot(page, "01-live-map")
    await close()
  },
  ops: async () => {
    const { page, close } = await open("/operations")
    await shot(page, "02-operations")
    await close()
  },
  exceptions: async () => {
    const { page, close } = await open("/exceptions", { dark: true, wait: 4000 })
    await shot(page, "03-exceptions-dark")
    await close()
  },
  dispatch: async () => {
    const { page, close } = await open("/dispatch")
    await shot(page, "04-dispatch")
    await close()
  },
  planner: async () => {
    const { page, close } = await open("/routes/new", { wait: 4000 })
    // Pick the first few unassigned orders so the sequence, its path and the readiness list fill in.
    for (const button of (await page.getByRole("checkbox", { name: /^Add ORD-/ }).all()).slice(0, 5)) await button.click().catch(() => {})
    await page.waitForTimeout(2500)
    await shot(page, "05-route-planner")
    await close()
  },
  inventory: async () => {
    const { page, close } = await open("/inventory-overview")
    await shot(page, "06-inventory")
    await close()
  },
  reports: async () => {
    const { page, close } = await open("/reports", { dark: true, wait: 1500 })
    await shot(page, "07-reports-dark")
    await close()
  },
  phones: async () => {
    for (const [path, name, dark] of [
      ["/driver", "phone-driver", true],
      ["/live-map", "phone-map", false],
    ]) {
      const { page, close } = await open(path, { phone: true, dark, wait: 5000 })
      await shot(page, name)
      await close()
    }
    // The customer's tracking page for a stop that's out for delivery today.
    const { page, close } = await open("/shipments", { wait: 1000 })
    const code = await page.evaluate(() => document.body.innerText.match(/WYL-[A-Z0-9]{4}-[A-Z0-9]{4}/)?.[0])
    await close()
    if (code) {
      const t = await open(`/track/${code}`, { phone: true, wait: 12000 })
      await shot(t.page, "phone-tracking")
      await t.close()
    }
  },
}

for (const [key, run] of Object.entries(SHOTS)) {
  if (only && !only.includes(key)) continue
  try {
    await run()
  } catch (e) {
    console.error(`\n${key} failed: ${e.message}`)
  }
}
await browser.close()
console.log(`\n→ ${out}`)
