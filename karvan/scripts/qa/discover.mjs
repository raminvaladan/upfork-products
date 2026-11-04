#!/usr/bin/env node
/**
 * P4c's proof, in installed Chrome, against a server on :6602. Sheets land in .cache/qa/p4c.
 *
 *   node scripts/qa/discover.mjs scroll <path> <width> <theme> <lang> [name]   a whole-page scroll-through by mouse.wheel, one sheet
 *   node scripts/qa/discover.mjs shot <path> <width> <theme> <lang> <name>     one screen, full size
 *   node scripts/qa/discover.mjs matrix [key...]                               those at 390/768/1366/1440/1600 x light/dark x en/fa
 *   node scripts/qa/discover.mjs sweep                                         every destination and style in both languages: blanks, missing photos, sideways scroll, console errors, the hero's name fitting
 *   node scripts/qa/discover.mjs hero                                          the words on all 31 covers and 8 style photos: contrast, brightest 5% behind each, in the real page
 *   node scripts/qa/discover.mjs wizard <width> <theme> <lang>                 every step of the wizard, whole pages, one sheet
 *   node scripts/qa/discover.mjs track <width> <theme> <lang>                  every booking state's page, one sheet
 *   node scripts/qa/discover.mjs motion                                        bursts through the wizard, a countdown at zero, a coupon, the compare toggle and removal, the hero loading
 *   node scripts/qa/discover.mjs weight [baseline]                             JS, document, LCP, CLS on next start, both languages, 390 and 1440
 *
 * Every run reports sideways overflow, console errors and failed requests.
 */
import { chromium } from "@playwright/test"
import { mkdirSync, writeFileSync } from "node:fs"
import sharp from "sharp"

const BASE = process.env.BASE ?? "http://localhost:6602"
const OUT = ".cache/qa/p4c"
mkdirSync(OUT, { recursive: true })
const [mode = "matrix", ...args] = process.argv.slice(2)
const browser = await chromium.launch({ channel: "chrome" })
const problems = []

const PAGES = {
  index: "/destinations",
  flagship: "/destinations/isfahan",
  thin: "/destinations/ha-long-bay",
  longest: "/destinations/norwegian-fjords",
  style: "/travel-styles/wildlife",
  deals: "/deals",
  plan: "/plan-a-trip",
  compare: "/compare?tours=persian-heartland,kyoto-autumn-colours,swiss-alps-family",
  track: "/track-booking?samples=1",
}

const SLUGS = [
  "kyoto", "tokyo", "bali", "ha-long-bay", "maldives", "rajasthan", "kerala", "santorini", "amalfi-coast", "paris", "swiss-alps", "iceland", "norwegian-fjords", "istanbul", "cappadocia", "isfahan", "shiraz", "yazd", "dubai", "petra", "marrakech", "cairo-giza", "maasai-mara", "cape-town", "zanzibar", "machu-picchu", "patagonia", "new-york", "banff", "queenstown", "sydney",
]
const STYLES = ["adventure", "cultural", "beach", "honeymoon", "wildlife", "family", "wellness", "luxury"]

async function open({ width, height = width < 768 ? 844 : 900, theme = "light", lang = "en", reduced }) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: reduced ? "reduce" : "no-preference", hasTouch: width < 768, isMobile: width < 768, serviceWorkers: "block" })
  await context.addInitScript(
    ({ theme }) => {
      localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: theme, preset: "firouzeh" }, version: 0 }))
      localStorage.setItem("karvan-consent", JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 }))
    },
    { theme },
  )
  const page = await context.newPage()
  await (await context.newCDPSession(page)).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }] })
  const label = `${width}-${theme}-${lang}`
  page.on("console", (message) => {
    if (message.type() === "error" && !/404|ERR_FAILED|tiles\.openfreemap/.test(message.text())) problems.push(`${label}: ${message.text().slice(0, 260)}`)
  })
  page.on("pageerror", (error) => problems.push(`${label}: ${error.message.slice(0, 260)}`))
  page.on("response", (response) => {
    if (response.status() >= 500) problems.push(`${label}: ${response.status()} ${response.url().slice(0, 140)}`)
  })
  return { context, page, prefix: lang === "fa" ? "/fa" : "" }
}

const settle = async (page, ms = 500) => {
  await page.waitForLoadState("load", { timeout: 20_000 }).catch(() => undefined)
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(ms)
}

