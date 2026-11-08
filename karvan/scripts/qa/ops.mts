#!/usr/bin/env node
/**
 * P7b's proof, in installed Chrome, against a server on :6602 (P7a's admin.mts, for the bookings and departures pages). Sheets and frames land
 * in .cache/qa/p7b. Run with tsx: the overlays it hands the browser are made by the app's own code.
 *
 *   npx tsx scripts/qa/ops.mts matrix [state...]   each state at 390/768/1440 (QA_WIDTHS) x light/dark x en/fa, scrolled by mouse.wheel
 *   npx tsx scripts/qa/ops.mts motion              frames: a calendar drag and its confirm, a board drop, a wizard step, the peek, a tab, the rooming list
 *   npx tsx scripts/qa/ops.mts axe [state...]      axe at each width, both directions, light and dark
 *   npx tsx scripts/qa/ops.mts weight <shell KB>   JS, document, data, LCP, CLS on each page, both languages, 390 and 1440, warmed
 *   npx tsx scripts/qa/ops.mts inp                 INP of a sort, a facet, a search, a calendar view, a board drop by keyboard, a wizard step
 */
import { existsSync, mkdirSync, statSync } from "node:fs"

import AxeBuilder from "@axe-core/playwright"
import { chromium, type Page } from "@playwright/test"
import sharp from "sharp"

import "../../src/lib/mock/runtime"
import { readOverlay, resetOverlay } from "../../src/lib/api/overlay-store"
import { dbFor } from "../../src/lib/mock/db"
import { demoToday } from "../../src/lib/clock"

const BASE = process.env.BASE ?? "http://localhost:6602"
const OUT = ".cache/qa/p7b"
mkdirSync(OUT, { recursive: true })
const [mode = "matrix", ...args] = process.argv.slice(2)
const browser = await chromium.launch({ channel: "chrome" })
const problems: string[] = []
const keep = problems.push.bind(problems)
problems.push = (...items: string[]) => {
  for (const item of items) console.log(`problem: ${item}`)
  return keep(...items)
}

resetOverlay()
const OVERLAY = JSON.stringify(readOverlay())
const ADMIN = JSON.stringify({ state: { role: "admin", account: "stf-daniel-rezaei", until: Date.now() + 86_400_000 }, version: 0 })
const db = dbFor(demoToday())
const gone = (rows: readonly { id: string }[]) => ({ created: {}, patched: {}, removed: rows.map((row) => row.id) })
const NO_BOOKINGS = JSON.stringify({ v: 1, collections: { bookings: gone(db.bookings), payments: gone(db.payments), refunds: gone(db.refunds), invoices: gone(db.invoices) } })
const NO_DEPARTURES = JSON.stringify({ v: 1, collections: { departures: gone(db.departures), bookings: gone(db.bookings) } })
const SLOW = JSON.stringify({ latency: [120000, 120000], errorRate: 0 })
const FAIL = JSON.stringify({ latency: [100, 200], errorRate: 1 })
const REF = "TRV-W4CA9N"
/** The upcoming departure with the most bookings on it: a manifest with something to show. */
const DEP = [...db.departures].filter((departure) => departure.startDate > db.today).sort((a, b) => db.bookings.filter((booking) => booking.departureId === b.id && booking.status !== "cancelled").length - db.bookings.filter((booking) => booking.departureId === a.id && booking.status !== "cancelled").length)[0]?.id ?? "dep_03_sara"
const EMPTY_DEP = db.departures.find((departure) => departure.startDate > db.today && !db.bookings.some((booking) => booking.departureId === departure.id))?.id ?? DEP

type Setup = { path: string; overlay?: string; storage?: Record<string, string>; act?: (page: Page) => Promise<void>; tall?: boolean; wait?: string; network?: string }
const LIST = "[data-table='bookings'] [data-row-id]"
// A phone's month draws dots and the day's list, not chips: either says the calendar has its bookings.
const CAL = "[data-calendar-main] :is([data-event], .ops-dot)"
const BOARD = "[data-board] [data-card]"
const WIZ = "[data-wizard]"
const BOOKING = `[data-booking="${REF}"]`
const DEPS = "[data-table='departures'] [data-row-id]"
const HEAT = "[data-heat-cell]"
const MANIFEST = `[data-manifest="${DEP}"]`

