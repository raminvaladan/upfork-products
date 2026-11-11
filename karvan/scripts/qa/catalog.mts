#!/usr/bin/env node
/**
 * P7c's proof, in installed Chrome, against a server on :6602 (P7b's ops.mts, for the catalog's pages). Sheets and frames land
 * in .cache/qa/p7c. Run with tsx: the overlays it hands the browser are made by the app's own code.
 *
 *   npx tsx scripts/qa/catalog.mts matrix [state...]   each state at 390/768/1440 (QA_WIDTHS) x light/dark x en/fa, scrolled by mouse.wheel
 *   npx tsx scripts/qa/catalog.mts motion [name...]     frames: a gallery reorder, a day dragged, a step change, the focal point, the route, the grid toggle
 *   npx tsx scripts/qa/catalog.mts axe [state...]      axe at each width, both directions, light and dark
 *   npx tsx scripts/qa/catalog.mts weight <shell KB>   JS, document, data, LCP, CLS on each page, both languages, 390 and 1440, warmed
 *   npx tsx scripts/qa/catalog.mts inp                 INP of a sort, a facet, the grid toggle, an inline price, a builder step, a day dragged by keyboard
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
const OUT = ".cache/qa/p7c"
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
const SLOW = JSON.stringify({ latency: [120000, 120000], errorRate: 0 })
const FAIL = JSON.stringify({ latency: [100, 200], errorRate: 1 })

type Setup = { path: string; overlay?: string; storage?: Record<string, string>; act?: (page: Page) => Promise<void>; tall?: boolean; wait?: string; network?: string }
const KYOTO = "tr-kyoto-autumn-colours"
const NO_TOURS = JSON.stringify({ v: 1, collections: { tours: gone(db.tours) } })
const NO_EXTRAS = JSON.stringify({ v: 1, collections: { extras: gone(db.extras) } })
const NO_STAYS = JSON.stringify({ v: 1, collections: { stays: gone(db.stays) } })
const NO_DESTINATIONS = JSON.stringify({ v: 1, collections: { destinations: gone(db.destinations), tours: gone(db.tours) } })
const LIST = "[data-table='tours'] [data-row-id]"
const GRID = "[data-tour-grid] [data-tour-card-id]"
const WIZ = "[data-wizard] [data-wizard-step]"
const OVERVIEW = "[data-tour-overview]"
const DESTS = "[data-table='destinations'] [data-row-id]"
const DEST = "[data-destination-editor]"
const EXTRAS = "[data-table='extras'] [data-row-id]"
const STAYS = "[data-table='stays'] [data-row-id]"
const PREVIEW = "[data-tour-preview='ready']"

const next = (page: Page) => page.locator("[data-wizard-next]").click()
const goStep = (id: string) => async (page: Page) => {
  await page.locator(`[data-wizard-step="${id}"] button`).click()
  await page.locator(`[data-wizard-step="${id}"].is-current`).waitFor()
  await page.waitForTimeout(400)
}
/** A new tour with the first step filled, so the later steps open (an edit opens them all). */
async function basics(page: Page) {
  await page.locator("#tb-title-en").fill("Silk Road in Autumn")
  await page.locator("#tb-title-fa").fill("جادهٔ ابریشم در پاییز")
  await page.locator("#tb-summary-en").fill("Twelve unhurried days along the old caravan roads.")
  await page.locator("#tb-summary-fa").fill("دوازده روز آرام در راه‌های کهن کاروان‌رو.")
  await page.locator('[data-region="mena"]').click()
  await page.locator('[data-destination="dst-isfahan"]').click()
  await page.locator('[data-chip="cultural"]').first().click()
  for (const id of ["startCity", "endCity"]) {
    await page.locator(`#tb-${id}-en`).fill("Isfahan")
    await page.locator(`#tb-${id}-fa`).fill("اصفهان")
  }
}
const editStep = (id: string, act?: (page: Page) => Promise<void>) =>
  ({ path: `/admin/tours/${KYOTO}/edit`, wait: WIZ, tall: true, act: async (page: Page) => { await goStep(id)(page); if (act) await act(page) } }) satisfies Setup

