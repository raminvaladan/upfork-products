#!/usr/bin/env node
/**
 * P6a's proof, in installed Chrome, against a server on :6602. Sheets and frames land in .cache/qa/p6a. Run with tsx: the overlays it hands
 * the browser (a guest's claimed booking, a cancelled trip, an account with nothing booked) are made by the app's own code.
 *
 *   npx tsx scripts/qa/account.mts matrix [state...]   each state at 390/768/1366/1440/1600 x light/dark x en/fa, scrolled by mouse.wheel
 *   npx tsx scripts/qa/account.mts motion              frames: the sidebar folding, a tab changing, the cancel flow's confirmation
 *   npx tsx scripts/qa/account.mts axe [state...]      axe at each width, both directions, light and dark, errors showing where a state has them
 *   npx tsx scripts/qa/account.mts weight <shell KB>   JS, document, LCP, CLS on next start, both languages, 390 and 1440, warmed
 */
import { mkdirSync } from "node:fs"

import AxeBuilder from "@axe-core/playwright"
import { chromium, type Page } from "@playwright/test"
import sharp from "sharp"

import "../../src/lib/mock/runtime"
import { readOverlay, resetOverlay } from "../../src/lib/api/overlay-store"
import { SARA_ID } from "../../src/lib/mock/ids"

const BASE = process.env.BASE ?? "http://localhost:6602"
const OUT = ".cache/qa/p6a"
mkdirSync(OUT, { recursive: true })
const [mode = "matrix", ...args] = process.argv.slice(2)
const browser = await chromium.launch({ channel: "chrome" })
const problems: string[] = []
// Each problem is printed the moment it's found, so a run that dies still leaves what it saw.
const keep = problems.push.bind(problems)
problems.push = (...items: string[]) => {
  for (const item of items) console.log(`problem: ${item}`)
  return keep(...items)
}

resetOverlay()
const OVERLAY = JSON.stringify(readOverlay())
const ROLE = (role: string, account: string) => JSON.stringify({ state: { role, account, until: Date.now() + 86_400_000 }, version: 0 })
const SARA = ROLE("traveler", SARA_ID)
/** A traveler made in this browser with nothing booked: the overlay holds only their customer row. */
const NEWCOMER_ID = "cus-vqa0001"
const NEWCOMER_OVERLAY = JSON.stringify({ v: 1, collections: { customers: { created: { [NEWCOMER_ID]: { id: NEWCOMER_ID, name: { en: "Alex Morgan", fa: "Alex Morgan" }, email: "alex.morgan@example.com", phone: "+44 20 7946 0000", countryCode: "gb", city: { en: "", fa: "" }, locale: "en", currency: "USD", avatarSeed: NEWCOMER_ID, tags: [], preferences: { styles: [], note: null }, referredBy: null, source: "direct", createdAt: "2026-11-01T10:00:00.000Z", deactivated: false } }, patched: {}, removed: [] } } })
const NEXT = "TRV-W4CA9N"
const PAST = "TRV-Q8LS3E"

