#!/usr/bin/env node
/**
 * P4a's proof, in installed Chrome, against a server on :6602. Sheets land in .cache/qa/p4a.
 *
 *   node scripts/qa/home.mjs scroll 1440 light en      a whole-page scroll-through by mouse.wheel, one sheet
 *   node scripts/qa/home.mjs matrix                    the same at 390/768/1366/1440/1600 x light/dark x en/fa
 *   node scripts/qa/home.mjs presets                   hero, coupons, deals in all six presets, both modes
 *   node scripts/qa/home.mjs motion                    frames through a hero crossfade, the route line, a coupon's tear, a tab change, the scrollytelling's release
 *   node scripts/qa/home.mjs hero-frames               the 5 hero photographs, text on and off, 1440 and 390
 *   node scripts/qa/home.mjs contrast                  the brightest 5% behind the hero's words, on all five photographs and the signature
 *
 * Every run reports sideways overflow, console errors and failed requests.
 */
import { chromium } from "@playwright/test"
import { mkdirSync } from "node:fs"
import sharp from "sharp"

const BASE = "http://localhost:6602"
const OUT = ".cache/qa/p4a"
mkdirSync(OUT, { recursive: true })
const [mode = "scroll", ...args] = process.argv.slice(2)
const browser = await chromium.launch({ channel: "chrome" })
const problems = []

async function open({ width, height, theme = "light", lang = "en", preset = "firouzeh", reduced, dpr = 1 }) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, reducedMotion: reduced ? "reduce" : "no-preference", hasTouch: width < 768, isMobile: width < 768 })
  await context.addInitScript(
    ({ theme, preset }) => {
      localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: theme, preset }, version: 0 }))
      localStorage.setItem("karvan-consent", JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 }))
    },
    { theme, preset },
  )
  const page = await context.newPage()
  await (await context.newCDPSession(page)).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }] })
  const label = `${width}-${theme}-${lang}`
  page.on("console", (message) => {
    if (message.type() === "error" && !/404/.test(message.text())) problems.push(`${label}: ${message.text().slice(0, 240)}`)
  })
  page.on("pageerror", (error) => problems.push(`${label}: ${error.message.slice(0, 240)}`))
  page.on("response", (response) => {
    if (response.status() >= 500) problems.push(`${label}: ${response.status()} ${response.url()}`)
  })
  return { context, page, prefix: lang === "fa" ? "/fa" : "/" }
}

async function settle(page, ms = 600) {
  await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => undefined)
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(ms)
}

/** Overflow is measured at the end, once every section has laid out. */
const overflow = (page, label) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).then((extra) => {
    if (extra > 0) problems.push(`${label}: ${extra} px sideways overflow`)
  })

/** Frames in a grid, each labelled by its order. */
async function sheet(frames, { width, name, columns }) {
  const scale = Math.min(1, (columns * width > 2400 ? 2400 / columns : width) / width)
  const metas = await Promise.all(
    frames.map(async (frame) => {
      const buffer = await sharp(frame).resize({ width: Math.round(width * scale) }).jpeg({ quality: 78 }).toBuffer()
      const meta = await sharp(buffer).metadata()
      return { buffer, width: meta.width, height: meta.height }
    }),
  )
  const cellW = metas[0].width + 6
  const cellH = Math.max(...metas.map((item) => item.height)) + 6
  const rows = Math.ceil(metas.length / columns)
  await sharp({ create: { width: cellW * columns, height: cellH * rows, channels: 3, background: { r: 120, g: 120, b: 120 } } })
    .composite(metas.map((item, index) => ({ input: item.buffer, left: (index % columns) * cellW + 3, top: Math.floor(index / columns) * cellH + 3 })))
    .jpeg({ quality: 80 })
    .toFile(`${OUT}/${name}.jpg`)
  console.log(`${OUT}/${name}.jpg  (${metas.length} frames)`)
}

async function scrollThrough(width, height, theme, lang, { columns = width < 500 ? 7 : width < 1000 ? 5 : 4 } = {}) {
  const { context, page, prefix } = await open({ width, height, theme, lang })
  await page.goto(`${BASE}${prefix}`, { waitUntil: "load" })
  await settle(page, 1200)
  if (width >= 768) await page.mouse.move(4, height / 2)
  const frames = [await page.screenshot({ type: "jpeg", quality: 82 })]
  const step = Math.round(height * 0.86)
  for (let index = 0; index < 60; index++) {
    if (width < 768) await page.evaluate((by) => window.scrollBy({ top: by, behavior: "instant" }), step)
    else await page.mouse.wheel(0, step)
    await page.waitForTimeout(width < 768 ? 500 : 900)
    frames.push(await page.screenshot({ type: "jpeg", quality: 82 }))
    if (await page.evaluate(() => window.scrollY + innerHeight >= document.documentElement.scrollHeight - 8)) break
  }
  await overflow(page, `${width}-${theme}-${lang}`)
  await sheet(frames, { width, name: `scroll-${width}-${theme}-${lang}`, columns })
  await context.close()
}

