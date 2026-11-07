#!/usr/bin/env node
/**
 * P7a's proof, in installed Chrome, against a server on :6602 (P6b's account-p6b.mts, for the console). Sheets and frames land in
 * .cache/qa/p7a. Run with tsx: the overlays it hands the browser are made by the app's own code.
 *
 *   npx tsx scripts/qa/admin.mts matrix [state...]   each state at 390/768/1366/1440/1600 x light/dark x en/fa, scrolled by mouse.wheel
 *   npx tsx scripts/qa/admin.mts motion              frames: the sidebar folding, a group opening, the bulk bar, a widget dragged, a range tab
 *   npx tsx scripts/qa/admin.mts axe [state...]      axe at each width, both directions, light and dark, errors showing
 *   npx tsx scripts/qa/admin.mts weight <shell KB>   JS, document, data, LCP, CLS on next start, both languages, 390 and 1440, warmed
 *   npx tsx scripts/qa/admin.mts inp                 INP of a range tab, a table sort, a filter, a search and the sidebar fold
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
const OUT = ".cache/qa/p7a"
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
const ROLE = (role: string, account: string) => JSON.stringify({ state: { role, account, until: Date.now() + 86_400_000 }, version: 0 })
const ADMIN = ROLE("admin", "stf-daniel-rezaei")
/** A book with every booking taken out, for the widgets' empty states. */
const db = dbFor(demoToday())
const gone = (rows: readonly { id: string }[]) => ({ created: {}, patched: {}, removed: rows.map((row) => row.id) })
const NO_BOOKINGS = JSON.stringify({ v: 1, collections: { bookings: gone(db.bookings), payments: gone(db.payments), refunds: gone(db.refunds), invoices: gone(db.invoices) } })
const RANGE = (range: unknown) => JSON.stringify({ state: { range, compare: true }, version: 1 })

