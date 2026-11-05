#!/usr/bin/env node
/**
 * P5a's proof, in installed Chrome, against a server on :6602. Sheets and frames land in .cache/qa/p5a.
 *
 *   node scripts/qa/checkout.mjs matrix [state...]   each state at 390/768/1366/1440/1600 x light/dark x en/fa, scrolled by mouse.wheel
 *   node scripts/qa/checkout.mjs one <state> <width> <theme> <lang>   one sheet
 *   node scripts/qa/checkout.mjs tall <state> <width> <theme> <lang>   the whole page in one picture, at a size where the words can be read
 *   node scripts/qa/checkout.mjs motion              bursts through the card flip, a step changing, the phone summary opening, the hold reaching zero, the confetti
 *   node scripts/qa/checkout.mjs weight [baseline]   JS, document, LCP, CLS on next start, both languages, 390 and 1440, warmed
 *   node scripts/qa/checkout.mjs pdfs                every document in both languages, saved to disk, to be rendered with pdf-png.mjs
 *
 * States: travelers extras payment payment-card payment-bank payment-usdt review success-card success-bank success-usdt gift-payment gift-review gift-success failed
 */
import { chromium } from "@playwright/test"
import { mkdirSync, writeFileSync } from "node:fs"
import sharp from "sharp"

const BASE = process.env.BASE ?? "http://localhost:6602"
const OUT = ".cache/qa/p5a"
mkdirSync(OUT, { recursive: true })
const [mode = "matrix", ...args] = process.argv.slice(2)
const browser = await chromium.launch({ channel: "chrome" })
const problems = []
const STATES = ["travelers", "extras", "payment", "payment-card", "payment-bank", "payment-usdt", "review", "success-card", "success-bank", "success-usdt", "gift-payment", "gift-review", "gift-success", "failed"]
const TOUR = "persian-heartland"

const person = (key, kind, given, birth, passport) => ({ key, kind, savedId: null, title: kind === "adult" ? "ms" : "mr", givenName: given, familyName: "Morgan", gender: "female", dateOfBirth: birth, nationality: "gb", passportNumber: passport, passportExpiry: "2033-01-01", dietary: [], accessibility: false, save: false })
const DRAFT = {
  v: 1,
  id: "dqa",
  contact: { email: "alex@example.com", phone: "+44 7700 900123", phoneCountry: "gb" },
  travelers: [person("adult-0", "adult", "Alex", "1988-05-01", "X1234567"), person("adult-1", "adult", "Sam", "1990-06-02", "Y7654321")],
  plan: "deposit",
  method: null,
  walletApproved: null,
  billing: { address: "12 Main Street", city: "London", postal: "N1 1AA", country: "gb", name: "Alex Morgan", email: "alex@example.com" },
  gift: null,
  terms: true,
  returnQuery: "",
}
const GIFT = { design: "route", amount: 250, currency: "USD", cents: 25000, to: "Sam Rivera", toEmail: "sam@example.com", from: "Alex Morgan", message: "For the trip you keep promising", deliverOn: "2026-12-24" }

async function open({ width, height = width < 768 ? 844 : 900, theme = "light", lang = "en", reduced, draft, gift }) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: reduced ? "reduce" : "no-preference", hasTouch: width < 768, isMobile: width < 768, serviceWorkers: "block" })
  await context.addInitScript(
    ({ theme, draft, gift }) => {
      localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: theme, preset: "firouzeh" }, version: 0 }))
      localStorage.setItem("karvan-consent", JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 }))
      if (draft && !sessionStorage.getItem("karvan-booking-draft") && !sessionStorage.getItem("karvan-qa-done")) sessionStorage.setItem("karvan-booking-draft", JSON.stringify(draft))
      if (gift && !sessionStorage.getItem("karvan-gift-draft") && !sessionStorage.getItem("karvan-qa-done")) sessionStorage.setItem("karvan-gift-draft", JSON.stringify(gift))
    },
    { theme, draft, gift },
  )
  const page = await context.newPage()
  await (await context.newCDPSession(page)).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }] })
  const label = `${width}-${theme}-${lang}`
  page.on("console", (message) => {
    if (message.type() === "error" && !/ERR_FAILED|tiles\.openfreemap|404/.test(message.text())) problems.push(`${label}: ${message.text().slice(0, 260)}`)
  })
  page.on("pageerror", (error) => problems.push(`${label}: ${error.message.slice(0, 260)}`))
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
      const buffer = await sharp(frame).resize({ width: cell }).jpeg({ quality: 80 }).toBuffer()
      const meta = await sharp(buffer).metadata()
      return { buffer, width: meta.width, height: meta.height }
    }),
  )
  const cellW = cell + 6
  const cellH = Math.max(...metas.map((item) => item.height)) + 6
  const rows = Math.ceil(metas.length / columns)
  await sharp({ create: { width: cellW * columns, height: cellH * rows, channels: 3, background: { r: 120, g: 120, b: 120 } } })
    .composite(metas.map((item, index) => ({ input: item.buffer, left: (index % columns) * cellW + 3, top: Math.floor(index / columns) * cellH + 3 })))
    .jpeg({ quality: 80 })
    .toFile(`${OUT}/${name}.jpg`)
  console.log(`${OUT}/${name}.jpg  ${frames.length} frames`)
}

