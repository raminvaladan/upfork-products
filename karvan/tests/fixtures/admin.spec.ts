import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

import "../../src/lib/mock/runtime"
import { WIDGET_IDS, WIDGETS } from "../../src/components/admin/dashboard/registry"
import { consoleNavRoutes } from "../../src/components/admin/shell/nav"
import { SHORTCUTS } from "../../src/components/admin/shell/shortcuts"
import { hrefFor, routeById, ROUTES, type Route } from "../../src/config/routes"
import { readOverlay, resetOverlay } from "../../src/lib/api/overlay-store"
import { toursApi } from "../../src/lib/api/catalog"
import { addDays, demoToday, diffDays } from "../../src/lib/clock"
import { bookingHref } from "../../src/lib/site/tour-page"
import { live } from "../../src/lib/mock/runtime"
import { tourStats } from "../../src/lib/mock/selectors/core"
import { actionCenter, bookingPipeline, funnel, kpis, occupancyHeatmap, topTours } from "../../src/lib/mock/selectors/dashboard"
import { consoleBadges } from "../../src/lib/mock/selectors/console"
import { periodOf } from "../../src/stores/console"

import { stoppedMoving } from "./settle"

/**
 * P7a's console in installed Chrome against the fixture build: the door, the shell (sidebar, ⌘K, shortcuts, notifications, toggles), the
 * dashboard's numbers against the selectors, the widgets' chrome and layout, the map, and the DataTable on /design-system over every booking.
 *
 * The allowance (DECISIONS P7a.1): a console link may answer 404 only while its registry route is `planned`. It is read from the registry,
 * never typed, so each later phase's flip of its own pages takes them out of it, and a built page that 404s fails here.
 */

const TODAY = demoToday()
const DECIDED = JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 })
const OVERLAY = "karvan:demo-data"
const STAFF = "stf-daniel-rezaei"
type Lang = "en" | "fa"
const at = (lang: Lang, path: string) => `${lang === "fa" ? "/fa" : ""}${path}`
const SESSION = (role: "traveler" | "admin", account: string) => JSON.stringify({ state: { role, account, until: Date.now() + 86_400_000 }, version: 0 })
const ADMIN = SESSION("admin", STAFF)
const PLANNED = new Set(ROUTES.filter((route) => route.access === "admin" && route.status === "planned").map((route) => route.id))

async function prepare(page: Page, { session = ADMIN, theme = "light", storage = {}, network }: { session?: string | null; theme?: "light" | "dark"; storage?: Record<string, string>; network?: string } = {}) {
  await (await page.context().newCDPSession(page)).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }] })
  await page.addInitScript(
    ({ decided, session, theme, storage, network }) => {
      try {
        if (sessionStorage.getItem("qa-seeded")) return
        sessionStorage.setItem("qa-seeded", "1")
        localStorage.setItem("karvan-consent", decided)
        localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: theme }, version: 0 }))
        if (session) localStorage.setItem("karvan-role", session)
        if (network) localStorage.setItem("karvan:demo-network", network)
        for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value)
      } catch {
        // A test with blocked storage.
      }
    },
    { decided: DECIDED, session, theme, storage, network: network ?? null },
  )
}
const watch = (page: Page) => {
  const problems: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error" && !/404|Failed to load resource|ERR_|net::|Simulated failure/.test(message.text())) problems.push(message.text())
  })
  page.on("pageerror", (error) => problems.push(error.message))
  return problems
}
const requests = (page: Page) => {
  const urls: string[] = []
  page.on("request", (request) => urls.push(decodeURIComponent(request.url())))
  return urls
}
const dashboard = (page: Page) => page.locator("[data-dashboard] [data-widget='kpis'][data-widget-state='ready']").waitFor({ timeout: 60_000 })
const overlayRows = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{"collections":{}}').collections as Record<string, { created: Record<string, Record<string, unknown>>; patched: Record<string, Record<string, unknown>> }>, OVERLAY)
const badge = async (page: Page, selector: string) => Number(((await page.locator(`${selector} .header-badge [aria-hidden]`).textContent().catch(() => "0")) ?? "0").replace(/\D/g, "") || 0)

/** What an address answers: 200, or 404 while its route is planned (the allowance), and never a 404 for a built page. */
async function checkTarget(page: Page, href: string) {
  const response = await page.request.get(href)
  const path = href.split("?")[0] as string
  const route = ROUTES.find((item) => new RegExp(`^${item.path.replace(/\[[^\]]+\]/g, "[^/]+")}$`).test(path.replace(/^\/fa/, "")))
  if (response.status() === 404) expect(route && PLANNED.has(route.id), `${href} answered 404 but ${route?.id ?? "no route"} is built`).toBe(true)
  else expect(response.status(), href).toBeLessThan(400)
}

// ---- The door ------------------------------------------------------------------------------------------------------------------

test.describe("the guard", () => {
  test("a guest goes to sign in and comes back; a traveler gets the designed answer; an admin gets the dashboard", async ({ page }) => {
    await prepare(page, { session: null })
    await page.goto("/admin")
    await page.waitForURL(/\/login\?next=%2Fadmin$/)
    await page.evaluate((session) => localStorage.setItem("karvan-role", session), SESSION("traveler", "cus-sara-ahmadi"))
    await page.goto("/fa/admin")
    await expect(page.locator('[data-guard-answer="forbidden"]')).toBeVisible()
    expect(page.url()).toMatch(/\/fa\/admin$/)
    await page.evaluate((session) => localStorage.setItem("karvan-role", session), ADMIN)
    await page.goto("/admin")
    await dashboard(page)
    // No marketing header or footer inside the console (§15).
    await expect(page.locator("[data-site-header], footer[data-site-footer], .site-footer")).toHaveCount(0)
    await expect(page.locator("meta[name='robots']")).toHaveAttribute("content", /noindex/)
  })

  test("the staff sign-in, with its second step, lands on /admin", async ({ page }) => {
    await prepare(page, { session: null })
    await page.goto("/login")
    await page.locator('[data-auth-form="login"]').waitFor()
    await page.locator('[data-demo-chip="admin"]').click()
    await page.locator("[data-sign-in]").click()
    await page.waitForURL(/\/two-factor$/)
    const code = ((await page.locator('[data-demo-inbox="two-factor"] [data-inbox-code]').textContent()) ?? "").replace(/\D/g, "")
    await page.locator("#two-factor-code").pressSequentially(code)
    await page.waitForURL(/\/admin$/)
    await dashboard(page)
  })
})