const next = (page: Page) => page.locator("[data-wizard-next]").click()
async function toStep(page: Page, step: number) {
  if (step >= 2) await next(page)
  if (step >= 3) {
    await page.locator('[data-choice^="departure:"]:not(.is-disabled)').first().click()
    await next(page)
  }
  for (let at = 4; at <= step; at++) await next(page)
  await page.waitForTimeout(300)
}
/** A phone's month has no chips and no "+N more": a day's tap lists its bookings under the month. True when it tapped one. */
async function phoneDay(page: Page) {
  const day = page.locator(".ops-day-tap:has(.ops-dot)").first()
  if ((await page.locator(".ops-day-tap").count()) === 0) return false
  await day.click()
  await page.waitForTimeout(300)
  return true
}
/** On a phone, the first day whose list holds a booking that can still move (a Jalali month opens on days already gone). */
async function phoneMovable(page: Page) {
  const taps = page.locator(".ops-day-tap:has(.ops-dot)")
  for (let index = 0; index < (await taps.count()); index++) {
    await taps.nth(index).click()
    await page.waitForTimeout(200)
    if ((await page.locator(".ops-event:not(.is-fixed)").count()) > 0) return
  }
}
const tab = (id: string) => async (page: Page) => {
  await page.locator(`[data-page-tab="${id}"]`).click()
  await page.waitForTimeout(400)
}

