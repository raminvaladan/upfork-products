#!/usr/bin/env node
/**
 * P4b's proof, in installed Chrome, against a server on :6602. Sheets land in .cache/qa/p4b.
 *
 *   node scripts/qa/tours.mjs scroll <path> <width> <theme> <lang> [name]   a whole-page scroll-through by mouse.wheel, one sheet
 *   node scripts/qa/tours.mjs matrix [flagship|generated|listing|grid|map]   those at 390/768/1366/1440/1600 x light/dark x en/fa
 *   node scripts/qa/tours.mjs shot <path> <width> <theme> <lang> <name>     one screen, full size
 *   node scripts/qa/tours.mjs weight                                        JS, document, LCP, CLS on next start, both languages, 390 and 1440
 *   node scripts/qa/tours.mjs sweep                                         every tour in both languages: blank sections, missing photos, sideways scroll, console errors
 *
 * Every run reports sideways overflow, console errors and failed requests.
 */
import { chromium } from "@playwright/test"
import { mkdirSync } from "node:fs"
import sharp from "sharp"

const BASE = process.env.BASE ?? "http://localhost:6602"
const OUT = ".cache/qa/p4b"
mkdirSync(OUT, { recursive: true })
const [mode = "matrix", ...args] = process.argv.slice(2)
const browser = await chromium.launch({ channel: "chrome" })
const problems = []

const PAGES = {
  flagship: "/tours/persian-heartland",
  generated: "/tours/cappadocia-for-two",
  listing: "/tours",
  grid: "/tours?view=list&region=asia",
  map: "/tours?view=map",
  // On the fixture build only.
  soldout: "/fixtures/tour-sold-out",
}

async function open({ width, height = width < 768 ? 844 : 900, theme = "light", lang = "en", reduced }) {
  const context = await browser.newContext({
    viewport: { width, height },
    reducedMotion: reduced ? "reduce" : "no-preference",
    hasTouch: width < 768,
    isMobile: width < 768,
    serviceWorkers: "block",
  })
  await context.addInitScript(
    ({ theme }) => {
      localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: theme, preset: "firouzeh" }, version: 0 }))
      localStorage.setItem(
        "karvan-consent",
        JSON.stringify({
          state: { decided: true, preferences: false, analytics: false, marketing: false },
          version: 0,
        }),
      )
    },
    { theme },
  )
  const page = await context.newPage()
  await (
    await context.newCDPSession(page)
  ).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }] })
  const label = `${width}-${theme}-${lang}`
  page.on("console", (message) => {
    if (message.type() === "error" && !/404|ERR_FAILED|tiles\.openfreemap/.test(message.text()))
      problems.push(`${label}: ${message.text().slice(0, 260)}`)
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
      const buffer = await sharp(frame).resize({ width: cell }).jpeg({ quality: 76 }).toBuffer()
      const meta = await sharp(buffer).metadata()
      return { buffer, width: meta.width, height: meta.height }
    }),
  )
  const cellW = cell + 6
  const cellH = Math.max(...metas.map((item) => item.height)) + 6
  const rows = Math.ceil(metas.length / columns)
  await sharp({
    create: { width: cellW * columns, height: cellH * rows, channels: 3, background: { r: 120, g: 120, b: 120 } },
  })
    .composite(
      metas.map((item, index) => ({
        input: item.buffer,
        left: (index % columns) * cellW + 3,
        top: Math.floor(index / columns) * cellH + 3,
      })),
    )
    .jpeg({ quality: 78 })
    .toFile(`${OUT}/${name}.jpg`)
  console.log(`${OUT}/${name}.jpg  ${frames.length} frames`)
}

