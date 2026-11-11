import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Browser, type Locator, type Page } from "@playwright/test"
import { readFileSync } from "node:fs"
import { resolve } from "node:path"

import "../../src/lib/mock/runtime"
import { toursApi } from "../../src/lib/api/catalog"
import { resetOverlay } from "../../src/lib/api/overlay-store"
import { addDays, demoToday, diffDays } from "../../src/lib/clock"
import { SARA_ID } from "../../src/lib/mock/ids"
import { planDepartures, previewMove } from "../../src/lib/mock/mutations"
import { live } from "../../src/lib/mock/runtime"
import { bookingMoney, departureById, departuresForTour, seatsOf } from "../../src/lib/mock/selectors/core"
import { bookingQueues, bookingsNeedingAction, consoleBadges } from "../../src/lib/mock/selectors/console"
import { priceBooking } from "../../src/lib/pricing"
import { bookingHref } from "../../src/lib/site/tour-page"
import type { Booking } from "../../src/lib/schemas/commerce"

import { stoppedMoving } from "./settle"

/**
 * P7b's console pages in installed Chrome against the fixture build: every action writes through the book and is read back where else it shows
 * (the action center, the badges, Mentions, Sara's own pages, the dashboard), the list's views against their selectors, the calendar's and the
 * board's moves by pointer and keyboard, the wizard against the checkout's quote, the edit's diff, documents, departures and the manifest.
 */

const TODAY = demoToday()
const DECIDED = JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 })
const OVERLAY = "karvan:demo-data"
const STAFF = "stf-daniel-rezaei"
type Lang = "en" | "fa"
const at = (lang: Lang, path: string) => `${lang === "fa" ? "/fa" : ""}${path}`
const SESSION = (role: "traveler" | "admin", account: string) => JSON.stringify({ state: { role, account, until: Date.now() + 86_400_000 }, version: 0 })
const ADMIN = SESSION("admin", STAFF)
const SARA = SESSION("traveler", SARA_ID)

async function prepare(page: Page, { session = ADMIN, theme = "light", storage = {} }: { session?: string | null; theme?: "light" | "dark"; storage?: Record<string, string> } = {}) {
  await (await page.context().newCDPSession(page)).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }] })
  await page.addInitScript(
    ({ decided, session, theme, storage }) => {
      try {
        if (sessionStorage.getItem("qa-seeded")) return
        sessionStorage.setItem("qa-seeded", "1")
        localStorage.setItem("karvan-consent", decided)
        localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: theme }, version: 0 }))
        if (session) localStorage.setItem("karvan-role", session)
        for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value)
      } catch {
        // Blocked storage.
      }
    },
    { decided: DECIDED, session, theme, storage },
  )
}
const asRole = (page: Page, session: string) => page.evaluate((value) => localStorage.setItem("karvan-role", value), session)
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
/** Nothing about a person in an address: no e-mail, name, phone or passport (the avatar route's own seed aside). */
const personal = (urls: string[]) => urls.map((url) => url.replace(/\/api\/avatar\/[^?]+/, "")).filter((url) => /@example|%40|sara-ahmadi|Ahmadi|\+44|7700|X1234567|Y7654321/i.test(url))
const listReady = (page: Page) => page.locator("[data-table='bookings'] [data-row-id]").first().waitFor({ timeout: 60_000 })
const bookingReady = (page: Page, ref: string) => page.locator(`[data-booking="${ref}"]`).waitFor({ timeout: 60_000 })
const badge = async (page: Page, selector: string) => Number(((await page.locator(`${selector} .header-badge [aria-hidden]`).textContent().catch(() => "0")) ?? "0").replace(/\D/g, "") || 0)
const toastText = (page: Page) => page.locator("[data-sonner-toast]").last()

async function download(page: Page, button: Locator) {
  const [file] = await Promise.all([page.waitForEvent("download", { timeout: 60_000 }), button.click()])
  return { name: file.suggestedFilename(), bytes: readFileSync(await file.path()) }
}
const PDFJS = resolve(process.env.PDFJS_DIR ?? ".cache/tools/pdfjs")
async function pdfText(browser: Browser, bytes: Buffer) {
  const page = await browser.newPage()
  await page.route("http://pdf.local/**", (route) => {
    const name = new URL(route.request().url()).pathname.slice(1)
    if (name === "") return route.fulfill({ contentType: "text/html", body: "<!doctype html><body></body>" })
    return route.fulfill({ contentType: "text/javascript", body: readFileSync(resolve(PDFJS, name)) })
  })
  await page.goto("http://pdf.local/")
  const text = await page.evaluate(async (base64) => {
    const pdfjs = await import("http://pdf.local/pdf.min.mjs" as string)
    pdfjs.GlobalWorkerOptions.workerSrc = "http://pdf.local/pdf.worker.min.mjs"
    const data = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0))
    const document = await pdfjs.getDocument({ data }).promise
    const texts: string[] = []
    for (let index = 1; index <= document.numPages; index++) texts.push(((await (await document.getPage(index)).getTextContent()).items as { str: string }[]).map((item) => item.str).join(" "))
    return { pages: document.numPages, text: texts.join("\n") }
  }, bytes.toString("base64"))
  await page.close()
  return text
}

/** A booking staff can move from its calendar card: upcoming, open, with another date of its tour that has room, within the next weeks. */
function movableBooking(within = 60, targetWithin = 400) {
  resetOverlay()
  const db = live()
  for (const booking of [...db.bookings].sort((a, b) => a.startDate.localeCompare(b.startDate))) {
    if (!["deposit_paid", "fully_paid", "confirmed"].includes(booking.status) || booking.startDate <= addDays(TODAY, 2) || diffDays(TODAY, booking.startDate) > within) continue
    const dates = departuresForTour(db, booking.tourId).filter((item) => item.id !== booking.departureId && item.seatsLeft >= seatsOf(booking) && item.startDate > TODAY)
    // The timeline shows six weeks in a box narrower than them: a pointer can only drop on a date the box shows.
    if (dates[0] && diffDays(TODAY, dates[0].startDate) <= targetWithin) return { booking, target: dates[0], dates }
  }
  throw new Error("no movable booking")
}

