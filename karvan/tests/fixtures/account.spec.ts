import { readFileSync } from "node:fs"
import { resolve } from "node:path"

import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Browser, type Locator, type Page } from "@playwright/test"
import ICAL from "ical.js"

// The book's runtime, loaded first so the app's own code below finds it (tests/fixtures/checkout.spec.ts does the same).
import "../../src/lib/mock/runtime"
import { readOverlay, resetOverlay } from "../../src/lib/api/overlay-store"
import { addDays, demoToday, diffDays, instantOn } from "../../src/lib/clock"
import { ROUTES } from "../../src/config/routes"
import { exactMoney } from "../../src/lib/currency"
import { formatDay, formatNumber } from "../../src/lib/format"
import { SARA_ID } from "../../src/lib/mock/ids"
import { createCheckoutBooking, extraUnits, type CheckoutInput } from "../../src/lib/mock/mutations"
import { live } from "../../src/lib/mock/runtime"
import { departureById } from "../../src/lib/mock/selectors/core"
import { refundPct, requote } from "../../src/lib/pricing"

import { stoppedMoving } from "./settle"

/**
 * P6a's My Karvan in installed Chrome against the fixture build: the shell, the overview, My Trips and a trip's page with its seven tabs.
 * The first rule is the test's first describe: a traveler sees their own trips and nobody else's. Every wait is on the page.
 */

const TODAY = demoToday()
const DECIDED = JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 })
const OVERLAY = "karvan:demo-data"
const NEXT = "TRV-W4CA9N"
const PAST_UNREVIEWED = "TRV-Q8LS3E"
type Lang = "en" | "fa"
const at = (lang: Lang, path: string) => `${lang === "fa" ? "/fa" : ""}${path}`
const SESSION = (role: "traveler" | "admin", account: string) => JSON.stringify({ state: { role, account, until: Date.now() + 86_400_000 }, version: 0 })
/** P6b's pages, which the sidebar and these pages link to and which answer 404 until P6b builds them. P6b removes each from this list. */
const P6B_ALLOWED = ["/account/wishlist", "/account/payments", "/account/rewards", "/account/reviews", "/account/travelers", "/account/messages", "/account/notifications", "/account/settings"]

async function prepare(page: Page, { session, overlay, theme = "light", rail = false }: { session?: string | null; overlay?: string; theme?: "light" | "dark"; rail?: boolean } = {}) {
  await (await page.context().newCDPSession(page)).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }] })
  await page.addInitScript(
    ({ decided, session, overlay, key, theme, rail }) => {
      try {
        if (sessionStorage.getItem("qa-seeded")) return
        sessionStorage.setItem("qa-seeded", "1")
        localStorage.setItem("karvan-consent", decided)
        localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: theme }, version: 0 }))
        if (session) localStorage.setItem("karvan-role", session)
        if (overlay) localStorage.setItem(key, overlay)
        if (rail) localStorage.setItem("karvan-account-rail", "1")
      } catch {
        // A test with blocked storage.
      }
    },
    { decided: DECIDED, session: session === undefined ? SESSION("traveler", SARA_ID) : session, overlay: overlay ?? null, key: OVERLAY, theme, rail },
  )
}

const watch = (page: Page) => {
  const problems: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error" && !/404|Failed to load resource|ERR_|net::/.test(message.text())) problems.push(message.text())
  })
  page.on("pageerror", (error) => problems.push(error.message))
  return problems
}
const requests = (page: Page) => {
  const urls: string[] = []
  page.on("request", (request) => urls.push(decodeURIComponent(request.url())))
  return urls
}

async function download(page: Page, button: Locator) {
  const [file] = await Promise.all([page.waitForEvent("download", { timeout: 60_000 }), button.click()])
  return { name: file.suggestedFilename(), bytes: readFileSync(await file.path()) }
}

/** A PDF's words through pdf.js, as checkout.spec reads them; and its first page drawn, to prove a Persian document opens and has ink on it. */
const PDFJS = resolve(process.env.PDFJS_DIR ?? ".cache/tools/pdfjs")
async function openPdf(browser: Browser, bytes: Buffer) {
  const page = await browser.newPage()
  await page.route("http://pdf.local/**", (route) => {
    const name = new URL(route.request().url()).pathname.slice(1)
    if (name === "") return route.fulfill({ contentType: "text/html", body: "<!doctype html><body></body>" })
    return route.fulfill({ contentType: "text/javascript", body: readFileSync(resolve(PDFJS, name)) })
  })
  await page.goto("http://pdf.local/")
  const result = await page.evaluate(async (base64) => {
    const pdfjs = await import("http://pdf.local/pdf.min.mjs" as string)
    pdfjs.GlobalWorkerOptions.workerSrc = "http://pdf.local/pdf.worker.min.mjs"
    const data = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0))
    const document = await pdfjs.getDocument({ data }).promise
    const first = await document.getPage(1)
    const viewport = first.getViewport({ scale: 1 })
    const canvas = Object.assign(window.document.createElement("canvas"), { width: viewport.width, height: viewport.height })
    await first.render({ canvasContext: canvas.getContext("2d"), viewport }).promise
    const pixels = (canvas.getContext("2d") as CanvasRenderingContext2D).getImageData(0, 0, canvas.width, canvas.height).data
    let ink = 0
    for (let index = 0; index < pixels.length; index += 4) if ((pixels[index] as number) < 160) ink += 1
    const texts: string[] = []
    for (let index = 1; index <= document.numPages; index++) texts.push(((await (await document.getPage(index)).getTextContent()).items as { str: string }[]).map((item) => item.str).join(" "))
    return { pages: document.numPages, ink, text: texts.join("\n") }
  }, bytes.toString("base64"))
  await page.close()
  return result
}

