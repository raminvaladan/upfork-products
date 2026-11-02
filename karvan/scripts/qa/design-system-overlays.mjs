#!/usr/bin/env node
/**
 * Opens what only appears on interaction (dialog, sheet, date picker, menu, palette, toasts, coupon) and shoots each one in
 * English light and Persian dark, as one labelled sheet in .cache/qa/p1/. Needs `next start -p 6602` running.
 *
 *   node scripts/qa/design-system-overlays.mjs
 */
import { fileURLToPath } from "node:url"

import { chromium } from "@playwright/test"
import sharp from "sharp"

const BASE = "http://localhost:6602"
const OUT = fileURLToPath(new URL("../../.cache/qa/p1/", import.meta.url))

const VARIANTS = [
  {
    name: "en-light",
    path: "/design-system",
    mode: "light",
    dialog: "Dialog",
    sheet: "Sheet from the start",
    date: "Departure date",
    menu: "Menu",
    palette: "Search tours, dates and help",
    toast: "Success",
    copy: "Copy",
  },
  {
    name: "fa-dark",
    path: "/fa/design-system",
    mode: "dark",
    dialog: "پنجره",
    sheet: "پنل از ابتدا",
    date: "تاریخ حرکت",
    menu: "منو",
    palette: "جستجوی تور، تاریخ و راهنما",
    toast: "موفق",
    copy: "کپی",
  },
]

const browser = await chromium.launch({ channel: "chrome" })
const shots = []
const problems = []

for (const v of VARIANTS) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: v.mode })
  await context.addInitScript(
    (mode) => localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode, preset: "firouzeh" }, version: 0 })),
    v.mode,
  )
  const page = await context.newPage()
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`${v.name}: ${message.text().slice(0, 200)}`)
  })
  page.on("pageerror", (error) => problems.push(`${v.name}: ${error.message.slice(0, 200)}`))
  await page.goto(BASE + v.path, { waitUntil: "networkidle" })

  const shoot = async (label) => {
    await page.waitForTimeout(450)
    shots.push({ label: `${v.name} ${label}`, buffer: await page.screenshot() })
  }
  const closeAll = async () => {
    await page.keyboard.press("Escape")
    await page.waitForTimeout(350)
  }

  await page.getByRole("button", { name: v.dialog, exact: true }).click()
  await shoot("dialog")
  await closeAll()

  await page.getByRole("button", { name: v.sheet, exact: true }).click()
  await shoot("sheet start")
  await closeAll()

  await page.locator("#states").getByRole("button", { name: v.date, exact: true }).first().click()
  await page.waitForTimeout(800)
  await shoot("date picker")
  await closeAll()

  await page.getByRole("button", { name: v.menu, exact: true }).click()
  await shoot("menu")
  await closeAll()

  await page.getByRole("button", { name: v.palette }).click()
  await shoot("palette")
  await closeAll()

  await page.getByRole("button", { name: v.toast, exact: true }).click()
  await shoot("toast")
  await page.waitForTimeout(200)

  const copy = page.getByRole("button", { name: new RegExp(`^${v.copy}: SILK-15`) })
  await copy.scrollIntoViewIfNeeded()
  await copy.click()
  await page.waitForTimeout(260)
  shots.push({ label: `${v.name} coupon tearing`, buffer: await page.screenshot() })

  await context.close()
}
await browser.close()

const THUMB = { width: 800, height: 500 }
const COLUMNS = 3
const rows = Math.ceil(shots.length / COLUMNS)
const composites = []
let index = 0
for (const shot of shots) {
  const left = (index % COLUMNS) * (THUMB.width + 12) + 6
  const top = Math.floor(index / COLUMNS) * (THUMB.height + 40) + 30
  composites.push({ input: await sharp(shot.buffer).resize(THUMB).png().toBuffer(), left, top })
  composites.push({
    input: Buffer.from(
      `<svg width="${THUMB.width}" height="26"><text x="2" y="19" font-family="monospace" font-size="17" fill="white">${shot.label}</text></svg>`,
    ),
    left,
    top: top - 26,
  })
  index++
}
await sharp({
  create: {
    width: COLUMNS * (THUMB.width + 12),
    height: rows * (THUMB.height + 40) + 12,
    channels: 3,
    background: "#777777",
  },
})
  .composite(composites)
  .png({ compressionLevel: 8 })
  .toFile(`${OUT}overlays-sheet.png`)

console.log(`${shots.length} shots, ${problems.length} console problems.`)
for (const problem of problems) console.log(`  ${problem}`)
process.exit(problems.length ? 1 : 0)