type Setup = { path: string; role?: string; overlay?: string; act?: (page: Page) => Promise<void>; tall?: boolean; rail?: boolean; wait?: string }
const tab = (id: string) => `/account/trips/${NEXT}?tab=${id}`
const STATES: Record<string, Setup> = {
  overview: { path: "/account", role: SARA, tall: true, wait: "[data-next-trip]" },
  "overview-rail": { path: "/account", role: SARA, rail: true, wait: "[data-next-trip]" },
  "overview-first": { path: "/account", role: ROLE("traveler", NEWCOMER_ID), overlay: NEWCOMER_OVERLAY, tall: true, wait: '[data-overview="first"]' },
  "overview-more": { path: "/account", role: SARA, wait: "[data-next-trip]", act: async (page) => { if ((page.viewportSize()?.width ?? 1440) < 768) { await page.locator('[data-tab="more"]').click(); await page.locator("[data-account-more]").waitFor() } else { await page.locator('[data-popover-trigger="account"]').click(); await page.locator("[data-account-panel]").waitFor() } } },
  "overview-staff": { path: "/account", role: ROLE("admin", "stf-daniel-rezaei"), wait: '[data-account-state="staff"]' },
  trips: { path: "/account/trips", role: SARA, tall: true, wait: "[data-trip]" },
  "trips-past": { path: "/account/trips?tab=past", role: SARA, tall: true, wait: "[data-trip]" },
  "trips-cancelled-empty": { path: "/account/trips?tab=cancelled", role: SARA, wait: '[data-empty="cancelled"]' },
  "trips-requests": { path: "/account/trips?tab=requests", role: SARA, wait: '[data-empty="requests"]' },
  "trips-no-match": { path: "/account/trips?tab=past&q=zzzz", role: SARA, wait: '[data-empty="no-match"]' },
  itinerary: { path: tab("itinerary"), role: SARA, tall: true, wait: "[data-itinerary]" },
  documents: { path: tab("documents"), role: SARA, tall: true, wait: "[data-documents]" },
  travelers: { path: tab("travelers"), role: SARA, tall: true, wait: "[data-travelers]" },
  "travelers-add": { path: tab("travelers"), role: SARA, tall: true, wait: "[data-travelers]", act: async (page) => { await page.locator("[data-traveler-add]").click(); await page.locator('[data-traveler-form="new"] [data-traveler-save]').click(); await page.waitForTimeout(300) } },
  payments: { path: tab("payments"), role: SARA, tall: true, wait: "[data-payments]" },
  "payments-dialog": { path: tab("payments"), role: SARA, tall: true, wait: "[data-payments]", act: async (page) => { await page.locator("[data-pay-now]").click(); await page.locator("[data-pay-dialog]").waitFor(); await page.locator("[data-pay-submit]").click(); await page.waitForTimeout(300) } },
  addons: { path: tab("addons"), role: SARA, tall: true, wait: "[data-addons]" },
  messages: { path: tab("messages"), role: SARA, tall: true, wait: "[data-messages]" },
  manage: { path: tab("manage"), role: SARA, tall: true, wait: "[data-manage]" },
  "cancel-reason": { path: tab("manage"), role: SARA, tall: true, wait: "[data-manage]", act: async (page) => { await page.locator("[data-cancel-start]").click(); await page.locator("[data-cancel-next]").click(); await page.waitForTimeout(200) } },
  "cancel-confirm": { path: tab("manage"), role: SARA, tall: true, wait: "[data-manage]", act: async (page) => { await page.locator("[data-cancel-start]").click(); await page.locator('input[name="cancel-reason"]').first().check(); await page.locator("[data-cancel-next]").click(); await page.locator("[data-cancel-confirm]").waitFor() } },
  "cancel-done": { path: tab("manage"), role: SARA, tall: true, wait: "[data-manage]", act: async (page) => { await page.locator("[data-cancel-start]").click(); await page.locator('input[name="cancel-reason"]').first().check(); await page.locator("[data-cancel-next]").click(); await page.locator("[data-cancel-confirm-button]").click(); await page.locator('[data-cancel-step="done"]').waitFor() } },
  "past-review": { path: `/account/trips/${PAST}`, role: SARA, tall: true, wait: '[data-review-prompt="open"]' },
  missing: { path: "/account/trips/TRV-ASNCHB", role: SARA, tall: true, wait: "[data-trip-missing]" },
}

async function open({ width, theme = "light", reduced = false, state }: { width: number; theme?: string; reduced?: boolean; state: Setup }) {
  const height = width < 768 ? 844 : 900
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: reduced ? "reduce" : "no-preference", hasTouch: width < 768, isMobile: width < 768, serviceWorkers: "block" })
  await context.addInitScript(
    ({ theme, overlay, role, rail }) => {
      if (sessionStorage.getItem("qa-seeded")) return
      sessionStorage.setItem("qa-seeded", "1")
      localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: theme, preset: "firouzeh" }, version: 0 }))
      localStorage.setItem("karvan-consent", JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 }))
      localStorage.setItem("karvan:demo-data", overlay)
      if (role) localStorage.setItem("karvan-role", role)
      if (rail) localStorage.setItem("karvan-account-rail", "1")
    },
    { theme, overlay: state.overlay ?? OVERLAY, role: state.role ?? null, rail: Boolean(state.rail) },
  )
  const page = await context.newPage()
  await (await context.newCDPSession(page)).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }] })
  page.on("console", (message) => {
    if (message.type() === "error" && !/404|ERR_|Failed to load resource/.test(message.text())) problems.push(`${state.path} ${width}: ${message.text().slice(0, 240)}`)
  })
  page.on("pageerror", (error) => problems.push(`${state.path} ${width}: ${error.message.slice(0, 240)}`))
  return { context, page }
}