async function openList(page: Page, opener: Locator) {
  await stoppedMoving(page)
  await opener.click()
  await stoppedMoving(page)
}
const CALENDARS = { en: "en-GB-u-ca-gregory-nu-latn", fa: "fa-IR-u-ca-persian-nu-latn" }
/** Picks a date through the themed lists and the calendar, as checkout.spec does: year, month, day. */
async function pickDate(page: Page, field: Locator, iso: string, lang: Lang) {
  await openList(page, field.locator("button").first())
  const parts = new Intl.DateTimeFormat(CALENDARS[lang], { year: "numeric", month: "numeric", timeZone: "UTC" }).formatToParts(Date.parse(`${iso}T00:00:00Z`))
  const year = Number(parts.find((part) => part.type === "year")?.value)
  const month = Number(parts.find((part) => part.type === "month")?.value)
  const nav = page.locator("[data-date-nav]")
  await openList(page, nav.locator("[data-mini-select]").nth(1).locator("button"))
  await page.getByRole("option", { name: formatNumber(lang, year, { useGrouping: false }), exact: true }).click()
  await openList(page, nav.locator("[data-mini-select]").nth(0).locator("button"))
  await nav.locator("[data-mini-select]").nth(0).locator('[role="option"]').nth(month - 1).click()
  await page.getByRole("button", { name: formatDay(lang, iso, "long"), exact: true }).click()
}

const axe = async (page: Page, label: string) => {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()
  const serious = violations.filter((item) => item.impact === "serious" || item.impact === "critical")
  expect(serious.map((item) => `${label}: ${item.id} ${item.nodes[0]?.target} ${item.nodes[0]?.failureSummary?.slice(0, 180)}`)).toEqual([])
}

const tripPage = (page: Page, ref: string) => page.locator(`[data-trip-page="${ref}"]`)

/** A guest's booking made by the checkout's own code (`createCheckoutBooking`), then handed to the browser as its overlay. */
function guestBooking(email: string, tourSlug = "persian-heartland", from = 75, to = 10_000) {
  resetOverlay()
  const db = live()
  const tour = db.tours.find((item) => item.slug === tourSlug)!
  const departure = db.departures.filter((item) => item.tourId === tour.id && !item.cancelled && diffDays(TODAY, item.startDate) >= from && diffDays(TODAY, item.startDate) <= to).sort((a, b) => a.startDate.localeCompare(b.startDate)).find((item) => (departureById(db, item.id)?.seatsLeft ?? 0) >= 2)!
  const input: CheckoutInput = {
    draftId: `qa-${email}`,
    customerId: null,
    contact: { email, phone: "+44 20 7946 0001", country: "gb", locale: "en" },
    travelers: [
      { savedId: null, kind: "adult", givenName: "Alex", familyName: "Morgan", gender: "male", dateOfBirth: "1988-04-12", nationality: "gb", passportNumber: "X1234567", passportExpiry: "2033-05-01", dietary: [], accessibility: false, save: true },
      { savedId: null, kind: "adult", givenName: "Robin", familyName: "Morgan", gender: "female", dateOfBirth: "1990-09-03", nationality: "gb", passportNumber: "X7654321", passportExpiry: "2031-02-01", dietary: [], accessibility: false, save: true },
    ],
    departureId: departure.id,
    adults: 2,
    children: 0,
    infants: 0,
    singleRooms: 0,
    extraIds: [],
    couponCode: null,
    giftCardCode: null,
    plan: "deposit",
    method: "card",
    reference: "Visa •••• 4242",
    currency: "USD",
    billing: { name: "Alex Morgan", address: "1 Example Street", city: "London", postal: "N1 1AA", country: "gb" },
  }
  const booking = createCheckoutBooking(db, input)
  return { booking, overlay: JSON.stringify(readOverlay()), departure }
}

// ---- Whose trips ------------------------------------------------------------------------------------------------------------

