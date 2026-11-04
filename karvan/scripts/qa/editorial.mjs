#!/usr/bin/env node
/**
 * P4d's proof, in installed Chrome, against a server on :6602. Sheets land in .cache/qa/p4d.
 *
 *   node scripts/qa/editorial.mjs scroll <path> <width> <theme> <lang> [name]   a whole-page scroll-through by mouse.wheel, one sheet     MSYS_NO_PATHCONV=1 in Git Bash
 *   node scripts/qa/editorial.mjs matrix [key...]                               those at 390/768/1366/1440/1600 x light/dark x en/fa
 *   node scripts/qa/editorial.mjs sweep                                         every post and help article, both languages, 390 and 1440: errors, blanks, missing photos, sideways scroll
 *   node scripts/qa/editorial.mjs motion                                        bursts through About's hero and route, reading progress, a drawer, a gallery, the gift preview, a help search
 *   node scripts/qa/editorial.mjs weight [baseline]                             JS, document, LCP, CLS on next start, both languages, 390 and 1440, warmed
 *   node scripts/qa/editorial.mjs print                                         a legal page's print output, both languages, as PDF
 *   node scripts/qa/editorial.mjs map                                           sitemap.xml and robots.txt followed to 200s with agreeing canonicals
 */
import { chromium } from "@playwright/test"
import { mkdirSync, writeFileSync } from "node:fs"
import sharp from "sharp"

const BASE = process.env.BASE ?? "http://localhost:6602"
const OUT = ".cache/qa/p4d"
mkdirSync(OUT, { recursive: true })
const [mode = "matrix", ...args] = process.argv.slice(2)
const browser = await chromium.launch({ channel: "chrome" })
const problems = []

const POSTS = [
  "the-first-hour-after-landing", "a-day-in-petra", "applying-for-a-schengen-visa", "cappadocia-balloons-honestly", "eating-in-istanbul-by-neighbourhood", "great-migration-month-by-month",
  "how-to-read-a-cancellation-policy", "iceland-winter-or-summer", "inca-trail-and-altitude-packing", "kyoto-autumn-colours-and-when-to-see-them", "maldives-on-a-sensible-budget", "small-group-or-private",
  "street-food-in-marrakech", "swiss-alps-with-children", "the-persian-table-in-shiraz", "three-days-in-isfahan", "what-a-tour-designer-does", "yazd-qanats-and-the-desert-city",
]
const PAGES = {
  journal: "/journal",
  everyBlock: "/journal/three-days-in-isfahan",
  longest: "/journal/cappadocia-balloons-honestly",
  shortest: "/journal/how-to-read-a-cancellation-policy",
  about: "/about",
  contact: "/contact",
  help: "/help",
  helpArticle: "/help/changes/cancellation-and-refunds",
  gift: "/gift-cards",
  partners: "/partners",
  careers: "/careers",
  legalTerms: "/legal/terms",
  legalCookies: "/legal/cookies",
  legalPrivacy: "/legal/privacy",
  legalBooking: "/legal/booking-conditions",
  credits: "/credits",
  sitemap: "/sitemap",
}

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
    if (message.type() === "error" && !/ERR_FAILED|tiles\.openfreemap/.test(message.text())) problems.push(`${label}: ${message.text().slice(0, 260)}`)
  })
  page.on("pageerror", (error) => problems.push(`${label}: ${error.message.slice(0, 260)}`))
  page.on("response", (response) => {
    if (response.status() >= 400 && !/_rsc=/.test(response.url())) problems.push(`${label}: ${response.status()} ${response.url().slice(0, 140)}`)
  })
  return { context, page, prefix: lang === "fa" ? "/fa" : "" }
}

const settle = async (page, ms = 500) => {
  await page.waitForLoadState("load", { timeout: 30_000 }).catch(() => undefined)
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(ms)
}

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