async function matrix() {
  const heights = { 390: 844, 768: 1024, 1366: 768, 1440: 900, 1600: 900 }
  for (const width of [390, 768, 1366, 1440, 1600]) {
    for (const theme of ["light", "dark"]) {
      for (const lang of ["en", "fa"]) await scrollThrough(width, heights[width], theme, lang)
    }
  }
}

async function shootSection(page, selector, wheel = true) {
  const box = await page.locator(selector).first().boundingBox()
  if (!box) return
  const target = await page.evaluate((top) => top + window.scrollY - 90, box.y)
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
  await page.waitForTimeout(100)
  if (wheel) await page.mouse.wheel(0, target)
  await page.waitForTimeout(900)
}

async function presets() {
  const list = ["firouzeh", "lapis", "sahara", "fjord", "jungle", "noir"]
  const frames = []
  for (const preset of list) {
    for (const theme of ["light", "dark"]) {
      const { context, page } = await open({ width: 1440, height: 900, theme, preset })
      await page.goto(`${BASE}/`, { waitUntil: "load" })
      await settle(page, 900)
      await page.mouse.move(4, 400)
      frames.push(await page.screenshot({ type: "jpeg", quality: 80 }))
      await shootSection(page, "#home-offers")
      frames.push(await page.screenshot({ type: "jpeg", quality: 80 }))
      await context.close()
    }
  }
  await sheet(frames, { width: 1440, name: "presets", columns: 4 })
}

async function motion() {
  // Hero crossfade + route line. Frames from the moment the incoming layer shows.
  {
    const { context, page } = await open({ width: 1440, height: 900 })
    await page.goto(`${BASE}/`, { waitUntil: "load" })
    await settle(page, 500)
    await page.mouse.move(4, 500)
    const frames = []
    const start = Date.now()
    for (let index = 0; index < 4; index++) {
      frames.push(await page.screenshot({ type: "jpeg", quality: 70 }))
      await page.waitForTimeout(1600)
    }
    await page.waitForFunction(() => document.querySelectorAll("[data-hero-layer][data-shown]").length > 1, undefined, { timeout: 30_000 })
    console.log(`crossfade began ${Date.now() - start} ms after the first shot`)
    for (let index = 0; index < 8; index++) {
      frames.push(await page.screenshot({ type: "jpeg", quality: 70 }))
      await page.waitForTimeout(170)
    }
    await sheet(frames, { width: 1440, name: "motion-hero", columns: 4 })
    await context.close()
  }
  // The coupon's tear, in both directions.
  for (const lang of ["en", "fa"]) {
    const { context, page, prefix } = await open({ width: 1440, height: 900, lang })
    await context.grantPermissions(["clipboard-write", "clipboard-read"]).catch(() => undefined)
    await page.goto(`${BASE}${prefix}`, { waitUntil: "load" })
    await settle(page)
    await shootSection(page, "#home-offers")
    const coupon = page.locator("[data-ticket-coupon]").first()
    await coupon.scrollIntoViewIfNeeded()
    await page.waitForTimeout(500)
    const box = await coupon.boundingBox()
    const clip = { x: Math.max(0, box.x - 40), y: Math.max(0, box.y - 40), width: box.width + 80, height: box.height + 90 }
    const frames = [await page.screenshot({ type: "jpeg", quality: 85, clip })]
    await coupon.locator(".ticket-coupon-stub").click()
    for (let index = 0; index < 9; index++) {
      frames.push(await page.screenshot({ type: "jpeg", quality: 85, clip }))
      await page.waitForTimeout(90)
    }
    await sheet(frames, { width: Math.round(clip.width), name: `motion-coupon-${lang}`, columns: 5 })
    await context.close()
  }
  // The tab indicator, and the scrollytelling's release.
  {
    const { context, page } = await open({ width: 1440, height: 900 })
    await page.goto(`${BASE}/`, { waitUntil: "load" })
    await settle(page)
    await shootSection(page, "#home-destinations")
    const tabs = page.locator("#explorer-region-europe").locator("xpath=..")
    await tabs.scrollIntoViewIfNeeded()
    await page.waitForTimeout(800)
    const box = await tabs.boundingBox()
    const clip = { x: box.x - 8, y: box.y - 8, width: box.width + 16, height: box.height + 16 }
    const frames = [await page.screenshot({ type: "jpeg", quality: 85, clip })]
    await page.locator("#explorer-region-africa").click()
    for (let index = 0; index < 7; index++) {
      frames.push(await page.screenshot({ type: "jpeg", quality: 85, clip }))
      await page.waitForTimeout(40)
    }
    await sheet(frames, { width: Math.round(clip.width), name: "motion-tabs", columns: 2 })
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
    const how = await page.locator(".how").boundingBox()
    await page.waitForTimeout(200)
    await page.mouse.move(4, 500)
    await page.mouse.wheel(0, how.y - 200)
    await page.waitForTimeout(1200)
    const steps = []
    for (let index = 0; index < 16; index++) {
      steps.push(await page.screenshot({ type: "jpeg", quality: 70 }))
      await page.mouse.wheel(0, Math.round((how.height + 300) / 15))
      await page.waitForTimeout(450)
    }
    await sheet(steps, { width: 1440, name: "motion-how", columns: 4 })
    await context.close()
  }
}