test.describe("a traveler sees their own trips and nobody else's", () => {
  test("signed out, every /account address goes to sign in and back to the same address, tab included", async ({ page }) => {
    await prepare(page, { session: null })
    for (const path of ["/account", "/account/trips?tab=past&sort=price", `/fa/account/trips/${NEXT}?tab=payments`]) {
      await page.goto(path)
      await page.waitForURL(/\/login\?next=/)
      expect(decodeURIComponent(page.url())).toContain(`next=${path.replace(/^\/fa/, "")}`)
    }
    await page.locator('[data-demo-chip="traveler"]').click()
    await page.locator("[data-sign-in]").click()
    await page.waitForURL(new RegExp(`/fa/account/trips/${NEXT}\\?tab=payments$`))
    await expect(page.locator("#trip-tab-panel")).toHaveAttribute("data-tab-panel", "payments")
    // Without a next, a traveler lands on the overview (LANDING, P6a).
    await page.evaluate(() => localStorage.removeItem("karvan-role"))
    await page.goto("/login")
    await page.locator('[data-demo-chip="traveler"]').click()
    await page.locator("[data-sign-in]").click()
    await page.waitForURL((url) => url.pathname === "/account")
    await page.locator(`[data-next-trip="${NEXT}"]`).waitFor()
  })

  test("the demo traveler's trips are hers: seven, the next one in 23 days, and the other customer's reference is not among them", async ({ page }) => {
    const problems = watch(page)
    await prepare(page)
    await page.goto("/account/trips?tab=past")
    await expect(page.locator("[data-trip]")).toHaveCount(6)
    await page.goto("/account/trips")
    await expect(page.locator("[data-trip]")).toHaveCount(1)
    await expect(page.locator(`[data-trip="${NEXT}"]`)).toBeVisible()
    const other = live().bookings.find((booking) => booking.customerId !== SARA_ID && booking.status !== "cancelled")!
    await expect(page.locator(`[data-trip="${other.id}"]`)).toHaveCount(0)
    expect(problems).toEqual([])
  })

  test("another customer's reference and one that doesn't exist give the same answer: words, layout and status", async ({ page }) => {
    await prepare(page)
    const other = live().bookings.find((booking) => booking.customerId !== SARA_ID)!
    const { booking: guest, overlay } = guestBooking("someone.else@example.com")
    await page.addInitScript((value) => localStorage.setItem("karvan:demo-data", value), overlay)
    const answers: { status: number; text: string; boxes: string }[] = []
    for (const ref of [other.id, guest.id, "TRV-ZZZZZZ"]) {
      const response = await page.goto(`/account/trips/${ref}`)
      await page.locator("[data-trip-missing]").waitFor()
      await stoppedMoving(page)
      const text = ((await page.locator("main").innerText()) ?? "").replace(ref, "REF")
      const boxes = JSON.stringify(await page.locator("[data-trip-missing] *").evaluateAll((items) => items.map((item) => { const box = item.getBoundingClientRect(); return [item.tagName, Math.round(box.x), Math.round(box.y), Math.round(box.width), Math.round(box.height)] })))
      answers.push({ status: response?.status() ?? 0, text, boxes })
      await expect(page.locator("main")).not.toContainText(ref.slice(4))
    }
    expect(answers[1]).toEqual(answers[0])
    expect(answers[2]).toEqual(answers[0])
    expect(answers[0]?.status).toBe(200)
    // A reference that can't be one is the server's 404.
    expect((await page.request.get("/account/trips/not-a-ref")).status()).toBe(404)
  })

  test("an admin passes the guard and sees no customer's trip, whatever the address", async ({ page }) => {
    await prepare(page, { session: SESSION("admin", "stf-daniel-rezaei") })
    for (const path of ["/account", "/account/trips", `/account/trips/${NEXT}`]) {
      await page.goto(path)
      await page.locator('[data-account-state="staff"]').waitFor()
      await expect(page.locator("[data-trip], [data-next-trip], [data-trip-page]")).toHaveCount(0)
    }
    await page.locator("[data-view-as-traveler]").click()
    await page.locator(`[data-trip-page="${NEXT}"]`).waitFor()
  })

  test("a guest's checkout booking, claimed by signing up with that e-mail, is in My Trips from the first sign-in and opens", async ({ page }) => {
    const email = `claim.${Date.now()}@example.com`
    const { booking, overlay } = guestBooking(email)
    await prepare(page, { session: null, overlay })
    await page.goto("/register")
    await page.locator('[data-auth-form="register"]').waitFor()
    await page.locator("#register-name").fill("Alex Morgan")
    await page.locator("#register-email").fill(email)
    await page.locator("#register-password").pressSequentially("saffron-kite-harbor-lamp")
    await page.locator('[data-country-field="register-country"] button').first().click()
    await stoppedMoving(page)
    await page.locator("[data-country-search]").fill("united kingdom")
    await page.locator('[data-country-list] [role="option"]').first().click()
    await page.locator('[data-check-row="register-terms"]').click()
    await page.locator("[data-register]").click()
    await page.waitForURL(/\/verify-email$/)
    const code = ((await page.locator('[data-demo-inbox="verify"] [data-inbox-code]').textContent()) ?? "").replace(/\D/g, "")
    await page.locator("#verify-code").pressSequentially(code)
    await page.waitForURL(/\/onboarding/)
    await page.goto("/account/trips")
    await page.locator(`[data-trip="${booking.id}"]`).waitFor()
    await page.locator(`[data-trip="${booking.id}"] [data-trip-link]`).click()
    await tripPage(page, booking.id).waitFor()
    // The success page's link for a signed-in traveler now leads to this page.
    expect((await page.request.get(`/account/trips/${booking.id}`)).status()).toBe(200)
  })
})

// ---- My Trips -------------------------------------------------------------------------------------------------------------