async function scrollPage({ path, width, theme, lang, name, columns }) {
  const { context, page, prefix } = await open({ width, theme, lang })
  await page.route(/tiles\.openfreemap\.org/, (route) => route.abort())
  await page.goto(`${BASE}${prefix}${path}`)
  await settle(page, 900)
  const viewport = page.viewportSize()
  const frames = [await page.screenshot()]
  let y = 0
  await page.mouse.move(viewport.width / 2, viewport.height / 2)
  // The whole page by wheel, stopping once the footer has come in: it's P3's, and it would be half of every sheet.
  const footerIn = () => page.evaluate(() => (document.querySelector("[data-site-footer]")?.getBoundingClientRect().top ?? 1e6) < innerHeight * 0.5)
  while (y + viewport.height < (await page.evaluate(() => document.documentElement.scrollHeight)) && frames.length < 48 && !(await footerIn())) {
    const stride = Math.round(viewport.height * 0.92)
    for (let moved = 0; moved < stride; moved += 180) {
      await page.mouse.wheel(0, 180)
      await page.waitForTimeout(30)
    }
    y += stride
    await page.waitForTimeout(450)
    frames.push(await page.screenshot())
  }
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  if (extra > 0) problems.push(`${path} ${width}-${theme}-${lang}: ${extra} px sideways`)
  await context.close()
  await sheet(frames, { width, name: name ?? `${path.replace(/\W+/g, "-")}-${width}-${theme}-${lang}`, columns: columns ?? (width < 500 ? 8 : width < 900 ? 6 : 4) })
}