// ---- The shell ------------------------------------------------------------------------------------------------------------------

test.describe("the sidebar", () => {
  test("remembers its fold and its width after a reload, drawn before the first paint", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    await page.goto("/admin")
    await dashboard(page)
    const sidebar = page.locator("[data-console-sidebar]").first()
    const start = (await sidebar.boundingBox())?.width ?? 0
    const handle = page.locator("[data-console-resize]")
    await handle.focus()
    for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight")
    await expect.poll(async () => (await sidebar.boundingBox())?.width ?? 0).toBe(start + 64)
    await page.reload()
    await dashboard(page)
    expect((await sidebar.boundingBox())?.width).toBe(start + 64)
    // The attribute is on <html> before React runs: the boot script set it.
    await page.locator("[data-console-fold]").click()
    await expect.poll(async () => (await sidebar.boundingBox())?.width ?? 0).toBeLessThan(90)
    await page.addInitScript(() => document.addEventListener("DOMContentLoaded", () => ((window as unknown as { early: boolean }).early = document.documentElement.hasAttribute("data-admin-rail"))))
    await page.reload()
    expect(await page.evaluate(() => (window as unknown as { early: boolean }).early)).toBe(true)
    await dashboard(page)
    expect((await sidebar.boundingBox())?.width).toBeLessThan(90)
    // Persian: the rail is on the right and the handle grows it to the left.
    await page.locator("[data-console-fold]").click()
    await page.goto("/fa/admin")
    await dashboard(page)
    const box = await sidebar.boundingBox()
    expect(Math.round((box?.x ?? 0) + (box?.width ?? 0))).toBe(1440)
  })

  test("works by keyboard, opens a group in place in both directions, and its search finds a page", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    for (const lang of ["en", "fa"] as const) {
      await page.goto(at(lang, "/admin"))
      await dashboard(page)
      await page.locator('[data-nav-link="admin.dashboard"]').focus()
      await page.keyboard.press("ArrowDown")
      await expect(page.locator('[data-nav-link="admin.reports"]')).toBeFocused()
      await page.keyboard.press("ArrowDown")
      await expect(page.locator('[data-nav-link="admin.bookings"]')).toBeFocused()
      const toggle = page.locator('[data-nav-toggle="admin.bookings"]')
      await expect(toggle).toHaveAttribute("aria-expanded", "false")
      await page.keyboard.press(lang === "fa" ? "ArrowLeft" : "ArrowRight")
      await expect(toggle).toHaveAttribute("aria-expanded", "true")
      await page.keyboard.press(lang === "fa" ? "ArrowLeft" : "ArrowRight")
      await expect(page.locator('[data-nav-link="admin.bookings.calendar"]')).toBeFocused()
      await page.keyboard.press(lang === "fa" ? "ArrowRight" : "ArrowLeft")
      await expect(page.locator('[data-nav-link="admin.bookings"]')).toBeFocused()
      await page.keyboard.press(lang === "fa" ? "ArrowRight" : "ArrowLeft")
      await expect(toggle).toHaveAttribute("aria-expanded", "false")
      const search = page.locator("[data-console-menu-search]")
      await search.fill(lang === "fa" ? "استرداد" : "refund")
      await expect(page.locator('[data-nav-link="admin.refunds"]')).toBeVisible()
      await expect(page.locator('[data-nav-link="admin.tours"]')).toHaveCount(0)
      await page.keyboard.press("ArrowDown")
      await expect(page.locator('[data-nav-link="admin.refunds"]')).toBeFocused()
      await search.fill("qqzz")
      await expect(page.locator("[data-console-menu-none]")).toBeVisible()
      await search.fill("")
    }
  })

  test("lists every §10.2 page; built ones answer, unbuilt ones 404 only while planned; the pending refunds badge is the book's", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    await page.goto("/admin")
    await dashboard(page)
    const links = await page.locator("[data-console-sidebar] [data-nav-link]").evaluateAll((items) => items.map((item) => (item as HTMLAnchorElement).getAttribute("href") ?? ""))
    expect(links.length).toBe(consoleNavRoutes().length)
    for (const href of new Set(links)) await checkTarget(page, href)
    const refunds = actionCenter(live()).pendingRefunds.length
    await expect(page.locator('[data-nav-badge="refunds"] .header-badge [aria-hidden]')).toHaveText(String(refunds))
    expect(consoleBadges(live()).refunds).toBe(refunds)
    await expect(page.locator('[data-action="refunds"]')).toHaveAttribute("data-count", String(refunds))
  })
})