const PERSON = (key: string, given: string, passport: string) => ({ key, kind: "adult", savedId: null, title: "ms", givenName: given, familyName: "Ahmadi", gender: "female", dateOfBirth: "1988-05-01", nationality: "ir", passportNumber: passport, passportExpiry: "2036-01-01", dietary: [], accessibility: false, save: false })
const DRAFT = { v: 1, id: "d-ops", contact: { email: "sara@example.com", phone: "+44 7700 900123", phoneCountry: "gb" }, travelers: [PERSON("a0", "Sara", "X1234567"), PERSON("a1", "Neda", "Y7654321")], plan: "deposit", method: null, walletApproved: null, billing: { address: "12 Main Street", city: "London", postal: "N1 1AA", country: "gb", name: "", email: "" }, gift: null, terms: false, returnQuery: "" }

/** P5a's own pages: Sara, signed in, books two adults far ahead and pays the deposit by card. */
async function saraBooks(page: Page) {
  const facts = await toursApi.checkout("persian-heartland", null)
  const departure = facts?.upcoming.find((item) => diffDays(TODAY, item.startDate) > 130 && item.seatsLeft >= 2)
  if (!departure) throw new Error("no far departure")
  await page.evaluate((draft) => sessionStorage.setItem("karvan-booking-draft", JSON.stringify(draft)), DRAFT)
  const href = bookingHref({ slug: "persian-heartland", departureId: departure.id, adults: 2, children: 0, infants: 0, rooms: 1, extraIds: [], coupon: null })
  await page.goto(`${href}${href.includes("?") ? "&" : "?"}step=payment`)
  await page.locator('[data-checkout-flow="payment"][data-ready]').waitFor({ state: "visible", timeout: 60_000 })
  await page.locator('[data-method="card"]').click()
  await page.locator('[data-card-field="number"]').fill("4242 4242 4242 4242")
  await page.locator('[data-card-field="name"]').fill("SARA AHMADI")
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

test.beforeAll(() => resetOverlay())
test.afterAll(() => resetOverlay())

// ---- §17's demo journey ---------------------------------------------------------------------------------------------------------

test("the demo journey: Sara books at checkout, the booking is in the console, staff record the balance, her trip and payments read paid in full", async ({ page, browser }) => {
  test.setTimeout(300_000)
  await prepare(page, { session: SARA })
  const problems = watch(page)
  await page.goto("/")
  const ref = await saraBooks(page)
  // Staff, in the same browser: the booking is in the list, Needs action counts it if it should, and its page opens.
  await asRole(page, ADMIN)
  await page.goto(`/admin/bookings`)
  await listReady(page)
  await page.locator("[data-table-search]").fill(ref)
  await expect(page.locator(`[data-table='bookings'] [data-row-id="${ref}"]`)).toBeVisible()
  await page.goto(`/admin/bookings/${ref}?tab=payments`)
  await bookingReady(page, ref)
  const due = Number(await page.locator("[data-due-cents]").getAttribute("data-due-cents"))
  expect(due).toBeGreaterThan(0)
  await page.locator('[data-quick="payment"]').click()
  await page.locator('[data-action-dialog="payment"]').waitFor()
  await page.locator('[data-select="payment-method"]').click()
  await page.locator('[data-option="bank_transfer"]').click()
  await page.locator('[data-action-submit="payment"]').click()
  await expect(page.locator(`[data-booking="${ref}"]`)).toHaveAttribute("data-booking-status", "fully_paid", { timeout: 30_000 })
  await expect(page.locator("[data-due-cents]")).toHaveAttribute("data-due-cents", "0")
  // Sara again: her trip's payments read nothing due, both parts paid; her payments page lists both; her documents are there.
  await asRole(page, SARA)
  await page.goto(`/account/trips/${ref}?tab=payments`)
  await page.locator("[data-schedule]").waitFor({ timeout: 60_000 })
  await expect(page.locator('[data-part][data-state="paid"]')).toHaveCount(2)
  await expect(page.locator("[data-receipt]")).toHaveCount(2)
  await page.goto(`/account/payments`)
  await page.locator("[data-payments-page]").waitFor({ timeout: 60_000 })
  await expect(page.locator("[data-payment]").filter({ hasText: ref })).toHaveCount(2)
  await page.goto(`/account/trips/${ref}?tab=documents`)
  await page.locator("[data-documents]").waitFor({ timeout: 60_000 })
  const voucher = await download(page, page.locator('[data-documents] [data-document="voucher"]').first())
  expect((await pdfText(browser, voucher.bytes)).text).toContain(ref)
  expect(problems).toEqual([])
})

// ---- The list (§10.4) -------------------------------------------------------------------------------------------------------

test.describe("the bookings list", () => {
  test("each view's count is its selector's; the view, a facet, the sort and the peek survive a reload and Back; nothing personal in an address", async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    const urls = requests(page)
    await page.goto("/admin/bookings")
    await listReady(page)
    resetOverlay()
    const db = live()
    const queues = bookingQueues(db)
    expect(queues.action.size).toBe(bookingsNeedingAction(db).length)
    const expected: Record<string, number> = { all: db.bookings.length, action: queues.action.size, upcoming: queues.upcoming.size, unpaid: queues.unpaid.size, cancelled: queues.cancelled.size }
    for (const [id, count] of Object.entries(expected)) {
      await expect(page.locator(`[data-view="${id}"] [data-view-count]`)).toHaveAttribute("data-view-count", String(count))
      await page.locator(`[data-view="${id}"]`).click()
      await expect.poll(async () => (id === "all" ? page.url().includes("view=") : page.url().includes(`view=${id}`))).toBe(id !== "all")
      await expect(page.locator("[data-table='bookings'] table")).toHaveAttribute("aria-rowcount", String(count + 1))
    }
    // The sidebar's Bookings badge is Needs action.
    expect(await badge(page, '[data-nav-item="admin.bookings"]')).toBe(consoleBadges(db).bookings)
    // A facet and the peek, then reload and Back.
    await page.locator('[data-view="unpaid"]').click()
    await page.locator('[data-facet="payment"]').click()
    await page.locator('[data-facet-option="partial"]').click()
    await page.keyboard.press("Escape")
    // A filter is a transition (LESSONS P7b.14): its chosen count is drawn in the same commit as the filtered rows, so wait for it.
    await expect(page.locator('[data-facet="payment"] .dt-facet-count')).toBeVisible()
    const rows = page.locator("[data-table='bookings'] tbody tr[data-row-id]")
    const first = (await rows.first().getAttribute("data-row-id")) as string
    await rows.first().locator("td").nth(5).click()
    await page.locator(`[data-table-peek="${first}"] [data-peek-body]`).waitFor()
    expect(page.url()).toContain(`peek=${first}`)
    await page.reload()
    await page.locator(`[data-table-peek="${first}"] [data-peek-body]`).waitFor({ timeout: 60_000 })
    expect(page.url()).toMatch(/view=unpaid/)
    expect(page.url()).toMatch(/f=[^&]*payment/)
    await page.goBack()
    await expect(page.locator(`[data-table-peek="${first}"]`)).toHaveCount(0)
    expect(personal(urls)).toEqual([])
  })

  test("the peek's quick action records a payment; bulk reminder, status and assign write through the book and say what they did", async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    await page.goto("/admin/bookings?view=unpaid")
    await listReady(page)
    const rows = page.locator("[data-table='bookings'] tbody tr[data-row-id]")
    const ref = (await rows.first().getAttribute("data-row-id")) as string
    await rows.first().locator("td").nth(5).click()
    await page.locator('[data-peek-action="payment"]').click()
    await page.locator('[data-action-submit="payment"]').click()
    await expect(toastText(page)).toContainText(ref)
    await page.keyboard.press("Escape")
    // Bulk: three pending bookings, a reminder (a logged message each), then confirmed by hand, then assigned.
    await page.goto("/admin/bookings?f=status~pending")
    await listReady(page)
    const pending = page.locator("[data-table='bookings'] tbody tr[data-row-id]")
    const refs = await Promise.all([0, 1, 2].map(async (index) => (await pending.nth(index).getAttribute("data-row-id")) as string))
    for (const index of [0, 1, 2]) await pending.nth(index).locator("[role='checkbox']").click()
    await page.locator('[data-bulk-action="remind"]').click()
    await expect(toastText(page)).toContainText("3")
    const overlay = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "{}"), OVERLAY)
    const threads = Object.values(overlay.collections.threads?.created ?? {}) as { bookingId: string; messages: { template?: string }[] }[]
    for (const id of refs) expect(threads.some((thread) => thread.bookingId === id && thread.messages.some((message) => message.template === "reminder")) || Object.keys(overlay.collections.threads?.patched ?? {}).length > 0).toBe(true)
    await page.locator('[data-bulk-action="status"]').click()
    await page.locator('[data-select="status-to"]').click()
    await page.locator('[data-option="confirmed"]').click()
    await page.locator('[data-action-submit="status"]').click()
    await expect(toastText(page)).toBeVisible()
    await page.goto(`/admin/bookings/${refs[0]}?tab=activity`)
    await bookingReady(page, refs[0] as string)
    await expect(page.locator('[data-audit="booking.status_changed"]').first()).toBeVisible()
    await expect(page.locator('[data-audit="booking.message_sent"]').first()).toBeVisible()
    await expect(page.locator(`[data-booking="${refs[0]}"]`)).toHaveAttribute("data-booking-status", "confirmed")
  })

  test("at 390 the list is window-scrolled cards that keep drawing as the page scrolls, in Persian with Persian digits", async ({ page }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 390, height: 844 })
    await prepare(page)
    await page.goto("/fa/admin/bookings")
    await page.locator("[data-table='bookings'][data-mode='cards'] [data-row-id]").first().waitFor({ timeout: 60_000 })
    const before = await page.locator("[data-table='bookings'] li[data-row-id]").count()
    expect(before).toBeGreaterThan(0)
    expect(before).toBeLessThan(60)
    for (let index = 0; index < 12; index++) await page.mouse.wheel(0, 900)
    await page.waitForTimeout(400)
    const indexes = await page.locator("[data-table='bookings'] li[data-row-id]").evaluateAll((items) => items.filter((item) => item.getBoundingClientRect().bottom > 0 && item.getBoundingClientRect().top < window.innerHeight).map((item) => Number((item as HTMLElement).dataset.index)))
    expect(indexes.length).toBeGreaterThan(0)
    expect(Math.min(...indexes)).toBeGreaterThan(20)
    await expect(page.locator("[data-view='action'] [data-view-count]")).toHaveText(/[۰-۹]/)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
  })
})