const STATES: Record<string, Setup> = {
  list: { path: "/admin/tours", wait: LIST, tall: true },
  "list-skeleton": { path: "/admin/tours", wait: "[data-table-state='pending']", network: SLOW },
  "list-empty": { path: "/admin/tours", wait: "[data-table-state='empty']", overlay: NO_TOURS },
  "list-error": { path: "/admin/tours", wait: "[data-table-state='error']", network: FAIL },
  "list-grid": { path: "/admin/tours?layout=grid", wait: GRID, tall: true },
  ...Object.fromEntries(["published", "draft", "scheduled", "signature", "archived"].map((view) => [`list-${view}`, { path: `/admin/tours?view=${view}&f=q_${view}~1`, wait: "[data-table='tours']" } satisfies Setup])),
  "list-price": { path: "/admin/tours", wait: LIST, act: async (page) => { await page.locator(`[data-price-edit]`).first().click(); await page.locator("[data-price-input]").first().fill("12") } },
  "list-bulk": { path: "/admin/tours", wait: LIST, act: async (page) => { const boxes = page.locator("[data-table='tours'] [data-row-id] [role='checkbox']"); for (const index of [0, 1, 2]) await boxes.nth(index).click({ force: true }); await page.locator("[data-bulk-bar]").waitFor() } },
  "list-archive": { path: "/admin/tours", wait: LIST, act: async (page) => { await page.locator("[data-row-menu]").first().click(); await page.locator('[data-row-action="archive"]').click(); await page.locator("[data-archive-dialog]").waitFor() } },
  builder: { path: "/admin/tours/new", wait: WIZ, tall: true },
  "builder-skeleton": { path: "/admin/tours/new", wait: "[data-builder-state='pending']", network: SLOW },
  "builder-error": { path: "/admin/tours/new", wait: "[data-builder-state='error']", network: FAIL },
  "builder-invalid": { path: "/admin/tours/new", wait: WIZ, act: async (page) => { await next(page); await page.locator("[data-field-error]").first().waitFor() } },
  "builder-basics": { path: "/admin/tours/new", wait: WIZ, tall: true, act: basics },
  "builder-media": editStep("media"),
  "builder-focal": editStep("media", async (page) => { const box = await page.locator("[data-focal-box]").boundingBox(); if (box) await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.6); await page.waitForTimeout(300) }),
  "builder-picker": editStep("media", async (page) => { await page.locator("[data-add-photos]").first().click(); await page.locator("[data-photo-picker] [data-pick]").first().waitFor({ timeout: 30_000 }) }),
  "builder-media-empty": { path: "/admin/tours/new", wait: WIZ, act: async (page) => { await basics(page); await next(page); await page.locator("[data-gallery-empty]").waitFor() } },
  "builder-itinerary": editStep("itinerary"),
  "builder-day": editStep("itinerary", async (page) => { await page.locator('[data-day-card="2"] .tb-day-toggle').focus(); await page.keyboard.press("Enter"); await page.locator('[data-day-card="2"] .tb-day-body').waitFor(); await page.locator('[data-day-card="2"]').evaluate((element) => element.scrollIntoView({ block: "start" })) }),
  "builder-pin": editStep("itinerary", async (page) => { await page.locator('[data-day-card="1"] [data-add-stop]').click(); await page.locator("[data-pin-picker]").waitFor() }),
  "builder-pricing": editStep("pricing", async (page) => { await page.locator("[data-add-group]").click(); await page.locator("[data-add-season]").click() }),
  "builder-departures": editStep("departures", async (page) => { await page.locator('[data-switch="plan.on"] [role="switch"]').click(); await page.locator("[data-plan-new]").waitFor() }),
  "builder-content": editStep("content"),
  "builder-seo": editStep("seo"),
  "builder-review": { path: "/admin/tours/new", wait: WIZ, tall: true, act: async (page) => { await basics(page); await next(page); await page.locator("[data-add-photos]").first().click(); await page.locator("[data-photo-picker] [data-pick]").first().waitFor({ timeout: 30_000 }); await page.locator("[data-photo-picker] [data-pick]").nth(0).click(); await page.locator("[data-picker-add]").click(); await next(page); await page.locator("[data-day-templates]").click(); await page.locator('[data-template="arrival"]').click(); await next(page); await page.locator("#tb-base").fill("2400"); for (let at = 0; at < 4; at++) await next(page); await page.locator("[data-checklist]").waitFor() } },
  "builder-review-edit": editStep("review"),
  "builder-diff": { path: `/admin/tours/${KYOTO}/edit`, wait: WIZ, act: async (page) => { await page.locator("#tb-title-en").fill("Kyoto in Autumn Colour"); await goStep("review")(page); await page.locator("[data-wizard-submit]").click(); await page.locator("[data-diff-review]").waitFor() } },
  "builder-draft": { path: "/admin/tours/new", wait: "[data-draft-offer]", storage: { "karvan-form-drafts": JSON.stringify({ "tour-builder:new": { values: { title: { en: "Autumn", fa: "پاییز" } }, savedAt: Date.now() - 180_000 } }) } },
  edit: { path: `/admin/tours/${KYOTO}/edit`, wait: WIZ, tall: true },
  "edit-not-found": { path: "/admin/tours/tr-no-such-tour/edit", wait: "[data-catalog-not-found]" },
  overview: { path: `/admin/tours/${KYOTO}`, wait: OVERVIEW, tall: true },
  "overview-skeleton": { path: `/admin/tours/${KYOTO}`, wait: "[data-overview-state='pending']", network: SLOW },
  "overview-error": { path: `/admin/tours/${KYOTO}`, wait: "[data-overview-state='error']", network: FAIL },
  "overview-not-found": { path: "/admin/tours/tr-no-such-tour", wait: "[data-catalog-not-found]" },
  preview: { path: `/admin/preview/tours/${KYOTO}`, wait: PREVIEW, tall: true },
  "preview-missing": { path: "/admin/preview/tours/new", wait: "[data-preview-state='missing']" },
  destinations: { path: "/admin/destinations", wait: DESTS, tall: true },
  "destinations-skeleton": { path: "/admin/destinations", wait: "[data-table-state='pending']", network: SLOW },
  "destinations-empty": { path: "/admin/destinations", wait: "[data-table-state='empty']", overlay: NO_DESTINATIONS },
  "destinations-error": { path: "/admin/destinations", wait: "[data-table-state='error']", network: FAIL },
  destination: { path: "/admin/destinations/dst-kyoto", wait: DEST, tall: true },
  "destination-climate": { path: "/admin/destinations/dst-isfahan", wait: "[data-climate-table]", act: async (page) => { await page.locator("[data-climate-table]").scrollIntoViewIfNeeded(); await page.waitForTimeout(500) } },
  "destination-skeleton": { path: "/admin/destinations/dst-kyoto", wait: "[data-destination-state='pending']", network: SLOW },
  "destination-error": { path: "/admin/destinations/dst-kyoto", wait: "[data-destination-state='error']", network: FAIL },
  "destination-not-found": { path: "/admin/destinations/dst-atlantis", wait: "[data-catalog-not-found]" },
  extras: { path: "/admin/extras", wait: EXTRAS, tall: true },
  "extras-rule": { path: "/admin/extras", wait: EXTRAS, act: async (page) => { await page.locator(EXTRAS).first().click(); await page.locator("[data-extra-form]").waitFor() } },
  "extras-new": { path: "/admin/extras", wait: EXTRAS, act: async (page) => { await page.locator("[data-new-extra]").click(); await page.locator("[data-extra-create]").waitFor() } },
  "extras-skeleton": { path: "/admin/extras", wait: "[data-table-state='pending']", network: SLOW },
  "extras-empty": { path: "/admin/extras", wait: "[data-table-state='empty']", overlay: NO_EXTRAS },
  "extras-error": { path: "/admin/extras", wait: "[data-table-state='error']", network: FAIL },
  stays: { path: "/admin/stays", wait: STAYS, tall: true },
  "stays-rooms": { path: "/admin/stays", wait: STAYS, act: async (page) => { await page.locator(STAYS).first().click(); await page.locator("[data-stay-form] [data-room-types]").waitFor() } },
  "stays-skeleton": { path: "/admin/stays", wait: "[data-table-state='pending']", network: SLOW },
  "stays-empty": { path: "/admin/stays", wait: "[data-table-state='empty']", overlay: NO_STAYS },
  "stays-error": { path: "/admin/stays", wait: "[data-table-state='error']", network: FAIL },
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
  // QA_PART=1/2 and 2/2 in two processes: every other state each, so the tall builder states are shared out (about 95 min in one).
  const [part, parts] = (process.env.QA_PART ?? "1/1").split("/").map(Number) as [number, number]
  const names = (args.length > 0 ? args : Object.keys(STATES)).filter((_, index) => index % parts === part - 1)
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
    if (args.length > 0 && !args.includes(name)) return // `motion day-drag`: one set again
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
    // Pointing at a handle turns the list live (it is drawn again): press once the live handle is under the pointer.
    await page.mouse.move(from.x, from.y)
    await page.locator('[data-sortable="live"]').first().waitFor({ timeout: 15_000 })
    await page.mouse.move(from.x + 1, from.y)
    await page.mouse.down()
    await page.mouse.move(from.x + 16, from.y + 4, { steps: 3 })
    for (let i = 1; i <= 5; i++) {
      await page.mouse.move(from.x + ((to.x - from.x) * i) / 5, from.y + ((to.y - from.y) * i) / 5, { steps: 4 })
      await shot()
    }
    await page.mouse.up()
  }
  for (const lang of ["en", "fa"]) {
    await run("gallery-reorder", STATES["builder-media"] as Setup, 1440, lang, async (page, shot) => {
      const from = await page.locator('[data-photo-index="2"] [data-drag-handle]').boundingBox()
      const to = await page.locator('[data-photo-index="0"]').boundingBox()
      if (!from || !to) throw new Error("no tiles")
      await shot()
      await drag(page, shot, { x: from.x + from.width / 2, y: from.y + from.height / 2 }, { x: to.x + to.width / 3, y: to.y + to.height / 2 })
      await burst(shot, 3, 100, page)
    })
    await run("day-drag", STATES["builder-itinerary"] as Setup, 1440, lang, async (page, shot) => {
      // Day 1 opens by default and fills the frame: closed, the card is seen to travel.
      const toggle = page.locator('[data-day-card="1"] .tb-day-toggle')
      if ((await toggle.getAttribute("aria-expanded")) === "true") await toggle.click()
      await page.locator('[data-day-card="1"]').scrollIntoViewIfNeeded()
      const handle = page.locator('[data-day-card="1"] [data-drag-handle]')
      await handle.focus()
      await page.locator('[data-sortable="live"]').waitFor()
      await page.locator('[data-day-card="1"] [data-drag-handle]').focus()
      await shot()
      await page.keyboard.press("Space")
      await burst(shot, 2, 80, page)
      await page.keyboard.press("ArrowDown")
      await burst(shot, 3, 80, page)
      await page.keyboard.press("Space")
      await burst(shot, 3, 100, page)
    })
    await run("step-change", { path: `/admin/tours/${KYOTO}/edit`, wait: WIZ }, 1440, lang, async (page, shot) => {
      await shot()
      await next(page)
      await burst(shot, 3, 60, page)
      await next(page)
      await burst(shot, 3, 60, page)
    })
    await run("focal", STATES["builder-media"] as Setup, 1440, lang, async (page, shot) => {
      const box = await page.locator("[data-focal-box]").boundingBox()
      if (!box) throw new Error("no focal box")
      await shot()
      await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5)
      await page.mouse.down()
      for (let i = 1; i <= 5; i++) {
        await page.mouse.move(box.x + box.width * (0.5 - i * 0.06), box.y + box.height * (0.5 + i * 0.05), { steps: 3 })
        await shot()
      }
      await page.mouse.up()
      await burst(shot, 2, 100, page)
    })
    await run("route", STATES["builder-itinerary"] as Setup, 1440, lang, async (page, shot) => {
      await page.locator("[data-route-map]").scrollIntoViewIfNeeded()
      await burst(shot, 3, 250, page)
      await page.locator('[data-day-card="2"] .tb-day-toggle').click()
      await burst(shot, 3, 250, page)
    })
    await run("grid-toggle", STATES.list as Setup, 1440, lang, async (page, shot) => {
      await shot()
      await page.locator('[data-layout-option="grid"]').click()
      await burst(shot, 3, 80, page)
      await page.locator('[data-layout-option="table"]').click()
      await burst(shot, 3, 80, page)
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
    ["/admin/tours", LIST],
    ["/admin/tours/new", WIZ],
    [`/admin/tours/${KYOTO}`, OVERVIEW],
    [`/admin/tours/${KYOTO}/edit`, WIZ],
    ["/admin/destinations", DESTS],
    ["/admin/destinations/dst-kyoto", DEST],
    ["/admin/extras", EXTRAS],
    ["/admin/stays", STAYS],
  ]
  for (const [path, ready] of pages) {
    // QA_PAGES=/admin/tours,dst-kyoto measures only the pages whose path holds one of these.
    if (process.env.QA_PAGES && !process.env.QA_PAGES.split(",").some((part) => path.includes(part))) continue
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
      await measureMany("list sort (price)", STATES.list as Setup, lang, width, async (page) => { if (await page.locator('[data-sort="price"]').isVisible()) await page.locator('[data-sort="price"]').click(); else await page.locator("[data-view='signature']").click() })
      await measureMany("list facet (style)", STATES.list as Setup, lang, width, async (page) => { await page.locator('[data-facet="style"]').click(); await page.locator('[data-facet-option="cultural"]').click() })
      await measureMany("grid toggle", STATES.list as Setup, lang, width, async (page) => { await page.locator('[data-layout-option="grid"]').click() })
      await measureMany("inline price edit (save)", STATES.list as Setup, lang, width, async (page) => { await page.locator("[data-price-edit]").first().click(); await page.locator("[data-price-input]").first().fill("2990"); await page.locator("[data-price-input]").first().press("Enter") })
      await measureMany("builder step (next)", { path: `/admin/tours/${KYOTO}/edit`, wait: WIZ }, lang, width, async (page) => { await next(page) })
      await measureMany("day dragged by keyboard", STATES["builder-itinerary"] as Setup, lang, width, async (page) => {
        await page.locator('[data-day-card="1"] [data-drag-handle]').focus()
        await page.locator('[data-sortable="live"]').waitFor()
        await page.locator('[data-day-card="1"] [data-drag-handle]').focus()
        await page.keyboard.press("Space")
        await page.waitForTimeout(150)
        await page.keyboard.press("ArrowDown")
        await page.waitForTimeout(150)
        await page.keyboard.press("Space")
      })
    }
  }
}

await browser.close()
console.log(problems.length > 0 ? problems.join("\n") : "no console errors, no sideways scroll")
process.exit(0)