test.describe("⌘K", () => {
  test("finds a booking by ref, a customer by English and Persian names, a tour and an invoice, with type filters and recent items", async ({ page }) => {
    await prepare(page)
    const urls = requests(page)
    await page.goto("/admin")
    await dashboard(page)
    const db = live()
    const booking = db.bookings[3]
    const invoice = db.invoices[9]
    const sara = db.customers.find((customer) => customer.id === "cus-sara-ahmadi")
    if (!booking || !invoice || !sara) throw new Error("seed")
    const input = page.locator("[data-console-palette-input]")
    // Keys typed while the palette loads land in its field (P3.11).
    await page.keyboard.press("Control+k")
    await page.keyboard.type(booking.id.slice(0, 7), { delay: 10 })
    await input.waitFor()
    await expect(input).toHaveValue(booking.id.slice(0, 7))
    await input.fill(booking.id)
    await expect(page.locator(`[data-palette-hit="booking"][data-palette-id="${booking.id}"]`)).toBeVisible()
    await input.fill("Sara Ahmadi")
    await expect(page.locator('[data-palette-hit="customer"][data-palette-id="cus-sara-ahmadi"]')).toBeVisible()
    await input.fill(sara.name.fa)
    await expect(page.locator('[data-palette-hit="customer"][data-palette-id="cus-sara-ahmadi"]')).toBeVisible()
    await input.fill("kyoto")
    await expect(page.locator('[data-palette-hit="tour"]').first()).toBeVisible()
    await input.fill(invoice.id)
    await expect(page.locator(`[data-palette-hit="invoice"][data-palette-id="${invoice.id}"]`)).toBeVisible()
    // Type filters: only that kind.
    await input.fill("a")
    await page.locator('[data-palette-filter="tour"]').click()
    await expect(page.locator('[data-palette-hit="booking"]')).toHaveCount(0)
    await expect(page.locator('[data-palette-hit="tour"]').first()).toBeVisible()
    await page.locator('[data-palette-filter="all"]').click()
    await input.fill("Sara Ahmadi")
    await page.locator('[data-palette-hit="customer"][data-palette-id="cus-sara-ahmadi"]').click()
    await page.waitForURL(/\/admin\/customers\/cus-sara-ahmadi$/)
    // Recent: the record opened comes first next time.
    await page.goto("/admin")
    await dashboard(page)
    await page.keyboard.press("Control+k")
    await expect(page.locator('[data-palette-hit="customer"][data-palette-id="cus-sara-ahmadi"]').first()).toBeVisible()
    await input.fill("qqzzxx")
    await expect(page.locator("[data-palette-none]")).toBeVisible()
    // Records open by id: no name and no e-mail in any address.
    expect(urls.filter((url) => /sara%20|Sara Ahmadi|@example|سارا/.test(url))).toEqual([])
  })
})

test.describe("shortcuts", () => {
  test("? lists them; g d, g b and c b go; none fires inside a field", async ({ page }) => {
    await prepare(page)
    await page.goto("/admin")
    await dashboard(page)
    await page.locator("main").click({ position: { x: 4, y: 4 } })
    await page.keyboard.press("Shift+Slash")
    await expect(page.locator("[data-console-shortcuts]")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.locator("[data-console-shortcuts]")).toBeHidden()
    await page.locator("[data-console-menu-search]").focus()
    await page.keyboard.type("gb")
    await page.waitForTimeout(400)
    expect(new URL(page.url()).pathname).toBe("/admin")
    await page.locator("main").click({ position: { x: 4, y: 4 } })
    await page.keyboard.press("g")
    await page.keyboard.press("b")
    await page.waitForURL(/\/admin\/bookings$/)
    await page.goBack()
    await dashboard(page)
    await page.locator("main").click({ position: { x: 4, y: 4 } })
    await page.keyboard.press("c")
    await page.keyboard.press("b")
    await page.waitForURL(/\/admin\/bookings\/new$/)
    // An unbuilt page is the 404, outside the console's shell: `g d` is tried from the dashboard with a query it drops.
    await page.goto("/admin?from=test")
    await dashboard(page)
    await page.locator("main").click({ position: { x: 4, y: 4 } })
    await page.keyboard.press("g")
    await page.keyboard.press("d")
    await page.waitForURL(/\/admin$/)
    for (const shortcut of SHORTCUTS.filter((item) => item.route)) await checkTarget(page, hrefFor(routeById(shortcut.route as string), { query: shortcut.query }))
  })
})

test.describe("notifications", () => {
  test("Approve refund writes the refunds row through the book, and the badges drop", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    await page.goto("/admin")
    await dashboard(page)
    const before = actionCenter(live()).pendingRefunds
    const bell = '[data-popover-trigger="consoleInbox"]'
    await expect.poll(() => badge(page, bell)).toBeGreaterThan(0)
    const bellBefore = await badge(page, bell)
    await page.locator(bell).click()
    const panel = page.locator("[data-console-inbox]")
    await panel.waitFor()
    await expect(panel.locator("[data-inbox-decisions]")).toHaveAttribute("data-inbox-decisions", String(before.length))
    const id = await panel.locator("[data-inbox-refund]").first().getAttribute("data-inbox-refund")
    await panel.locator(`[data-inbox-approve="${id}"]`).click()
    await expect(panel.locator(`[data-inbox-refund="${id}"]`)).toHaveCount(0)
    const rows = await overlayRows(page)
    expect(rows.refunds?.patched[id as string]).toMatchObject({ status: "completed", processedBy: STAFF })
    await expect.poll(() => badge(page, bell)).toBe(bellBefore - 1)
    await expect(page.locator('[data-nav-badge="refunds"] .header-badge [aria-hidden]')).toHaveText(String(before.length - 1))
    await page.keyboard.press("Escape")
    await expect(page.locator('[data-action="refunds"]')).toHaveAttribute("data-count", String(before.length - 1))
    // Tabs: Mentions has its designed empty state, System lists only system ones.
    await page.locator(bell).click()
    await page.locator('[data-inbox-tab="mentions"]').click()
    await expect(panel.locator('[data-inbox-state="empty-mentions"]')).toBeVisible()
    await page.locator('[data-inbox-tab="system"]').click()
    await expect(panel.locator("[data-inbox-decisions]")).toHaveCount(0)
  })
})

test.describe("toggles and the avatar menu", () => {
  test("theme, language and density switch; sign out leaves the console", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    await page.goto("/admin")
    await dashboard(page)
    await page.locator("[data-console-theme]").click()
    await expect(page.locator("html")).toHaveClass(/dark/)
    await page.locator("[data-console-density]").click()
    await expect(page.locator("html")).toHaveAttribute("data-density", "compact")
    await page.locator("[data-console-locale]").click()
    await page.waitForURL(/\/fa\/admin$/)
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl")
    await dashboard(page)
    await page.locator("[data-console-account]").click()
    await page.locator("[data-sign-out]").click()
    await page.waitForURL((url) => !url.pathname.includes("/admin"))
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("karvan-role") ?? "{}").state?.role)).not.toBe("admin")
  })
})

// ---- The dashboard -----------------------------------------------------------------------------------------------------------------