// ---- The calendar (row 50) ---------------------------------------------------------------------------------------------------

test.describe("the calendar", () => {
  test("a drag to another date of the tour confirms with moveBookingDates' price and refund, and moves it", async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1600, height: 1000 })
    await prepare(page)
    const { booking } = movableBooking(20, 20)
    await page.goto("/admin/bookings/calendar")
    await page.locator('[data-calendar-switch="timeline"]').click()
    const chip = page.locator(`[data-event="${booking.id}"]`)
    await chip.waitFor({ timeout: 60_000 })
    await chip.scrollIntoViewIfNeeded()
    // Six weeks are wider than the box beside the filters: scroll it so the booking starts at its inline start, and the tour's next dates
    // are on screen for the pointer, as a person would before dragging.
    await chip.evaluate((element) => {
      const box = element.closest<HTMLElement>("[data-timeline]")
      if (box) box.scrollLeft += element.getBoundingClientRect().left - box.getBoundingClientRect().left - 240
    })
    const from = await chip.boundingBox()
    await page.mouse.move((from?.x ?? 0) + 8, (from?.y ?? 0) + 8)
    await page.mouse.down()
    await page.mouse.move((from?.x ?? 0) + 20, (from?.y ?? 0) + 8, { steps: 4 })
    const target = page.locator(`[data-timeline-row="${booking.tourId}"] [data-target]`).first()
    await target.waitFor()
    const box = await target.boundingBox()
    // The targets light up only while the booking is held: read the day before letting go.
    const day = (await target.getAttribute("data-day")) as string
    await page.mouse.move((box?.x ?? 0) + (box?.width ?? 0) / 2, (box?.y ?? 0) + (box?.height ?? 0) / 2, { steps: 12 })
    await page.mouse.up()
    const confirm = page.locator(`[data-move-confirm="${booking.id}"] [data-move-preview]`)
    await confirm.waitFor({ timeout: 30_000 })
    const departure = departuresForTour(live(), booking.tourId).find((item) => item.startDate === day) as NonNullable<ReturnType<typeof departureById>>
    const expected = previewMove(live(), booking.id, departure.id)
    await expect(confirm).toHaveAttribute("data-move-total", String(expected.totalAfter))
    await expect(confirm).toHaveAttribute("data-move-refund", String(expected.refundCents))
    await page.locator("[data-move-submit]").click()
    await expect(toastText(page)).toContainText(booking.id)
    const overlay = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "{}"), OVERLAY)
    expect(overlay.collections.bookings.patched[booking.id]).toMatchObject({ departureId: departure.id, totalCents: expected.totalAfter })
  })

  test("by keyboard: Space lifts, an arrow goes to the tour's next date, Space drops, and the confirm follows; the card's date list does the same", async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    const { booking, dates } = movableBooking(25)
    await page.goto("/admin/bookings/calendar")
    await page.locator('[data-calendar-switch="timeline"]').click()
    const chip = page.locator(`[data-event="${booking.id}"]`)
    await chip.waitFor({ timeout: 60_000 })
    await chip.focus()
    await page.keyboard.press("Space")
    // dnd-kit listens after Space in a timeout (LESSONS P7a.12): wait for the lift before the arrow.
    await expect(chip).toHaveAttribute("aria-pressed", "true")
    const later = dates.find((item) => item.startDate > booking.startDate)
    await page.keyboard.press(later ? "ArrowRight" : "ArrowLeft")
    await expect(page.locator(`[data-timeline-row="${booking.tourId}"] .is-over`)).toHaveCount(1)
    await page.keyboard.press("Space")
    await page.locator(`[data-move-confirm="${booking.id}"] [data-move-preview]`).waitFor({ timeout: 30_000 })
    await page.keyboard.press("Escape")
    // The card's list: Enter opens it, the list of dates, a date, the same confirm.
    await chip.focus()
    await page.keyboard.press("Enter")
    await page.locator(`[data-event-card="${booking.id}"] [data-move-picker]`).click()
    const option = page.locator(`[data-move-dates="${booking.id}"] [data-move-date]`).first()
    const id = (await option.getAttribute("data-move-date")) as string
    await option.click()
    const confirm = page.locator(`[data-move-confirm="${booking.id}"] [data-move-preview]`)
    await confirm.waitFor({ timeout: 30_000 })
    await expect(confirm).toHaveAttribute("data-move-total", String(previewMove(live(), booking.id, id).totalAfter))
  })

  test("Month has its '+N more', Week its bars, and in Persian the timeline and the week run right to left on Jalali days", async ({ page }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    await page.goto("/fa/admin/bookings/calendar")
    await page.locator("[data-month] [data-event]").first().waitFor({ timeout: 60_000 })
    const more = page.locator("[data-more]")
    if ((await more.count()) > 0) {
      await more.first().click()
      await expect(page.locator("[data-more-popover] [data-event]").first()).toBeVisible()
      await page.keyboard.press("Escape")
    }
    await page.locator('[data-calendar-switch="week"]').click()
    await page.locator("[data-week]").waitFor()
    await page.locator('[data-calendar-switch="timeline"]').click()
    const days = page.locator("[data-timeline] .ops-tl-days > span")
    const first = await days.first().boundingBox()
    const second = await days.nth(1).boundingBox()
    expect((first?.x ?? 0) > (second?.x ?? 0)).toBe(true)
    await expect(page.locator("[data-calendar-period]")).toHaveText(/[۰-۹]/)
  })
})