test.describe("My Trips", () => {
  test("the tab, filters, sort and search live in the address: Back and a reload keep them", async ({ page }) => {
    await prepare(page)
    await page.goto("/account/trips")
    await page.locator(`[data-trip="${NEXT}"]`).waitFor()
    await page.locator("#trips-tab-past").click()
    await expect(page).toHaveURL(/tab=past/)
    await expect(page.locator("[data-trip]")).toHaveCount(6)
    const sort = page.locator("[data-mini-select]").last()
    await sort.locator("button").first().click()
    await page.getByRole("option", { name: /Price/ }).click()
    await expect(page).toHaveURL(/sort=price/)
    const prices = await page.locator("[data-trip]").evaluateAll((items) => items.map((item) => item.getAttribute("data-trip")))
    await page.locator("[data-trips-search]").fill("Kyoto")
    await expect(page).toHaveURL(/q=Kyoto/)
    await expect(page.locator("[data-trip]")).toHaveCount(1)
    await page.reload()
    await expect(page.locator("[data-trips-search]")).toHaveValue("Kyoto")
    await expect(page.locator("[data-trip]")).toHaveCount(1)
    await page.locator("[data-trips-search]").fill("")
    await page.goBack()
    await expect(page).not.toHaveURL(/sort=price/)
    await expect(page.locator("#trips-tab-past")).toHaveAttribute("aria-selected", "true")
    await page.goBack()
    await expect(page.locator("#trips-tab-upcoming")).toHaveAttribute("aria-selected", "true")
    await expect(page.locator(`[data-trip="${NEXT}"]`)).toBeVisible()
    expect(prices.length).toBe(6)
    // A reference typed with Persian digits finds the trip.
    await page.locator("[data-trips-search]").fill("trv-w۴ca۹n")
    await expect(page.locator(`[data-trip="${NEXT}"]`)).toBeVisible()
  })

  test("trip cards are equal in height, open from anywhere on them, and each has its next action as a real link", async ({ page }) => {
    await prepare(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/account/trips?tab=past")
    await expect(page.locator("[data-trip]")).toHaveCount(6)
    const heights = await page.locator("[data-trip]").evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().height)))
    expect(new Set(heights.slice(0, 3)).size).toBe(1)
    await expect(page.locator(`[data-trip="${PAST_UNREVIEWED}"] [data-next-action="review"]`)).toBeVisible()
    const card = page.locator("[data-trip]").first()
    const box = (await card.locator("[data-paid]").boundingBox())!
    await page.mouse.click(box.x + 10, box.y + 4)
    await page.waitForURL(/\/account\/trips\/TRV-/)
  })

  test("empty tabs are designed: Cancelled, Requests, and a search with no match", async ({ page }) => {
    await prepare(page)
    await page.goto("/account/trips?tab=cancelled")
    await expect(page.locator('[data-empty="cancelled"]')).toBeVisible()
    await expect(page.locator('[data-empty="cancelled"] a[href$="/tours"]')).toBeVisible()
    await page.goto("/account/trips?tab=requests")
    await expect(page.locator('[data-empty="requests"] a[href$="/plan-a-trip"]')).toBeVisible()
    await page.goto("/account/trips?tab=past&q=zzzz")
    await expect(page.locator('[data-empty="no-match"]')).toBeVisible()
    await page.locator("[data-clear-filters]").click()
    await expect(page.locator("[data-trip]")).toHaveCount(6)
  })
})

// ---- A trip -------------------------------------------------------------------------------------------------------------