const STATES: Record<string, Setup> = {
  list: { path: "/admin/bookings", wait: LIST, tall: true },
  "list-skeleton": { path: "/admin/bookings", wait: "[data-table-state='pending']", network: SLOW },
  "list-empty": { path: "/admin/bookings", wait: "[data-table-state='empty']", overlay: NO_BOOKINGS },
  "list-error": { path: "/admin/bookings", wait: "[data-table-state='error']", network: FAIL },
  "list-action": { path: "/admin/bookings?view=action&f=q_action~1", wait: LIST },
  "list-upcoming": { path: "/admin/bookings?view=upcoming&f=q_upcoming~1&sort=start.asc", wait: LIST },
  "list-unpaid": { path: "/admin/bookings?view=unpaid&f=q_unpaid~1&sort=due.desc", wait: LIST },
  "list-cancelled": { path: "/admin/bookings?view=cancelled&f=q_cancelled~1", wait: LIST },
  "list-peek": { path: `/admin/bookings?peek=${REF}`, wait: "[data-peek-body]" },
  "list-bulk": { path: "/admin/bookings", wait: LIST, act: async (page) => { const boxes = page.locator("[data-table='bookings'] [data-row-id] [role='checkbox']"); for (const index of [0, 1, 2]) await boxes.nth(index).click({ force: true }); await page.locator("[data-bulk-bar]").waitFor() } },
  calendar: { path: "/admin/bookings/calendar", wait: CAL, tall: true },
  "calendar-skeleton": { path: "/admin/bookings/calendar", wait: "[data-calendar-state='pending']", network: SLOW },
  "calendar-empty": { path: "/admin/bookings/calendar", wait: "[data-calendar-state='empty']", overlay: NO_BOOKINGS },
  "calendar-error": { path: "/admin/bookings/calendar", wait: "[data-calendar-state='error']", network: FAIL },
  "calendar-week": { path: "/admin/bookings/calendar", wait: CAL, act: async (page) => { await page.locator('[data-calendar-switch="week"]').click(); await page.locator("[data-week]").waitFor(); await page.locator("[data-calendar-next]").click(); await page.waitForTimeout(300) } },
  "calendar-timeline": { path: "/admin/bookings/calendar", wait: CAL, tall: true, act: async (page) => { await page.locator('[data-calendar-switch="timeline"]').click(); await page.locator("[data-timeline]").waitFor() } },
  "calendar-more": { path: "/admin/bookings/calendar", wait: CAL, act: async (page) => { if (await phoneDay(page)) return; const more = page.locator("[data-more]"); if ((await more.count()) === 0) await page.locator("[data-calendar-next]").click(); await page.locator("[data-more]").first().click(); await page.locator("[data-more-popover]").waitFor() } },
  "calendar-confirm": { path: "/admin/bookings/calendar", wait: CAL, act: async (page) => { await phoneMovable(page); const chip = page.locator(".ops-event:not(.is-fixed)").first(); await chip.click(); await page.locator("[data-event-card] [data-move-picker]").click(); await page.locator("[data-move-date]").first().click(); await page.locator("[data-move-preview]").waitFor() } },
  board: { path: "/admin/bookings/board", wait: BOARD, tall: true },
  "board-skeleton": { path: "/admin/bookings/board", wait: "[data-board-state='pending']", network: SLOW },
  "board-empty": { path: "/admin/bookings/board", wait: "[data-board]", overlay: NO_BOOKINGS },
  "board-error": { path: "/admin/bookings/board", wait: "[data-board-state='error']", network: FAIL },
  wizard: { path: "/admin/bookings/new", wait: WIZ, tall: true },
  "wizard-skeleton": { path: "/admin/bookings/new", wait: "[data-wizard-state='pending']", network: SLOW },
  "wizard-error": { path: "/admin/bookings/new", wait: "[data-wizard-state='error']", network: FAIL },
  "wizard-empty": { path: "/admin/bookings/new", wait: WIZ, act: async (page) => { await page.locator("[data-customer-search]").fill("qqzz"); await page.locator("[data-customer-none]").waitFor() } },
  ...Object.fromEntries([2, 3, 4, 5, 6, 7].map((step) => [`wizard-step${step}`, { path: `/admin/bookings/new?from=${REF}`, wait: WIZ, tall: true, act: (page: Page) => toStep(page, step) } satisfies Setup])),
  "wizard-new-customer": { path: "/admin/bookings/new", wait: WIZ, act: async (page) => { await page.locator('[data-customer-mode="new"]').click(); await page.locator("#kit-newName").waitFor() } },
  edit: { path: `/admin/bookings/${REF}/edit`, wait: WIZ, tall: true },
  "edit-diff": { path: `/admin/bookings/${REF}/edit`, wait: WIZ, act: async (page) => { await next(page); await next(page); await page.locator('[data-stepper="adults"] button').last().click(); for (let at = 0; at < 4; at++) await next(page); await page.locator("[data-wizard-submit]").click(); await page.locator("[data-diff-review]").waitFor() } },
  "edit-skeleton": { path: `/admin/bookings/${REF}/edit`, wait: "[data-wizard-state='pending']", network: SLOW },
  "edit-error": { path: `/admin/bookings/${REF}/edit`, wait: "[data-wizard-state='error']", network: FAIL },
  "edit-not-found": { path: "/admin/bookings/TRV-ZZZZZZ/edit", wait: "[data-booking-not-found]" },
  detail: { path: `/admin/bookings/${REF}`, wait: BOOKING, tall: true },
  "detail-skeleton": { path: `/admin/bookings/${REF}`, wait: "[data-booking-state='pending']", network: SLOW },
  "detail-error": { path: `/admin/bookings/${REF}`, wait: "[data-booking-state='error']", network: FAIL },
  "detail-not-found": { path: "/admin/bookings/TRV-ZZZZZZ", wait: "[data-booking-not-found]" },
  "detail-payments": { path: `/admin/bookings/${REF}`, wait: BOOKING, tall: true, act: tab("payments") },
  "detail-documents": { path: `/admin/bookings/${REF}`, wait: BOOKING, act: tab("documents") },
  "detail-communication": { path: `/admin/bookings/${REF}`, wait: BOOKING, tall: true, act: tab("communication") },
  "detail-composer": { path: `/admin/bookings/${REF}`, wait: BOOKING, tall: true, act: async (page) => { await tab("communication")(page); await page.locator('[data-select="composer-template"]').click(); await page.locator('[data-option="reminder"]').click(); await page.waitForFunction(() => ((document.querySelector("[data-composer-body]") as HTMLTextAreaElement | null)?.value ?? "").length > 0, undefined, { timeout: 20_000 }) } },
  "detail-activity": { path: `/admin/bookings/${REF}`, wait: BOOKING, tall: true, act: tab("activity") },
  "detail-notes": { path: `/admin/bookings/${REF}`, wait: BOOKING, act: async (page) => { await tab("notes")(page); await page.locator("[data-note-body]").fill("@ce"); await page.waitForTimeout(300) } },
  "detail-cancel": { path: `/admin/bookings/${REF}`, wait: BOOKING, act: async (page) => { await page.locator('[data-quick="cancel"]').click(); await page.locator('[data-action-dialog="cancel"]').waitFor() } },
  departures: { path: "/admin/departures", wait: DEPS, tall: true },
  "departures-skeleton": { path: "/admin/departures", wait: "[data-table-state='pending']", network: SLOW },
  "departures-empty": { path: "/admin/departures", wait: "[data-table-state='empty']", overlay: NO_DEPARTURES },
  "departures-error": { path: "/admin/departures", wait: "[data-table-state='error']", network: FAIL },
  "departures-recurrence": { path: "/admin/departures", wait: DEPS, act: async (page) => { await page.locator('[data-departure-tool="create"]').click(); await page.locator("[data-recurrence-preview] [data-plan-date]").first().waitFor({ timeout: 30_000 }) } },
  "departures-season": { path: "/admin/departures", wait: DEPS, act: async (page) => { await page.locator('[data-departure-tool="season"]').click(); await page.locator("[data-season-preview]").waitFor() } },
  "departures-blackouts": { path: "/admin/departures", wait: DEPS, act: async (page) => { await page.locator('[data-departure-tool="blackouts"]').click(); await page.locator("[data-blackout]").first().waitFor() } },
  heatmap: { path: "/admin/departures/calendar", wait: HEAT, tall: true },
  "heatmap-skeleton": { path: "/admin/departures/calendar", wait: ".ops-cal-main [data-slot='skeleton'], .ops-cal-main .animate-pulse", network: SLOW },
  "heatmap-empty": { path: "/admin/departures/calendar", wait: "[data-heat-state='empty']", overlay: NO_DEPARTURES },
  "heatmap-error": { path: "/admin/departures/calendar", wait: ".ops-cal-main [role='alert']", network: FAIL },
  manifest: { path: `/admin/departures/${DEP}`, wait: MANIFEST, tall: true },
  "manifest-skeleton": { path: `/admin/departures/${DEP}`, wait: "[data-manifest-state='pending']", network: SLOW },
  "manifest-empty": { path: `/admin/departures/${EMPTY_DEP}`, wait: `[data-manifest="${EMPTY_DEP}"]` },
  "manifest-error": { path: `/admin/departures/${DEP}`, wait: "[data-manifest-state='error']", network: FAIL },
  "manifest-not-found": { path: "/admin/departures/dep_99_20991231", wait: "[data-departure-not-found]" },
  "manifest-rooming": { path: `/admin/departures/${DEP}`, wait: MANIFEST, tall: true, act: async (page) => { await tab("rooming")(page); await page.locator("[data-rooming-generate]").click(); await page.locator("[data-room]").first().waitFor(); await page.waitForTimeout(900) } },
  "manifest-transport": { path: `/admin/departures/${DEP}`, wait: MANIFEST, act: tab("transport") },
  "manifest-message": { path: `/admin/departures/${DEP}`, wait: MANIFEST, act: async (page) => { await page.locator('[data-manifest-action="message"]').click(); await page.locator("[data-message-all]").waitFor() } },
}