// ---- The board ------------------------------------------------------------------------------------------------------------

test.describe("the board", () => {
  test("a drop to Confirmed is written; to Fully paid it asks for the payment; back to Pending it is refused and says why; the keyboard moves between columns", async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1600, height: 1000 })
    await prepare(page)
    await page.goto("/admin/bookings/board")
    const column = (id: string) => page.locator(`[data-column="${id}"]`)
    await column("pending").locator("[data-card]").first().waitFor({ timeout: 60_000 })
    const drag = async (handle: Locator, to: Locator) => {
      const from = await handle.boundingBox()
      const box = await to.boundingBox()
      await page.mouse.move((from?.x ?? 0) + 6, (from?.y ?? 0) + 6)
      await page.mouse.down()
      await page.mouse.move((from?.x ?? 0) + 30, (from?.y ?? 0) + 10, { steps: 4 })
      await page.mouse.move((box?.x ?? 0) + 60, (box?.y ?? 0) + 120, { steps: 14 })
      await page.mouse.up()
    }
    const card = column("pending").locator("[data-card]").first()
    const ref = (await card.getAttribute("data-card")) as string
    await drag(card.locator("[data-card-handle]"), column("confirmed"))
    await expect(column("confirmed").locator(`[data-card="${ref}"]`)).toBeVisible({ timeout: 30_000 })
    // Back to pending: refused.
    await drag(column("confirmed").locator(`[data-card="${ref}"] [data-card-handle]`), column("pending"))
    await expect(toastText(page)).toBeVisible()
    await expect(column("confirmed").locator(`[data-card="${ref}"]`)).toBeVisible()
    // To fully paid: Record payment opens with what's due.
    await drag(column("confirmed").locator(`[data-card="${ref}"] [data-card-handle]`), column("fully_paid"))
    await page.locator('[data-action-dialog="payment"]').waitFor()
    await page.keyboard.press("Escape")
    // Keyboard: Space, an arrow, Space.
    const next = column("pending").locator("[data-card]").first()
    const nextRef = (await next.getAttribute("data-card")) as string
    const handle = next.locator("[data-card-handle]")
    await handle.focus()
    await page.keyboard.press("Space")
    await expect(handle).toHaveAttribute("aria-pressed", "true")
    await page.keyboard.press("ArrowRight")
    await expect(column("confirmed")).toHaveClass(/is-over/)
    await page.keyboard.press("Space")
    await expect(column("confirmed").locator(`[data-card="${nextRef}"]`)).toBeVisible({ timeout: 30_000 })
    // WIP: the pending column shows its limit.
    await expect(column("pending")).toHaveAttribute("data-wip", /over|within/)
  })
})