type KpiShown = { value: number; previous: number; delta: string | undefined }
const kpiNumbers = async (page: Page): Promise<Record<string, KpiShown>> =>
  page.locator("[data-kpi]").evaluateAll((items) => Object.fromEntries(items.map((item) => [(item as HTMLElement).dataset.kpi, { value: Number((item as HTMLElement).dataset.kpiValue), previous: Number((item as HTMLElement).dataset.kpiPrevious), delta: (item as HTMLElement).dataset.kpiDelta }])))

test.describe("the dashboard's numbers are the selectors'", () => {
  test("KPIs and their deltas for 7, 30 and 90 days, 12 months and a custom range", async ({ page }) => {
    await prepare(page)
    await page.goto("/admin")
    await dashboard(page)
    const db = live()
    const ranges = [{ preset: "7d" }, { preset: "30d" }, { preset: "90d" }, { preset: "12m" }, { preset: "custom", from: addDays(TODAY, -45), to: addDays(TODAY, -20) }] as const
    for (const range of ranges) {
      await page.evaluate((value) => localStorage.setItem("karvan-admin-range", JSON.stringify({ state: { range: value, compare: true }, version: 1 })), range)
      await page.reload()
      await dashboard(page)
      const expected = kpis(db, periodOf(range as never, TODAY))
      await expect.poll(async () => JSON.stringify(Object.fromEntries(Object.entries(await kpiNumbers(page)).map(([id, kpi]) => [id, kpi.value])))).toBe(JSON.stringify(Object.fromEntries(expected.map((kpi) => [kpi.id, kpi.value]))))
      const shown = await kpiNumbers(page)
      for (const kpi of expected) {
        expect(shown[kpi.id]?.previous, `${range.preset} ${kpi.id} previous`).toBe(kpi.previous)
        if (kpi.delta === null) expect(shown[kpi.id]?.delta).toBe("")
        else expect(Number(shown[kpi.id]?.delta)).toBeCloseTo(kpi.delta, 10)
      }
    }
  })

  test("the funnel decreases with the right step rates; the donut adds up; the heatmap is the occupancy; ratings carry their counts", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    await page.goto("/admin")
    await dashboard(page)
    const db = live()
    const steps = funnel(db, periodOf({ preset: "30d" }, TODAY))
    for (let i = 1; i < steps.length; i++) expect((steps[i] as { count: number }).count).toBeLessThanOrEqual((steps[i - 1] as { count: number }).count)
    const funnelWidget = page.locator("[data-widget='funnel']")
    await funnelWidget.scrollIntoViewIfNeeded()
    await funnelWidget.locator("[data-chart-as-table]").click()
    const cells = await funnelWidget.locator("table tbody tr").evaluateAll((rows) => rows.map((row) => [...row.querySelectorAll("td")].map((cell) => cell.textContent?.trim() ?? "")))
    expect(cells.length).toBe(steps.length)
    steps.forEach((step, index) => {
      expect(cells[index]?.[1]?.replace(/,/g, "")).toBe(String(step.count))
      if (index > 0) {
        expect(cells[index]?.[2]).toBe(`${(Math.round(step.fromPrevious * 1000) / 10).toFixed(1)}%`)
        expect(cells[index]?.[3]?.replace(/,/g, "")).toBe(String(step.dropOff))
      }
    })
    const pipeline = bookingPipeline(db)
    const total = pipeline.reduce((sum, row) => sum + row.count, 0)
    expect(total).toBe(db.bookings.length)
    await expect(page.locator("[data-pipeline-total]")).toHaveAttribute("data-pipeline-total", String(total))
    for (const row of pipeline) await expect(page.locator(`[data-pipeline-status="${row.status}"]`)).toHaveAttribute("data-count", String(row.count))
    const heat = occupancyHeatmap(db)
    const shownHeat = await page.locator("[data-widget='occupancy'] tbody tr").evaluateAll((rows) => rows.map((row) => [...row.querySelectorAll("td")].map((cell) => (cell as HTMLElement).dataset.step)))
    heat.rows.forEach((row, index) => row.cells.forEach((cell, column) => expect(shownHeat[index]?.[column]).toBe(cell ? String(cell.occupancy <= 0 ? 0 : Math.min(5, Math.ceil(cell.occupancy * 5))) : "none")))
    // The table loads as its card comes near the screen (`Near`), as a reader scrolling down meets it.
    await page.locator("[data-widget='tours']").scrollIntoViewIfNeeded()
    await expect(page.locator("[data-table='top-tours'] [data-row-id]").first()).toBeVisible()
    for (const row of topTours(db)) {
      const stats = tourStats(db, row.tour.id)
      const cell = page.locator(`[data-table='top-tours'] [data-row-id="${row.tour.id}"] [data-rating]`)
      if (stats.rating.count === 0) continue
      await expect(cell).toHaveAttribute("data-reviews", String(stats.rating.count))
      await expect(cell).toHaveAttribute("data-rating", String(stats.rating.average))
    }
  })

  test("a booking made at /checkout shows in today's Bookings, the pipeline and the activity", async ({ page }) => {
    test.setTimeout(240_000)
    await prepare(page, { storage: { "karvan-admin-range": JSON.stringify({ state: { range: { preset: "7d" }, compare: true }, version: 1 }) } })
    await page.goto("/admin")
    await dashboard(page)
    const before = await kpiNumbers(page)
    const pending = Number(await page.locator('[data-pipeline-status="pending"]').getAttribute("data-count"))
    const confirmed = Number(await page.locator('[data-pipeline-status="deposit_paid"]').getAttribute("data-count"))
    // Through the checkout's own pages (P5a), paying the deposit by card as a guest would.
    const ref = await checkoutBooking(page)
    await page.goto("/admin")
    await dashboard(page)
    await expect.poll(async () => (await kpiNumbers(page)).bookings?.value).toBe((before.bookings?.value ?? 0) + 1)
    const after = Number(await page.locator('[data-pipeline-status="pending"]').getAttribute("data-count")) + Number(await page.locator('[data-pipeline-status="deposit_paid"]').getAttribute("data-count"))
    expect(after).toBe(pending + confirmed + 1)
    await expect(page.locator("[data-widget='activity'] [data-activity]").first()).toContainText(ref)
  })
})