const overflow = (page, label) =>
  page
    .evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    .then((extra) => {
      if (extra > 0) problems.push(`${label}: ${extra} px sideways overflow`)
    })

async function sheet(frames, { width, name, columns }) {
  const cell = Math.min(width, Math.round(2400 / columns))
  const metas = await Promise.all(
    frames.map(async (frame) => {
      const buffer = await sharp(frame).resize({ width: cell }).jpeg({ quality: 78 }).toBuffer()
      const meta = await sharp(buffer).metadata()
      return { buffer, width: meta.width, height: meta.height }
    }),
  )
  const cellW = cell + 6
  const cellH = Math.max(...metas.map((item) => item.height)) + 6
  const rows = Math.ceil(metas.length / columns)
  await sharp({ create: { width: cellW * columns, height: cellH * rows, channels: 3, background: { r: 120, g: 120, b: 120 } } })
    .composite(metas.map((item, index) => ({ input: item.buffer, left: (index % columns) * cellW + 3, top: Math.floor(index / columns) * cellH + 3 })))
    .jpeg({ quality: 78 })
    .toFile(`${OUT}/${name}.jpg`)
  console.log(`${OUT}/${name}.jpg  ${frames.length} frames`)
}

async function scroll({ path, width, theme, lang, name, columns, seed }) {
  const { context, page, prefix } = await open({ width, theme, lang })
  if (seed) await context.addInitScript(seed)
  await page.goto(`${BASE}${prefix}${path}`)
  await settle(page, 900)
  const viewport = page.viewportSize()
  const frames = [await page.screenshot()]
  let y = 0
  await page.mouse.move(viewport.width / 2, viewport.height / 2)
  while (y + viewport.height < (await page.evaluate(() => document.documentElement.scrollHeight)) && frames.length < 40) {
    const stride = Math.round(viewport.height * 0.92)
    for (let moved = 0; moved < stride; moved += 180) {
      await page.mouse.wheel(0, 180)
      await page.waitForTimeout(40)
    }
    y += stride
    await page.waitForTimeout(650)
    frames.push(await page.screenshot())
  }
  await overflow(page, `${path} ${width}-${theme}-${lang}`)
  await context.close()
  await sheet(frames, { width, name: name ?? `${path.replace(/\W+/g, "-")}-${width}-${theme}-${lang}`, columns: columns ?? (width < 500 ? 8 : width < 1000 ? 6 : 5) })
}

async function shot({ path, width, theme, lang, name, seed, reduced }) {
  const { context, page, prefix } = await open({ width, theme, lang, reduced })
  if (seed) await context.addInitScript(seed)
  await page.goto(`${BASE}${prefix}${path}`)
  await settle(page, 1200)
  await page.screenshot({ path: `${OUT}/${name}.jpg`, type: "jpeg", quality: 82 })
  console.log(`${OUT}/${name}.jpg`)
  await overflow(page, name)
  await context.close()
}

const lum = (r, g, b) => {
  const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)

