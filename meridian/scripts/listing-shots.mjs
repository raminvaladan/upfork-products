#!/usr/bin/env node
/**
 * The raw screenshots for the UpFork listing, from a running production build: desktop at 2× (1440×900 →
 * 2880×1800), phones at 3×. scripts/listing-media.py then makes the eight pictures.
 *
 *   MERIDIAN_URL=http://localhost:6500 node scripts/listing-shots.mjs [--out=.review/listing/raw] [--only=finance,cash]
 *
 * Needs Google Chrome; Playwright comes from the template's own dev dependencies (@playwright/test).
 */
import { existsSync, mkdirSync } from "node:fs"
import { join } from "node:path"
import { chromium } from "@playwright/test"

const base = process.env.MERIDIAN_URL ?? "http://localhost:6500"
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1]
const out = arg("out") ?? join(process.cwd(), ".review", "listing", "raw")
const only = arg("only")?.split(",")
mkdirSync(out, { recursive: true })

const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome"].find((p) => existsSync(p))
const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--hide-scrollbars", "--enable-gpu-rasterization", "--ignore-gpu-blocklist"] })

// Toasts come and go, and the floating scroll-to-top button sits over the footer's links once a page is scrolled to
// its end; either would sit in the corner of a picture.
const HIDE = '[data-sonner-toaster],[aria-label="Scroll to top"]{display:none!important}'

/** Waits until the shell is hydrated and nothing in <main> is busy or a skeleton (tests/e2e/helpers.ts pageReady). */
async function ready(page) {
  await page.locator('[data-slot="sidebar-wrapper"][data-motion="ready"]').waitFor({ timeout: 60_000 })
  await page.waitForFunction(() => {
    const main = document.querySelector("#main")
    return !!main && !main.querySelector('[aria-busy="true"], [data-slot="skeleton"]') && document.fonts.status === "loaded"
  }, null, { timeout: 60_000 })
}

/** A live quote's wash fades over 600 ms after each 3 s tick: shoot just after one has faded, not mid-fade. */
async function betweenTicks(page) {
  await page.evaluate(() => new Promise((done) => {
    const seen = () => document.querySelector(".live-flash-up, .live-flash-down")
    const t0 = performance.now()
    const look = () => {
      const anim = document.getAnimations().filter((a) => a.animationName === "live-flash" && a.playState === "running")
      if (anim.length === 0 && (seen() || performance.now() - t0 > 8000)) done()
      else requestAnimationFrame(look)
    }
    // Wait for a tick to have happened (a flash class exists), then for every wash to finish.
    setTimeout(look, 900)
  }))
  await page.waitForTimeout(80)
}

/**
 * Scrolls the shell's panel so neither edge of the picture slices a line of text or a control: the fold below, and the
 * sticky header's edge above once the page has scrolled. With `card`, the card holding that heading starts just
 * under the header. With `within` (a sheet's selector), the sheet's own scrolling body is fitted instead, from the
 * top. Returns the scroll offset used.
 */