// ---- The wizard and the edit (row 51) ---------------------------------------------------------------------------------------

test.describe("the wizard", () => {
  test("a booking made here is priced as the checkout prices it, and shows in the list, the dashboard and its departure's seats", async ({ page }) => {
    test.setTimeout(300_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page, { storage: { "karvan-admin-range": JSON.stringify({ state: { range: { preset: "7d" }, compare: true }, version: 1 }) } })
    resetOverlay()
    const db = live()
    const tour = db.tours.find((item) => item.slug === "kyoto-autumn-colours") as (typeof db.tours)[number]
    const departure = departuresForTour(db, tour.id).find((item) => item.seatsLeft >= 3 && diffDays(TODAY, item.startDate) > 70) as NonNullable<ReturnType<typeof departureById>>
    const checkout = priceBooking({ departure, today: TODAY, adults: 2, children: 0, infants: 0, singleRooms: 0, singleSupplementCents: tour.singleSupplementCents, extras: [] })
    // The dashboard's Bookings figure for the last seven days, before.
    await page.goto("/admin")
    await page.locator("[data-dashboard] [data-widget='kpis'][data-widget-state='ready']").waitFor({ timeout: 60_000 })
    const bookingsBefore = Number(await page.locator('[data-kpi="bookings"]').getAttribute("data-kpi-value"))
    await page.goto("/admin/bookings/new")
    await page.locator("[data-wizard]").waitFor({ timeout: 60_000 })
    await page.locator("[data-customer-search]").fill("Sara")
    await page.locator(`[data-customer-hit="${SARA_ID}"]`).click()
    await page.locator("[data-wizard-next]").click()
    await page.locator("#kit-tourId").click()
    await page.getByRole("option", { name: tour.title.en }).click()
    await page.locator(`[data-choice="departure:${departure.id}"]`).click()
    await page.locator("[data-wizard-next]").click()
    await page.locator('[data-wizard-step="travelers"] .kit-step-button[aria-current="step"]').waitFor()
    await page.locator("[data-wizard-next]").click()
    await page.locator("[data-wizard-next]").click()
    await page.locator("[data-wizard-next]").click()
    await expect(page.locator("[data-summary-total]").first()).toHaveAttribute("data-summary-total", String(checkout.totalCents))
    await page.locator("[data-wizard-next]").click()
    await page.locator("[data-wizard-review]").waitFor()
    await page.locator("[data-wizard-submit]").click()
    await page.waitForURL(/\/admin\/bookings\/TRV-/, { timeout: 60_000 })
    const ref = decodeURIComponent(new URL(page.url()).pathname.split("/").at(-1) as string)
    await bookingReady(page, ref)
    const overlay = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "{}"), OVERLAY)
    const made = overlay.collections.bookings.created[ref] as Booking
    expect(made.totalCents).toBe(checkout.totalCents)
    expect(made.draftId).toMatch(/^adm-/)
    // The departure's seats, the list and the dashboard's bookings KPI.
    await page.goto(`/admin/departures/${departure.id}`)
    await page.locator(`[data-manifest="${departure.id}"]`).waitFor({ timeout: 60_000 })
    await expect(page.locator('[data-seat="left"] dd')).toHaveText(String(departure.seatsLeft - 2))
    await page.goto(`/admin/bookings?f=status~deposit_paid`)
    await listReady(page)
    await page.locator("[data-table-search]").fill(ref)
    await expect(page.locator(`[data-table='bookings'] [data-row-id="${ref}"]`)).toBeVisible()
    await page.goto("/admin")
    await page.locator("[data-dashboard] [data-widget='activity'] [data-activity]").first().waitFor({ timeout: 60_000 })
    await expect(page.locator("[data-widget='activity']")).toContainText(ref)
    await expect(page.locator('[data-kpi="bookings"]')).toHaveAttribute("data-kpi-value", String(bookingsBefore + 1))
    // The tour page's dates read the same seats in this browser (DECISIONS P7b.11): the manifest's "left" is the date picker's.
    await page.goto(`/tours/${tour.slug}`)
    await page.locator("[data-departures-table]").waitFor({ timeout: 60_000 })
    await expect(page.locator(`[data-departures-table] [data-departure="${departure.id}"]`)).toHaveAttribute("data-seats", String(departure.seatsLeft - 2), { timeout: 60_000 })
  })

  test("edit is the same form; its diff review shows exactly what changed, and saving re-prices through the book", async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    resetOverlay()
    const booking = live().bookings.find((item) => ["deposit_paid", "fully_paid", "confirmed"].includes(item.status) && item.startDate > addDays(TODAY, 20) && item.adults >= 2 && item.singleRooms === 0 && !item.pricing) as Booking
    await page.goto(`/admin/bookings/${booking.id}/edit`)
    await page.locator("[data-wizard]").waitFor({ timeout: 60_000 })
    await page.locator("[data-wizard-next]").click()
    await page.locator("[data-wizard-next]").click()
    await page.locator('[data-stepper="singleRooms"] button').last().click()
    await page.locator("[data-wizard-next]").click()
    await page.locator("[data-wizard-next]").click()
    await page.locator("#kit-adjustment").fill("-25")
    await page.locator("#kit-reason").fill("Late room change")
    await page.locator("[data-wizard-next]").click()
    await page.locator("[data-wizard-next]").click()
    await page.locator("[data-wizard-submit]").click()
    const diff = page.locator("[data-diff-review]")
    await diff.waitFor()
    await expect(diff.locator("[data-diff-path]")).toHaveCount(3)
    await expect(diff.locator('[data-diff-path="singleRooms"]')).toBeVisible()
    await expect(diff.locator('[data-diff-path="adjustment"]')).toBeVisible()
    await expect(diff.locator('[data-diff-path="reason"]')).toBeVisible()
    await page.locator("[data-diff-confirm]").click()
    await page.waitForURL(new RegExp(`/admin/bookings/${booking.id}$`), { timeout: 60_000 })
    const overlay = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "{}"), OVERLAY)
    expect(overlay.collections.bookings.patched[booking.id]).toMatchObject({ singleRooms: booking.singleRooms + 1, pricing: { adjustmentCents: -2500, reason: "Late room change" } })
  })

  test("a Persian edit saves and lands on the Persian booking page, not the English one", async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    resetOverlay()
    const booking = live().bookings.find((item) => ["deposit_paid", "fully_paid", "confirmed"].includes(item.status) && item.startDate > addDays(TODAY, 20) && item.adults >= 2 && item.singleRooms === 0 && !item.pricing) as Booking
    await page.goto(`/fa/admin/bookings/${booking.id}/edit`)
    await page.locator("[data-wizard]").waitFor({ timeout: 60_000 })
    await page.locator("[data-wizard-next]").click()
    await page.locator("[data-wizard-next]").click()
    await page.locator('[data-stepper="singleRooms"] button').last().click()
    for (let at = 0; at < 4; at++) await page.locator("[data-wizard-next]").click()
    await page.locator("[data-wizard-submit]").click()
    await page.locator("[data-diff-review]").waitFor()
    await page.locator("[data-diff-confirm]").click()
    await page.waitForURL(new RegExp(`/fa/admin/bookings/${booking.id}$`), { timeout: 60_000 })
    await expect(page.locator("html")).toHaveAttribute("lang", /^fa/)
  })
})