async function open({ width, theme = "light", reduced = false, state }: { width: number; theme?: string; reduced?: boolean; state: Setup }) {
  const height = width < 768 ? 844 : 900
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: reduced ? "reduce" : "no-preference", hasTouch: width < 768, isMobile: width < 768, serviceWorkers: "block" })
  await context.addInitScript(
    ({ theme, overlay, role, storage, network }) => {
      if (sessionStorage.getItem("qa-seeded")) return
      sessionStorage.setItem("qa-seeded", "1")
      localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: theme, preset: "firouzeh" }, version: 0 }))
      localStorage.setItem("karvan-consent", JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 }))
      localStorage.setItem("karvan:demo-data", overlay)
      localStorage.setItem("karvan-role", role)
      if (network) localStorage.setItem("karvan:demo-network", network)
      for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value)
    },
    { theme, overlay: state.overlay ?? OVERLAY, role: ADMIN, storage: state.storage ?? {}, network: state.network ?? null },
  )
  const page = await context.newPage()
  await (await context.newCDPSession(page)).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }] })
  page.on("console", (message) => {
    if (message.type() === "error" && !/404|ERR_|Failed to load resource|Simulated failure/.test(message.text())) problems.push(`${state.path} ${width}: ${message.text().slice(0, 240)}`)
  })
  page.on("pageerror", (error) => problems.push(`${state.path} ${width}: ${error.message.slice(0, 240)}`))
  return { context, page }
}