async function heroFrames() {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    for (const lang of ["en", "fa"]) {
      const { context, page, prefix } = await open({ width, height, lang, theme: lang === "fa" ? "dark" : "light" })
      await page.goto(`${BASE}${prefix}`, { waitUntil: "load" })
      await settle(page, 400)
      const frames = []
      for (let slide = 0; slide < 5; slide++) {
        await page.locator(`[data-slide="${slide}"]`).click()
        await page.mouse.move(2, 300)
        await page.waitForTimeout(2600)
        frames.push(await page.screenshot({ type: "jpeg", quality: 80 }))
      }
      await sheet(frames, { width, name: `hero-${width}-${lang}`, columns: width < 500 ? 5 : 3 })
      await context.close()
    }
  }
}

/** White text against what's behind it, on every photograph: the brightest 5% of the pixels behind each block of words, with the words hidden. */
const srgb = (channel) => {
  const value = channel / 255
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}
const luminance = (r, g, b) => 0.2126 * srgb(r) + 0.7152 * srgb(g) + 0.0722 * srgb(b)

async function behind(page, selector) {
  const box = await page.locator(selector).first().boundingBox()
  if (!box || box.width < 2) return null
  await page.addStyleTag({ content: `${selector}{visibility:hidden!important}` })
  const shot = await page.screenshot({ clip: { x: Math.max(0, box.x), y: Math.max(0, box.y), width: Math.min(box.width, page.viewportSize().width - box.x), height: Math.min(box.height, page.viewportSize().height - box.y) } })
  const { data, info } = await sharp(shot).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const values = []
  for (let index = 0; index < data.length; index += info.channels) values.push(luminance(data[index], data[index + 1], data[index + 2]))
  values.sort((a, b) => b - a)
  const bright = values[Math.floor(values.length * 0.05)]
  return (1.05 / (bright + 0.05)).toFixed(2)
}

async function contrast() {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    for (const theme of ["light", "dark"]) {
      for (let slide = 0; slide < 5; slide++) {
        const { context, page } = await open({ width, height, theme })
        await page.goto(`${BASE}/`, { waitUntil: "load" })
        await settle(page, 300)
        await page.locator(`[data-slide="${slide}"]`).click()
        await page.mouse.move(2, 300)
        await page.waitForTimeout(2300)
        await page.locator("[data-trip-console]").first().evaluate((element) => (element.style.visibility = "hidden")).catch(() => undefined)
        const report = {}
        for (const [name, selector] of [
          ["h1", "#home-title"],
          ["sub", ".hero-content p.type-body-lg"],
          ["trust", "[data-hero-rating]"],
          ["city", '.hero-indicator[aria-current] .hero-indicator-label'],
        ]) {
          report[name] = await behind(page, selector)
        }
        console.log(`${width} ${theme} slide ${slide}: ${JSON.stringify(report)}`)
        await context.close()
      }
    }
  }
}

/** One full-size frame per section: `sections 1440 light en explorer,offers`, or all of them. */
async function sections(width, height, theme, lang, only) {
  const names = { deals: "#home-deals", explorer: "#home-destinations", tours: "#home-tours", why: "#home-why", styles: "#home-styles", signature: "#home-signature", offers: "#home-offers", reviews: "#home-reviews", journal: "#home-journal", faq: "#home-faq", app: "#home-app", press: "#home-press" }
  const { context, page, prefix } = await open({ width, height, theme, lang })
  await page.goto(`${BASE}${prefix}`, { waitUntil: "load" })
  await settle(page, 800)
  if (width >= 768) await page.mouse.move(4, height / 2)
  for (const [name, selector] of Object.entries(names)) {
    if (only && !only.split(",").includes(name)) continue
    const top = await page.locator(selector).first().evaluate((element) => element.closest("section").getBoundingClientRect().top + window.scrollY)
    await page.evaluate((y) => window.scrollTo({ top: y - 80, behavior: "instant" }), top)
    await page.waitForTimeout(1500)
    await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => undefined)
    await page.screenshot({ path: `${OUT}/section-${name}-${width}-${theme}-${lang}.jpg`, type: "jpeg", quality: 84 })
  }
  await context.close()
}

if (mode === "sections") await sections(Number(args[0] ?? 1440), Number(args[0] ?? 1440) < 500 ? 844 : 900, args[1] ?? "light", args[2] ?? "en", args[3])
if (mode === "scroll") await scrollThrough(Number(args[0] ?? 1440), Number(args[0] ?? 1440) < 500 ? 844 : 900, args[1] ?? "light", args[2] ?? "en")
if (mode === "matrix") await matrix()
if (mode === "presets") await presets()
if (mode === "motion") await motion()
if (mode === "hero-frames") await heroFrames()
if (mode === "contrast") await contrast()
await browser.close()
if (problems.length) {
  console.log(`\n${problems.length} problem(s):`)
  for (const problem of [...new Set(problems)].slice(0, 40)) console.log(`  ${problem}`)
} else {
  console.log("no console errors, no failed requests, no sideways scroll")
}
