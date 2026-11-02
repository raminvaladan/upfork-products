#!/usr/bin/env node
/**
 * P3's contact sheets, in installed Chrome, against the fixture build on :6602 (see scripts/run-fixtures.mjs).
 *
 *   node scripts/qa/shell.mjs base       the holding page and the long page, top and scrolled, every width x mode x language
 *   node scripts/qa/shell.mjs overlays   menus, palette, concierge, mobile sheet and the rest, in en-light and fa-dark, 1440 and 1366
 *   node scripts/qa/shell.mjs photos     the header over the brightest and the hero photographs, in all six presets and both modes
 *
 * Sheets land in .cache/qa/p3. Each run also prints sideways overflow, console errors and failed requests.
 */
import { chromium } from "@playwright/test"
import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import sharp from "sharp"

const BASE = "http://localhost:6602"
const OUT = ".cache/qa/p3"
mkdirSync(OUT, { recursive: true })
const mode = process.argv[2] ?? "base"

const browser = await chromium.launch({ channel: "chrome" })
const problems = []

async function open({ width, height, theme = "light", lang = "en", preset = "firouzeh", role, reduced, consent = true, glass = true }) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: reduced ? "reduce" : "no-preference", hasTouch: width < 768, isMobile: width < 768 })
  await context.addInitScript(
    ({ theme, preset, role, consent }) => {
      localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: theme, preset }, version: 0 }))
      if (role) localStorage.setItem("karvan-role", JSON.stringify({ state: { role }, version: 0 }))
      if (consent) localStorage.setItem("karvan-consent", JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 }))
    },
    { theme, preset, role, consent },
  )
  const page = await context.newPage()
  // Windows' "Transparency effects" is off on this laptop, and Chrome reports that as prefers-reduced-transparency: reduce, so without
  // this every shot shows the solid fallback instead of the glass (docs/LESSONS.md, P3.16).
  await (await context.newCDPSession(page)).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: glass ? "no-preference" : "reduce" }] })
  const label = `${width}-${theme}-${lang}`
  page.on("console", (message) => {
    if (message.type() === "error" && !/404/.test(message.text())) problems.push(`${label}: ${message.text().slice(0, 200)}`)
  })
  page.on("pageerror", (error) => problems.push(`${label}: ${error.message.slice(0, 200)}`))
  page.on("response", (response) => {
    if (response.status() >= 500) problems.push(`${label}: ${response.status()} ${response.url()}`)
  })
  return { context, page, prefix: lang === "fa" ? "/fa" : "" }
}

const overflow = (page, label) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).then((extra) => {
    if (extra > 0) problems.push(`${label}: ${extra} px sideways overflow`)
  })

async function settle(page, ms = 500) {
  await page.waitForLoadState("networkidle").catch(() => undefined)
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(ms)
}

/** One way only, then lets the glide finish: reading scrollY mid-glide overshoots, and the correction back up would reveal the header. */
async function wheelTo(page, y) {
  const now = await page.evaluate(() => window.scrollY)
  let left = y - now
  while (Math.abs(left) > 1) {
    const step = Math.sign(left) * Math.min(400, Math.abs(left))
    await page.mouse.wheel(0, step)
    left -= step
    await page.waitForTimeout(50)
  }
  await page.waitForTimeout(1200)
}