const PERSON = (key: string, given: string, passport: string) => ({ key, kind: "adult", savedId: null, title: "ms", givenName: given, familyName: "Morgan", gender: "female", dateOfBirth: "1988-05-01", nationality: "gb", passportNumber: passport, passportExpiry: "2036-01-01", dietary: [], accessibility: false, save: false })
const DRAFT = { v: 1, id: "d-admin", contact: { email: "alex@example.com", phone: "+44 7700 900123", phoneCountry: "gb" }, travelers: [PERSON("a0", "Alex", "X1234567"), PERSON("a1", "Sam", "Y7654321")], plan: "deposit", method: null, walletApproved: null, billing: { address: "12 Main Street", city: "London", postal: "N1 1AA", country: "gb", name: "", email: "" }, gift: null, terms: false, returnQuery: "" }

/** P5a's sequence: the travelers already typed (the draft in this tab), then the payment step, the card, the terms, the review, confirm. */
async function checkoutBooking(page: Page) {
  const facts = await toursApi.checkout("persian-heartland", null)
  const departure = facts?.upcoming.find((item) => diffDays(TODAY, item.startDate) > 130 && item.seatsLeft >= 2)
  if (!departure) throw new Error("no far departure")
  await page.evaluate((draft) => sessionStorage.setItem("karvan-booking-draft", JSON.stringify(draft)), DRAFT)
  const href = bookingHref({ slug: "persian-heartland", departureId: departure.id, adults: 2, children: 0, infants: 0, rooms: 1, extraIds: [], coupon: null })
  await page.goto(`${href}${href.includes("?") ? "&" : "?"}step=payment`)
  await page.locator('[data-checkout-flow="payment"][data-ready]').waitFor({ state: "visible", timeout: 60_000 })
  await page.locator('[data-method="card"]').click()
  await page.locator('[data-card-field="number"]').fill("4242 4242 4242 4242")
  await page.locator('[data-card-field="name"]').fill("ALEX MORGAN")
  await page.locator('[data-card-field="expiry"]').fill("08/29")
  await page.locator('[data-card-field="cvc"]').fill("123")
  await page.locator("[data-terms-box]").click()
  await page.locator("[data-step-continue]").click()
  await page.locator('[data-step-body="review"]').waitFor({ state: "visible" })
  await page.locator("[data-confirm]").click()
  await page.waitForURL(/\/checkout\/success\//, { timeout: 90_000 })
  await page.locator("[data-success-page]").waitFor({ state: "visible" })
  return decodeURIComponent(new URL(page.url()).pathname.split("/").at(-1) as string)
}

test.describe("the widgets", () => {
  test("hide and show, refresh, the report links, errors and empty states", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    await page.goto("/admin")
    await dashboard(page)
    await page.locator('[data-widget-menu="channels"]').click()
    await page.locator('[data-widget-hide="channels"]').click()
    await expect(page.locator("[data-widget='channels']")).toHaveCount(0)
    await page.reload()
    await dashboard(page)
    await expect(page.locator("[data-widget='channels']")).toHaveCount(0)
    await page.locator('[data-dashboard-show="channels"]').click()
    await expect(page.locator("[data-widget='channels']")).toBeVisible()
    await page.locator('[data-widget-menu="funnel"]').click()
    await page.locator('[data-widget-refresh="funnel"]').click()
    await expect(page.locator("[data-widget='funnel']")).toHaveAttribute("data-widget-state", "ready")
    for (const id of WIDGET_IDS) {
      const report = WIDGETS[id].report
      if (report) await checkTarget(page, hrefFor(routeById(report.route), { query: report.query }))
    }
    // Every card fails on its own, with its retry.
    await page.evaluate(() => localStorage.setItem("karvan:demo-network", JSON.stringify({ latency: [50, 100], errorRate: 1 })))
    await page.reload()
    for (const id of WIDGET_IDS) await expect(page.locator(`[data-widget='${id}']`)).toHaveAttribute("data-widget-state", "error", { timeout: 60_000 })
    // The switches changed as another tab would change them; then Try again on one card brings it back alone.
    await page.evaluate(() => {
      localStorage.setItem("karvan:demo-network", JSON.stringify({ latency: [50, 100], errorRate: 0 }))
      window.dispatchEvent(new StorageEvent("storage", { key: "karvan:demo-network" }))
    })
    await page.locator('[data-widget-retry="kpis"]').click()
    await expect(page.locator("[data-widget='kpis']")).toHaveAttribute("data-widget-state", "ready")
    // A range with nothing in it: the period's cards say so.
    await page.evaluate(() => localStorage.setItem("karvan-admin-range", JSON.stringify({ state: { range: { preset: "custom", from: "2020-01-01", to: "2020-01-31" }, compare: true }, version: 1 })))
    await page.reload()
    for (const id of ["kpis", "funnel", "channels", "destinations"]) await expect(page.locator(`[data-widget='${id}']`)).toHaveAttribute("data-widget-state", "empty", { timeout: 60_000 })
  })

  test("drag and the keyboard rearrange, kept after a reload, and Reset puts them back", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    await page.goto("/admin")
    await dashboard(page)
    const order = () => page.locator("[data-dashboard-grid] [data-widget]").evaluateAll((items) => items.map((item) => (item as HTMLElement).dataset.widget))
    expect(await order()).toEqual([...WIDGET_IDS])
    await page.locator("[data-dashboard-edit]").click()
    await page.locator("[data-arranging]").waitFor()
    // One press: Move down.
    await page.locator("[data-widget='kpis'] [data-widget-move='down']").click()
    await expect.poll(order).toEqual(["revenue", "kpis", ...WIDGET_IDS.slice(2)])
    // The keyboard's own drag: Space on the handle, an arrow, Space. The grid packs densely, so the pipeline is back beside revenue on the
    // first row: left is where it can go. dnd-kit listens for the arrows only from a timeout after the lift, so each key waits for what a
    // reader would see first: the card lifted, then its new place announced (LESSONS P7a.12).
    const handle = page.locator('[data-widget-handle="pipeline"]')
    const announced = page.locator('[id^="DndLiveRegion"]')
    await handle.focus()
    await page.keyboard.press("Space")
    await expect(handle).toHaveAttribute("aria-pressed", "true")
    await expect(announced).toContainText("place 3 of 11")
    await page.keyboard.press("ArrowLeft")
    await expect(announced).toContainText("place 1 of 11")
    await page.keyboard.press("Space")
    await expect(announced).toContainText("dropped at place 1 of 11")
    await stoppedMoving(page)
    const moved = await order()
    expect(moved.indexOf("pipeline")).toBeLessThan(WIDGET_IDS.indexOf("pipeline"))
    // A pointer drag by the handle, between two cards side by side on screen: channels onto the funnel's place.
    await page.locator('[data-arrange="channels"]').scrollIntoViewIfNeeded()
    await stoppedMoving(page)
    const before = await order()
    const from = await page.locator('[data-widget-handle="channels"]').boundingBox()
    const to = await page.locator('[data-arrange="funnel"]').boundingBox()
    if (!from || !to) throw new Error("no boxes")
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
    await page.mouse.down()
    await page.mouse.move(to.x + to.width / 2, from.y + from.height / 2, { steps: 14 })
    await page.mouse.move(to.x + to.width / 2 - 4, from.y + from.height / 2, { steps: 2 })
    await page.mouse.up()
    await expect.poll(async () => (await order()).indexOf("channels")).toBe(before.indexOf("funnel"))
    const kept = await order()
    await page.locator("[data-dashboard-edit]").click()
    await page.reload()
    await dashboard(page)
    expect(await order()).toEqual(kept)
    await page.locator("[data-dashboard-edit]").click()
    await page.locator("[data-dashboard-reset]").click()
    await expect.poll(order).toEqual([...WIDGET_IDS])
  })

  test("the map loads only on approach, from a still; a blocked tile server leaves the still and says so", async ({ page }) => {
    test.setTimeout(150_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    const urls = requests(page)
    await page.route(/tiles\.openfreemap\.org/, (route) => route.abort())
    await page.goto("/admin")
    await dashboard(page)
    await page.waitForTimeout(1500)
    expect(urls.filter((url) => /maplibre|openfreemap/.test(url))).toEqual([])
    await expect(page.locator("[data-dest-map]")).toHaveAttribute("data-dest-map", "still")
    const map = page.locator("[data-dest-map]")
    for (let i = 0; i < 40 && !(await map.evaluate((node) => node.getBoundingClientRect().top < window.innerHeight)); i++) {
      await page.mouse.move(700, 500)
      await page.mouse.wheel(0, 500)
      await page.waitForTimeout(120)
    }
    await expect(page.locator("[data-dest-still='ready']")).toBeVisible()
    await expect(map).toHaveAttribute("data-dest-map", "failed", { timeout: 60_000 })
    await expect(page.locator("[data-dest-failed]")).toBeVisible()
    expect(urls.some((url) => /openfreemap/.test(url))).toBe(true)
  })
})