const settle = async (page: Page, ms = 600) => {
  await page.waitForLoadState("load", { timeout: 30_000 }).catch(() => undefined)
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(ms)
}
const stillness = (page: Page) =>
  page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((animation) => Number.isFinite(Number(animation.effect?.getComputedTiming().endTime))).map((animation) => animation.finished.catch(() => undefined))), new Promise((done) => setTimeout(done, 3000))]))

async function visit(page: Page, state: Setup, lang: string) {
  await page.goto(`${BASE}${lang === "fa" ? "/fa" : ""}${state.path}`)
  await settle(page)
  if (state.wait) await page.locator(state.wait).first().waitFor({ timeout: 45_000 }).catch(() => problems.push(`${state.path} ${lang}: never showed ${state.wait}`))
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

async function frames(page: Page, tall: boolean) {
  const shots = [await page.screenshot()]
  if (!tall) return shots
  const height = page.viewportSize()?.height ?? 900
  for (let i = 0; i < 3; i++) {
    const before = await page.evaluate(() => window.scrollY)
    await page.mouse.move(Math.min(700, (page.viewportSize()?.width ?? 400) / 2), height / 2)
    await page.mouse.wheel(0, height * 0.8)
    await page.waitForTimeout(700)
    if ((await page.evaluate(() => window.scrollY)) === before) break
    shots.push(await page.screenshot())
  }
  return shots
}

const WIDTHS = (process.env.QA_WIDTHS ?? "390,768,1440").split(",").map(Number)
if (mode === "matrix") {
  const since = Number(process.env.QA_SINCE ?? 0)
  const names = args.length > 0 ? args : Object.keys(STATES)
  for (const name of names) {
    const state = STATES[name] as Setup
    if (!state) {
      problems.push(`no state ${name}`)
      continue
    }
    for (const width of WIDTHS) {
      const file = `${OUT}/${name}-${width}.jpg`
      if (since > 0 && existsSync(file) && statSync(file).mtimeMs > since) continue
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
      await sheet(shots, `${name}-${width}`, Math.min(shots.length, width < 768 ? 8 : 4), width < 768 ? 300 : 600)
      console.log(`${OUT}/${name}-${width}.jpg`)
    }
  }
} else if (mode === "shot") {
  // One state, one width, one language and theme, at full size, to read the words: `shot <state> <width> <lang> <theme> [fullPage]`.
  const [name = "list", width = "1440", lang = "en", theme = "light", full] = args
  const state = STATES[name] as Setup
  const { context, page } = await open({ width: Number(width), theme, state })
  await visit(page, state, lang)
  await page.screenshot({ path: `${OUT}/shot-${name}-${width}-${lang}-${theme}.png`, fullPage: Boolean(full) })
  console.log(`${OUT}/shot-${name}-${width}-${lang}-${theme}.png`)
  await context.close()
} else if (mode === "motion") {
  const run = async (name: string, state: Setup, width: number, lang: string, steps: (page: Page, shot: () => Promise<void>) => Promise<void>) => {
    const { context, page } = await open({ width, state })
    await visit(page, state, lang)
    const cdp = await context.newCDPSession(page)
    await cdp.send("Animation.enable")
    await cdp.send("Animation.setPlaybackRate", { playbackRate: Number(process.env.QA_PLAYBACK ?? 0.1) })
    const shots: Buffer[] = []
    const shot = async () => void shots.push(await page.screenshot())
    await steps(page, shot).catch((error: Error) => problems.push(`motion ${name} ${lang}: ${error.message.slice(0, 200)}`))
    if (shots.length > 0) await sheet(shots, `motion-${name}-${width}-${lang}`, Math.min(4, shots.length), width < 768 ? 300 : 600)
    console.log(`${OUT}/motion-${name}-${width}-${lang}.jpg (${shots.length} frames)`)
    await context.close()
  }
  const burst = async (shot: () => Promise<void>, count: number, ms: number, page: Page) => {
    for (let i = 0; i < count; i++) {
      await shot()
      await page.waitForTimeout(ms)
    }
  }
  const drag = async (page: Page, shot: () => Promise<void>, from: { x: number; y: number }, to: { x: number; y: number }) => {
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await page.mouse.move(from.x + 16, from.y + 4, { steps: 3 })
    for (let i = 1; i <= 5; i++) {
      await page.mouse.move(from.x + ((to.x - from.x) * i) / 5, from.y + ((to.y - from.y) * i) / 5, { steps: 4 })
      await shot()
    }
    await page.mouse.up()
  }
  for (const lang of ["en", "fa"]) {
    await run("calendar-drag", STATES["calendar-timeline"] as Setup, 1440, lang, async (page, shot) => {
      const chip = page.locator("[data-timeline] .ops-event:not(.is-fixed)").first()
      await chip.evaluate((element) => {
        const scroller = element.closest<HTMLElement>("[data-timeline]")
        if (scroller) scroller.scrollLeft += element.getBoundingClientRect().left - scroller.getBoundingClientRect().left - 240
      })
      const box = await chip.boundingBox()
      if (!box) throw new Error("no chip")
      await page.mouse.move(box.x + 10, box.y + box.height / 2)
      await page.mouse.down()
      await page.mouse.move(box.x + 24, box.y + box.height / 2, { steps: 3 })
      const target = page.locator("[data-timeline] [data-target]").first()
      await target.waitFor()
      const to = await target.boundingBox()
      if (!to) throw new Error("no target")
      for (let i = 1; i <= 5; i++) {
        await page.mouse.move(box.x + 10 + ((to.x + to.width / 2 - box.x - 10) * i) / 5, box.y + box.height / 2 + ((to.y + to.height / 2 - box.y - box.height / 2) * i) / 5, { steps: 4 })
        await shot()
      }
      await page.mouse.up()
      await page.locator("[data-move-preview]").waitFor({ timeout: 20_000 })
      await burst(shot, 3, 120, page)
    })
    await run("board-drop", STATES.board as Setup, 1440, lang, async (page, shot) => {
      const handle = page.locator('[data-column="pending"] [data-card-handle]').first()
      const from = await handle.boundingBox()
      const to = await page.locator('[data-column="confirmed"]').boundingBox()
      if (!from || !to) throw new Error("no card")
      await shot()
      await drag(page, shot, { x: from.x + 8, y: from.y + 8 }, { x: to.x + to.width / 2, y: to.y + 160 })
      await burst(shot, 3, 120, page)
    })
    await run("wizard-step", { path: `/admin/bookings/new?from=${REF}`, wait: WIZ }, 1440, lang, async (page, shot) => {
      await shot()
      await next(page)
      await burst(shot, 3, 60, page)
      await page.locator('[data-choice^="departure:"]:not(.is-disabled)').first().click()
      await next(page)
      await burst(shot, 3, 60, page)
    })
    await run("peek", STATES.list as Setup, 1440, lang, async (page, shot) => {
      await shot()
      await page.locator("[data-table='bookings'] tbody tr[data-row-id]").first().locator("td").nth(5).click()
      await burst(shot, 7, 45, page)
    })
    await run("detail-tab", STATES.detail as Setup, 1440, lang, async (page, shot) => {
      await shot()
      await page.locator('[data-page-tab="payments"]').click()
      await burst(shot, 3, 60, page)
      await page.locator('[data-page-tab="activity"]').click()
      await burst(shot, 3, 60, page)
    })
    await run("rooming", { ...(STATES.manifest as Setup), act: tab("rooming") }, 1440, lang, async (page, shot) => {
      await shot()
      await page.locator("[data-rooming-generate]").click()
      await burst(shot, 7, 90, page)
    })
  }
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
            console.log(`    why: ${(item.nodes[0]?.failureSummary ?? "").replace(/\s+/g, " ").slice(0, 240)}`)
          }
          await context.close()
        }
      }
    }
    console.log(`${name}: done`)
  }
  console.log(`serious or critical: ${serious}`)
} else if (mode === "weight") {
  // The shell by the same count as the pages (warmed, then measured), unless one is given: `/checkout/failed`, the page with least on it.
  let shell = Number(args[0] ?? 0)
  if (!shell) {
    const { context, page } = await open({ width: 1440, state: { path: "/checkout/failed" } })
    await page.goto(`${BASE}/checkout/failed`, { waitUntil: "load" })
    await page.waitForTimeout(1500)
    const cdp = await context.newCDPSession(page)
    await cdp.send("Network.enable")
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true })
    const sizes = new Map<string, number>()
    const types = new Map<string, string>()
    cdp.on("Network.responseReceived", (event) => types.set(event.requestId, event.type))
    cdp.on("Network.loadingFinished", (event) => sizes.set(event.requestId, event.encodedDataLength))
    await page.goto(`${BASE}/checkout/failed`, { waitUntil: "load" })
    await page.waitForTimeout(2500)
    for (const [id, size] of sizes) if (types.get(id) === "Script") shell += size / 1024
    console.log(`shell /checkout/failed: js ${shell.toFixed(1)} KB`)
    await context.close()
  }
  const pages: [string, string][] = [
    ["/admin/bookings", LIST],
    ["/admin/bookings/calendar", CAL],
    ["/admin/bookings/board", BOARD],
    ["/admin/bookings/new", WIZ],
    [`/admin/bookings/${REF}`, BOOKING],
    [`/admin/bookings/${REF}/edit`, WIZ],
    ["/admin/departures", DEPS],
    ["/admin/departures/calendar", HEAT],
    [`/admin/departures/${DEP}`, MANIFEST],
  ]
  for (const [path, ready] of pages) {
    for (const lang of ["en", "fa"]) {
      for (const width of [1440, 390]) {
        const { context, page } = await open({ width, state: { path } })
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
        const url = `${BASE}${lang === "fa" ? "/fa" : ""}${path}`
        await page.goto(url, { waitUntil: "load" })
        await page.locator(ready).first().waitFor({ timeout: 45_000 }).catch(() => undefined)
        await page.waitForTimeout(800)
        const cdp = await context.newCDPSession(page)
        await cdp.send("Network.enable")
        await cdp.send("Network.setCacheDisabled", { cacheDisabled: true })
        const sizes = new Map<string, number>()
        const types = new Map<string, string>()
        cdp.on("Network.responseReceived", (event) => types.set(event.requestId, event.type))
        cdp.on("Network.loadingFinished", (event) => sizes.set(event.requestId, event.encodedDataLength))
        await page.goto(url, { waitUntil: "load" })
        await page.locator(ready).first().waitFor({ timeout: 45_000 }).catch(() => problems.push(`${path} ${lang} ${width}: never ready`))
        await page.waitForTimeout(2500)
        const result = await page.evaluate(() => ({ lcp: Math.round((window as unknown as { __lcp: number }).__lcp), cls: (window as unknown as { __cls: number }).__cls, shifts: (window as unknown as { __shifts: string[] }).__shifts }))
        let js = 0
        let doc = 0
        let data = 0
        for (const [id, size] of sizes) {
          if (types.get(id) === "Script") js += size
          if (types.get(id) === "Document") doc += size
          if (types.get(id) === "Fetch" || types.get(id) === "XHR") data += size
        }
        console.log(`${(lang === "fa" ? "/fa" : "") + path}`.padEnd(36) + ` ${String(width).padEnd(4)}  js ${(js / 1024).toFixed(1).padStart(6)}  over shell ${(js / 1024 - shell).toFixed(1).padStart(6)}  doc ${(doc / 1024).toFixed(1).padStart(5)}  data ${(data / 1024).toFixed(1).padStart(5)}  LCP ${String(result.lcp).padStart(5)}  CLS ${result.cls.toFixed(5)}  ${result.shifts.join(" | ").slice(0, 120)}`)
        await context.close()
      }
    }
  }
} else if (mode === "inp") {
  const measure = async (name: string, state: Setup, lang: string, width: number, act: (page: Page) => Promise<void>) => {
    const { context, page } = await open({ width, state })
    await context.addInitScript(() => {
      const w = window as unknown as { __inp: number }
      w.__inp = 0
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & { interactionId?: number; duration: number })[]) if (entry.interactionId) w.__inp = Math.max(w.__inp, entry.duration)
      }).observe({ type: "event", buffered: true, durationThreshold: 16 } as PerformanceObserverInit)
    })
    await visit(page, state, lang)
    await page.evaluate(() => ((window as unknown as { __inp: number }).__inp = 0))
    await act(page).catch((error: Error) => problems.push(`inp ${name}: ${error.message.slice(0, 160)}`))
    await page.waitForTimeout(800)
    const inp = await page.evaluate(() => (window as unknown as { __inp: number }).__inp)
    await context.close()
    return inp
  }
  // One reading swings with whatever else the laptop does (a sort read 152 ms, then 232, then 488): QA_REPEAT readings each, median and worst.
  const repeat = Number(process.env.QA_REPEAT ?? 1)
  const once = measure
  const measureMany = async (name: string, state: Setup, lang: string, width: number, act: (page: Page) => Promise<void>) => {
    const readings: number[] = []
    for (let index = 0; index < repeat; index++) readings.push(await once(name, state, lang, width, act))
    readings.sort((a, b) => a - b)
    const median = readings[Math.floor(readings.length / 2)] ?? 0
    console.log(`INP ${name.padEnd(30)} ${lang} ${width}: median ${Math.round(median)} ms, worst ${Math.round(readings.at(-1) ?? 0)} (${readings.map(Math.round).join(" ")})`)
  }
  for (const lang of ["en", "fa"]) {
    for (const width of [1440, 390]) {
      await measureMany("list sort (total)", STATES.list as Setup, lang, width, async (page) => { if (await page.locator('[data-sort="total"]').isVisible()) await page.locator('[data-sort="total"]').click(); else await page.locator("[data-view='unpaid']").click() })
      await measureMany("list facet (status)", STATES.list as Setup, lang, width, async (page) => { await page.locator('[data-facet="status"]').click(); await page.locator('[data-facet-option="pending"]').click() })
      await measureMany("list search (one key)", STATES.list as Setup, lang, width, async (page) => { await page.locator("[data-table-search]").click(); await page.keyboard.type("s") })
      await measureMany("calendar view switch (week)", STATES.calendar as Setup, lang, width, async (page) => { await page.locator('[data-calendar-switch="week"]').click() })
      await measureMany("calendar view switch (timeline)", STATES.calendar as Setup, lang, width, async (page) => { await page.locator('[data-calendar-switch="timeline"]').click() })
      if (width >= 1280)
        await measureMany("board drop by keyboard", STATES.board as Setup, lang, width, async (page) => {
          const handle = page.locator('[data-column="pending"] [data-card-handle]').first()
          await handle.focus()
          await page.keyboard.press("Space")
          await page.waitForTimeout(150)
          await page.keyboard.press("ArrowRight")
          await page.waitForTimeout(150)
          await page.keyboard.press("Space")
        })
      await measureMany("wizard step (next)", { path: `/admin/bookings/new?from=${REF}`, wait: WIZ }, lang, width, async (page) => { await next(page) })
    }
  }
}

await browser.close()
console.log(problems.length > 0 ? problems.join("\n") : "no console errors, no sideways scroll")
process.exit(0)