/** A far departure with seats, read from the tour page's own dates table, so the script needs no book. */
let cachedLink = null
async function farLink() {
  if (cachedLink) return cachedLink
  const html = await (await fetch(`${BASE}/tours/${TOUR}`)).text()
  const ids = [...html.matchAll(/dep_\d{2}_(\d{8})/g)].map((match) => match[0])
  const today = new Date(Date.now() + 3 * 3_600_000)
  const far = [...new Set(ids)].find((id) => {
    const day = id.slice(-8)
    const date = Date.UTC(Number(day.slice(0, 4)), Number(day.slice(4, 6)) - 1, Number(day.slice(6, 8)))
    return (date - today.getTime()) / 86_400_000 > 130
  })
  cachedLink = `tour=${TOUR}&departure=${far}&adults=2&rooms=1&extras=ext-insurance-plus`
  return cachedLink
}

/** Takes a fresh browser to one state, by the page's own controls where it can. */
async function reach(state, options) {
  const link = await farLink()
  const needsGift = state.startsWith("gift-")
  const { context, page, prefix } = await open({ ...options, draft: { ...DRAFT, ...(state === "travelers" ? { travelers: [person("adult-0", "adult", "Alex", "1988-05-01", "X1234567"), { ...person("adult-1", "adult", "", null, ""), familyName: "" }], contact: { email: "", phone: "", phoneCountry: "gb" } } : {}) }, gift: needsGift ? GIFT : null })
  const go = async (query) => {
    await page.goto(`${BASE}${prefix}/checkout?${query}`)
    await page.locator("[data-checkout-flow][data-ready]").waitFor({ timeout: 30_000 })
    await settle(page, 700)
  }
  const choose = async (method) => {
    await page.locator(`[data-method-radio="${method}"]`).check()
    await page.waitForTimeout(300)
  }
  const typeCard = async () => {
    await page.locator('[data-card-field="number"]').fill("4242 4242 4242 4242")
    await page.locator('[data-card-field="name"]').fill("ALEX MORGAN")
    await page.locator('[data-card-field="expiry"]').fill("08/29")
    await page.locator('[data-card-field="cvc"]').fill("123")
  }
  const confirm = async () => {
    await page.locator("[data-step-continue]").click()
    await page.locator('[data-step-body="review"]').waitFor()
    await page.locator("[data-confirm]").click()
    await page.waitForURL(/checkout\/success\//, { timeout: 30_000 })
    await page.evaluate(() => sessionStorage.setItem("karvan-qa-done", "1"))
    await page.locator("[data-success-page]").waitFor({ timeout: 30_000 })
    await settle(page, 2600)
  }
  if (state === "travelers") await go(`${link}&step=travelers`)
  else if (state === "extras") await go(`${link}&step=extras`)
  else if (state === "payment") await go(`${link}&step=payment`)
  else if (state === "payment-card") {
    await go(`${link}&step=payment`)
    await choose("card")
    await typeCard()
  } else if (state === "payment-bank") {
    await go(`${link}&step=payment`)
    await choose("bank_transfer")
    await page.locator("[data-bank-panel]").waitFor()
  } else if (state === "payment-usdt") {
    await go(`${link}&step=payment`)
    await choose("usdt")
    await page.locator("[data-usdt-panel]").waitFor()
  } else if (state === "review") {
    await go(`${link}&step=payment`)
    await choose("card")
    await typeCard()
    await page.locator("[data-step-continue]").click()
    await page.locator('[data-step-body="review"]').waitFor()
    await settle(page, 500)
  } else if (state === "success-card") {
    await go(`${link}&step=payment`)
    await choose("card")
    await typeCard()
    await confirm()
  } else if (state === "success-bank") {
    await go(`${link}&step=payment`)
    await choose("bank_transfer")
    await confirm()
    await page.locator("[data-bank-panel]").waitFor()
  } else if (state === "success-usdt") {
    await go(`${link}&step=payment`)
    await choose("usdt")
    await confirm()
    await page.locator("[data-usdt-panel]").waitFor()
  } else if (state === "gift-payment" || state === "gift-review" || state === "gift-success") {
    await page.goto(`${BASE}${prefix}/checkout?gift=draft`)
    await page.locator("[data-gift-flow]").waitFor({ timeout: 30_000 })
    await settle(page, 700)
    await page.locator('[data-method-radio="card"]').check({ force: true })
    await typeCard()
    if (state !== "gift-payment") {
      await page.locator("[data-step-continue]").click()
      await page.locator('[data-step-body="review"]').waitFor()
      await settle(page, 500)
    }
    if (state === "gift-success") {
      await page.locator("[data-confirm]").click()
      await page.waitForURL(/checkout\/success\//, { timeout: 30_000 })
      await page.locator("[data-gift-success]").waitFor({ timeout: 30_000 })
      await settle(page, 2600)
    }
  } else if (state === "failed") {
    await go(`${link}&step=payment`)
    await page.goto(`${BASE}${prefix}/checkout/failed?reason=declined`)
    await page.locator("[data-failed-page]").waitFor({ timeout: 30_000 })
    await settle(page, 500)
  }
  return { context, page }
}

async function scrollSheet({ state, width, theme, lang, name, columns }) {
  const { context, page } = await reach(state, { width, theme, lang })
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
  await page.waitForTimeout(200)
  const viewport = page.viewportSize()
  const frames = [await page.screenshot()]
  let y = 0
  await page.mouse.move(viewport.width / 2, viewport.height / 2)
  while (y + viewport.height < (await page.evaluate(() => document.documentElement.scrollHeight)) && frames.length < 14) {
    const stride = Math.round(viewport.height * 0.92)
    for (let moved = 0; moved < stride; moved += 180) {
      await page.mouse.wheel(0, 180)
      await page.waitForTimeout(25)
    }
    y += stride
    await page.waitForTimeout(350)
    frames.push(await page.screenshot())
  }
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  if (extra > 0) problems.push(`${state} ${width}-${theme}-${lang}: ${extra} px sideways`)
  await context.close()
  await sheet(frames, { width, name: name ?? `${state}-${width}-${theme}-${lang}`, columns: columns ?? (width < 500 ? 6 : width < 900 ? 5 : 4) })
}

if (mode === "tall") {
  const [state, width, theme, lang] = args
  const { context, page } = await reach(state, { width: Number(width), theme, lang })
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
  await page.waitForTimeout(250)
  await page.screenshot({ path: `${OUT}/tall-${state}-${width}-${theme}-${lang}.jpg`, type: "jpeg", quality: 82, fullPage: true })
  console.log(`${OUT}/tall-${state}-${width}-${theme}-${lang}.jpg`)
  await context.close()
} else if (mode === "one") {
  const [state, width, theme, lang] = args
  await scrollSheet({ state, width: Number(width), theme, lang })
} else if (mode === "matrix") {
  const keys = args.length > 0 ? args : STATES
  const jobs = keys.flatMap((state) => [390, 768, 1366, 1440, 1600].flatMap((width) => ["light", "dark"].flatMap((theme) => ["en", "fa"].map((lang) => ({ state, width, theme, lang })))))
  let next = 0
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      while (next < jobs.length) {
        const job = jobs[next++]
        await scrollSheet(job).catch((error) => problems.push(`${job.state} ${job.width}-${job.theme}-${job.lang}: ${String(error).slice(0, 200)}`))
      }
    }),
  )
} else if (mode === "motion") {
  const burst = async (page, name, action, { count = 8, gap = 90, clip, width } = {}) => {
    const frames = []
    const run = action()
    for (let index = 0; index < count; index++) {
      frames.push(await page.screenshot(clip ? { clip } : {}))
      await page.waitForTimeout(gap)
    }
    await run
    await sheet(frames, { width: width ?? page.viewportSize().width, name: `motion-${name}`, columns: 4 })
  }
  // The card turning over, in both languages, and the cross-fade under reduced motion.
  for (const [lang, reduced] of [["en", false], ["fa", false], ["en", true]]) {
    const { context, page } = await reach("payment-card", { width: 1440, lang, reduced })
    const box = await page.locator(".card-preview").boundingBox()
    await page.locator(".card-preview").scrollIntoViewIfNeeded()
    const moved = await page.locator(".card-preview").boundingBox()
    const clip = { x: Math.max(0, moved.x - 12), y: Math.max(0, moved.y - 12), width: box.width + 24, height: box.height + 24 }
    await burst(page, `card-${lang}${reduced ? "-reduced" : ""}`, () => page.locator('[data-card-field="cvc"]').focus(), { clip, width: Math.round(clip.width) })
    await context.close()
  }
  // A step changing.
  {
    const { context, page } = await reach("extras", { width: 1440 })
    await burst(page, "step", () => page.locator("[data-step-continue]").click(), { count: 8, gap: 60 })
    await context.close()
  }
  // The phone's summary opening.
  {
    const { context, page } = await reach("travelers", { width: 390, height: 844 })
    await burst(page, "phone-summary", () => page.locator("[data-summary-open]").click(), { count: 8, gap: 70 })
    await context.close()
  }
  // The hold reaching zero.
  {
    const link = await farLink()
    const { context, page, prefix } = await open({ width: 1440, draft: DRAFT })
    await page.clock.install()
    await page.goto(`${BASE}${prefix}/checkout?${link}&step=travelers`)
    await page.locator("[data-checkout-flow][data-ready]").waitFor({ timeout: 30_000 })
    await page.clock.fastForward(14 * 60_000 + 57_000)
    await page.clock.resume()
    const frames = []
    for (let index = 0; index < 8; index++) {
      frames.push(await page.screenshot())
      await page.waitForTimeout(700)
    }
    await sheet(frames, { width: 1440, name: "motion-hold-zero", columns: 4 })
    await context.close()
  }
  // The confetti, once.
  {
    const { context, page } = await reach("payment-card", { width: 1440 })
    await page.locator("[data-step-continue]").click()
    await page.locator('[data-step-body="review"]').waitFor()
    await page.locator("[data-confirm]").click()
    await page.waitForURL(/checkout\/success\//, { timeout: 30_000 })
    await page.locator("[data-success-page]").waitFor({ timeout: 30_000 })
    const frames = []
    for (let index = 0; index < 10; index++) {
      frames.push(await page.screenshot())
      await page.waitForTimeout(160)
    }
    await sheet(frames, { width: 1440, name: "motion-confetti", columns: 5 })
    await context.close()
  }
} else if (mode === "weight") {
  const baseline = Number(args[0] ?? 289.2)
  const link = await farLink()
  const paths = [
    [`/checkout?${link}&step=travelers`, "travelers"],
    [`/checkout?${link}&step=extras`, "extras"],
    [`/checkout?${link}&step=payment`, "payment"],
    [`/checkout?${link}&step=review`, "review"],
    [`/checkout/success/TRV-W4CA9N`, "success"],
    [`/checkout/failed`, "failed"],
  ]
  for (const [base, label] of paths) {
    if (process.env.ONLY && process.env.ONLY !== label) continue
    for (const path of [base, `/fa${base}`]) {
      for (const width of [1440, 390]) {
        const context = await browser.newContext({ viewport: { width, height: width < 768 ? 844 : 900 }, hasTouch: width < 768, isMobile: width < 768 })
        await context.addInitScript((draft) => {
          localStorage.setItem("karvan-consent", JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 }))
          sessionStorage.setItem("karvan-booking-draft", JSON.stringify(draft))
          window.__lcp = 0
          window.__cls = 0
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) window.__lcp = entry.startTime
          }).observe({ type: "largest-contentful-paint", buffered: true })
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__cls += entry.value
          }).observe({ type: "layout-shift", buffered: true })
        }, label === "review" ? { ...DRAFT, method: "bank_transfer" } : DRAFT)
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
        await page.waitForTimeout(1800)
        const result = await page.evaluate(() => ({ lcp: Math.round(window.__lcp), cls: window.__cls }))
        let js = 0
        let doc = 0
        let biggest = 0
        for (const [id, size] of sizes) {
          const info = types.get(id)
          if (!info) continue
          if (info.type === "Script") {
            js += size
            biggest = Math.max(biggest, size)
          }
          if (info.type === "Document") doc += size
        }
        console.log(`${label.padEnd(10)} ${path.startsWith("/fa") ? "fa" : "en"} ${String(width).padEnd(4)}  js ${(js / 1024).toFixed(1).padStart(6)}  over shell ${(js / 1024 - baseline).toFixed(1).padStart(6)}  doc ${(doc / 1024).toFixed(1).padStart(6)}  largest ${(biggest / 1024).toFixed(0).padStart(4)}  LCP ${String(result.lcp).padStart(5)}  CLS ${result.cls.toFixed(5)}`)
        await context.close()
      }
    }
  }
} else if (mode === "pdfs") {
  for (const lang of ["en", "fa"]) {
    for (const state of ["success-card", "success-bank"]) {
      const { context, page } = await reach(state, { width: 1440, lang })
      const kinds = state === "success-card" ? ["voucher", "invoice", "ticket"] : ["invoice"]
      for (const kind of kinds) {
        const [download] = await Promise.all([page.waitForEvent("download", { timeout: 60_000 }), page.locator(`[data-document="${kind}"]`).click()])
        const file = `${OUT}/${kind}-${state}-${lang}.pdf`
        await download.saveAs(file)
        console.log(file)
      }
      await context.close()
    }
  }
}

await browser.close()
writeFileSync(`${OUT}/problems.txt`, problems.join("\n"))
if (problems.length > 0) {
  console.log(`PROBLEMS ${problems.length}`)
  for (const problem of [...new Set(problems)].slice(0, 40)) console.log(problem)
  process.exitCode = 1
} else {
  console.log("no problems")
}