type Setup = { path: string; role?: string; overlay?: string; storage?: Record<string, string>; act?: (page: Page) => Promise<void>; tall?: boolean; wait?: string; network?: string }
const DASH = "[data-dashboard] [data-widget='kpis'][data-widget-state='ready']"
const STATES: Record<string, Setup> = {
  dashboard: { path: "/admin", tall: true, wait: DASH },
  "dashboard-skeleton": { path: "/admin", tall: true, wait: "[data-widget-state='pending']", network: JSON.stringify({ latency: [120000, 120000], errorRate: 0 }) },
  "dashboard-error": { path: "/admin", tall: true, wait: "[data-widget-state='error']", network: JSON.stringify({ latency: [100, 200], errorRate: 1 }) },
  "dashboard-empty-range": { path: "/admin", tall: true, wait: "[data-widget='kpis'][data-widget-state='empty']", storage: { "karvan-admin-range": RANGE({ preset: "custom", from: "2020-01-01", to: "2020-01-31" }) } },
  "dashboard-empty-book": { path: "/admin", tall: true, overlay: NO_BOOKINGS, wait: "[data-widget='pipeline'][data-widget-state='empty']" },
  "sidebar-folded": { path: "/admin", wait: DASH, storage: { "karvan-admin-rail": "1" } },
  "sidebar-resized": { path: "/admin", wait: DASH, storage: { "karvan-admin-width": "352" } },
  "sidebar-search": { path: "/admin", wait: DASH, act: async (page) => { const box = page.locator("[data-console-menu-search]"); if (await box.isVisible()) await box.fill("refund"); else { await page.locator("[data-console-menu]").click(); await page.locator("[data-console-menu-sheet] [data-console-menu-search]").fill("refund") } } },
  "palette-results": { path: "/admin", wait: DASH, act: async (page) => { await page.keyboard.press("Control+k"); await page.locator("[data-console-palette-input]").waitFor(); await page.locator("[data-console-palette-input]").pressSequentially("sara"); await page.locator("[data-palette-hit]").first().waitFor() } },
  "palette-none": { path: "/admin", wait: DASH, act: async (page) => { await page.keyboard.press("Control+k"); await page.locator("[data-console-palette-input]").waitFor(); await page.locator("[data-console-palette-input]").fill("qqzzxx"); await page.locator("[data-palette-none]").waitFor() } },
  notifications: { path: "/admin", wait: DASH, act: async (page) => { await page.locator('[data-popover-trigger="consoleInbox"]').click(); await page.locator("[data-inbox-decisions]").waitFor() } },
  "quick-create": { path: "/admin", wait: DASH, act: async (page) => { await page.locator("[data-console-create]").click(); await page.locator("[data-console-create-menu]").waitFor() } },
  shortcuts: { path: "/admin", wait: DASH, act: async (page) => { await page.locator("main").click({ position: { x: 5, y: 5 } }); await page.keyboard.press("Shift+Slash"); await page.locator("[data-console-shortcuts]").waitFor() } },
  workspace: { path: "/admin", wait: DASH, act: async (page) => { const trigger = page.locator("[data-console-workspace]").first(); if (await trigger.isVisible()) await trigger.click(); else { await page.locator("[data-console-menu]").click(); await page.locator("[data-console-menu-sheet] [data-console-workspace]").click() } await page.locator("[data-console-workspace-menu]").waitFor() } },
  "range-compare": { path: "/admin", wait: DASH, act: async (page) => { await page.locator("[data-dashboard] [data-console-range]").click(); await page.locator('[data-range-preset="custom"]').click(); await page.locator("[data-range-calendar]").waitFor() } },
  "edit-layout": { path: "/admin", tall: true, wait: DASH, act: async (page) => { await page.locator("[data-dashboard-edit]").click(); await page.locator("[data-arranging]").waitFor() } },
  "menu-sheet": { path: "/admin", wait: DASH, act: async (page) => { const button = page.locator("[data-console-menu]"); if (await button.isVisible()) { await button.click(); await page.locator("[data-console-menu-sheet]").waitFor() } } },
  "ds-table": { path: "/design-system#table", wait: "[data-table='ds-bookings'] [data-row-id]", tall: true },
  "ds-charts": { path: "/design-system#charts", wait: "[data-ds-charts] [data-kit-chart='heatmap']", tall: true },
  "ds-forms": { path: "/design-system#forms", wait: "[data-ds-forms] [data-wizard]", tall: true },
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
      if (role) localStorage.setItem("karvan-role", role)
      if (network) localStorage.setItem("karvan:demo-network", network)
      for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value)
    },
    { theme, overlay: state.overlay ?? OVERLAY, role: state.role ?? ADMIN, storage: state.storage ?? {}, network: state.network ?? null },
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
  const [path, hash] = state.path.split("#")
  await page.goto(`${BASE}${lang === "fa" ? "/fa" : ""}${path}`)
  await settle(page)
  if (hash) {
    // By the wheel, as a reader would (BUILD-RULES): until the section is on screen.
    for (let step = 0; step < 60; step++) {
      const top = await page.evaluate((id) => document.getElementById(id)?.getBoundingClientRect().top ?? 0, hash)
      if (top < 120) break
      await page.mouse.move(400, 400)
      await page.mouse.wheel(0, Math.min(1400, top - 80))
      await page.waitForTimeout(160)
    }
  }
  if (state.wait) await page.locator(state.wait).first().waitFor({ timeout: 40_000 }).catch(() => problems.push(`${state.path} ${lang}: never showed ${state.wait}`))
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
  for (let i = 0; i < 5; i++) {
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
  const since = Number(process.env.QA_SINCE ?? 0)
  const listed = args.length > 0 ? args : Object.keys(STATES)
  const names = process.env.QA_REVERSE ? [...listed].reverse() : listed
  for (const name of names) {
    const state = STATES[name] as Setup
    const widths = name.startsWith("ds-") && !process.env.QA_WIDTHS ? [390, 768, 1440] : WIDTHS
    for (const width of widths) {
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
      const columns = Math.min(shots.length, width < 768 ? 8 : 4)
      await sheet(shots, `${name}-${width}`, columns, width < 768 ? 300 : 600)
      console.log(`${OUT}/${name}-${width}.jpg`)
    }
  }
} else if (mode === "motion") {
  const run = async (name: string, state: Setup, width: number, lang: string, steps: (page: Page, shot: () => Promise<void>) => Promise<void>, clip?: (page: Page) => Promise<{ x: number; y: number; width: number; height: number } | undefined>) => {
    const { context, page } = await open({ width, state })
    await visit(page, state, lang)
    // A screenshot at 1440 takes 150 to 750 ms, longer than the fold's 260 ms: the page's animations and transitions run at a tenth of
    // their speed here, so the frames catch the motion between its ends. Pointer-driven moves (the drag) are unaffected.
    const cdp = await context.newCDPSession(page)
    await cdp.send("Animation.enable")
    await cdp.send("Animation.setPlaybackRate", { playbackRate: Number(process.env.QA_PLAYBACK ?? 0.1) })
    const shots: Buffer[] = []
    const shot = async () => {
      const box = clip ? await clip(page) : undefined
      shots.push(await page.screenshot(box ? { clip: box } : {}))
    }
    await steps(page, shot)
    await sheet(shots, `motion-${name}-${width}-${lang}`, Math.min(4, shots.length), width < 768 ? 300 : 600)
    console.log(`${OUT}/motion-${name}-${width}-${lang}.jpg (${shots.length} frames)`)
    await context.close()
  }
  const burst = async (shot: () => Promise<void>, count: number, ms: number, page: Page) => {
    for (let i = 0; i < count; i++) {
      await shot()
      await page.waitForTimeout(ms)
    }
  }
  for (const lang of ["en", "fa"]) {
    await run("fold", STATES.dashboard as Setup, 1440, lang, async (page, shot) => {
      await shot()
      await page.locator("[data-console-fold]").click()
      await burst(shot, 7, 45, page)
      await page.locator("[data-console-fold]").click()
      await burst(shot, 4, 70, page)
    })
    await run("group", STATES.dashboard as Setup, 1440, lang, async (page, shot) => {
      await shot()
      await page.locator('[data-nav-toggle="admin.bookings"]').click()
      await burst(shot, 7, 45, page)
    }, async (page) => {
      const box = await page.locator("[data-console-sidebar]").first().boundingBox()
      return box ? { x: box.x, y: 0, width: box.width, height: 620 } : undefined
    })
    await run("bulk", STATES["ds-table"] as Setup, 1440, lang, async (page, shot) => {
      await shot()
      await page.locator("[data-table='ds-bookings'] tbody tr[data-row-id] [role='checkbox']").first().click({ force: true })
      // Without a dock (/design-system has none) the bar sits under the table, below this screen: brought into view while it rises.
      await page.locator("[data-bulk-bar]").evaluate((node) => node.scrollIntoView({ block: "end" }))
      await burst(shot, 7, 45, page)
      await page.locator("[data-select-all]").first().click()
      await shot()
    })
    await run("drag", STATES.dashboard as Setup, 1440, lang, async (page, shot) => {
      await page.locator("[data-dashboard-edit]").click()
      await page.locator("[data-arranging]").waitFor()
      await shot()
      const handle = page.locator('[data-widget-handle="pipeline"]')
      const target = page.locator('[data-arrange="revenue"]')
      const from = await handle.boundingBox()
      const to = await target.boundingBox()
      if (!from || !to) return
      await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
      await page.mouse.down()
      for (let i = 1; i <= 6; i++) {
        await page.mouse.move(from.x + ((to.x + to.width / 2 - from.x) * i) / 6, from.y + ((to.y + 40 - from.y) * i) / 6, { steps: 4 })
        await shot()
      }
      await page.mouse.up()
      await burst(shot, 3, 120, page)
    })
    await run("range", STATES.dashboard as Setup, 1440, lang, async (page, shot) => {
      const widget = page.locator("[data-widget='revenue']")
      await widget.scrollIntoViewIfNeeded()
      await shot()
      await page.locator('[data-revenue-range="12m"]').click()
      await burst(shot, 7, 90, page)
    }, async (page) => {
      const box = await page.locator("[data-widget='revenue']").boundingBox()
      return box ? { x: box.x, y: box.y, width: box.width, height: Math.min(box.height, 520) } : undefined
    })
  }
} else if (mode === "axe") {
  const names = args.length > 0 ? args : Object.keys(STATES)
  let serious = 0
  for (const name of names) {
    const state = STATES[name] as Setup
    const widths = name.startsWith("ds-") && !process.env.QA_WIDTHS ? [390, 768, 1440] : WIDTHS
    for (const width of widths) {
      for (const lang of ["en", "fa"]) {
        for (const theme of ["light", "dark"]) {
          const { context, page } = await open({ width, theme, state })
          await visit(page, state, lang)
          await stillness(page)
          const builder = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          const result = await (name.startsWith("ds-") ? builder.include(`#${state.path.split("#")[1]}`) : builder).analyze()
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
  const shell = Number(args[0] ?? 0)
  for (const path of ["/admin", "/fa/admin"]) {
    for (const width of [1440, 390]) {
      const state = { path: "/admin" }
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
      await page.locator(DASH).first().waitFor({ timeout: 40_000 })
      await page.waitForTimeout(800)
      const cdp = await context.newCDPSession(page)
      await cdp.send("Network.enable")
      await cdp.send("Network.setCacheDisabled", { cacheDisabled: true })
      const sizes = new Map<string, number>()
      const types = new Map<string, string>()
      const urls = new Map<string, string>()
      cdp.on("Network.responseReceived", (event) => {
        types.set(event.requestId, event.type)
        urls.set(event.requestId, event.response.url)
      })
      cdp.on("Network.loadingFinished", (event) => sizes.set(event.requestId, event.encodedDataLength))
      await page.goto(`${BASE}${path}`, { waitUntil: "load" })
      await page.locator(DASH).first().waitFor({ timeout: 40_000 })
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
      console.log(`${path.padEnd(10)} ${String(width).padEnd(4)}  js ${(js / 1024).toFixed(1).padStart(6)}  over shell ${(js / 1024 - shell).toFixed(1).padStart(6)}  doc ${(doc / 1024).toFixed(1).padStart(5)}  data ${(data / 1024).toFixed(1).padStart(5)}  LCP ${String(result.lcp).padStart(5)}  CLS ${result.cls.toFixed(5)}  ${result.shifts.join(" | ").slice(0, 160)}`)
      await context.close()
    }
  }
} else if (mode === "inp") {
  // Event Timing: the longest interaction's duration, as the INP the page would report for that one press.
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
    await act(page)
    await page.waitForTimeout(800)
    const inp = await page.evaluate(() => (window as unknown as { __inp: number }).__inp)
    console.log(`INP ${name.padEnd(28)} ${lang} ${width}: ${Math.round(inp)} ms`)
    await context.close()
  }
  for (const lang of ["en", "fa"]) {
    for (const width of [1440, 390]) {
      await measure("range tab (revenue 12M)", STATES.dashboard as Setup, lang, width, async (page) => { await page.locator('[data-revenue-range="12m"]').click() })
      await measure("context range 90 days", STATES.dashboard as Setup, lang, width, async (page) => { await page.locator("[data-dashboard] [data-console-range]").click(); await page.locator('[data-range-preset="90d"]').click() })
      if (width >= 1280) await measure("sidebar fold", STATES.dashboard as Setup, lang, width, async (page) => { await page.locator("[data-console-fold]").click() })
      await measure("table sort (total)", STATES["ds-table"] as Setup, lang, width, async (page) => { if (await page.locator('[data-sort="total"]').isVisible()) await page.locator('[data-sort="total"]').click(); else await page.locator("[data-view='paid']").click() })
      await measure("table filter (status)", STATES["ds-table"] as Setup, lang, width, async (page) => { await page.locator('[data-facet="status"]').click(); await page.locator('[data-facet-option="pending"]').click() })
      await measure("table search (one key)", STATES["ds-table"] as Setup, lang, width, async (page) => { await page.locator("[data-table-search]").click(); await page.keyboard.type("s") })
    }
  }
}

await browser.close()
console.log(problems.length > 0 ? problems.join("\n") : "no console errors, no sideways scroll")
process.exit(0)