const settle = async (page: Page, ms = 600) => {
  await page.waitForLoadState("load", { timeout: 30_000 }).catch(() => undefined)
  await page.evaluate(() => document.fonts.ready)
  // Pictures in view have arrived and faded in, so a sheet shows the page, not its blur-up.
  await page.waitForFunction(() => [...document.images].filter((image) => image.getBoundingClientRect().top < window.innerHeight * 2 && image.loading !== "lazy").every((image) => image.complete), undefined, { timeout: 15_000 }).catch(() => undefined)
  await page.waitForTimeout(ms)
}

const stillness = (page: Page) =>
  page.evaluate(() =>
    Promise.race([
      Promise.all(
        document
          .getAnimations()
          .filter((animation) => Number.isFinite(Number(animation.effect?.getComputedTiming().endTime)))
          .map((animation) => animation.finished.catch(() => undefined)),
      ),
      new Promise((done) => setTimeout(done, 3000)),
    ]),
  )

async function visit(page: Page, state: Setup, lang: string) {
  await page.goto(`${BASE}${lang === "fa" ? "/fa" : ""}${state.path}`)
  await settle(page)
  if (state.wait) await page.locator(state.wait).first().waitFor({ timeout: 30_000 }).catch(() => problems.push(`${state.path} ${lang}: never showed ${state.wait}`))
  if (state.act) await state.act(page).catch((error: Error) => problems.push(`${state.path} ${lang}: act failed: ${error.message.slice(0, 160)}`))
  await settle(page, 700)
}

async function sheet(frames: Buffer[], name: string, columns: number, cell: number) {
  const metas = await Promise.all(
    frames.map(async (frame) => {
      const buffer = await sharp(frame).resize({ width: cell }).jpeg({ quality: 82 }).toBuffer()
      const meta = await sharp(buffer).metadata()
      return { buffer, height: meta.height ?? 0 }
    }),
  )
  const cellH = Math.max(...metas.map((item) => item.height)) + 6
  const rows = Math.ceil(metas.length / columns)
  await sharp({ create: { width: (cell + 6) * columns, height: cellH * rows, channels: 3, background: { r: 120, g: 120, b: 120 } } })
    .composite(metas.map((item, index) => ({ input: item.buffer, left: (index % columns) * (cell + 6) + 3, top: Math.floor(index / columns) * cellH + 3 })))
    .jpeg({ quality: 82 })
    .toFile(`${OUT}/${name}.jpg`)
}

/** The page's frames, top to bottom, by the wheel (BUILD-RULES: never an instant scrollTo). */
async function frames(page: Page, tall: boolean) {
  const shots = [await page.screenshot()]
  if (!tall) return shots
  const height = page.viewportSize()?.height ?? 900
  for (let i = 0; i < 4; i++) {
    const before = await page.evaluate(() => window.scrollY)
    await page.mouse.move(Math.min(700, (page.viewportSize()?.width ?? 400) / 2), height / 2)
    await page.mouse.wheel(0, height * 0.8)
    await page.waitForTimeout(700)
    if ((await page.evaluate(() => window.scrollY)) === before) break
    shots.push(await page.screenshot())
  }
  return shots
}