async function scroll({ path, width, theme, lang, name, columns }) {
  const { context, page, prefix } = await open({ width, theme, lang })
  const url = `${BASE}${prefix}${path}`
  await page.goto(url)
  await settle(page, 900)
  const viewport = page.viewportSize()
  const frames = [await page.screenshot()]
  // A person's scroll: wheel notches, a screen at a time, with the glide allowed to finish.
  // The height is read again each screen: a listing grows as it's scrolled, and a sheet that stopped at the first height never saw its end.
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
  await sheet(frames, {
    width,
    name: name ?? `${path.replace(/\W+/g, "-")}-${width}-${theme}-${lang}`,
    columns: columns ?? (width < 500 ? 8 : width < 1000 ? 6 : 5),
  })
}

async function shot({ path, width, theme, lang, name }) {
  const { context, page, prefix } = await open({ width, theme, lang })
  await page.goto(`${BASE}${prefix}${path}`)
  await settle(page, 1200)
  await page.screenshot({ path: `${OUT}/${name}.jpg`, type: "jpeg", quality: 82 })
  console.log(`${OUT}/${name}.jpg`)
  await overflow(page, name)
  await context.close()
}

if (mode === "scroll") {
  const [path, width = "1440", theme = "light", lang = "en", name] = args
  await scroll({ path, width: Number(width), theme, lang, name })
} else if (mode === "shot") {
  const [path, width = "1440", theme = "light", lang = "en", name = "shot"] = args
  await shot({ path, width: Number(width), theme, lang, name })
} else if (mode === "sections") {
  // One screen per section, full size, reached by the wheel: node scripts/qa/tours.mjs sections <path> <width> <theme> <lang> <name>
  const [path, width = "1440", theme = "light", lang = "en", name = "section"] = args
  const { context, page, prefix } = await open({ width: Number(width), theme, lang })
  await page.goto(`${BASE}${prefix}${path}`)
  await settle(page, 900)
  const ids = await page.evaluate(() =>
    [...document.querySelectorAll("[data-tour-section]")].map((section) => section.id),
  )
  const viewport = page.viewportSize()
  await page.mouse.move(viewport.width / 2, viewport.height / 2)
  for (const id of ids) {
    const target = await page.evaluate(
      (section) => document.getElementById(section).getBoundingClientRect().top - 130,
      id,
    )
    let left = target
    while (Math.abs(left) > 40) {
      const step = Math.sign(left) * Math.min(Math.abs(left), 300)
      await page.mouse.wheel(0, step)
      await page.waitForTimeout(90)
      left = await page.evaluate((section) => document.getElementById(section).getBoundingClientRect().top - 130, id)
      if (Math.abs(step) < 41) break
    }
    await page.waitForTimeout(id === "itinerary" ? 2600 : 700)
    await page.screenshot({ path: `${OUT}/${name}-${id}.jpg`, type: "jpeg", quality: 80 })
    console.log(`${OUT}/${name}-${id}.jpg`)
  }
  await overflow(page, name)
  await context.close()
} else if (mode === "motion") {
  // Frames through what moves. Screenshots take about 100 ms each, so the slow ones are slowed by CSS to get enough of them; the shape of the motion is the same.
  const burst = async (page, count, gap = 60) => {
    const frames = []
    for (let index = 0; index < count; index += 1) {
      frames.push(await page.screenshot())
      if (gap) await page.waitForTimeout(gap)
    }
    return frames
  }
  const slow = (page) =>
    page.addStyleTag({
      content:
        "::view-transition-group(*),::view-transition-old(*),::view-transition-new(*){animation-duration:2200ms!important}.route-still[data-in-view] .route-still-line{animation-duration:3s!important}.yarl__container,.yarl__root,[data-slot=sheet-content],[data-slot=sheet-overlay]{transition-duration:1400ms!important}",
    })
  // The route draws in.
  {
    const { context, page } = await open({ width: 1440, theme: "light", lang: "en" })
    await page.route(/tiles\.openfreemap\.org/, (route) => route.abort())
    await page.goto(`${BASE}/tours/persian-heartland`)
    await settle(page, 600)
    await slow(page)
    await page
      .locator("#itinerary")
      .evaluate((node) =>
        window.scrollTo({ top: node.getBoundingClientRect().top + window.scrollY - 100, behavior: "instant" }),
      )
    await sheet(await burst(page, 8, 200), { width: 1440, name: "motion-route-draw", columns: 4 })
    await context.close()
  }
  // The lightbox opening, and the map tab.
  {
    const { context, page } = await open({ width: 1440, theme: "dark", lang: "fa" })
    await page.goto(`${BASE}/fa/tours/persian-heartland`)
    await settle(page, 600)
    await slow(page)
    await page.locator("[data-show-all]").click()
    const frames = await burst(page, 6, 120)
    await page.locator('[data-lightbox-tab="map"]').click()
    await page.waitForTimeout(400)
    frames.push(await page.screenshot())
    await page.locator('[data-lightbox-tab="photos"]').click()
    await page.keyboard.press("ArrowRight")
    await page.waitForTimeout(900)
    frames.push(await page.screenshot())
    await sheet(frames, { width: 1440, name: "motion-lightbox", columns: 4 })
    await context.close()
  }
  // The filter sheet and the booking sheet, on a phone.
  {
    const { context, page } = await open({ width: 390, theme: "light", lang: "fa" })
    await page.goto(`${BASE}/fa/tours`)
    await settle(page, 600)
    await slow(page)
    await page.locator("[data-open-filters]").click()
    const frames = await burst(page, 6, 120)
    await page.locator('[data-filters-sheet] [data-facet="style"] .filter-option').first().click()
    await page.waitForTimeout(400)
    frames.push(await page.screenshot())
    await page.locator("[data-sheet-show]").click()
    frames.push(...(await burst(page, 3, 200)))
    await sheet(frames, { width: 390, name: "motion-filter-sheet", columns: 10 })
    await page.goto(`${BASE}/fa/tours/persian-heartland`)
    await settle(page, 600)
    await slow(page)
    await page.locator("[data-open-booking]").click()
    const booking = await burst(page, 6, 120)
    await page.locator('[data-booking-sheet] [data-booking-fold="extras"] summary').click()
    await page.waitForTimeout(300)
    booking.push(await page.screenshot())
    await page.keyboard.press("Escape")
    booking.push(...(await burst(page, 3, 200)))
    await sheet(booking, { width: 390, name: "motion-booking-sheet", columns: 10 })
    await context.close()
  }
  // A card's photo into the gallery.
  {
    const { context, page } = await open({ width: 1440, theme: "light", lang: "en" })
    await page.goto(`${BASE}/tours`)
    await settle(page, 600)
    await slow(page)
    const card = page.locator("[data-listing-item] h3 a").nth(1)
    await card.hover()
    await page.waitForTimeout(500)
    await card.click()
    const frames = await burst(page, 10, 40)
    await sheet(frames, { width: 1440, name: "motion-shared-element", columns: 5 })
    await context.close()
  }
} else if (mode === "matrix") {
  // Three at a time: 20 sheets a page. A montage per page and width then holds its four variants, to read side by side.
  const which = args[0] && args[0] !== "all" ? args[0].split(",") : ["flagship", "generated", "listing", "grid", "map"]
  const widths = args[1] ? args[1].split(",").map(Number) : [390, 768, 1366, 1440, 1600]
  const jobs = which.flatMap((key) =>
    widths.flatMap((width) =>
      ["light", "dark"].flatMap((theme) => ["en", "fa"].map((lang) => ({ key, width, theme, lang }))),
    ),
  )
  const run = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift())
      await scroll({
        path: PAGES[job.key],
        width: job.width,
        theme: job.theme,
        lang: job.lang,
        name: `${job.key}-${job.width}-${job.theme}-${job.lang}`,
      })
  }
  await Promise.all([run(), run(), run()])
  for (const key of which) {
    for (const width of widths) {
      const parts = await Promise.all(
        [`light-en`, `dark-en`, `light-fa`, `dark-fa`].map(async (variant) => {
          const buffer = await sharp(`${OUT}/${key}-${width}-${variant}.jpg`)
            .resize({ width: 1200 })
            .jpeg({ quality: 72 })
            .toBuffer()
          return { buffer, height: (await sharp(buffer).metadata()).height }
        }),
      )
      const rowH = [Math.max(parts[0].height, parts[1].height), Math.max(parts[2].height, parts[3].height)]
      await sharp({
        create: { width: 2410, height: rowH[0] + rowH[1] + 10, channels: 3, background: { r: 200, g: 40, b: 40 } },
      })
        .composite(
          parts.map((part, index) => ({
            input: part.buffer,
            left: index % 2 ? 1210 : 0,
            top: index < 2 ? 0 : rowH[0] + 10,
          })),
        )
        .jpeg({ quality: 76 })
        .toFile(`${OUT}/m-${key}-${width}.jpg`)
    }
  }
} else if (mode === "sweep") {
  const { context, page, prefix } = await open({ width: 1440 })
  void prefix
  await page.goto(`${BASE}/tours`)
  const slugs = await page.evaluate(async () =>
    (await (await fetch("/api/shell/en/index")).json()).tours.map((tour) => tour.slug),
  )
  await context.close()
  for (const lang of ["en", "fa"]) {
    for (const width of [1440, 390]) {
      const { context: ctx, page: tab, prefix: pre } = await open({ width, lang })
      for (const slug of slugs) {
        const failed = []
        const onFail = (response) => {
          if (response.status() >= 400 && !response.url().includes("_rsc") && !response.url().includes("/checkout"))
            failed.push(`${response.status()} ${response.url().slice(0, 100)}`)
        }
        tab.on("response", onFail)
        const response = await tab.goto(`${BASE}${pre}/tours/${slug}`, { waitUntil: "domcontentloaded" })
        // After hydration: a mismatch only shows up in the console once React has looked.
        await tab.locator("[data-dock][data-ready]").waitFor({ state: "attached", timeout: 30_000 })
        await tab.waitForTimeout(150)
        if (response?.status() !== 200) problems.push(`${lang} ${slug}: ${response?.status()}`)
        const report = await tab.evaluate(() => {
          const text = document.querySelector("[data-tour-page]")?.textContent ?? ""
          const sections = [...document.querySelectorAll("[data-tour-section]")]
          const thin = sections
            .filter((section) => (section.textContent ?? "").trim().length < 40)
            .map((section) => section.id)
          const words = ["undefined", "null", "NaN", "[object", "MISSING_MESSAGE", "tour.", "lorem"].filter((word) =>
            text.includes(word),
          )
          return {
            thin,
            words,
            sections: sections.length,
            days: document.querySelectorAll("[data-day]").length,
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            latin:
              document.documentElement.lang === "fa"
                ? ((document.querySelector("[data-key-facts]")?.textContent ?? "").match(/[0-9]/g)?.length ?? 0)
                : 0,
            emptyBoxes: [...document.querySelectorAll('[data-slot="karvan-image"]')].filter(
              (box) => !box.querySelector("img"),
            ).length,
          }
        })
        const label = `${lang} ${width} ${slug}`
        if (report.thin.length) problems.push(`${label}: thin ${report.thin}`)
        if (report.words.length) problems.push(`${label}: words ${report.words}`)
        if (report.overflow > 0) problems.push(`${label}: ${report.overflow} px sideways`)
        if (report.latin > 0) problems.push(`${label}: ${report.latin} Latin digits in the facts`)
        if (report.emptyBoxes > 0) problems.push(`${label}: ${report.emptyBoxes} photo boxes with no picture`)
        if (report.days === 0) problems.push(`${label}: no days`)
        tab.off("response", onFail)
        for (const item of failed) problems.push(`${label}: ${item}`)
      }
      await ctx.close()
      console.log(`${lang} ${width}: ${slugs.length} tours checked`)
    }
  }
} else if (mode === "weight") {
  const baseline = Number(args[0] ?? 289.2)
  for (const [path, label] of [
    ["/tours", "tours en"],
    ["/fa/tours", "tours fa"],
    ["/tours/persian-heartland", "flagship en"],
    ["/fa/tours/persian-heartland", "flagship fa"],
    ["/tours/machu-picchu-to-patagonia", "longest en"],
    ["/fa/tours/machu-picchu-to-patagonia", "longest fa"],
  ]) {
    for (const width of [1440, 390]) {
      const context = await browser.newContext({
        viewport: { width, height: width < 768 ? 844 : 900 },
        hasTouch: width < 768,
        isMobile: width < 768,
      })
      await context.addInitScript(() => {
        localStorage.setItem(
          "karvan-consent",
          JSON.stringify({
            state: { decided: true, preferences: false, analytics: false, marketing: false },
            version: 0,
          }),
        )
        window.__lcp = 0
        window.__cls = 0
        window.__shifts = []
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) window.__lcp = entry.startTime
        }).observe({ type: "largest-contentful-paint", buffered: true })
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.hadRecentInput) continue
            window.__cls += entry.value
            window.__shifts.push({
              value: Number(entry.value.toFixed(5)),
              at: Math.round(entry.startTime),
              from: entry.sources?.map((source) =>
                `${source.node?.nodeName}.${source.node?.className ?? ""}`.slice(0, 60),
              ),
            })
          }
        }).observe({ type: "layout-shift", buffered: true })
      })
      const page = await context.newPage()
      const cdp = await context.newCDPSession(page)
      await cdp.send("Network.enable")
      await cdp.send("Emulation.setEmulatedMedia", {
        features: [{ name: "prefers-reduced-transparency", value: "no-preference" }],
      })
      const types = new Map()
      const sizes = { script: 0, document: 0, stylesheet: 0, fetch: 0 }
      const urls = []
      cdp.on("Network.responseReceived", (event) =>
        types.set(event.requestId, { type: event.type.toLowerCase(), url: event.response.url }),
      )
      cdp.on("Network.loadingFinished", (event) => {
        const entry = types.get(event.requestId)
        if (!entry) return
        if (entry.type in sizes) sizes[entry.type] += event.encodedDataLength
        urls.push(`${entry.type}:${entry.url}`)
      })
      await page.goto(`${BASE}${path}`, { waitUntil: "load" })
      await page.waitForLoadState("networkidle").catch(() => undefined)
      await page.waitForTimeout(1200)
      const { lcp, cls, shifts } = await page.evaluate(() => ({
        lcp: window.__lcp,
        cls: window.__cls,
        shifts: window.__shifts,
      }))
      const kb = (value) => (value / 1024).toFixed(1)
      const leaks = urls.filter((item) => /maplibre|react-pdf|recharts|openfreemap/.test(item) || /_rsc=/.test(item))
      console.log(
        `${label} ${width}: js ${kb(sizes.script)} KB (+${(sizes.script / 1024 - baseline).toFixed(1)}), doc ${kb(sizes.document)} KB, css ${kb(sizes.stylesheet)} KB, fetch ${kb(sizes.fetch)} KB, LCP ${Math.round(lcp)} ms, CLS ${cls.toFixed(5)}${shifts.length ? ` ${JSON.stringify(shifts).slice(0, 300)}` : ""}${leaks.length ? ` LEAKS ${leaks.join(" ").slice(0, 300)}` : ""}`,
      )
      await context.close()
    }
  }
}

await browser.close()
if (problems.length) {
  console.log(`\n${problems.length} problems:`)
  for (const problem of [...new Set(problems)].slice(0, 60)) console.log(problem)
  process.exitCode = 1
} else console.log("No console errors, failed requests or sideways scroll.")