async function sheet(name, shots, { columns = 4, cell = 480 } = {}) {
  const rows = []
  for (const shot of shots) {
    const image = sharp(shot.buffer)
    const meta = await image.metadata()
    const height = Math.round((meta.height / meta.width) * cell)
    rows.push({ buffer: await image.resize(cell, height).png().toBuffer(), height, label: shot.label })
  }
  const heights = []
  for (let i = 0; i < rows.length; i += columns) heights.push(Math.max(...rows.slice(i, i + columns).map((row) => row.height)) + 26)
  const width = columns * (cell + 8) + 8
  const total = heights.reduce((sum, value) => sum + value + 8, 8)
  const composites = []
  let y = 8
  heights.forEach((rowHeight, rowIndex) => {
    rows.slice(rowIndex * columns, rowIndex * columns + columns).forEach((row, column) => {
      const x = 8 + column * (cell + 8)
      composites.push({ input: Buffer.from(`<svg width="${cell}" height="24"><text x="2" y="17" font-family="Segoe UI" font-size="15" fill="#222">${row.label}</text></svg>`), left: x, top: y })
      composites.push({ input: row.buffer, left: x, top: y + 24 })
    })
    y += rowHeight + 8
  })
  const file = path.join(OUT, `${name}.jpg`)
  await sharp({ create: { width, height: total, channels: 3, background: "#e9e6df" } }).composite(composites).jpeg({ quality: 80 }).toFile(file)
  console.log("sheet", file, shots.length)
}

const widths = [
  [390, 844],
  [768, 1024],
  [1440, 900],
  [1600, 1000],
]

if (mode === "base") {
  for (const [width, height] of widths) {
    const shots = []
    for (const theme of ["light", "dark"]) {
      for (const lang of ["en", "fa"]) {
        const label = `${width}-${theme}-${lang}`
        const { context, page, prefix } = await open({ width, height, theme, lang })
        await page.goto(`${BASE}${prefix}/`)
        await settle(page)
        await overflow(page, `${label} holding`)
        shots.push({ label: `${label} holding`, buffer: await page.screenshot() })
        await page.goto(`${BASE}${prefix}/fixtures/long?photo=hero-3`)
        await settle(page)
        await overflow(page, `${label} long`)
        shots.push({ label: `${label} top`, buffer: await page.screenshot() })
        await wheelTo(page, height * 1.3)
        shots.push({ label: `${label} hidden`, buffer: await page.screenshot() })
        await page.mouse.wheel(0, -160)
        await page.waitForTimeout(600)
        shots.push({ label: `${label} scrolled`, buffer: await page.screenshot() })
        await wheelTo(page, await page.evaluate(() => document.documentElement.scrollHeight))
        await settle(page, 800)
        await overflow(page, `${label} footer`)
        shots.push({ label: `${label} footer`, buffer: await page.screenshot() })
        await context.close()
      }
    }
    await sheet(`base-${width}`, shots, { columns: 5, cell: width < 500 ? 240 : 380 })
  }
}

const OVERLAYS = [
  { name: "menu-destinations", run: async (page) => { await page.locator('[data-menu-trigger="destinations"]').click(); await page.locator("[data-mega-item]").first().waitFor(); } },
  { name: "menu-tours", run: async (page) => { await page.locator('[data-menu-trigger="tours"]').click(); await page.locator("[data-mega-item]").first().waitFor(); } },
  { name: "menu-styles", run: async (page) => { await page.locator('[data-menu-trigger="styles"]').click(); await page.locator("[data-mega-item]").first().waitFor(); } },
  { name: "palette", run: async (page) => { await page.keyboard.press("Control+k"); await page.locator("[data-palette]").waitFor(); await page.waitForTimeout(900); } },
  { name: "palette-typed", run: async (page, lang) => { await page.keyboard.press("Control+k"); await page.locator("[data-palette]").waitFor(); await page.keyboard.type(lang === "fa" ? "کیوتو" : "kyoto"); await page.waitForTimeout(700); } },
  { name: "concierge", run: async (page) => { await page.locator("[data-concierge-trigger]").click(); await page.locator("[data-concierge-suggestion]").first().click(); await page.locator("[data-concierge-tours]").waitFor(); await page.waitForTimeout(1600); } },
  { name: "locale", run: async (page) => { await page.locator('[data-popover-trigger="locale"]').click(); await page.locator("[data-locale-panel]").waitFor(); } },
  { name: "wishlist-empty", run: async (page) => { await page.locator('[data-popover-trigger="wishlist"]').click(); await page.waitForTimeout(500); } },
  { name: "app", run: async (page) => { await page.locator('[data-popover-trigger="app"]').click(); await page.locator("[data-app-panel] svg").first().waitFor(); await page.waitForTimeout(300); } },
  { name: "demo", run: async (page) => { await page.locator("[data-demo-trigger]").click(); await page.locator("[data-demo-navigator]").waitFor(); await page.waitForTimeout(400); } },
  { name: "customizer", run: async (page) => { await page.keyboard.press("Control+k"); await page.locator("[data-palette]").waitFor(); await page.locator('[data-value*="action customize"], [cmdk-item]:has(svg.lucide-palette)').first().click(); await page.locator("[data-customizer]").waitFor(); await page.waitForTimeout(400); } },
  { name: "console-where", run: async (page) => { await page.locator('[data-search-field="where"]').click(); await page.locator('[data-search-panel="where"]').waitFor(); await page.waitForTimeout(700); } },
  { name: "console-when", run: async (page) => { await page.locator('[data-search-field="when"]').click(); await page.locator('[data-search-panel="when"] table').first().waitFor({ timeout: 15000 }); await page.waitForTimeout(400); } },
  { name: "console-who", run: async (page) => { await page.locator('[data-search-field="who"]').click(); await page.locator('[data-search-panel="who"]').waitFor(); await page.waitForTimeout(300); } },
  { name: "console-style", run: async (page) => { await page.locator('[data-search-field="style"]').click(); await page.locator('[data-search-panel="style"]').waitFor(); await page.waitForTimeout(300); } },
]