async function fit(page, card, within) {
  const s = await page.evaluate(([heading, root]) => {
    const scrolls = (el) => el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)
    const scroller = root
      ? [...document.querySelectorAll(`${root}, ${root} *`)].find(scrolls)
      : document.querySelector('[data-slot="shell-scroller"]')
    if (!scroller) return 0
    const box = scroller.getBoundingClientRect()
    // The shell's header is sticky inside its scroller; a sheet's header sits above its scrolling body.
    const header = root ? 0 : (scroller.querySelector("header")?.offsetHeight ?? 56)
    const y = (r) => r.top - box.top + scroller.scrollTop
    const bands = []
    const add = (r) => r.height > 0 && r.width > 0 && bands.push([y(r), y(r) + r.height])
    const walker = document.createTreeWalker(scroller, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim() || (!root && n.parentElement.closest("header"))) continue
      const range = document.createRange()
      range.selectNodeContents(n)
      for (const r of range.getClientRects()) add(r)
    }
    const controls = "button, a, input, [role=slider], [role=radio], img, svg"
    for (const el of scroller.querySelectorAll(root ? controls : controls.split(", ").map((c) => `main ${c}`).join(", "))) {
      const r = el.getBoundingClientRect()
      if (el.tagName.toLowerCase() !== "svg" || r.height <= 64) add(r)
    }
    const max = scroller.scrollHeight - scroller.clientHeight
    // A line box reaches a few pixels past its glyphs: it is cut only when the edge runs well inside it.
    const cuts = (edge) => bands.some(([a, b]) => a < edge - 4 && b > edge + 4)
    const clean = (at) => !cuts(at + scroller.clientHeight) && (at === 0 || !cuts(at + header))
    let start = 0
    if (heading) {
      const title = [...scroller.querySelectorAll("main h2, main h3, main [data-slot=card-title]")].find((h) => h.textContent.trim() === heading)
      const holder = title?.closest('[data-slot="card"]') ?? title
      if (holder) start = Math.max(0, Math.round(y(holder.getBoundingClientRect()) - header - 12))
    }
    const tries = heading ? [...Array(161).keys()].flatMap((k) => (k ? [start + k, start - k] : [start])) : [...Array(500).keys()]
    const at = tries.find((t) => t >= 0 && t <= max && clean(t)) ?? Math.min(start, max)
    scroller.scrollTop = at
    return at
  }, [card ?? null, within ?? null])
  await page.waitForTimeout(500)
  return s
}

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
  const page = await context.newPage()
  page.setDefaultTimeout(15_000)
  await page.goto(`${base}${path}`, { waitUntil: "networkidle", timeout: 120_000 })
  await ready(page)
  await page.waitForTimeout(1500 + wait)
  return { page, close: () => context.close() }
}

const shot = async (page, name) => {
  await page.waitForTimeout(400)
  await page.screenshot({ path: join(out, `${name}.png`) })
  process.stdout.write(`${name} `)
}

const SHOTS = {
  finance: async () => {
    const { page, close } = await open("/dashboard/finance")
    await fit(page)
    await shot(page, "01-finance-overview")
    await close()
  },
  // From the chart down: at the top of the page the fold falls inside the third row's figures.
  cash: async () => {
    const { page, close } = await open("/dashboard/cash-flow", { dark: true })
    await fit(page, "Cash flow")
    await shot(page, "02-cash-flow-dark")
    await close()
  },
  // The holdings table, its prices and day returns ticking every 3 s.
  equities: async () => {
    const { page, close } = await open("/investments/equities", { wait: 1500 })
    await fit(page, "Holdings")
    await betweenTicks(page)
    await shot(page, "03-equities-live")
    await close()
  },
  invoice: async () => {
    const { page, close } = await open("/invoices/view/5099")
    await fit(page)
    await shot(page, "04-invoice-5099")
    await close()
  },
  simulator: async () => {
    const { page, close } = await open("/emis?sheet=simulator", { dark: true })
    const sheet = page.getByRole("dialog", { name: "Prepayment simulator" })
    await sheet.locator('[data-slot="simulator-chart"] .recharts-surface').waitFor()
    // The sheet focuses its close button on open; the focus ring would sit in the corner of the picture.
    await page.evaluate(() => document.activeElement?.blur())
    await page.waitForTimeout(1200)
    await shot(page, "05-loan-simulator-dark")
    await close()
  },
  // The customizer on Net worth, the Aurum preset picked so the page behind it has changed with it.
  customizer: async () => {
    const { page, close } = await open("/dashboard/net-worth")
    await page.getByTestId("customizer-trigger").click()
    const sheet = page.getByTestId("theme-customizer")
    await sheet.waitFor()
    await sheet.getByRole("radio", { name: /^Aurum/ }).click()
    await page.evaluate(() => document.activeElement?.blur())
    await page.waitForTimeout(800)
    await fit(page, null, '[data-testid="theme-customizer"]')
    await page.waitForTimeout(400)
    await shot(page, "06-theme-customizer")
    await close()
  },
  cards: async () => {
    const { page, close } = await open("/cards", { dark: true })
    await fit(page)
    await shot(page, "07-cards-dark")
    await close()
  },
  phones: async () => {
    for (const [path, name, dark] of [
      ["/dashboard/finance", "phone-finance", false],
      ["/investments/equities", "phone-equities", true],
      ["/invoices/view/5099", "phone-invoice", false],
    ]) {
      const { page, close } = await open(path, { phone: true, dark, wait: 800 })
      await fit(page)
      if (path.startsWith("/investments")) await betweenTicks(page)
      await shot(page, name)
      await close()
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