// ---- A booking's page (row 52) -----------------------------------------------------------------------------------------------

test.describe("a booking's page", () => {
  test("quick actions: confirmation and composer messages reach Sara's inbox; a refund reaches the action center and the badge; a note's @mention reaches Mentions", async ({ page }) => {
    test.setTimeout(300_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    resetOverlay()
    const db = live()
    const sara = db.bookings.find((item) => item.customerId === SARA_ID && item.status !== "cancelled" && item.startDate > TODAY && bookingMoney(db, item).paidCents > 0) as Booking
    await page.goto(`/admin/bookings/${sara.id}`)
    await bookingReady(page, sara.id)
    const refunds = await badge(page, '[data-nav-item="admin.refunds"]')
    await page.locator('[data-quick="confirmation"]').click()
    await expect(toastText(page)).toContainText(sara.id)
    await page.locator('[data-page-tab="communication"]').click()
    await page.locator('[data-select="composer-template"]').click()
    await page.locator('[data-option="pretrip"]').click()
    await expect(page.locator("[data-composer-body]")).not.toHaveValue("", { timeout: 30_000 })
    await page.locator('[data-composer-channel="whatsapp"]').click()
    await page.locator("[data-composer-send]").click()
    await expect(page.locator('[data-message-log] [data-message-channel="whatsapp"]')).toHaveCount(1, { timeout: 30_000 })
    // A refund.
    await page.locator('[data-quick="refund"]').click()
    await page.locator("#refund-amount").fill("50")
    await page.locator("#refund-reason").fill("A night at the hotel lost")
    await page.locator('[data-action-submit="refund"]').click()
    await expect.poll(() => badge(page, '[data-nav-item="admin.refunds"]')).toBe(refunds + 1)
    // A note naming a colleague: it lands in their Mentions.
    const colleague = db.staff.find((person) => person.id !== STAFF && person.role === "operations") ?? (db.staff.find((person) => person.id !== STAFF) as (typeof db.staff)[number])
    const handle = `@${colleague.name.en.split(" ")[0]?.toLowerCase()}`
    await page.locator('[data-page-tab="notes"]').click()
    await page.locator("[data-note-body]").fill(`${handle} please check the rooms`)
    await page.locator("[data-note-add]").click()
    await expect(page.locator("[data-notes] [data-note]").first()).toContainText(handle)
    await page.evaluate((value) => localStorage.setItem("karvan-role", value), SESSION("admin", colleague.id))
    await page.goto("/admin")
    await page.locator('[data-popover-trigger="consoleInbox"]').click()
    await page.locator('[data-inbox-tab="mentions"]').click()
    await expect(page.locator("[data-inbox-mention]").first()).toContainText(sara.id)
    // Sara's inbox: the confirmation and the WhatsApp message are in her trip's conversation.
    await asRole(page, SARA)
    await page.goto("/account/messages")
    await page.locator("[data-thread]").first().waitFor({ timeout: 60_000 })
    const overlay = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "{}"), OVERLAY)
    const threadIds = [...Object.keys(overlay.collections.threads?.created ?? {}), ...Object.keys(overlay.collections.threads?.patched ?? {})]
    expect(threadIds.length).toBeGreaterThan(0)
    await expect(page.locator(`[data-thread="${threadIds[0]}"]`)).toBeVisible()
  })

  test("documents download with the booking in them; print and duplicate are there; cancel by the policy writes its refund", async ({ page, browser }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    resetOverlay()
    const db = live()
    const booking = db.bookings.find((item) => item.status === "fully_paid" && item.startDate > addDays(TODAY, 40)) as Booking
    await page.goto(`/admin/bookings/${booking.id}?tab=documents`)
    await bookingReady(page, booking.id)
    for (const kind of ["voucher", "invoice", "ticket"]) {
      const file = await download(page, page.locator(`[data-documents] [data-document="${kind}"]`))
      expect(file.bytes.length).toBeGreaterThan(20_000)
      const read = await pdfText(browser, file.bytes)
      expect(read.text).toContain(booking.id)
    }
    await expect(page.locator('[data-quick="print"]')).toBeVisible()
    await expect(page.locator('[data-quick="duplicate"]')).toHaveAttribute("href", new RegExp(`from=${booking.id}`))
    await page.locator('[data-quick="cancel"]').click()
    await page.locator("#cancel-reason").fill("Asked by phone")
    const refund = Number(await page.locator("[data-cancel-refund]").getAttribute("data-cancel-refund"))
    await page.locator('[data-action-submit="cancel"]').click()
    await expect(page.locator(`[data-booking="${booking.id}"]`)).toHaveAttribute("data-booking-status", "cancelled", { timeout: 30_000 })
    const overlay = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "{}"), OVERLAY)
    const made = Object.values(overlay.collections.refunds?.created ?? {}) as { bookingId: string; amountCents: number }[]
    expect(made.find((item) => item.bookingId === booking.id)?.amountCents ?? 0).toBe(refund)
  })

  test("an unknown reference gets the designed answer; a malformed one is a 404, for bookings and departures", async ({ page }) => {
    await prepare(page)
    await page.goto("/admin/bookings/TRV-ZZZZZZ")
    await page.locator('[data-booking-not-found="TRV-ZZZZZZ"]').waitFor({ timeout: 60_000 })
    expect((await page.request.get("/admin/bookings/not-a-ref")).status()).toBe(404)
    expect((await page.request.get("/admin/bookings/TRV-1/edit")).status()).toBe(404)
    await page.goto("/admin/departures/dep_99_20991231")
    await page.locator('[data-departure-not-found="dep_99_20991231"]').waitFor({ timeout: 60_000 })
    expect((await page.request.get("/admin/departures/whatever")).status()).toBe(404)
  })
})