const MOBILE_OVERLAYS = [
  { name: "mobile-menu", run: async (page) => { await page.locator("[data-mobile-menu-trigger]").click(); await page.locator("[data-mobile-menu]").waitFor(); await page.waitForTimeout(500); } },
  { name: "palette", run: async (page) => { await page.locator("[data-palette-trigger]").click(); await page.locator("[data-palette]").waitFor(); await page.waitForTimeout(800); } },
  { name: "concierge", run: async (page) => { await page.locator("[data-concierge-trigger]").click(); await page.locator("[data-concierge-suggestion]").first().click(); await page.locator("[data-concierge-tours]").waitFor(); await page.waitForTimeout(1600); } },
  { name: "demo", run: async (page) => { await page.locator("[data-demo-trigger]").click(); await page.locator("[data-demo-navigator]").waitFor(); await page.waitForTimeout(400); } },
  { name: "console-where", run: async (page) => { await page.locator('[data-search-field="where"]').click(); await page.locator('[data-search-panel="where"]').waitFor(); await page.waitForTimeout(700); } },
  { name: "console-when", run: async (page) => { await page.locator('[data-search-field="when"]').click(); await page.locator('[data-search-panel="when"] table').first().waitFor({ timeout: 15000 }); await page.waitForTimeout(400); } },
  { name: "console-who", run: async (page) => { await page.locator('[data-search-field="who"]').click(); await page.locator('[data-search-panel="who"]').waitFor(); await page.waitForTimeout(300); } },
]

if (mode === "overlays") {
  for (const [variant, config] of [
    ["1440-en-light", { width: 1440, height: 900, theme: "light", lang: "en" }],
    ["1440-fa-dark", { width: 1440, height: 900, theme: "dark", lang: "fa" }],
    ["1366-en-light", { width: 1366, height: 768, theme: "light", lang: "en" }],
    ["1366-fa-dark", { width: 1366, height: 768, theme: "dark", lang: "fa" }],
  ]) {
    const shots = []
    for (const overlay of OVERLAYS) {
      const { context, page, prefix } = await open(config)
      await page.goto(`${BASE}${prefix}/fixtures/long?photo=hero-2`)
      await settle(page, 300)
      try {
        await overlay.run(page, config.lang)
      } catch (error) {
        problems.push(`${variant} ${overlay.name}: ${error.message.slice(0, 160)}`)
      }
      await settle(page, 200)
      await overflow(page, `${variant} ${overlay.name}`)
      shots.push({ label: `${variant} ${overlay.name}`, buffer: await page.screenshot() })
      await context.close()
    }
    await sheet(`overlays-${variant}`, shots, { columns: 3, cell: 640 })
  }
  for (const [variant, config] of [
    ["390-en-light", { width: 390, height: 844, theme: "light", lang: "en" }],
    ["390-fa-dark", { width: 390, height: 844, theme: "dark", lang: "fa" }],
  ]) {
    const shots = []
    for (const overlay of MOBILE_OVERLAYS) {
      const { context, page, prefix } = await open(config)
      await page.goto(`${BASE}${prefix}/fixtures/long?photo=hero-2`)
      await settle(page, 300)
      try {
        await overlay.run(page, config.lang)
      } catch (error) {
        problems.push(`${variant} ${overlay.name}: ${error.message.slice(0, 160)}`)
      }
      await settle(page, 200)
      await overflow(page, `${variant} ${overlay.name}`)
      shots.push({ label: `${variant} ${overlay.name}`, buffer: await page.screenshot() })
      await context.close()
    }
    await sheet(`overlays-${variant}`, shots, { columns: 7, cell: 300 })
  }
}