test.describe("a trip's page", () => {
  test("the header is a boarding pass with a real QR, and the status line is track-booking's own steps", async ({ page }) => {
    await prepare(page)
    await page.goto(`/account/trips/${NEXT}`)
    await tripPage(page, NEXT).waitFor()
    await expect(page.locator(`[data-boarding-pass="${NEXT}"] [data-success-ref]`)).toHaveText(NEXT)
    await expect(page.locator("[data-pass-qr]")).toHaveAttribute("data-pass-qr", new RegExp(`/track-booking\\?ref=${NEXT}$`))
    const steps = await page.locator("[data-trip-timeline] [data-step]").evaluateAll((items) => items.map((item) => `${item.getAttribute("data-step")}:${item.getAttribute("data-state")}`))
    expect(steps).toEqual(["requested:done", "confirmed:done", "deposit:done", "documents:done", "balance:now", "briefing:later", "ready:later", "completed:later"])
  })

  test("every tab by keyboard as one tablist, each in the address, each tab's code loaded only when reached for", async ({ page }) => {
    await prepare(page)
    const scripts: string[] = []
    page.on("response", (response) => {
      if (response.request().resourceType() === "script") scripts.push(response.url())
    })
    await page.goto(`/account/trips/${NEXT}`)
    await page.locator("[data-itinerary]").waitFor()
    const before = scripts.length
    await page.locator("#trip-tab-itinerary").focus()
    const order = ["documents", "travelers", "payments", "addons", "messages", "manage"]
    for (const id of order) {
      await page.keyboard.press("ArrowRight")
      await expect(page.locator(`#trip-tab-${id}`)).toBeFocused()
      await expect(page.locator("#trip-tab-panel")).toHaveAttribute("data-tab-panel", id)
      await expect(page).toHaveURL(new RegExp(`tab=${id}`))
    }
    expect(scripts.length).toBeGreaterThan(before)
    await page.keyboard.press("Home")
    await expect(page.locator("#trip-tab-itinerary")).toBeFocused()
    await page.reload()
    await expect(page.locator("#trip-tab-panel")).toHaveAttribute("data-tab-panel", "itinerary")
    await page.goto(`/fa/account/trips/${NEXT}?tab=manage`)
    await page.locator("#trip-tab-manage").focus()
    await page.keyboard.press("ArrowLeft")
    await expect(page.locator("#trip-tab-itinerary")).toBeFocused()
  })

  test("on a phone, a tab opened from the address is in view in its strip, and the page stays where it opened", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await prepare(page)
    for (const lang of ["en", "fa"] as const) {
      for (const id of ["payments", "manage"]) {
        await page.goto(at(lang, `/account/trips/${NEXT}?tab=${id}`))
        const tab = page.locator(`#trip-tab-${id}`)
        await expect(tab).toHaveAttribute("aria-selected", "true")
        // The seven tabs are wider than a phone: without this, the chosen one sat outside the strip (LESSONS P6a.11).
        expect(await tab.evaluate((element) => (element.closest("[role=tablist]") as HTMLElement).scrollWidth > (element.closest("[role=tablist]") as HTMLElement).clientWidth)).toBe(true)
        await expect
          .poll(() =>
            tab.evaluate((element) => {
              const strip = (element.closest("[role=tablist]") as HTMLElement).getBoundingClientRect()
              const box = element.getBoundingClientRect()
              return box.left >= strip.left - 1 && box.right <= strip.right + 1
            }),
          )
          .toBe(true)
        expect(await page.evaluate(() => window.scrollY)).toBe(0)
      }
    }
  })

  test("each day goes to a calendar on its own: one event, that day, its own UID", async ({ page }) => {
    await prepare(page)
    await page.goto(`/account/trips/${NEXT}`)
    await page.locator("[data-itinerary]").waitFor()
    const booking = live().bookings.find((item) => item.id === NEXT)!
    for (const day of [1, 3]) {
      const { name, bytes } = await download(page, page.locator(`[data-day="${day}"] [data-day-calendar]`))
      const date = addDays(booking.startDate, day - 1)
      expect(name).toContain(date)
      const event = new ICAL.Event(new ICAL.Component(ICAL.parse(bytes.toString("utf8"))).getFirstSubcomponent("vevent") as ICAL.Component)
      expect(event.uid).toBe(`${NEXT}-${date}@karvan.example`)
      expect(event.startDate.toString()).toBe(date)
      expect(event.endDate.toString()).toBe(addDays(date, 1))
    }
  })

  test("each document downloads, and the Persian ones open with ink on the page", async ({ page, browser }) => {
    test.setTimeout(240_000)
    await prepare(page)
    for (const lang of ["en", "fa"] as const) {
      await page.goto(at(lang, `/account/trips/${NEXT}?tab=documents`))
      await page.locator("[data-documents]").waitFor()
      await expect(page.locator("[data-offline-badge]")).toBeVisible()
      for (const kind of ["ticket", "voucher", "invoice", "visa", "insurance"]) {
        const { name, bytes } = await download(page, page.locator(`[data-doc="${kind}"] [data-document="${kind}"]`))
        expect(bytes.subarray(0, 5).toString()).toBe("%PDF-")
        expect(name).toContain(kind === "invoice" ? "karvan-invoice-INV-" : NEXT)
        if (lang === "fa" && (kind === "visa" || kind === "insurance")) {
          const pdf = await openPdf(browser, bytes)
          expect(pdf.pages).toBeGreaterThan(0)
          expect(pdf.ink).toBeGreaterThan(2_000)
          expect(pdf.text).toContain(NEXT)
        }
        if (lang === "en" && kind === "visa") {
          const pdf = await openPdf(browser, bytes)
          expect(pdf.text).toContain("Kaveh Ahmadi")
          // Only a passport's last four reach a document.
          expect(pdf.text).toMatch(/\*{4} \d{4}/)
        }
      }
    }
  })

  test("edit a traveler, and add one with the price shown exactly before anything changes", async ({ page }) => {
    await prepare(page)
    await page.goto(`/account/trips/${NEXT}?tab=travelers`)
    await page.locator("[data-travelers]").waitFor()
    await page.locator('[data-traveler-edit="trv-sara-kaveh"]').click()
    const form = page.locator('[data-traveler-form="trv-sara-kaveh"]')
    await form.locator('input[id$="-givenName"]').fill("Kaveh Reza")
    await form.locator("[data-traveler-save]").click()
    await expect(page.locator('[data-traveler="trv-sara-kaveh"]')).toContainText("Kaveh Reza Ahmadi")
    // The price before anything changes: the book's own `requote` for a fourth seat at the adult fare.
    const booking = live().bookings.find((item) => item.id === NEXT)!
    const expected = requote(booking.lines, extraUnits(live()), { adults: booking.adults + 1 }).totalCents - booking.totalCents
    await page.locator("[data-traveler-add]").click()
    const add = page.locator('[data-traveler-form="new"]')
    await expect(add.locator("[data-price-preview]")).toHaveAttribute("data-price-preview", "waiting")
    await add.locator("[data-traveler-save]").click()
    await expect(add.locator('[id$="-givenName-error"]')).toBeVisible()
    await add.locator('input[id$="-givenName"]').fill("Leila")
    await add.locator('input[id$="-familyName"]').fill("Ahmadi")
    await add.getByRole("button", { name: "Female" }).click()
    await pickDate(page, add.locator('[data-date-field$="-dateOfBirth"]'), "1992-03-04", "en")
    await expect(add.locator("[data-price-preview]")).toHaveAttribute("data-price-preview", String(expected))
    await expect(add.locator("[data-preview-total]")).toHaveAttribute("data-preview-total", String(booking.totalCents + expected))
    expect(JSON.parse((await page.evaluate((key) => localStorage.getItem(key), OVERLAY)) ?? "{}").collections?.bookings?.patched?.[NEXT]?.totalCents).toBeUndefined()
    await openList(page, add.locator('[data-country-field$="-nationality"] button').first())
    await page.locator("[data-country-search]").fill("Iran")
    await page.locator('[data-country-list] [role="option"]').first().click()
    await add.locator('input[id$="-passportNumber"]').fill("N1234567")
    await pickDate(page, add.locator('[data-date-field$="-passportExpiry"]'), "2032-06-01", "en")
    await add.locator("[data-traveler-save]").click()
    await expect(page.locator("[data-traveler]")).toHaveCount(4)
    const stored = JSON.parse((await page.evaluate((key) => localStorage.getItem(key), OVERLAY)) ?? "{}")
    expect(stored.collections.bookings.patched[NEXT].totalCents).toBe(booking.totalCents + expected)
  })

  test("pay now: the card step's rules, a declined card says so, a good one pays the balance and the trip reads paid in full", async ({ page }) => {
    await prepare(page)
    await page.goto(`/account/trips/${NEXT}?tab=payments`)
    await page.locator("[data-payments]").waitFor()
    const due = Number(await page.locator("[data-balance]").getAttribute("data-balance"))
    expect(due).toBeGreaterThan(0)
    await page.locator("[data-pay-now]").click()
    const dialog = page.locator("[data-pay-dialog]")
    await dialog.waitFor()
    await dialog.locator('[data-card-field="number"]').fill("4000 0000 0000 0002")
    await dialog.locator('[data-card-field="name"]').fill("SARA AHMADI")
    await dialog.locator('[data-card-field="expiry"]').fill("1129")
    await dialog.locator('[data-card-field="cvc"]').fill("123")
    await dialog.locator("[data-pay-submit]").click()
    await expect(dialog.locator('[data-pay-error="declined"]')).toBeVisible()
    await dialog.locator('[data-card-field="number"]').fill("4242 4242 4242 4242")
    await dialog.locator("[data-pay-submit]").click()
    await expect(dialog).toBeHidden()
    await expect(page.locator("[data-balance]")).toHaveAttribute("data-balance", "0")
    await expect(page.locator('[data-trip-timeline] [data-step="balance"]')).toHaveAttribute("data-state", "done")
    await expect(page.locator(`[data-boarding-pass="${NEXT}"]`)).toBeVisible()
  })

  test("change dates: the fare difference shown is what the booking becomes", async ({ page }) => {
    await prepare(page)
    await page.goto(`/account/trips/${NEXT}?tab=manage`)
    await page.locator("[data-change-dates]").waitFor()
    const option = page.locator("[data-date-option]").first()
    const id = await option.getAttribute("data-date-option")
    const diff = Number(await option.getAttribute("data-diff"))
    await option.click()
    await expect(page.locator("[data-fare-difference]")).toHaveAttribute("data-fare-difference", String(diff))
    const before = (live().bookings.find((item) => item.id === NEXT)!).totalCents
    const dates = page.locator(`[data-boarding-pass="${NEXT}"] [data-pass="dates"]`)
    const was = (await dates.textContent()) ?? ""
    await page.locator("[data-move-dates]").click()
    // The write passes the simulated network first: wait for the pass to show the new dates.
    await expect(dates).not.toHaveText(was)
    const stored = JSON.parse((await page.evaluate((key) => localStorage.getItem(key), OVERLAY)) ?? "{}")
    const patch = stored.collections.bookings.patched[NEXT]
    expect(patch.departureId).toBe(id)
    expect(patch.totalCents - before).toBe(diff)
  })

  test("cancel, on a date in each tier: the refund is refundPct of what's paid, and the trip moves to Cancelled", async ({ browser }) => {
    test.setTimeout(300_000)
    // A tour without free cancellation, so its three tiers are 90%, 50% and nothing: one date inside each (DECISIONS P4d.12).
    const db = live()
    const window = (tourId: string, from: number, to: number) => db.departures.some((item) => item.tourId === tourId && !item.cancelled && diffDays(TODAY, item.startDate) >= from && diffDays(TODAY, item.startDate) <= to && (departureById(db, item.id)?.seatsLeft ?? 0) >= 2)
    const tour = db.tours.find((item) => !item.freeCancellation && window(item.id, 60, 10_000) && window(item.id, 31, 58) && window(item.id, 2, 28))!
    expect(tour, "a tour with a date in each tier").toBeDefined()
    for (const [from, to] of [[60, 10_000], [31, 58], [2, 28]] as const) {
      const { booking, overlay } = guestBooking(`tier.${from}.${Date.now()}@example.com`, tour.slug, from, to)
      const before = diffDays(TODAY, booking.startDate)
      const paid = live().payments.filter((payment) => payment.bookingId === booking.id && payment.status === "succeeded").reduce((sum, payment) => sum + payment.amountCents, 0)
      const expected = refundPct(before, false) > 0 ? Math.round((paid * refundPct(before, false)) / 100) : 0
      expect(refundPct(before, false)).toBe(from >= 60 ? 90 : from >= 31 ? 50 : 0)
      const context = await browser.newContext({ baseURL: test.info().project.use.baseURL })
      const page = await context.newPage()
      await prepare(page, { session: SESSION("traveler", booking.customerId), overlay })
      await page.goto(`/account/trips/${booking.id}?tab=manage`)
      const card = page.locator("[data-cancel-step]")
      await card.waitFor()
      await expect(card).toHaveAttribute("data-refund-pct", String(refundPct(before, false)))
      await expect(card).toHaveAttribute("data-refund-cents", String(expected))
      await expect(card.locator("[data-refund-amount]")).toHaveText(exactMoney("en", expected, "USD"))
      await page.locator("[data-cancel-start]").click()
      await page.locator("[data-cancel-next]").click()
      await expect(page.locator("#cancel-reason-error")).toBeVisible()
      await page.locator('input[name="cancel-reason"]').first().check()
      await page.locator("[data-cancel-next]").click()
      await page.locator("[data-cancel-confirm-button]").click()
      await expect(page.locator('[data-cancel-step="done"]')).toHaveAttribute("data-refund-cents", String(expected))
      const stored = JSON.parse((await page.evaluate((key) => localStorage.getItem(key), OVERLAY)) ?? "{}")
      const refunds = Object.values((stored.collections.refunds?.created ?? {}) as Record<string, { bookingId: string; amountCents: number }>).filter((refund) => refund.bookingId === booking.id)
      expect(refunds.map((refund) => refund.amountCents)).toEqual(expected > 0 ? [expected] : [])
      await page.goto("/account/trips?tab=cancelled")
      await page.locator(`[data-trip="${booking.id}"]`).waitFor()
      await context.close()
    }
  })

  test("an attachment over the limit is refused, and one within it stays on the page", async ({ page }) => {
    await prepare(page)
    await page.goto(`/account/trips/${NEXT}?tab=messages`)
    await page.locator("[data-messages]").waitFor()
    await page.locator("[data-attach-input]").setInputFiles({ name: "scan.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(6 * 1024 * 1024, 1) })
    await expect(page.locator("[data-attachment-refused]")).toContainText("scan.pdf")
    await page.locator("[data-attach-input]").setInputFiles({ name: "ticket.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(200 * 1024, 1) })
    await expect(page.locator("[data-attachments]")).toHaveAttribute("data-attachments", "1")
    const urls = requests(page)
    await page.locator("[data-message-input]").fill("Is there a quiet room for Nika?")
    // The typing line lasts 2.6 s: watched from before the press, not polled for, so a busy machine can't make it look absent.
    await page.evaluate(() => {
      const seen = window as unknown as { __typing: boolean }
      seen.__typing = false
      new MutationObserver(() => {
        if (document.querySelector("[data-typing]")) seen.__typing = true
      }).observe(document.body, { childList: true, subtree: true })
    })
    await page.locator("[data-message-send]").click()
    await expect(page.locator('[data-message="customer"]').last()).toContainText("quiet room")
    await expect(page.locator("[data-message-files]")).toContainText("ticket.pdf")
    await expect(page.locator("[data-delivered]")).toBeVisible({ timeout: 10_000 })
    expect(await page.evaluate(() => (window as unknown as { __typing: boolean }).__typing)).toBe(true)
    expect(urls.filter((url) => /upload|ticket\.pdf/.test(url) && !url.startsWith("blob:"))).toEqual([])
  })

  test("after a past trip, the review prompt asks for stars by category and keeps its thanks once published", async ({ page }) => {
    await prepare(page)
    await page.goto(`/account/trips/${PAST_UNREVIEWED}?review=1`)
    const prompt = page.locator('[data-review-prompt="open"]')
    await prompt.waitFor()
    await prompt.locator("[data-review-send]").click()
    await expect(prompt.getByText(/overall rating/i)).toBeVisible()
    await prompt.locator('[data-stars="overall"] label').nth(4).click()
    for (const key of ["guide", "accommodation", "value", "itinerary"]) await prompt.locator(`[data-stars="${key}"] label`).nth(3).click()
    await prompt.locator("#review-body").fill("Zanzibar's mornings were the best part, and our guide knew every reef by name.")
    await prompt.getByRole("button", { name: "As a couple" }).click()
    await page.locator("[data-review-photos]").setInputFiles({ name: "reef.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(1024, 1) })
    await prompt.locator("[data-review-send]").click()
    await expect(page.locator('[data-review-prompt="sent"]')).toBeVisible()
    const stored = JSON.parse((await page.evaluate((key) => localStorage.getItem(key), OVERLAY)) ?? "{}")
    const review = Object.values(stored.collections.reviews.created as Record<string, { bookingId: string; rating: number; photoIds: string[]; customerId: string }>)[0]!
    expect(review).toMatchObject({ bookingId: PAST_UNREVIEWED, rating: 5, photoIds: [], customerId: SARA_ID })
  })
})

// ---- The shell, the overview, and what every page must be ----------------------------------------------------------------------

test.describe("the shell and the overview", () => {
  test("the folded sidebar is remembered and paints folded from the first frame, in both directions", async ({ page }) => {
    await prepare(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/account")
    await page.locator("[data-next-trip]").waitFor()
    const wide = (await page.locator("[data-account-sidebar]").boundingBox())!.width
    await page.locator("[data-account-fold]").click()
    await expect.poll(async () => (await page.locator("[data-account-sidebar]").boundingBox())!.width).toBeLessThan(90)
    for (const path of ["/account", "/fa/account/trips"]) {
      await page.goto(path)
      const first = await page.evaluate(() => [document.documentElement.hasAttribute("data-account-rail"), Math.round(document.querySelector("[data-account-sidebar]")!.getBoundingClientRect().width)])
      expect(first[0]).toBe(true)
      expect(first[1]).toBeLessThan(90)
    }
    expect(wide).toBeGreaterThan(240)
  })

  test("the overview: a live countdown that ticks on whole minutes, readiness computed and linked, and no empty boxes", async ({ page }) => {
    await prepare(page)
    await page.goto("/account")
    const hero = page.locator(`[data-next-trip="${NEXT}"]`)
    await hero.waitFor()
    await expect(hero.locator("[data-countdown] [data-unit='days'] .countdown-digits").first()).not.toHaveText(/–/)
    // Whole days left until 09:00 on day one, the operator's time, as the countdown counts them: 23 before 09:00 today, 22 after (LESSONS P6a.13).
    const start = live().bookings.find((item) => item.id === NEXT)!.startDate
    expect(diffDays(TODAY, start)).toBe(23)
    const days = Math.floor((Date.parse(instantOn(start, 9)) - Date.now()) / 86_400_000)
    await expect(hero.locator("[data-unit='days']")).toContainText(formatNumber("en", days, { minimumIntegerDigits: 2 }).slice(-2))
    await expect(page.locator("[data-readiness]")).toHaveAttribute("data-readiness", /^\d\/7$/)
    await expect(page.locator('[data-ready-item="balance"]')).toHaveAttribute("href", new RegExp(`/account/trips/${NEXT}\\?tab=payments$`))
    await expect(page.locator('[data-ready-item="insurance"]')).toHaveAttribute("data-done", "")
    await expect(page.locator("[data-weather]")).toContainText(/not a forecast/)
    await expect(page.locator('[data-stat="trips"]')).toHaveAttribute("data-value", "6")
    await page.locator("[data-travel-map]").scrollIntoViewIfNeeded()
    await expect(page.locator('[data-travel-map="ready"] [data-country="jp"]')).toHaveCount(1)
    await expect(page.locator("[data-stamp]")).toHaveCount(6)
    await expect(page.locator("[data-picks]")).toBeVisible()
    await expect(page.locator('[data-card="referral"] [data-referral-card]')).toBeVisible()
  })

  test("an overview with no trips at all is a designed welcome", async ({ page }) => {
    const id = "cus-vqa0002"
    const overlay = JSON.stringify({ v: 1, collections: { customers: { created: { [id]: { id, name: { en: "Robin Lee", fa: "Robin Lee" }, email: "robin.lee@example.com", phone: "", countryCode: "gb", city: { en: "", fa: "" }, locale: "en", currency: "USD", avatarSeed: id, tags: [], preferences: { styles: [], note: null }, referredBy: null, source: "direct", createdAt: "2026-11-01T10:00:00.000Z", deactivated: false } }, patched: {}, removed: [] } } })
    await prepare(page, { session: SESSION("traveler", id), overlay })
    await page.goto("/account")
    await expect(page.locator('[data-empty="no-trips"]')).toBeVisible()
    await expect(page.locator("h1")).toContainText("Robin")
    await page.goto("/account/trips")
    await expect(page.locator('[data-empty="upcoming"]')).toBeVisible()
  })

  test("blocked storage, reduced motion, RTL with Persian digits, and no e-mail or personal data in any address", async ({ page, browser }) => {
    // Blocked storage: the guard can't read a session, so the visitor is asked to sign in, with no crash.
    const blocked = await browser.newContext()
    const tab = await blocked.newPage()
    await tab.addInitScript(() => {
      Object.defineProperty(window, "localStorage", { get: () => { throw new DOMException("blocked", "SecurityError") } })
    })
    const errors = watch(tab)
    await tab.goto("/account")
    await tab.waitForURL(/\/login\?next=%2Faccount/)
    expect(errors).toEqual([])
    await blocked.close()

    const urls = requests(page)
    await page.emulateMedia({ reducedMotion: "reduce" })
    await prepare(page)
    await page.goto(`/fa/account/trips/${NEXT}?tab=payments`)
    await page.locator("[data-payments]").waitFor()
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl")
    const text = await page.locator("main").innerText()
    expect(text.replace(/TRV-[A-Z0-9]{6}|DEMO-[A-Z0-9]+|[A-Z]{2,}-[A-Z0-9]+|\b(?:USD|EUR|IRT)\b|\d+\s*MB|PDF|QR|Visa|Mastercard|•+\s*\d{4}/g, "")).not.toMatch(/[0-9]/)
    const animated = await page.evaluate(() => document.getAnimations().filter((animation) => (animation.effect?.getComputedTiming().duration as number) > 200 && animation.playState === "running").length)
    expect(animated).toBe(0)
    await page.goto("/fa/account")
    await page.locator("[data-next-trip]").waitFor()
    // An avatar's address is its record's id, which the seed spells from the invented name (known gap, P8): everything else carries nothing personal.
    expect(urls.filter((url) => !url.includes("/api/avatar/")).filter((url) => /sara\.ahmadi|@example\.com|Ahmadi|4242|X1234567/i.test(url))).toEqual([])
    expect(exactMoney("fa", 100, "IRT")).toMatch(/[۰-۹]/)
    expect(formatDay("fa", TODAY)).toMatch(/[۰-۹]/)
  })

  test("every link on the account pages answers, except P6b's pages, named one by one", async ({ page }) => {
    test.setTimeout(180_000)
    await prepare(page)
    const seen = new Set<string>()
    const bad: string[] = []
    for (const path of ["/account", "/account/trips?tab=past", `/account/trips/${NEXT}`, `/fa/account/trips/${NEXT}?tab=documents`]) {
      await page.goto(path)
      await page.locator("main [data-trips-page], main [data-overview], main [data-trip-page]").first().waitFor()
      await stoppedMoving(page)
      const links = await page.locator("a[href^='/']").evaluateAll((items) => items.map((item) => (item as HTMLAnchorElement).getAttribute("href") ?? ""))
      for (const href of links) {
        const clean = href.split("#")[0] as string
        if (seen.has(clean)) continue
        seen.add(clean)
        const status = (await page.request.get(clean)).status()
        const bare = clean.replace(/^\/fa/, "").split("?")[0] as string
        if (status >= 400 && !P6B_ALLOWED.includes(bare)) bad.push(`${clean} ${status}`)
        if (status < 400 && P6B_ALLOWED.includes(bare)) bad.push(`${clean} answers ${status}: take it out of P6B_ALLOWED`)
      }
    }
    expect(bad).toEqual([])
    // The allowance is exactly P6b's planned routes that these pages link to.
    const planned = new Set(ROUTES.filter((route) => route.phase === "P6b" && route.status !== "built").map((route) => route.path))
    for (const path of P6B_ALLOWED) expect(planned.has(path), path).toBe(true)
  })

  test("axe finds nothing serious on the overview, My Trips and every tab, with errors showing, at 390 and 1440, both directions", async ({ browser }) => {
    test.setTimeout(600_000)
    for (const [width, theme] of [[390, "dark"], [1440, "light"]] as const) {
      for (const lang of ["en", "fa"] as const) {
        const context = await browser.newContext({ baseURL: test.info().project.use.baseURL, viewport: { width, height: 900 } })
        const page = await context.newPage()
        await prepare(page, { theme })
        await page.goto(at(lang, "/account"))
        await page.locator("[data-next-trip]").waitFor()
        await stoppedMoving(page)
        await axe(page, `overview ${width} ${lang}`)
        await page.goto(at(lang, "/account/trips?tab=past"))
        await page.locator("[data-trip]").first().waitFor()
        await axe(page, `trips ${width} ${lang}`)
        for (const id of ["itinerary", "documents", "travelers", "payments", "addons", "messages", "manage"]) {
          await page.goto(at(lang, `/account/trips/${NEXT}?tab=${id}`))
          await page.locator(`[data-tab-panel="${id}"] > *`).first().waitFor()
          await stoppedMoving(page)
          if (id === "manage") {
            await page.locator("[data-cancel-start]").click()
            await page.locator("[data-cancel-next]").click()
          }
          await axe(page, `${id} ${width} ${lang}`)
        }
        await context.close()
      }
    }
  })
})