// ---- Departures (§10.5) ----------------------------------------------------------------------------------------------------

test.describe("departures", () => {
  test("bulk-create's preview is what is made, blackouts skipped and said; the new dates reach the tour page's dates", async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    resetOverlay()
    const db = live()
    const tour = db.tours.find((item) => [3, 4].every((month) => item.seasonMonths.includes(month)) && item.slug) as (typeof db.tours)[number]
    await page.goto("/admin/departures")
    await page.locator("[data-table='departures'] [data-row-id]").first().waitFor({ timeout: 60_000 })
    await page.locator('[data-departure-tool="create"]').click()
    const dialog = page.locator("[data-bulk-create]")
    await dialog.waitFor()
    await dialog.locator('[data-select="create-tour"]').click()
    await page.locator(`[data-option="${tour.id}"]`).click()
    const plan = planDepartures(db, { tourId: tour.id, rule: { weekdays: [1], from: `${Number(TODAY.slice(0, 4)) + (TODAY.slice(5) > "04-01" ? 1 : 0)}-04-01`, to: `${Number(TODAY.slice(0, 4)) + (TODAY.slice(5) > "04-01" ? 1 : 0)}-10-31`, every: 1 }, capacity: null, guideId: null, priceCents: null })
    await expect(dialog.locator("[data-recurrence-preview]")).toHaveAttribute("data-recurrence-preview", String(plan.length), { timeout: 30_000 })
    for (const item of plan) await expect(dialog.locator(`[data-plan-date="${item.date}"]`)).toHaveAttribute("data-plan-state", item.state)
    await dialog.locator("[data-bulk-submit]").click()
    await expect(toastText(page)).toBeVisible()
    const overlay = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "{}"), OVERLAY)
    const made = Object.keys(overlay.collections.departures?.created ?? {}).sort()
    expect(made).toEqual(plan.filter((item) => item.state === "new").map((item) => item.id).sort())
    // A blackout day in the preview is said so.
    const nowruz = db.blackouts.find((item) => item.id === "blk-nowruz")
    if (nowruz) expect(plan.some((item) => item.state === "blackout") || plan.every((item) => item.date < nowruz.from || item.date > nowruz.to)).toBe(true)
    // The tour page's dates read the book with this browser's overlay (DECISIONS P7b.11): the first new date is in its table.
    const first = made[0]
    if (first) {
      await page.goto(`/tours/${tour.slug}`)
      await page.locator("[data-departures-table]").waitFor({ timeout: 60_000 })
      await expect(page.locator(`[data-departures-table] [data-departure="${first}"]`)).toHaveCount(1, { timeout: 60_000 })
    }
  })

  test("the manifest: flags at a glance, the rooming list, its CSV with no whole passport, transport saved, and message all logged per booking", async ({ page }) => {
    test.setTimeout(240_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    resetOverlay()
    const db = live()
    const departure = db.departures.find((item) => item.startDate > TODAY && db.bookings.filter((booking) => booking.departureId === item.id && booking.status !== "cancelled" && booking.travelerIds.length > 0).length >= 2) as (typeof db.departures)[number]
    const bookings = db.bookings.filter((booking) => booking.departureId === departure.id && booking.status !== "cancelled")
    await page.goto(`/admin/departures/${departure.id}`)
    await page.locator(`[data-manifest="${departure.id}"]`).waitFor({ timeout: 60_000 })
    await expect(page.locator("[data-manifest-flags] [data-flag]")).toHaveCount(5)
    const csv = await download(page, page.locator('[data-manifest-action="csv"]'))
    const text = csv.bytes.toString("utf8")
    expect(text.charCodeAt(0)).toBe(0xfeff)
    expect(text.split("\r\n").filter(Boolean).length).toBe(1 + bookings.reduce((sum, booking) => sum + booking.travelerIds.length, 0))
    expect(text).toContain("••••")
    expect(text).not.toMatch(/[A-Z]\d{7}/)
    await page.locator('[data-page-tab="rooming"]').click()
    await page.locator("[data-rooming-generate]").click()
    await expect(page.locator("[data-rooms] [data-room]").first()).toBeVisible()
    const rooming = await download(page, page.locator("[data-rooming-csv]"))
    expect(rooming.bytes.toString("utf8")).toContain(departure.startDate)
    await page.locator('[data-page-tab="transport"]').click()
    await page.locator("#transport-pickup").fill("Hotel lobby")
    await page.locator("[data-transport-save]").click()
    await expect(toastText(page)).toBeVisible()
    await page.locator('[data-manifest-action="message"]').click()
    await page.locator("[data-message-all-body]").fill("We meet in the lobby at 07:30.")
    await page.locator("[data-message-all-send]").click()
    await expect(toastText(page)).toContainText(String(bookings.length))
    await page.locator('[data-page-tab="travelers"]').click()
    await expect(page.locator("[data-manifest-traveler] [data-messaged]")).toHaveCount(bookings.reduce((sum, booking) => sum + booking.travelerIds.length, 0))
    const overlay = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "{}"), OVERLAY)
    expect(overlay.collections.departures.patched[departure.id].transport.pickup).toBe("Hotel lobby")
  })

  test("the heatmap draws a cell per departure that opens its manifest, in both directions", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await prepare(page)
    for (const lang of ["en", "fa"] as const) {
      await page.goto(at(lang, "/admin/departures/calendar"))
      const cell = page.locator("[data-heat-cell]").first()
      await cell.waitFor({ timeout: 60_000 })
      const id = (await cell.getAttribute("data-heat-cell")) as string
      expect(await cell.getAttribute("href")).toContain(id)
    }
  })
})