if (mode === "photos") {
  const photos = ["hero-1", "hero-2", "hero-3", "hero-4", "hero-6", "dest-ha-long-bay-street", "journal-inca-trail-and-altitude-packing", "dest-new-york-landmark", "dest-iceland-nature", "activity-balloon-cappadocia"]
  const presets = ["firouzeh", "lapis", "sahara", "fjord", "jungle", "noir"]
  const results = []
  const shots = []
  for (const preset of presets) {
    for (const theme of ["light", "dark"]) {
      const { context, page } = await open({ width: 1440, height: 800, theme, preset })
      for (const photo of photos) {
        await page.goto(`${BASE}/fixtures/long?photo=${photo}&console=off`)
        await page.locator(`[data-photo="${photo}"] img`).first().waitFor()
        await page.waitForFunction(() => [...document.querySelectorAll("[data-fixture-hero] img")].every((img) => img.complete && img.naturalWidth > 0))
        await page.waitForTimeout(700)
        if (preset === "firouzeh" && theme === "light") shots.push({ label: `${photo}`, buffer: await page.screenshot({ clip: { x: 0, y: 0, width: 1440, height: 180 } }) })
        // Read the pixels behind each piece of text in the bar: hide the text, photograph the bar, measure the brightest 5% against its colour.
        const boxes = await page.evaluate(() => {
          const header = document.querySelector("[data-site-header]")
          const rect = (element) => {
            const box = element.getBoundingClientRect()
            return { x: box.x, y: box.y, width: box.width, height: box.height }
          }
          const color = getComputedStyle(header).color
          const items = [...header.querySelectorAll("button, a")].filter((element) => element.offsetParent !== null && getComputedStyle(element).color === color)
          return { color, boxes: items.map(rect).filter((box) => box.width > 0 && box.y < 100) }
        })
        await page.addStyleTag({ content: "[data-site-header] .site-header__row{visibility:hidden}.announcement{visibility:hidden}" })
        const shot = await page.screenshot({ clip: { x: 0, y: 0, width: 1440, height: 120 } })
        const { data, info } = await sharp(shot).removeAlpha().raw().toBuffer({ resolveWithObject: true })
        const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
        const L = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
        const fg = await page.evaluate((value) => {
          const canvas = document.createElement("canvas").getContext("2d")
          canvas.fillStyle = value
          canvas.fillRect(0, 0, 1, 1)
          return [...canvas.getImageData(0, 0, 1, 1).data].slice(0, 3)
        }, boxes.color)
        const lfg = L(...fg)
        let worst = Infinity
        for (const box of boxes.boxes) {
          const lums = []
          for (let y = Math.floor(box.y + 8); y < Math.min(info.height, box.y + box.height - 8); y++) {
            for (let x = Math.floor(box.x); x < box.x + box.width; x += 2) {
              const at = (y * info.width + x) * 3
              lums.push(L(data[at], data[at + 1], data[at + 2]))
            }
          }
          if (!lums.length) continue
          lums.sort((a, b) => a - b)
          const bright = lums[Math.floor(lums.length * 0.95)]
          worst = Math.min(worst, (Math.max(lfg, bright) + 0.05) / (Math.min(lfg, bright) + 0.05))
        }
        results.push({ preset, theme, photo, worst: Number(worst.toFixed(2)) })
      }
      await context.close()
    }
  }
  // A positive control: pure white behind the bar must come out at what the arithmetic says, 4.57:1 in Fjord light (`pnpm check:contrast`).
  {
    const { context, page } = await open({ width: 1440, height: 800, theme: "light", preset: "fjord" })
    await page.goto(`${BASE}/fixtures/long?photo=hero-1&console=off`)
    await page.waitForLoadState("networkidle")
    await page.waitForTimeout(500)
    await page.addStyleTag({ content: "[data-fixture-hero] *{visibility:hidden!important}[data-fixture-hero]{background:#fff!important}.site-header__row,.announcement{visibility:hidden}" })
    await page.waitForTimeout(500)
    const { data, info } = await sharp(await page.screenshot({ clip: { x: 0, y: 0, width: 1440, height: 120 } })).removeAlpha().raw().toBuffer({ resolveWithObject: true })
    const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
    const at = (75 * info.width + 700) * 3
    const bright = 0.2126 * lin(data[at]) + 0.7152 * lin(data[at + 1]) + 0.0722 * lin(data[at + 2])
    console.log("CONTROL pure white behind the bar:", [data[at], data[at + 1], data[at + 2]].join(","), "ratio", ((0.89 + 0.05) / (bright + 0.05)).toFixed(2))
    await context.close()
  }
  const lowest = results.reduce((a, b) => (a.worst < b.worst ? a : b))
  console.log("HEADER_CONTRAST", results.length, "pairs; lowest", JSON.stringify(lowest), "under 4.5:", results.filter((row) => row.worst < 4.5).length)
  writeFileSync(path.join(OUT, "header-contrast.json"), JSON.stringify(results, null, 2))
  await sheet("photos-header", shots, { columns: 2, cell: 800 })
}