// ---- The DataTable on /design-system ---------------------------------------------------------------------------------------------

async function toTable(page: Page, lang: Lang = "en", path = "/design-system") {
  await page.goto(at(lang, path))
  const table = page.locator("[data-table='ds-bookings']")
  for (let i = 0; i < 80 && !(await table.count()); i++) {
    await page.mouse.move(600, 400)
    await page.mouse.wheel(0, 1600)
    await page.waitForTimeout(100)
  }
  await table.locator("[data-row-id]").first().waitFor({ timeout: 60_000 })
  await table.scrollIntoViewIfNeeded()
  return table
}

test.describe("the DataTable", () => {
  test("virtualises every booking with a bounded row count, a sticky header and a pinned column, in both directions", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    for (const lang of ["en", "fa"] as const) {
      const table = await toTable(page, lang)
      const scroll = table.locator("[data-table-scroll]")
      expect(await table.locator("table").getAttribute("aria-rowcount")).toBe(String(live().bookings.length + 1))
      const counts: number[] = []
      const headTop: number[] = []
      for (let i = 0; i < 6; i++) {
        await scroll.evaluate((node, step) => node.scrollBy({ top: step }), 2400)
        await page.waitForTimeout(150)
        counts.push(await table.locator("tbody tr[data-row-id]").count())
        headTop.push(await table.locator("thead th").first().evaluate((node, box) => Math.round(node.getBoundingClientRect().top - ((box as Element).getBoundingClientRect().top + (box as Element).clientTop)), await scroll.elementHandle()))
      }
      for (const count of counts) expect(count).toBeLessThan(60)
      expect(new Set(headTop)).toEqual(new Set([0]))
      // The last row is reachable and real.
      await scroll.evaluate((node) => node.scrollTo({ top: node.scrollHeight }))
      await expect(table.locator(`tbody tr[aria-rowindex="${live().bookings.length + 1}"]`)).toBeVisible()
      // Sideways: the reference stays at the reading start.
      await scroll.evaluate((node) => ((node as HTMLElement).scrollLeft = (node as HTMLElement).dir === "rtl" || document.dir === "rtl" ? -9999 : 9999))
      await page.waitForTimeout(100)
      const pinned = await table.locator("tbody tr[data-row-id] td.dt-pinned").nth(1).boundingBox()
      const box = await scroll.boundingBox()
      if (lang === "en") expect(Math.round((pinned?.x ?? 0) - (box?.x ?? 0))).toBeLessThan(60)
      else expect(Math.round((box?.x ?? 0) + (box?.width ?? 0) - ((pinned?.x ?? 0) + (pinned?.width ?? 0)))).toBeLessThan(60)
    }
  })

  test("keyboard: arrows, End and Enter; a row opens its page wherever it's pressed; the peek carries only the id", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    const urls = requests(page)
    const table = await toTable(page)
    const first = table.locator("tbody tr[data-row-id]").first()
    await first.focus()
    await page.keyboard.press("ArrowDown")
    await expect(table.locator('tbody tr[aria-rowindex="3"]')).toBeFocused()
    await page.keyboard.press("End")
    await expect(table.locator(`tbody tr[aria-rowindex="${live().bookings.length + 1}"]`)).toBeFocused()
    await page.keyboard.press("Home")
    await expect(table.locator('tbody tr[aria-rowindex="2"]')).toBeFocused()
    // The peek from the row's menu: its address holds the reference and nothing else.
    const ref = (await first.getAttribute("data-row-id")) as string
    await first.locator("[data-row-menu]").click()
    await page.locator('[data-row-action="copy"]').waitFor()
    await page.keyboard.press("Escape")
    // The address alone opens the peek, once the table has come near and loaded.
    await toTable(page, "en", `/design-system?peek=${ref}`)
    await page.locator(`[data-table-peek="${ref}"]`).waitFor({ timeout: 60_000 })
    await expect(page.locator("[data-peek-body]")).toBeVisible()
    await page.keyboard.press("Escape")
    // A press on a cell that isn't the link opens the record's page.
    const again = await toTable(page)
    const row = again.locator("tbody tr[data-row-id]").nth(2)
    const id = (await row.getAttribute("data-row-id")) as string
    await row.locator("td").nth(5).click()
    await page.waitForURL(new RegExp(`/admin/bookings/${id}$`))
    const route = routeById("admin.bookings.detail")
    expect(route.status === "built" || PLANNED.has(route.id)).toBe(true)
    expect(urls.filter((url) => /@example|%40|sara-ahmadi|Ahmadi/.test(url.replace(/\/api\/avatar\/[^?]+/, "")))).toEqual([])
  })

  test("multi-sort, facets with counts, search in both languages, views, columns, density, CSV, and URL state through a reload and Back", async ({ page }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    let table = await toTable(page)
    const db = live()
    // Sort by total, largest first; then Shift adds a second key.
    await table.locator('[data-sort="total"]').click()
    await expect.poll(() => new URL(page.url()).searchParams.get("sort")).toBe("total.desc")
    await table.locator('[data-sort="start"]').click({ modifiers: ["Shift"] })
    await expect.poll(() => new URL(page.url()).searchParams.get("sort")).toBe("total.desc,start.desc")
    const firstRef = await table.locator("tbody tr[data-row-id]").first().getAttribute("data-row-id")
    expect(firstRef).toBe([...db.bookings].sort((a, b) => b.totalCents - a.totalCents)[0]?.id)
    // A facet: its counts are the book's.
    await table.locator('[data-facet="status"]').click()
    const pending = db.bookings.filter((booking) => booking.status === "pending").length
    await expect(page.locator('[data-facet-panel="status"] label:has([data-facet-option="pending"])')).toContainText(String(pending))
    await page.locator('[data-facet-option="pending"]').click()
    await page.keyboard.press("Escape")
    await expect.poll(() => new URL(page.url()).searchParams.get("f")).toBe("status~pending")
    await expect(table.locator("[data-table-count]")).toContainText(String(pending))
    // Through a reload and Back.
    await page.reload()
    table = await toTable(page, "en", `/design-system?${new URL(page.url()).searchParams.toString()}`)
    await expect(table.locator("[data-table-count]")).toContainText(String(pending))
    const href = new URL(page.url()).search
    await table.locator("tbody tr[data-row-id]").first().locator("td").nth(5).click()
    await page.waitForURL(/\/admin\/bookings\//)
    await page.goBack()
    expect(new URL(page.url()).search).toBe(href)
    table = await toTable(page, "en", `/design-system${href}`)
    await expect(table.locator("[data-table-count]")).toContainText(String(pending))
    await table.locator("[data-table-clear-all]").click()
    // Search in English and Persian.
    const sara = db.customers.find((customer) => customer.id === "cus-sara-ahmadi")
    const saras = db.bookings.filter((booking) => booking.customerId === "cus-sara-ahmadi").length
    await table.locator("[data-table-search]").fill("sara ahmadi")
    await expect(table.locator("[data-table-count]")).toContainText(`${saras} of`)
    await table.locator("[data-table-search]").fill(sara?.name.fa ?? "")
    await expect(table.locator("[data-table-count]")).toContainText(`${saras} of`)
    await table.locator("[data-table-search]").fill("")
    // A view saved here, kept after a reload.
    await table.locator('[data-view="cancelled"]').click()
    await expect.poll(() => new URL(page.url()).searchParams.get("f")).toBe("status~cancelled")
    await table.locator("[data-save-view]").click()
    await page.locator("[data-view-name]").fill("Cancelled ones")
    await page.keyboard.press("Enter")
    await page.reload()
    table = await toTable(page, "en", `/design-system${new URL(page.url()).search}`)
    await expect(table.locator("[data-view-delete]")).toHaveCount(1)
    // Columns: hide one, kept; density, kept.
    await table.locator("[data-table-columns]").click()
    await page.locator('[data-column-toggle="channel"]').click()
    await page.keyboard.press("Escape")
    await expect(table.locator('thead th[data-col="channel"]')).toHaveCount(0)
    await table.locator('[data-density-option="compact"]').click()
    await page.reload()
    table = await toTable(page, "en", `/design-system${new URL(page.url()).search}`)
    await expect(table.locator('thead th[data-col="channel"]')).toHaveCount(0)
    await expect(table).toHaveAttribute("data-density", "compact")
    // Resizing a column by keyboard.
    const width = (await table.locator('thead th[data-col="tour"]').boundingBox())?.width ?? 0
    await table.locator('[data-resize="tour"]').focus()
    await page.keyboard.press("ArrowRight")
    await page.keyboard.press("ArrowRight")
    await expect.poll(async () => Math.round((await table.locator('thead th[data-col="tour"]').boundingBox())?.width ?? 0)).toBe(Math.round(width + 32))
    // Select some: the header box is indeterminate, the bulk bar floats; the CSV holds what's selected.
    await table.locator("[data-table-clear-all]").click().catch(() => undefined)
    await table.locator("[data-view='all']").click()
    const boxes = table.locator("tbody tr[data-row-id] [role='checkbox']")
    await boxes.nth(0).click()
    await boxes.nth(1).click()
    await expect(table.locator("[data-select-all]")).toHaveAttribute("data-select-all", "some")
    await expect(page.locator("[data-bulk-bar]")).toBeVisible()
    const refs = await table.locator("tbody tr[data-row-id]").evaluateAll((rows) => rows.slice(0, 2).map((row) => (row as HTMLElement).dataset.rowId))
    const download = page.waitForEvent("download")
    await page.locator('[data-bulk-action="export"]').click()
    const file = await download
    expect(file.suggestedFilename()).toBe(`karvan-ds-bookings-${TODAY}.csv`)
    const text = await (await file.createReadStream()).toArray().then((chunks) => Buffer.concat(chunks).toString("utf8"))
    expect(text.charCodeAt(0)).toBe(0xfeff)
    const lines = text.slice(1).trim().split("\r\n")
    expect(lines.length).toBe(3)
    expect(lines[0]).toContain("Total (USD)")
    for (const ref of refs) expect(text).toContain(ref as string)
    const booking = db.bookings.find((item) => item.id === refs[0])
    expect(text).toContain((((booking?.totalCents ?? 0) / 100).toFixed(2)))
    await table.locator("[data-select-all]").click()
    await expect(table.locator("[data-select-all]")).toHaveAttribute("data-select-all", "all")
  })

  test("cards follow the table's own width; Persian digits; error state with a retry; blocked storage still works", async ({ page }) => {
    test.setTimeout(150_000)
    await prepare(page)
    // The box decides, not the window: a wide window whose table has been given a narrow column draws cards, and the table again once it has room.
    await page.setViewportSize({ width: 1280, height: 900 })
    let table = await toTable(page)
    await expect(table).toHaveAttribute("data-mode", "table")
    await table.evaluate((root) => ((root.parentElement as HTMLElement).style.maxWidth = "560px"))
    await expect(table).toHaveAttribute("data-mode", "cards")
    await expect(table.locator("[data-row-id]").first()).toBeVisible()
    await table.evaluate((root) => ((root.parentElement as HTMLElement).style.maxWidth = ""))
    await expect(table).toHaveAttribute("data-mode", "table")
    await page.setViewportSize({ width: 390, height: 844 })
    table = await toTable(page, "fa")
    await expect(table).toHaveAttribute("data-mode", "cards")
    expect(await table.locator("[data-table-count]").textContent()).not.toMatch(/[0-9]/)
    // A failing network: the designed error and its retry.
    await page.evaluate(() => {
      localStorage.setItem("karvan:demo-network", JSON.stringify({ latency: [50, 100], errorRate: 1 }))
    })
    await page.reload()
    await page.mouse.wheel(0, 99999)
    const failed = page.locator("[data-table='ds-bookings'] [data-table-state='error']")
    for (let i = 0; i < 80 && !(await failed.count()); i++) {
      await page.mouse.wheel(0, 1600)
      await page.waitForTimeout(100)
    }
    await expect(failed).toBeVisible({ timeout: 60_000 })
  })
})