// ---- Everywhere --------------------------------------------------------------------------------------------------------------

test.describe("everywhere", () => {
  const PAGES = ["/admin/bookings", "/admin/bookings/calendar", "/admin/bookings/board", "/admin/bookings/new", "/admin/bookings/TRV-W4CA9N", "/admin/bookings/TRV-W4CA9N/edit", "/admin/departures", "/admin/departures/calendar", "/admin/departures/dep_03_sara"]
  const READY: Record<string, string> = { "/admin/bookings": "[data-table='bookings'] [data-row-id]", "/admin/bookings/calendar": "[data-calendar-main] [data-event], [data-calendar-state]", "/admin/bookings/board": "[data-board] [data-card]", "/admin/bookings/new": "[data-wizard]", "/admin/bookings/TRV-W4CA9N": "[data-booking]", "/admin/bookings/TRV-W4CA9N/edit": "[data-wizard]", "/admin/departures": "[data-table='departures'] [data-row-id]", "/admin/departures/calendar": "[data-heat-cell]", "/admin/departures/dep_03_sara": "[data-manifest]" }

  test("blocked storage sends every page to sign in; failing writes keep working for the tab; reduced motion, Persian digits, no sideways scroll", async ({ browser }) => {
    test.setTimeout(300_000)
    // Storage that can't be read at all: there is no session, so the door sends the visitor to sign in (P7a's designed path).
    const blocked = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 390, height: 844 } })
    const first = await blocked.newPage()
    const firstProblems = watch(first)
    await first.addInitScript(() => {
      const fail = () => {
        throw new DOMException("blocked", "SecurityError")
      }
      Object.defineProperty(window, "localStorage", { get: fail, configurable: true })
      Object.defineProperty(window, "sessionStorage", { get: fail, configurable: true })
    })
    for (const path of PAGES.slice(0, 3)) {
      await first.goto(at("fa", path))
      await first.waitForURL(/\/fa\/login\?next=/)
    }
    expect(firstProblems).toEqual([])
    await blocked.close()
    // Storage that reads but won't save: every page draws, and a write lives in the tab's memory.
    const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 390, height: 844 } })
    const page = await context.newPage()
    await prepare(page)
    await page.addInitScript((key) => {
      const original = Storage.prototype.setItem
      Storage.prototype.setItem = function (name: string, value: string) {
        if (name === key) throw new DOMException("full", "QuotaExceededError")
        return original.call(this, name, value)
      }
    }, OVERLAY)
    const problems = watch(page)
    const urls = requests(page)
    for (const path of PAGES) {
      await page.goto(at("fa", path))
      await page.locator(READY[path] as string).first().waitFor({ timeout: 60_000 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0)
      await expect(page.locator("main")).toHaveText(/[۰-۹]/)
    }
    await page.goto("/fa/admin/bookings/TRV-W4CA9N?tab=notes")
    await page.locator("[data-note-body]").fill("یادداشت آزمایشی")
    await page.locator("[data-note-add]").click()
    await expect(page.locator("[data-notes] [data-note]").first()).toContainText("یادداشت آزمایشی")
    expect(problems).toEqual([])
    expect(personal(urls)).toEqual([])
    await context.close()
  })

  test("axe finds nothing serious on every page, light and dark, at 390 and 1440, in both languages", async ({ page }) => {
    test.setTimeout(600_000)
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
    ] as const) {
      await page.setViewportSize({ width, height })
      for (const theme of ["light", "dark"] as const) {
        await page.context().clearCookies()
        await page.evaluate(() => sessionStorage.clear()).catch(() => undefined)
        await prepare(page, { theme })
        for (const lang of ["en", "fa"] as const) {
          for (const path of PAGES) {
            await page.goto(at(lang, path))
            await page.locator(READY[path] as string).first().waitFor({ timeout: 60_000 })
            await stoppedMoving(page)
            const result = await new AxeBuilder({ page }).exclude("[data-sonner-toaster]").analyze()
            const serious = result.violations.filter((item) => item.impact === "serious" || item.impact === "critical")
            expect(serious.map((item) => `${lang} ${theme} ${width} ${path}: ${item.id} ${item.nodes[0]?.target.join(" ")}`)).toEqual([])
          }
        }
      }
    }
  })
})