if (mode === "scroll") {
  const [path, width = "1440", theme = "light", lang = "en", name] = args
  await scroll({ path, width: Number(width), theme, lang, name })
} else if (mode === "shot") {
  const [path, width = "1440", theme = "light", lang = "en", name = "shot"] = args
  await shot({ path, width: Number(width), theme, lang, name })
} else if (mode === "matrix") {
  const keys = args.length ? args : Object.keys(PAGES)
  for (const key of keys) {
    for (const width of [390, 768, 1366, 1440, 1600]) {
      for (const theme of ["light", "dark"]) {
        for (const lang of ["en", "fa"]) await scroll({ path: PAGES[key], width, theme, lang, name: `${key}-${width}-${theme}-${lang}` })
      }
    }
  }
} else if (mode === "hero") {
  // The words on the real page, in the real scrim. Hides the words, shoots the photo under each block, and reads the brightest 5% against the words' own colour.
  const rows = []
  const odd = []
  const targets = [...SLUGS.map((slug) => `/destinations/${slug}`), ...STYLES.map((slug) => `/travel-styles/${slug}`)]
  for (const width of [1440, 390]) {
    for (const lang of ["en", "fa"]) {
      for (const theme of ["light", "dark"]) {
        const { context, page, prefix } = await open({ width, theme, lang, reduced: true })
        for (const path of targets) {
          const read = async () => {
          const found = []
          await page.goto(`${BASE}${prefix}${path}`)
          await settle(page, 350)
          await page.waitForFunction(() => {
            const img = document.querySelector("[data-dest-hero] img, [data-style-hero] img")
            return !img || (img.complete && img.naturalWidth > 64 && !img.src.startsWith("data:"))
          })
          const boxes = await page.evaluate(() => {
            const out = []
            for (const element of document.querySelectorAll("[data-hero-word]")) {
              const range = document.createRange()
              range.selectNodeContents(element)
              const box = range.getBoundingClientRect()
              out.push({ kind: element.tagName === "H1" ? "name" : element.tagName === "NAV" ? "crumbs" : "text", x: box.left, y: box.top, width: box.width, height: box.height, color: getComputedStyle(element).color })
            }
            return out
          })
          await page.addStyleTag({ content: "*{transition:none!important}[data-hero-word]{color:transparent!important}[data-hero-word] *{visibility:hidden!important}.dest-hero-cta,.dest-hero-row .glass{visibility:hidden!important}" })
          // Until they've really gone. A fixed wait now and then read the words against themselves, about 1.0 (docs/LESSONS.md, P4c.29).
          await page.waitForFunction(() => [...document.querySelectorAll("[data-hero-word]")].every((node) => getComputedStyle(node).color === "rgba(0, 0, 0, 0)"))
          await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
          const buffer = await page.screenshot()
          const { data, info } = await sharp(buffer).raw().toBuffer({ resolveWithObject: true })
          const fg = await page.evaluate(() => {
            const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
            probe.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--night-foreground").trim()
            probe.fillRect(0, 0, 1, 1)
            return [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3)
          })
          const dpr = info.width / (await page.evaluate(() => innerWidth))
          for (const box of boxes) {
            const values = []
            for (let y = Math.max(0, Math.round(box.y * dpr)); y < Math.min(info.height, Math.round((box.y + box.height) * dpr)); y += 2) {
              for (let x = Math.max(0, Math.round(box.x * dpr)); x < Math.min(info.width, Math.round((box.x + box.width) * dpr)); x += 2) {
                const at = (y * info.width + x) * info.channels
                values.push(lum(data[at], data[at + 1], data[at + 2]))
              }
            }
            if (values.length === 0) continue
            values.sort((a, b) => a - b)
            const bg = values[Math.floor(values.length * 0.95)]
            found.push({ path, width, lang, theme, kind: box.kind, ratio: ratio(lum(...fg), bg) })
          }
          return { found, buffer }
          }
          const under = (list) => list.filter((row) => row.ratio < (row.kind === "name" ? 3 : 4.5))
          let { found, buffer } = await read()
          if (under(found).length > 0) {
            // Don't explain a low reading away and don't keep it: keep the picture it came from, then read the same page again. Both go in the report.
            const name = `hero-odd-${odd.length + 1}`
            writeFileSync(`${OUT}/${name}.png`, buffer)
            const first = under(found).map((row) => `${row.kind} ${row.ratio.toFixed(2)}`).join(", ")
            ;({ found, buffer } = await read())
            const again = under(found).map((row) => `${row.kind} ${row.ratio.toFixed(2)}`).join(", ") || "all clear"
            odd.push({ name, path, width, lang, theme, first, again })
          }
          rows.push(...found)
        }
        await context.close()
      }
    }
  }
  const worst = {}
  for (const row of rows) {
    const key = `${row.kind}`
    if (!worst[key] || row.ratio < worst[key].ratio) worst[key] = row
  }
  console.log("first readings that came back low, read again:", JSON.stringify(odd, null, 1))
  console.log("measured", rows.length, "blocks")
  console.log(JSON.stringify(worst, null, 1))
  console.log("under 3:1 (name) or 4.5:1 (text):", rows.filter((row) => row.ratio < (row.kind === "name" ? 3 : 4.5)).map((row) => `${row.path} ${row.width} ${row.lang} ${row.theme} ${row.kind} ${row.ratio.toFixed(2)}`))
} else if (mode === "sweep") {
  // All the destinations and styles in both languages at both widths: no console error, blank section, missing photo or sideways scroll, and the hero's name fits on its line.
  let loads = 0
  const targets = [...SLUGS.map((slug) => `/destinations/${slug}`), ...STYLES.map((slug) => `/travel-styles/${slug}`)]
  const worstName = { en: 0, fa: 0 }
  for (const width of [1440, 390]) {
    for (const lang of ["en", "fa"]) {
      const { context, page, prefix } = await open({ width, lang })
      for (const path of targets) {
        const label = `${path} ${width} ${lang}`
        const response = await page.goto(`${BASE}${prefix}${path}`)
        loads += 1
        if (response?.status() !== 200) problems.push(`${label}: status ${response?.status()}`)
        await page.locator(".dest-name").first().waitFor({ state: "visible", timeout: 30_000 })
        await settle(page, 120)
        await overflow(page, label)
        const found = await page.evaluate(() => {
          const out = []
          const text = document.body.innerText
          for (const bad of ["undefined", "NaN", "null", "[object", "MISSING_MESSAGE", "destinations.ui", "plan.ui"]) if (text.includes(bad)) out.push(`leftover "${bad}"`)
          for (const heading of document.querySelectorAll("main section h2")) {
            const section = heading.closest("section")
            if (section && section.innerText.trim().length < heading.innerText.trim().length + 20) out.push(`thin section: ${heading.innerText.slice(0, 50)}`)
          }
          for (const box of document.querySelectorAll("main [data-karvan-image]")) if (!box.querySelector("img")) out.push(`image box with no picture`)
          const name = document.querySelector(".dest-name")
          const range = document.createRange()
          range.selectNodeContents(name)
          const lines = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size
          const box = range.getBoundingClientRect()
          const parent = name.parentElement.getBoundingClientRect()
          return { out, lines, nameSize: parseFloat(getComputedStyle(name).fontSize), nameWidth: box.width, room: parent.width - parseFloat(getComputedStyle(name.parentElement).paddingInlineStart) * 2, tracking: getComputedStyle(name).letterSpacing }
        })
        for (const item of found.out) problems.push(`${label}: ${item}`)
        if (found.lines > 1) problems.push(`${label}: the name takes ${found.lines} lines at ${found.nameSize}px`)
        if (found.nameWidth > found.room + 1) problems.push(`${label}: the name is ${Math.round(found.nameWidth)} wide in ${Math.round(found.room)}`)
        if (lang === "fa" && found.tracking !== "normal" && found.tracking !== "0px") problems.push(`${label}: Persian name tracking ${found.tracking}`)
        worstName[lang] = Math.max(worstName[lang], found.nameWidth / found.room)
      }
      await context.close()
    }
  }
  console.log("page loads", loads, "fullest name line (share of the row):", worstName)
} else if (mode === "weight") {
  const baseline = Number(args[0] ?? 289.2)
  for (const [path, label] of [
    ["/destinations", "index en"],
    ["/fa/destinations", "index fa"],
    ["/destinations/isfahan", "dest en"],
    ["/fa/destinations/isfahan", "dest fa"],
    ["/travel-styles/wildlife", "style en"],
    ["/fa/travel-styles/wildlife", "style fa"],
    ["/deals", "deals en"],
    ["/fa/deals", "deals fa"],
    ["/plan-a-trip", "plan en"],
    ["/fa/plan-a-trip", "plan fa"],
    ["/compare", "compare en"],
    ["/fa/compare", "compare fa"],
    ["/track-booking", "track en"],
    ["/fa/track-booking", "track fa"],
  ]) {
    for (const width of [1440, 390]) {
      const context = await browser.newContext({ viewport: { width, height: width < 768 ? 844 : 900 }, hasTouch: width < 768, isMobile: width < 768 })
      await context.addInitScript(() => {
        localStorage.setItem("karvan-consent", JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 }))
        window.__lcp = 0
        window.__cls = 0
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) window.__lcp = entry.startTime
        }).observe({ type: "largest-contentful-paint", buffered: true })
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__cls += entry.value
        }).observe({ type: "layout-shift", buffered: true })
      })
      const page = await context.newPage()
      // Warm: a first visit lets the optimizer have the images ready; the second is what's measured.
      await page.goto(`${BASE}${path}`, { waitUntil: "load" })
      await page.waitForTimeout(800)
      const cdp = await context.newCDPSession(page)
      await cdp.send("Network.enable")
      await cdp.send("Network.setCacheDisabled", { cacheDisabled: true })
      const sizes = new Map()
      const types = new Map()
      cdp.on("Network.responseReceived", (event) => types.set(event.requestId, { type: event.type, url: event.response.url }))
      cdp.on("Network.loadingFinished", (event) => sizes.set(event.requestId, event.encodedDataLength))
      await page.goto(`${BASE}${path}`, { waitUntil: "load" })
      await page.waitForTimeout(1800)
      const result = await page.evaluate(() => ({ lcp: Math.round(window.__lcp), cls: window.__cls }))
      let js = 0
      let doc = 0
      const big = []
      for (const [id, size] of sizes) {
        const info = types.get(id)
        if (!info) continue
        if (info.type === "Script") {
          js += size
          if (size > 40_000) big.push(`${(size / 1024).toFixed(0)}K ${info.url.split("/").pop()}`)
        }
        if (info.type === "Document") doc += size
      }
      console.log(`${label.padEnd(12)} ${width}  js +${(js / 1024 - baseline).toFixed(1).padStart(6)}  (${(js / 1024).toFixed(1)})  doc ${(doc / 1024).toFixed(1).padStart(6)}  LCP ${String(result.lcp).padStart(5)}  CLS ${result.cls.toFixed(5)}`)
      await context.close()
    }
  }
} else if (mode === "wizard") {
  // Every step, full size, at a phone and a wide screen.
  const [width = "1440", theme = "light", lang = "en"] = args
  const { context, page, prefix } = await open({ width: Number(width), theme, lang })
  await page.goto(`${BASE}${prefix}/plan-a-trip`)
  await settle(page, 700)
  const frames = [await page.screenshot({ fullPage: true })]
  const next = page.locator("[data-plan-next]")
  await page.locator("[data-place]").first().click()
  frames.push(await page.screenshot({ fullPage: true }))
  await next.click()
  await page.waitForTimeout(400)
  await page.locator("[data-plan-step='when'] input[type='radio']").nth(1).check()
  await page.locator("[data-month-chip]").nth(2).click()
  frames.push(await page.screenshot({ fullPage: true }))
  await next.click()
  await page.waitForTimeout(400)
  frames.push(await page.screenshot({ fullPage: true }))
  await next.click()
  await page.waitForTimeout(400)
  await page.locator("[data-plan-step='style'] [aria-pressed]").first().click()
  frames.push(await page.screenshot({ fullPage: true }))
  await next.click()
  await page.waitForTimeout(400)
  await page.locator("[data-plan-next]").click()
  await page.waitForTimeout(300)
  frames.push(await page.screenshot({ fullPage: true }))
  await page.locator("[data-field='budget']").fill("3000")
  await next.click()
  await page.waitForTimeout(400)
  await page.locator("[data-plan-step='stay'] input[type='radio']").nth(1).check()
  frames.push(await page.screenshot({ fullPage: true }))
  await next.click()
  await page.waitForTimeout(400)
  frames.push(await page.screenshot({ fullPage: true }))
  await next.click()
  await page.waitForTimeout(400)
  frames.push(await page.screenshot({ fullPage: true }))
  await page.locator("[data-field='name']").fill("Jane Doe")
  await page.locator("[data-field='email']").fill("jane@example.com")
  await next.click()
  await page.locator("[data-plan-success]").waitFor()
  await page.waitForTimeout(400)
  frames.push(await page.screenshot({ fullPage: true }))
  await overflow(page, "wizard")
  await context.close()
  await sheet(frames, { width: Number(width), name: `wizard-${width}-${theme}-${lang}`, columns: Number(width) < 500 ? 5 : 4 })
} else if (mode === "track") {
  // Every state's page.
  const [width = "1440", theme = "light", lang = "en"] = args
  const { context, page, prefix } = await open({ width: Number(width), theme, lang })
  const frames = []
  await page.goto(`${BASE}${prefix}/track-booking?samples=1`)
  await page.locator("[data-sample]").first().waitFor({ timeout: 30_000 })
  frames.push(await page.screenshot({ fullPage: true }))
  const ids = await page.locator("[data-sample]").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-sample")))
  for (const id of ids) {
    await page.goto(`${BASE}${prefix}/track-booking?samples=1`)
    await page.locator(`[data-sample="${id}"]`).click()
    await page.locator("[data-track-status]").waitFor()
    await page.waitForTimeout(500)
    frames.push(await page.screenshot({ fullPage: true }))
    await page.locator("[data-track-leave]").click()
  }
  await overflow(page, "track")
  await context.close()
  await sheet(frames, { width: Number(width), name: `track-${width}-${theme}-${lang}`, columns: Number(width) < 500 ? 6 : 4 })
} else if (mode === "motion") {
  // Frames through what moves: each is a burst of screenshots, looked at on one sheet.
  const burst = async (page, count, gap = 40) => {
    const frames = []
    for (let index = 0; index < count; index += 1) {
      frames.push(await page.screenshot())
      if (gap) await page.waitForTimeout(gap)
    }
    return frames
  }
  const slow = (page) => page.addStyleTag({ content: ".plan-step{animation-duration:900ms!important}.plan-route-line{transition-duration:1400ms!important}" })
  {
    // The wizard's step change and the route line.
    const { context, page } = await open({ width: 1440, theme: "light" })
    await page.goto(`${BASE}/plan-a-trip`)
    await settle(page, 500)
    await slow(page)
    await page.locator("[data-place='kyoto']").click()
    await page.locator("[data-plan-next]").click()
    await sheet(await burst(page, 8, 60), { width: 1440, name: "motion-wizard", columns: 4 })
    await context.close()
  }
  {
    // A countdown crossing zero: the first deal's date comes from the page, then a second page opens with the clock just before it.
    const { context, page } = await open({ width: 1440, theme: "dark", lang: "fa" })
    await page.goto(`${BASE}/fa/deals?kind=flash`)
    await settle(page, 300)
    const id = await page.locator("[data-deal-sale]").first().getAttribute("data-deal-sale")
    const match = /_([0-9]{4})([0-9]{2})([0-9]{2})$/.exec(id ?? "")
    if (!match) throw new Error(`no date in ${id}`)
    const closes = Date.parse(`${match[1]}-${match[2]}-${match[3]}T00:00:00+03:00`)
    await context.close()
    const later = await open({ width: 1440, theme: "dark", lang: "fa" })
    await later.page.clock.install({ time: new Date(closes - 3500) })
    await later.page.goto(`${BASE}/fa/deals?kind=flash`)
    await settle(later.page, 200)
    const frames = []
    for (let index = 0; index < 8; index += 1) {
      frames.push(await later.page.screenshot({ clip: { x: 0, y: 360, width: 1440, height: 420 } }))
      await later.page.clock.runFor(1000)
    }
    await sheet(frames, { width: 1440, name: "motion-countdown", columns: 4 })
    await later.context.close()
  }
  {
    // A coupon tearing.
    const { context, page } = await open({ width: 1440, theme: "light" })
    await page.goto(`${BASE}/deals`)
    await settle(page, 500)
    const coupon = page.locator("[data-coupon-wallet] [data-ticket-coupon]").first()
    await coupon.scrollIntoViewIfNeeded()
    await page.waitForTimeout(500)
    await coupon.locator(".ticket-coupon-stub").click()
    await sheet(await burst(page, 8, 60), { width: 1440, name: "motion-coupon", columns: 4 })
    await context.close()
  }
  {
    // The compare toggle, then a column being removed.
    const { context, page } = await open({ width: 1440, theme: "light" })
    await page.goto(`${BASE}${PAGES.compare}`)
    await settle(page, 900)
    // One frame before the click: the rows change at once, so every frame after it is the end state.
    const before = await burst(page, 1, 0)
    await page.locator("[data-differences]").click()
    const toggle = [...before, ...(await burst(page, 3, 60))]
    await page.locator("[data-remove-tour='tr-kyoto-autumn-colours']").click()
    await sheet([...toggle, ...(await burst(page, 8, 30))], { width: 1440, name: "motion-compare", columns: 4 })
    await context.close()
  }
  {
    // The destination hero loading, on a cold cache.
    const { context, page } = await open({ width: 1440, theme: "dark" })
    await (await context.newCDPSession(page)).send("Network.setCacheDisabled", { cacheDisabled: true })
    const frames = []
    const running = page.goto(`${BASE}/destinations/santorini`, { waitUntil: "commit" })
    await running
    for (let index = 0; index < 8; index += 1) {
      frames.push(await page.screenshot())
      await page.waitForTimeout(80)
    }
    await sheet(frames, { width: 1440, name: "motion-hero", columns: 4 })
    await context.close()
  }
}

await browser.close()
if (problems.length) {
  console.log(`\n${problems.length} problem(s):`)
  for (const problem of [...new Set(problems)].slice(0, 80)) console.log(`  ${problem}`)
} else console.log("no console error, failed request or sideways scroll")