const WIDTHS = (process.env.QA_WIDTHS ?? "390,768,1366,1440,1600").split(",").map(Number)
if (mode === "matrix") {
  const names = args.length > 0 ? args : Object.keys(STATES)
  for (const name of names) {
    const state = STATES[name] as Setup
    for (const width of WIDTHS) {
      const shots: Buffer[] = []
      for (const lang of ["en", "fa"]) {
        for (const theme of ["light", "dark"]) {
          const { context, page } = await open({ width, theme, state })
          await visit(page, state, lang)
          shots.push(...(await frames(page, Boolean(state.tall))))
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
          if (overflow > 0) problems.push(`${name} ${width} ${theme} ${lang}: scrolls sideways by ${overflow}px`)
          await context.close()
        }
      }
      const columns = Math.min(shots.length, width < 768 ? 8 : 4)
      await sheet(shots, `${name}-${width}`, columns, width < 768 ? 300 : 600)
      console.log(`${OUT}/${name}-${width}.jpg`)
    }
  }
} else if (mode === "motion") {
  // The sidebar folding: a frame every 40 ms from the press, at 1440, both languages.
  for (const lang of ["en", "fa"]) {
    const state = STATES.overview as Setup
    const { context, page } = await open({ width: 1440, state })
    await visit(page, state, lang)
    const shots: Buffer[] = []
    await page.locator("[data-account-fold]").click()
    for (let i = 0; i < 8; i++) {
      shots.push(await page.screenshot({ clip: { x: lang === "fa" ? 840 : 0, y: 0, width: 600, height: 560 } }))
      await page.waitForTimeout(40)
    }
    await page.locator("[data-account-fold]").click()
    for (let i = 0; i < 4; i++) {
      shots.push(await page.screenshot({ clip: { x: lang === "fa" ? 840 : 0, y: 0, width: 600, height: 560 } }))
      await page.waitForTimeout(60)
    }
    await sheet(shots, `motion-fold-${lang}`, 4, 600)
    await context.close()
  }
  // A tab changing: hover (the code arrives), press, and the panel as it lands.
  {
    const state = STATES.itinerary as Setup
    const { context, page } = await open({ width: 1440, state })
    await visit(page, state, "en")
    await page.locator("#trip-tab-payments").scrollIntoViewIfNeeded()
    const box = await page.locator("#trip-tab-panel").boundingBox()
    const clip = { x: 0, y: Math.max(0, (box?.y ?? 400) - 80), width: 1440, height: 620 }
    const shots: Buffer[] = [await page.screenshot({ clip })]
    await page.locator("#trip-tab-payments").hover()
    await page.locator("#trip-tab-payments").click()
    for (let i = 0; i < 7; i++) {
      shots.push(await page.screenshot({ clip }))
      await page.waitForTimeout(60)
    }
    await sheet(shots, "motion-tab", 4, 600)
    await context.close()
  }
  // The cancel flow's confirmation, step by step, and the moment it's done.
  {
    const state = STATES.manage as Setup
    const { context, page } = await open({ width: 1440, state })
    await visit(page, state, "fa")
    const card = page.locator("[data-cancel-step]")
    const shots: Buffer[] = []
    await card.scrollIntoViewIfNeeded()
    shots.push(await card.screenshot())
    await page.locator("[data-cancel-start]").click()
    shots.push(await card.screenshot())
    await page.locator('input[name="cancel-reason"]').nth(2).check()
    shots.push(await card.screenshot())
    await page.locator("[data-cancel-next]").click()
    await page.locator("[data-cancel-confirm]").waitFor()
    shots.push(await card.screenshot())
    await page.locator("[data-cancel-confirm-button]").click()
    for (let i = 0; i < 4; i++) {
      shots.push(await page.locator("#trip-tab-panel").screenshot())
      await page.waitForTimeout(80)
    }
    await sheet(shots, "motion-cancel", 4, 700)
    await context.close()
  }
  console.log(`${OUT}/motion-*.jpg`)
} else if (mode === "axe") {
  const names = args.length > 0 ? args : Object.keys(STATES)
  let serious = 0
  for (const name of names) {
    const state = STATES[name] as Setup
    for (const width of WIDTHS) {
      for (const lang of ["en", "fa"]) {
        for (const theme of ["light", "dark"]) {
          const { context, page } = await open({ width, theme, state })
          await visit(page, state, lang)
          await stillness(page)
          const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()
          const bad = result.violations.filter((item) => item.impact === "serious" || item.impact === "critical")
          serious += bad.length
          for (const item of bad) {
            console.log(`${name} ${width} ${lang} ${theme}: ${item.id} ${item.nodes.slice(0, 3).map((node) => node.target.join(" ")).join(" | ")}`)
            const first = item.nodes[0]
            console.log(`    why: ${(first?.failureSummary ?? "").replace(/\s+/g, " ").slice(0, 240)}`)
          }
          await context.close()
        }
      }
    }
    console.log(`${name}: done`)
  }
  console.log(`serious or critical: ${serious}`)
} else if (mode === "scan") {
  // Sideways scroll and console errors only, no pictures: light theme, both languages, every width.
  const names = args.length > 0 ? args : Object.keys(STATES)
  for (const name of names) {
    const state = STATES[name] as Setup
    for (const width of WIDTHS) {
      for (const lang of ["en", "fa"]) {
        const { context, page } = await open({ width, state })
        await visit(page, state, lang)
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        if (overflow > 0) problems.push(`${name} ${width} ${lang}: scrolls sideways by ${overflow}px`)
        await context.close()
      }
    }
    console.log(`${name}: scanned`)
  }
} else if (mode === "weight") {
  const shell = Number(args[0] ?? 0)
  const pages: [string, string][] = [
    ["/account", "[data-next-trip]"],
    ["/account/trips", "[data-trip]"],
    [`/account/trips/${NEXT}`, "[data-itinerary]"],
  ]
  for (const [base, wait] of pages) {
    for (const path of [base, `/fa${base}`]) {
      for (const width of [1440, 390]) {
        const state = { path: base, role: SARA }
        const { context, page } = await open({ width, state })
        await context.addInitScript(() => {
          const w = window as unknown as { __lcp: number; __cls: number; __shifts: string[] }
          w.__lcp = 0
          w.__cls = 0
          w.__shifts = []
          new PerformanceObserver((list) => { for (const entry of list.getEntries()) w.__lcp = entry.startTime }).observe({ type: "largest-contentful-paint", buffered: true })
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean; sources?: { node?: Node }[] })[]) {
              if (entry.hadRecentInput) continue
              w.__cls += entry.value
              w.__shifts.push(`${entry.value.toFixed(5)} ${(entry.sources ?? []).map((source) => (source.node as Element | undefined)?.className?.toString().slice(0, 40) ?? "?").join(",")}`)
            }
          }).observe({ type: "layout-shift", buffered: true })
        })
        await page.goto(`${BASE}${path}`, { waitUntil: "load" })
        await page.locator(wait).first().waitFor({ timeout: 30_000 })
        await page.waitForTimeout(800)
        const cdp = await context.newCDPSession(page)
        await cdp.send("Network.enable")
        await cdp.send("Network.setCacheDisabled", { cacheDisabled: true })
        const sizes = new Map<string, number>()
        const types = new Map<string, string>()
        cdp.on("Network.responseReceived", (event) => types.set(event.requestId, event.type))
        cdp.on("Network.loadingFinished", (event) => sizes.set(event.requestId, event.encodedDataLength))
        await page.goto(`${BASE}${path}`, { waitUntil: "load" })
        await page.locator(wait).first().waitFor({ timeout: 30_000 })
        await page.waitForTimeout(2000)
        const result = await page.evaluate(() => ({ lcp: Math.round((window as unknown as { __lcp: number }).__lcp), cls: (window as unknown as { __cls: number }).__cls, shifts: (window as unknown as { __shifts: string[] }).__shifts }))
        let js = 0
        let doc = 0
        let data = 0
        for (const [id, size] of sizes) {
          if (types.get(id) === "Script") js += size
          if (types.get(id) === "Document") doc += size
          if (types.get(id) === "Fetch" || types.get(id) === "XHR") data += size
        }
        console.log(`${path.padEnd(34)} ${String(width).padEnd(4)}  js ${(js / 1024).toFixed(1).padStart(6)}  over shell ${(js / 1024 - shell).toFixed(1).padStart(6)}  doc ${(doc / 1024).toFixed(1).padStart(5)}  data ${(data / 1024).toFixed(1).padStart(5)}  LCP ${String(result.lcp).padStart(5)}  CLS ${result.cls.toFixed(5)}  ${result.shifts.join(" | ").slice(0, 160)}`)
        await context.close()
      }
    }
  }
}

await browser.close()
console.log(problems.length > 0 ? problems.join("\n") : "no console errors, no sideways scroll")
process.exit(0)