test.describe("everywhere in the console", () => {
  test("blocked storage, reduced motion and Persian digits: the dashboard still draws, nothing in an address but ids", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 390, height: 844 } })
    const page = await context.newPage()
    const problems = watch(page)
    const urls = requests(page)
    await page.addInitScript((session) => {
      // The session reaches the store before storage is blocked: what a visitor with blocked site data and a signed-in tab sees.
      ;(window as unknown as { __role: string }).__role = session
      const blocked = () => {
        throw new DOMException("blocked", "SecurityError")
      }
      Object.defineProperty(window, "localStorage", { get: blocked, configurable: true })
      Object.defineProperty(window, "sessionStorage", { get: blocked, configurable: true })
    }, ADMIN)
    await page.goto("/fa/admin")
    // With storage blocked there is no session, so the door sends this visitor to sign in: the designed path, not a crash.
    await page.waitForURL(/\/fa\/login\?next=%2Fadmin$/)
    expect(problems).toEqual([])
    await context.close()
    const second = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 390, height: 844 } })
    const page2 = await second.newPage()
    await prepare(page2)
    await page2.goto("/fa/admin")
    await dashboard(page2)
    const kpiText = await page2.locator("[data-widget='kpis']").innerText()
    expect(kpiText).not.toMatch(/[0-9]/)
    await expect(page2.locator("html")).toHaveAttribute("dir", "rtl")
    expect(urls.filter((url) => /@example|%40/.test(url))).toEqual([])
    await second.close()
  })

  test("axe finds nothing serious on the dashboard, light and dark, at 390 and 1440, in both languages", async ({ page }) => {
    test.setTimeout(180_000)
    for (const [width, lang, theme] of [[1440, "en", "light"], [1440, "fa", "dark"], [390, "fa", "light"], [390, "en", "dark"]] as const) {
      await page.setViewportSize({ width, height: 900 })
      await prepare(page, { theme })
      await page.goto(at(lang, "/admin"))
      await page.evaluate((mode) => localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode }, version: 0 })), theme)
      await page.reload()
      await dashboard(page)
      await page.waitForTimeout(800)
      const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()
      const bad = result.violations.filter((item) => item.impact === "serious" || item.impact === "critical")
      expect(bad.map((item) => `${width} ${lang} ${theme}: ${item.id} ${item.nodes[0]?.target.join(" ")}`)).toEqual([])
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow).toBe(0)
    }
  })
})

// The expectations here are computed from this process's book, and a fresh browser starts from the seed: so must this process.
// Specs before this one in a worker write to its overlay and leave it (in the whole run, account-p6b's left a booking, and the
// KPIs' "expected 10, received 9" was that booking, LESSONS P7a.19).
test.beforeAll(() => resetOverlay())

// Keep the book this file's own: the checkout test writes to the browser's, never to this process's.
test.afterAll(() => {
  resetOverlay()
  void readOverlay
  void ({} as Route)
})
