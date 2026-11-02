#!/usr/bin/env node
/**
 * The P1 visual check (pnpm qa:design-system): /design-system and /fa/design-system in the installed Chrome at
 * 390/768/1440/1600 × light/dark, plus other presets. Records console errors, failed requests and sideways overflow,
 * and cuts each page into labelled contact sheets in .cache/qa/p1/. Needs `next start -p 6602` running.
 *
 *   node scripts/qa/design-system.mjs [--only=1440-light-en] [--sections]
 */
import { mkdirSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

import { chromium } from "@playwright/test"
import sharp from "sharp"

const BASE = "http://localhost:6602"
const OUT = fileURLToPath(new URL("../../.cache/qa/p1/", import.meta.url))
mkdirSync(OUT, { recursive: true })

const only = process.argv.find((arg) => arg.startsWith("--only="))?.slice(7)
const WIDTHS = [390, 768, 1440, 1600]
const HEIGHT = { 390: 844, 768: 1024, 1440: 900, 1600: 1000 }
const variants = []
for (const width of WIDTHS) {
  for (const mode of ["light", "dark"]) {
    for (const locale of ["en", "fa"]) variants.push({ width, mode, locale, preset: "firouzeh" })
  }
}
variants.push({ width: 1440, mode: "light", locale: "en", preset: "sahara" })
variants.push({ width: 1440, mode: "dark", locale: "fa", preset: "lapis" })
variants.push({ width: 390, mode: "dark", locale: "en", preset: "noir" })
variants.push({ width: 1440, mode: "dark", locale: "en", preset: "jungle" })
variants.push({ width: 390, mode: "light", locale: "fa", preset: "fjord" })

const nameOf = (v) => `${v.width}-${v.mode}-${v.locale}${v.preset === "firouzeh" ? "" : `-${v.preset}`}`
const SHEET_COLUMNS = 3

const browser = await chromium.launch({ channel: "chrome" })
const report = []

/**
 * Chrome's full-page screenshot wraps around past 16,384 px and this page is taller than that, so the page is captured
 * as pieces: a tall viewport, scrolled with the wheel, each view written as one column of a sheet.
 */
async function capture(page, label, width) {
  const scale = width >= 1440 ? 0.62 : width >= 768 ? 0.7 : 0.9
  const columnWidth = Math.round(width * scale)
  const columnHeight = 1500
  const viewHeight = Math.round(columnHeight / scale)
  await page.setViewportSize({ width, height: viewHeight })
  await page.addStyleTag({ content: "header.sticky { position: static !important; }" })
  await page.waitForTimeout(400)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(300)
  const total = await page.evaluate(() => document.documentElement.scrollHeight)
  const pieces = []
  for (let top = 0; top < total; top += viewHeight) {
    const shot = await page.screenshot({ fullPage: false })
    pieces.push(await sharp(shot).resize({ width: columnWidth }).png().toBuffer())
    await page.mouse.wheel(0, viewHeight)
    await page.waitForTimeout(350)
  }
  const sheets = []
  for (let index = 0; index < pieces.length; index += SHEET_COLUMNS) {
    const group = pieces.slice(index, index + SHEET_COLUMNS)
    const canvas = sharp({
      create: {
        width: SHEET_COLUMNS * (columnWidth + 16),
        height: columnHeight + 36,
        channels: 3,
        background: "#888888",
      },
    })
    const title = Buffer.from(
      `<svg width="${SHEET_COLUMNS * (columnWidth + 16)}" height="30"><text x="8" y="22" font-family="monospace" font-size="20" fill="white">${label} — part ${Math.floor(index / SHEET_COLUMNS) + 1}</text></svg>`,
    )
    const composites = [{ input: title, left: 0, top: 0 }]
    group.forEach((input, column) => composites.push({ input, left: column * (columnWidth + 16) + 8, top: 34 }))
    const path = `${OUT}${label}-sheet-${String(Math.floor(index / SHEET_COLUMNS) + 1).padStart(2, "0")}.png`
    await canvas.composite(composites).png({ compressionLevel: 8 }).toFile(path)
    sheets.push(path)
  }
  return sheets
}

for (const variant of variants) {
  const name = nameOf(variant)
  if (only && !name.startsWith(only)) continue
  const context = await browser.newContext({
    viewport: { width: variant.width, height: HEIGHT[variant.width] },
    colorScheme: variant.mode,
    deviceScaleFactor: 1,
  })
  await context.addInitScript(
    ([mode, preset]) => localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode, preset }, version: 0 })),
    [variant.mode, variant.preset],
  )
  const page = await context.newPage()
  const errors = []
  const failed = []
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning")
      errors.push(`${message.type()}: ${message.text().slice(0, 300)}`)
  })
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message.slice(0, 300)}`))
  page.on("response", (response) => {
    if (response.status() >= 400) failed.push(`${response.status()} ${response.url()}`)
  })
  const path = variant.locale === "fa" ? "/fa/design-system" : "/design-system"
  await page.goto(BASE + path, { waitUntil: "networkidle", timeout: 120_000 })
  await page.evaluate(() => document.fonts.ready)

  // Scroll through with the wheel, so whileInView content has appeared and no stale frame is left (BUILD-RULES).
  const scrollHeight = await page.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y < scrollHeight; y += HEIGHT[variant.width] * 0.6) {
    await page.mouse.wheel(0, HEIGHT[variant.width] * 0.6)
    await page.waitForTimeout(220)
  }
  await page.waitForTimeout(1200)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(600)

  const overflow = await page.evaluate(() => {
    const limit = document.documentElement.clientWidth
    const scrollWidth = document.documentElement.scrollWidth
    const offenders = []
    if (scrollWidth > limit) {
      for (const element of document.querySelectorAll("body *")) {
        const rect = element.getBoundingClientRect()
        if (rect.width && (rect.right > limit + 1 || rect.left < -1)) {
          const clipped = element.closest(
            ".overflow-hidden, .overflow-x-auto, [data-slot=table-container], [data-slot=carousel-content]",
          )
          if (!clipped) offenders.push(`${element.tagName.toLowerCase()}.${String(element.className).slice(0, 50)}`)
        }
      }
    }
    return { limit, scrollWidth, offenders: offenders.slice(0, 8) }
  })

  const sheets = await capture(page, name, variant.width)
  report.push({
    name,
    errors: [...new Set(errors)],
    failed: [...new Set(failed)],
    overflow,
    sheets: sheets.length,
    height: scrollHeight,
  })
  console.log(
    `${name}: ${errors.length} console, ${failed.length} failed, overflow ${overflow.scrollWidth - overflow.limit}px, ${sheets.length} sheets`,
  )
  for (const line of [...new Set(errors)].slice(0, 6)) console.log(`   ${line}`)
  for (const line of [...new Set(failed)].slice(0, 6)) console.log(`   ${line}`)
  for (const line of overflow.offenders) console.log(`   overflow: ${line}`)
  await context.close()
}

await browser.close()
writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 2))
const bad = report.filter(
  (row) => row.errors.length || row.failed.length || row.overflow.scrollWidth > row.overflow.limit,
)
console.log(`\n${report.length} variants, ${bad.length} with a problem.`)
process.exit(bad.length ? 1 : 0)