if (mode === "scroll") {
  const [path, width, theme, lang, name] = args
  await scrollPage({ path, width: Number(width), theme, lang, name })
} else if (mode === "matrix") {
  const keys = args.length > 0 ? args : Object.keys(PAGES)
  const jobs = keys.flatMap((key) => [390, 768, 1366, 1440, 1600].flatMap((width) => ["light", "dark"].flatMap((theme) => ["en", "fa"].map((lang) => ({ path: PAGES[key], width, theme, lang, name: `${key}-${width}-${theme}-${lang}` })))))
  let next = 0
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (next < jobs.length) {
        const job = jobs[next++]
        await scrollPage(job).catch((error) => problems.push(`${job.name}: ${String(error).slice(0, 160)}`))
      }
    }),
  )
} else if (mode === "sweep") {
  // Every post and help article, in both languages at both widths: no console error, blank block, missing photo or sideways scroll. The help paths come from the sitemap, so a new article joins by itself.
  const xml = await (await fetch(`${BASE}/sitemap.xml`)).text()
  const help = [...xml.matchAll(/<loc>[^<]*?(\/help\/[^<]+)<\/loc>/g)].map((match) => match[1]).filter((path) => !path.startsWith("/fa"))
  const unique = [...new Set(help)]
  let loads = 0
  const widest = { en: 0, fa: 0 }
  for (const path of [...POSTS.map((slug) => `/journal/${slug}`), ...unique]) {
    for (const lang of ["en", "fa"]) {
      for (const width of [1440, 390]) {
        const { context, page, prefix } = await open({ width, lang })
        await page.route(/tiles\.openfreemap\.org/, (route) => route.abort())
        await page.goto(`${BASE}${prefix}${path}`)
        await settle(page, 300)
        const label = `${prefix}${path} ${width}`
        // Through the whole page, so every lazy picture has been asked for.
        await page.evaluate(async () => {
          for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
            window.scrollTo({ top: y, behavior: "instant" })
            await new Promise((done) => setTimeout(done, 40))
          }
        })
        await page.waitForTimeout(500)
        const result = await page.evaluate(() => {
          const main = document.querySelector("main")
          const emptyHeading = [...main.querySelectorAll("h2,h3")].filter((heading) => {
            let next = heading.nextElementSibling
            return !next && !heading.parentElement?.textContent?.replace(heading.textContent, "").trim()
          }).map((heading) => heading.textContent)
          const lines = [...main.querySelectorAll(".longform > p")].map((p) => {
            const range = document.createRange()
            range.selectNodeContents(p)
            const lineCount = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size
            return lineCount > 2 ? p.textContent.length / lineCount : 0
          }).filter(Boolean)
          return {
            sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            emptyHeading,
            brokenImages: [...main.querySelectorAll("img")].filter((img) => img.complete && img.naturalWidth === 0).map((img) => img.src).slice(0, 3),
            text: main.innerText.trim().length,
            perLine: lines.length ? Math.round(lines.reduce((sum, value) => sum + value, 0) / lines.length) : 0,
          }
        })
        if (result.sideways > 0) problems.push(`${label}: ${result.sideways} px sideways`)
        if (result.emptyHeading.length > 0) problems.push(`${label}: heading over nothing ${JSON.stringify(result.emptyHeading)}`)
        if (result.brokenImages.length > 0) problems.push(`${label}: broken ${result.brokenImages.join(" ")}`)
        if (result.text < 300) problems.push(`${label}: only ${result.text} characters`)
        if (width === 1440) widest[lang] = Math.max(widest[lang], result.perLine)
        loads += 1
        await context.close()
      }
    }
  }
  console.log(`sweep: ${loads} loads; fullest characters per line at 1440: en ${widest.en}, fa ${widest.fa}`)
} else if (mode === "motion") {
  const burst = async (page, name, width, steps) => {
    const frames = []
    for (const step of steps) {
      await step()
      frames.push(await page.screenshot())
    }
    await sheet(frames, { width, name, columns: Math.min(4, frames.length) })
  }
  // About: the hero and the route drawing under a wheel.
  {
    const { context, page } = await open({ width: 1440 })
    await page.route(/tiles\.openfreemap\.org/, (route) => route.abort())
    await page.goto(`${BASE}/about`)
    await settle(page, 700)
    await page.mouse.move(700, 450)
    await burst(page, "motion-about-hero", 1440, Array.from({ length: 6 }, () => async () => {
      await page.mouse.wheel(0, 130)
      await page.waitForTimeout(160)
    }))
    await page.locator("[data-about-route]").scrollIntoViewIfNeeded()
    await burst(page, "motion-about-route", 1440, Array.from({ length: 8 }, () => async () => {
      await page.mouse.wheel(0, 420)
      await page.waitForTimeout(450)
    }))
    await context.close()
  }
  // Reading progress at both directions.
  for (const lang of ["en", "fa"]) {
    const { context, page, prefix } = await open({ width: 1440, lang })
    await page.goto(`${BASE}${prefix}/journal/three-days-in-isfahan`)
    await settle(page, 600)
    await page.mouse.move(700, 450)
    await burst(page, `motion-progress-${lang}`, 1440, Array.from({ length: 6 }, () => async () => {
      await page.mouse.wheel(0, 900)
      await page.waitForTimeout(500)
    }))
    await context.close()
  }
  // Role drawer opening; a gallery opening.
  {
    const { context, page } = await open({ width: 1440, lang: "fa" })
    await page.goto(`${BASE}/fa/careers`)
    await settle(page, 500)
    await page.locator("[data-role-row]").first().click()
    await burst(page, "motion-drawer", 1440, Array.from({ length: 6 }, () => async () => page.waitForTimeout(60)))
    await context.close()
  }
  {
    const { context, page } = await open({ width: 1440 })
    await page.goto(`${BASE}/journal/three-days-in-isfahan`)
    await settle(page, 500)
    await page.locator("[data-gallery-photo]").first().scrollIntoViewIfNeeded()
    await page.waitForTimeout(500)
    await page.locator("[data-gallery-photo]").first().click()
    await burst(page, "motion-gallery", 1440, Array.from({ length: 6 }, () => async () => page.waitForTimeout(90)))
    await context.close()
  }
  // The gift preview changing design and direction; a help search narrowing.
  for (const lang of ["en", "fa"]) {
    const { context, page, prefix } = await open({ width: 1440, lang })
    await page.goto(`${BASE}${prefix}/gift-cards`)
    await settle(page, 500)
    const picks = ["route", "stamp", "topo", "night"]
    await burst(page, `motion-gift-${lang}`, 1440, picks.map((id) => async () => {
      await page.locator(`[data-gift-design="${id}"]`).check({ force: true })
      await page.waitForTimeout(250)
    }))
    await context.close()
  }
  {
    const { context, page, prefix } = await open({ width: 1440, lang: "fa" })
    await page.goto(`${BASE}${prefix}/help`)
    await settle(page, 500)
    const input = page.locator("[data-help-input]")
    await input.click()
    const typed = ["م", "مانده", "مانده‌", "مانده‌حساب"]
    await burst(page, "motion-help-search", 1440, typed.map((text) => async () => {
      await input.fill(text)
      await page.waitForTimeout(400)
    }))
    await context.close()
  }
} else if (mode === "weight") {
  const baseline = Number(args[0] ?? 289.2)
  const paths = ["/journal", "/journal/three-days-in-isfahan", "/about", "/contact", "/help", "/help/changes/cancellation-and-refunds", "/gift-cards", "/partners", "/careers", "/legal/terms", "/legal/cookies", "/sitemap", "/credits"]
  for (const base of paths) {
    for (const path of [base, `/fa${base}`]) {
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
        await page.waitForTimeout(1500)
        const result = await page.evaluate(() => ({ lcp: Math.round(window.__lcp), cls: window.__cls }))
        let js = 0
        let doc = 0
        let book = false
        for (const [id, size] of sizes) {
          const info = types.get(id)
          if (!info) continue
          if (info.type === "Script") {
            js += size
            if (size > 90_000 && /chunks/.test(info.url)) book ||= /book/.test(info.url)
          }
          if (info.type === "Document") doc += size
        }
        console.log(`${path.padEnd(46)} ${width}  js +${(js / 1024 - baseline).toFixed(1).padStart(6)}  doc ${(doc / 1024).toFixed(1).padStart(6)}  LCP ${String(result.lcp).padStart(5)}  CLS ${result.cls.toFixed(5)}`)
        await context.close()
      }
    }
  }
} else if (mode === "hero") {
  const lum = (r, g, b) => {
    const f = (v) => {
      const c = v / 255
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
  }
  for (const width of [390, 768, 1366, 1440, 1600]) {
    for (const lang of ["en", "fa"]) {
      const { context, page, prefix } = await open({ width, lang })
      await page.goto(`${BASE}${prefix}/about`)
      await settle(page, 800)
      const boxes = await page.evaluate(() =>
        [["crumbs", "[data-about-words] nav"], ["title", "[data-about-title]"], ["lead", ".about-lead"]].map(([kind, selector]) => {
          const el = document.querySelector(selector)
          const range = document.createRange()
          range.selectNodeContents(el)
          const rect = range.getBoundingClientRect()
          const color = getComputedStyle(el).color
          return { kind, x: rect.x, y: rect.y, w: rect.width, h: rect.height, color }
        }),
      )
      await page.addStyleTag({ content: "[data-about-words] * { color: transparent !important; background: transparent !important; transition: none !important }" })
      await page.waitForTimeout(150)
      const { data, info } = await sharp(await page.screenshot()).raw().toBuffer({ resolveWithObject: true })
      const dpr = info.width / (await page.evaluate(() => innerWidth))
      const row = []
      for (const box of boxes) {
        const values = []
        for (let y = Math.round(box.y * dpr); y < Math.min(info.height, Math.round((box.y + box.h) * dpr)); y += 2)
          for (let x = Math.max(0, Math.round(box.x * dpr)); x < Math.min(info.width, Math.round((box.x + box.w) * dpr)); x += 2) {
            const at = (y * info.width + x) * info.channels
            values.push(lum(data[at], data[at + 1], data[at + 2]))
          }
        values.sort((a, b) => a - b)
        const bg = values[Math.floor(values.length * 0.95)] ?? 0
        row.push(`${box.kind} ${((1.05 * 0.93) / (bg + 0.05)).toFixed(2)}`)
      }
      console.log(width, lang, row.join("  "), `title at y=${Math.round(boxes[1].y)}`)
      await context.close()
    }
  }
} else if (mode === "print") {
  for (const lang of ["en", "fa"]) {
    for (const theme of ["dark", "light"]) {
      const { context, page, prefix } = await open({ width: 1440, lang, theme })
      await page.goto(`${BASE}${prefix}/legal/booking-conditions`)
      await settle(page, 500)
      await page.pdf({ path: `${OUT}/print-${lang}-${theme}.pdf`, format: "A4", printBackground: true })
      console.log(`${OUT}/print-${lang}-${theme}.pdf`)
      await context.close()
    }
  }
} else if (mode === "map") {
  const xmlResponse = await fetch(`${BASE}/sitemap.xml`)
  const xml = await xmlResponse.text()
  const robots = await (await fetch(`${BASE}/robots.txt`)).text()
  console.log(xmlResponse.status, xmlResponse.headers.get("content-type"))
  console.log(robots)
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])
  console.log("urls", urls.length, "hreflang", (xml.match(/hreflang=/g) ?? []).length, "http:", urls.filter((url) => !url.startsWith("http")).length)
  const base = new URL(urls[0]).origin
  let bad = 0
  for (const url of urls) {
    const local = url.replace(base, BASE)
    const response = await fetch(local, { redirect: "manual" })
    const html = await response.text()
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
    const robotsTag = html.match(/<meta name="robots" content="([^"]+)"/)?.[1]
    if (response.status !== 200 || !canonical || new URL(canonical).href !== new URL(url).href || /noindex/.test(robotsTag ?? "")) {
      bad += 1
      console.log("BAD", response.status, url, "canonical", canonical, robotsTag ?? "")
    }
  }
  console.log("followed", urls.length, "bad", bad)
  writeFileSync(`${OUT}/sitemap.xml`, xml)
}

await browser.close()
console.log(problems.length ? `PROBLEMS\n${[...new Set(problems)].join("\n")}` : "no problems")