// The morph, frame by frame, over a bright photograph: every CSS transition paused at the same point. Nothing may jump between two frames.
if (mode === "morph") {
  for (const [name, theme, prefix] of [["en-light", "light", ""], ["fa-dark", "dark", "/fa"]]) {
    const { context, page } = await open({ width: 1440, height: 800, theme })
    await page.goto(`${BASE}${prefix}/fixtures/long?photo=dest-new-york-landmark&console=off`)
    await settle(page, 800)
    const shots = []
    for (const percent of [0, 20, 40, 60, 80, 100]) {
      await page.evaluate((fraction) => {
        const header = document.querySelector("[data-site-header]")
        if (!header.hasAttribute("data-scrolled")) header.setAttribute("data-scrolled", "")
        for (const animation of document.getAnimations()) {
          if (!header.contains(animation.effect?.target)) continue
          animation.pause()
          animation.currentTime = animation.effect.getComputedTiming().duration * fraction
        }
      }, percent / 100)
      await page.waitForTimeout(120)
      shots.push({ label: `${name} ${percent}%`, buffer: await page.screenshot({ clip: { x: 0, y: 0, width: 1440, height: 190 } }) })
    }
    await sheet(`morph-${name}`, shots, { columns: 2, cell: 900 })
    await context.close()
  }
  const { context, page } = await open({ width: 1366, height: 768, theme: "dark", lang: "fa" })
  await page.goto(`${BASE}/fa/fixtures/long?photo=hero-2`)
  await settle(page, 300)
  await page.locator('[data-menu-trigger="tours"]').click()
  await page.locator("#mega-viewport a").first().waitFor()
  await settle(page, 1200)
  await page.screenshot({ path: path.join(OUT, "menu-tours-fa-dark.png") })
  await context.close()
}

await browser.close()
console.log(problems.length ? `PROBLEMS ${problems.length}\n${problems.slice(0, 60).join("\n")}` : "no problems")
