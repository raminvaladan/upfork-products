import { existsSync, readFileSync } from "node:fs"
import { join, resolve } from "node:path"

import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Browser, type Locator, type Page } from "@playwright/test"
import ICAL from "ical.js"
import jsQR from "jsqr"
import sharp from "sharp"

import "../../src/lib/mock/runtime"

import { toursApi } from "../../src/lib/api/catalog"
import { addDays, demoToday, diffDays } from "../../src/lib/clock"
import { siteConfig } from "../../src/config/site"
import { exactMoney, exactPartsText, formatMoney } from "../../src/lib/currency"
import { formatDay, formatNumber } from "../../src/lib/format"
import { live } from "../../src/lib/mock/runtime"
import { BALANCE_DUE_DAYS, HOLD_MINUTES } from "../../src/lib/pricing"
import { bookingHref } from "../../src/lib/site/tour-page"

import { stoppedMoving } from "./settle"

/**
 * /checkout, /checkout/success/<ref> and /checkout/failed (P5a), in installed Chrome, against the fixture build. Links to `/register` and `/account/trips` answer 404 until P5b and P6a, and the link test allows exactly those. Every wait is on the page, not a clock.
 */

const DECIDED = JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 })
const OVERLAY = "karvan:demo-data"
const TODAY = demoToday()

type Party = { adults: number; children?: number; infants?: number; rooms?: number; extras?: string[]; coupon?: string | null }
type Lang = "en" | "fa"

const upcoming = (slug: string) => live().tours.find((tour) => tour.slug === slug)
async function departures(slug: string) {
  const facts = await toursApi.checkout(slug, null)
  if (!facts) throw new Error(`no tour ${slug}`)
  return facts.upcoming
}
/** A date far enough off for all three payment plans, with room. */
async function far(slug = "persian-heartland", seats = 4) {
  const found = (await departures(slug)).find((item) => diffDays(TODAY, item.startDate) > 130 && item.seatsLeft >= seats)
  if (!found) throw new Error(`no far date on ${slug}`)
  return found
}
/** A date inside the sixty days when the whole price is due. */
async function near(seats = 2) {
  for (const tour of live().tours) {
    const found = (await departures(tour.slug)).find((item) => diffDays(TODAY, item.startDate) <= BALANCE_DUE_DAYS && diffDays(TODAY, item.startDate) > 2 && item.seatsLeft >= seats)
    if (found) return { slug: tour.slug, departure: found }
  }
  throw new Error("no near date")
}
const hrefFor = (slug: string, departureId: string, party: Party = { adults: 2 }) => bookingHref({ slug, departureId, adults: party.adults, children: party.children ?? 0, infants: party.infants ?? 0, rooms: party.rooms ?? Math.ceil(party.adults / 2), extraIds: party.extras ?? [], coupon: party.coupon ?? null })

async function fresh(page: Page, { theme = "light", currency }: { theme?: "light" | "dark"; currency?: string } = {}) {
  await (await page.context().newCDPSession(page)).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }] })
  await page.addInitScript(
    ({ decided, theme, currency }) => {
      try {
        if (!localStorage.getItem("karvan-theme")) localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: theme }, version: 0 }))
        if (!localStorage.getItem("karvan-consent")) localStorage.setItem("karvan-consent", decided)
        if (currency && !localStorage.getItem("karvan-currency")) localStorage.setItem("karvan-currency", JSON.stringify({ state: { currency }, version: 0 }))
      } catch {
        // A test with blocked storage.
      }
    },
    { decided: DECIDED, theme, currency },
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

const person = (key: string, given: string, overrides: Record<string, unknown> = {}) => ({ key, kind: "adult", savedId: null, title: "ms", givenName: given, familyName: "Morgan", gender: "female", dateOfBirth: "1988-05-01", nationality: "gb", passportNumber: "X1234567", passportExpiry: "2036-01-01", dietary: [], accessibility: false, save: false, ...overrides })
const DRAFT = {
  v: 1,
  id: "d-seed",
  contact: { email: "alex@example.com", phone: "+44 7700 900123", phoneCountry: "gb" },
  travelers: [person("a0", "Alex"), person("a1", "Sam", { passportNumber: "Y7654321" })],
  plan: "deposit",
  method: null,
  walletApproved: null,
  billing: { address: "12 Main Street", city: "London", postal: "N1 1AA", country: "gb", name: "", email: "" },
  gift: null,
  terms: false,
  returnQuery: "",
}
/** What's typed, ready in this tab's session the first time, so a test of step three doesn't re-enter step one. */
async function seedDraft(page: Page, patch: Record<string, unknown> = {}) {
  await page.addInitScript((draft) => {
    if (sessionStorage.getItem("qa-seeded")) return
    sessionStorage.setItem("qa-seeded", "1")
    sessionStorage.setItem("karvan-booking-draft", JSON.stringify(draft))
  }, { ...DRAFT, ...patch })
}

const flow = (page: Page, step?: string) => (step ? page.locator(`[data-checkout-flow="${step}"][data-ready]`) : page.locator("[data-checkout-flow][data-ready]"))
async function visitStep(page: Page, href: string, step: string, lang: Lang = "en") {
  await page.goto(`${lang === "fa" ? "/fa" : ""}${href}${href.includes("?") ? "&" : "?"}step=${step}`)
  await flow(page, step).waitFor({ state: "visible" })
  await page.locator(`[data-step-body="${step}"]`).waitFor({ state: "visible" })
}
const overlay = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{"collections":{}}').collections as Record<string, { created: Record<string, Record<string, unknown>>; patched: Record<string, unknown> }>, OVERLAY)
const rows = async (page: Page, name: string) => Object.values((await overlay(page))[name]?.created ?? {})
const allStorage = (page: Page) => page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }))

const CARD = { number: "4242 4242 4242 4242", name: "ALEX MORGAN", expiry: "08/29", cvc: "123" }
async function typeCard(page: Page, card: Partial<typeof CARD> = {}) {
  const values = { ...CARD, ...card }
  await page.locator('[data-card-field="number"]').fill(values.number)
  await page.locator('[data-card-field="name"]').fill(values.name)
  await page.locator('[data-card-field="expiry"]').fill(values.expiry)
  await page.locator('[data-card-field="cvc"]').fill(values.cvc)
}
const acceptTerms = (page: Page) => page.locator("[data-terms-box]").click()
async function pickMethod(page: Page, method: string) {
  await page.locator(`[data-method="${method}"]`).click()
}
/** From a seeded payment step to the review. */
async function toReview(page: Page, method = "card") {
  await pickMethod(page, method)
  if (method === "card") await typeCard(page)
  if (["paypal", "apple_pay", "google_pay"].includes(method)) {
    await page.locator(`[data-wallet-open="${method}"]`).click()
    await page.locator("[data-wallet-approve]").click()
    await expect(page.locator(`[data-wallet-approved="${method}"]`)).toBeVisible()
  }
  await acceptTerms(page)
  await page.locator("[data-step-continue]").click()
  await page.locator('[data-step-body="review"]').waitFor({ state: "visible" })
}
async function confirm(page: Page) {
  await page.locator("[data-confirm]").click()
  await page.waitForURL(/\/checkout\/success\//, { timeout: 60_000 })
  await page.locator("[data-success-page]").waitFor({ state: "visible" })
  return decodeURIComponent(new URL(page.url()).pathname.split("/").at(-1) as string)
}

/** Opens a themed list and waits for it to stop moving, so the click on an option needs no retry (see `stoppedMoving`). */
async function openList(page: Page, opener: Locator) {
  await stoppedMoving(page)
  await opener.click()
  await stoppedMoving(page)
}

const CALENDARS = { en: "en-GB-u-ca-gregory-nu-latn", fa: "fa-IR-u-ca-persian-nu-latn" }
/** Picks a date through the themed lists and the calendar: year, month, day. */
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

async function fillTraveler(page: Page, index: number, values: { title: string; given: string; family: string; gender: string; birth: string; country: string; passport: string; expiry: string }, lang: Lang = "en") {
  const card = page.locator(`[data-traveler-index="${index}"]`)
  if (!(await card.getAttribute("data-open")?.then((value) => value !== null))) await card.locator("[data-traveler-toggle]").click()
  await openList(page, card.locator("[data-mini-select] button").first())
  await page.getByRole("option", { name: values.title, exact: true }).click()
  await card.locator('input[id$="-givenName"]').fill(values.given)
  await card.locator('input[id$="-familyName"]').fill(values.family)
  await card.locator(".checkout-segment").filter({ hasText: new RegExp(`^${values.gender}$`) }).click()
  await pickDate(page, card.locator('[data-date-field$="-dateOfBirth"]'), values.birth, lang)
  await openList(page, card.locator('[data-country-field$="-nationality"] button').first())
  await page.locator("[data-country-search]").fill(values.country)
  await page.locator('[data-country-list] [role="option"]').first().click()
  await card.locator('input[id$="-passportNumber"]').fill(values.passport)
  await pickDate(page, card.locator('[data-date-field$="-passportExpiry"]'), values.expiry, lang)
}

async function decodeQr(locator: Locator) {
  const shot = await locator.screenshot()
  const { data, info } = await sharp(shot).resize({ width: 480, kernel: "nearest" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data ?? null
}

/** A PDF's words, read by pdf.js in the browser, the tool LESSONS P4b names. A test can't see a missing Persian word, so these are numbers and Latin only: the pictures are opened by a person. */
const PDFJS = resolve(process.env.PDFJS_DIR ?? ".cache/tools/pdfjs")
async function pdfText(browser: Browser, bytes: Buffer) {
  const page = await browser.newPage()
  await page.route("http://pdf.local/**", (route) => {
    const name = new URL(route.request().url()).pathname.slice(1)
    if (name === "") return route.fulfill({ contentType: "text/html", body: "<!doctype html><body></body>" })
    return route.fulfill({ contentType: "text/javascript", body: readFileSync(join(PDFJS, name)) })
  })
  await page.goto("http://pdf.local/")
  const text = await page.evaluate(async (base64) => {
    const pdfjs = await import("http://pdf.local/pdf.min.mjs" as string)
    pdfjs.GlobalWorkerOptions.workerSrc = "http://pdf.local/pdf.worker.min.mjs"
    const data = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0))
    const document = await pdfjs.getDocument({ data }).promise
    const pages: string[] = []
    for (let index = 1; index <= document.numPages; index++) {
      const content = await (await document.getPage(index)).getTextContent()
      pages.push(content.items.map((item: { str: string }) => item.str).join(" ").replace(/\s+/g, " "))
    }
    return pages.join("\n")
  }, bytes.toString("base64"))
  await page.close()
  return text
}
async function download(page: Page, button: Locator) {
  const [file] = await Promise.all([page.waitForEvent("download", { timeout: 60_000 }), button.click()])
  const path = await file.path()
  return { name: file.suggestedFilename(), bytes: readFileSync(path) }
}

const axe = async (page: Page, label: string) => {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()
  const serious = violations.filter((item) => item.impact === "serious" || item.impact === "critical")
  expect(serious.map((item) => `${label}: ${item.id} ${item.nodes[0]?.target} ${item.nodes[0]?.failureSummary?.slice(0, 180)}`)).toEqual([])
}
/** Which heavy thing has arrived, read from the scripts themselves: a chunk's name is a hash, and a size can't tell a PDF kit from a book. Each mark is checked by the test that reaches for it, so a mark that stops matching fails there. */
const HEAVY: Record<string, (text: string) => boolean> = {
  book: (text) => text.length > 250_000 && text.includes("persian-heartland"),
  pdf: (text) => text.includes("GSUB"),
  confetti: (text) => text.includes("shapeFromPath"),
  phone: (text) => text.includes("country_calling_codes"),
}
function heavyScripts(page: Page) {
  const seen = new Set<string>()
  const reading: Promise<unknown>[] = []
  page.on("response", (response) => {
    if (response.request().resourceType() !== "script") return
    reading.push(
      response
        .text()
        .then((text) => {
          for (const [name, holds] of Object.entries(HEAVY)) if (holds(text)) seen.add(name)
        })
        .catch(() => undefined),
    )
  })
  return {
    has: (name: string) => seen.has(name),
    /** Once the network has been quiet: what's arrived so far. */
    settled: async () => {
      await page.waitForLoadState("networkidle").catch(() => undefined)
      await Promise.all(reading)
      return [...seen].sort()
    },
  }
}

const noSideways = (page: Page) => expect(page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).resolves.toBeLessThanOrEqual(0)

// ---- Every link has an answer -------------------------------------------------------------------------------------------

test.describe("every bad link has a designed state", () => {
  test("no query, an unknown tour, no date, another tour's date, a date that has left, sold out, too few seats, a party that makes no sense", async ({ page }) => {
    await fresh(page)
    const problems = watch(page)
    const tourA = await far()
    const tourB = await far("kyoto-autumn-colours", 2)
    const pastId = live().departures.find((item) => item.tourId === upcoming("persian-heartland")?.id && item.startDate < TODAY)?.id as string
    const soldOut = await (async () => {
      for (const tour of live().tours) {
        const found = (await departures(tour.slug)).find((item) => item.seatsLeft === 0)
        if (found) return { slug: tour.slug, id: found.id }
      }
      throw new Error("nothing sold out")
    })()
    const few = await (async () => {
      for (const tour of live().tours) {
        const found = (await departures(tour.slug)).find((item) => item.seatsLeft > 0 && item.seatsLeft < 4 && tour.ageMin < 18)
        if (found) return { slug: tour.slug, id: found.id, seats: found.seatsLeft }
      }
      throw new Error("no nearly-full date")
    })()
    const cases: [string, string][] = [
      ["/checkout", "nothing"],
      ["/checkout?tour=nope", "tour"],
      ["/checkout?tour=nope&departure=dep_99_20270101&adults=2", "tour"],
      ["/checkout?tour=persian-heartland", "no_date"],
      [`/checkout?tour=persian-heartland&departure=${tourB.id}&adults=2`, "other_tour"],
      [`/checkout?tour=persian-heartland&departure=${pastId}&adults=2`, "departed"],
      [`/checkout?tour=${soldOut.slug}&departure=${soldOut.id}&adults=2`, "sold_out"],
      [`/checkout?tour=${few.slug}&departure=${few.id}&adults=${few.seats + 1}`, "seats"],
      [`/checkout?tour=persian-heartland&departure=${tourA.id}&adults=0`, "no_adult"],
      [`/checkout?tour=persian-heartland&departure=${tourA.id}`, "bad_numbers"],
      [`/checkout?tour=persian-heartland&departure=${tourA.id}&adults=abc`, "bad_numbers"],
      [`/checkout?tour=persian-heartland&departure=${tourA.id}&adults=99`, "too_big"],
      [`/checkout?tour=persian-heartland&departure=${tourA.id}&adults=2&children=1`, "children_not_allowed"],
    ]
    for (const [href, code] of cases) {
      for (const prefix of ["", "/fa"]) {
        const response = await page.goto(`${prefix}${href}`)
        expect(response?.status(), href).toBe(200)
        const box = page.locator(`[data-checkout-problem="${code}"]`)
        await expect(box, href).toBeVisible()
        await expect(box.locator("h1")).not.toBeEmpty()
        expect(await box.locator("a").count(), `${href} offers a way on`).toBeGreaterThan(0)
      }
    }
    expect(problems).toEqual([])
  })

  test("a date with too few seats offers the seats that are left, or another date, keeping the party", async ({ page }) => {
    await fresh(page)
    const few = await (async () => {
      for (const tour of live().tours) {
        const found = (await departures(tour.slug)).find((item) => item.seatsLeft >= 2 && item.seatsLeft < 4)
        if (found) return { slug: tour.slug, id: found.id, seats: found.seatsLeft }
      }
      throw new Error("no nearly-full date")
    })()
    await page.goto(`/checkout?tour=${few.slug}&departure=${few.id}&adults=${few.seats + 1}`)
    const trim = page.locator("[data-problem-trim]")
    await expect(trim).toHaveAttribute("href", new RegExp(`adults=${few.seats}`))
    const dates = page.locator("[data-problem-date]")
    if ((await dates.count()) > 0) await expect(dates.first()).toHaveAttribute("href", new RegExp(`adults=${few.seats + 1}`))
    await trim.click()
    await flow(page, "travelers").waitFor({ state: "visible" })
  })

  test("an extra the tour doesn't offer and a bad coupon are left off, and each says so", async ({ page }) => {
    await fresh(page)
    await seedDraft(page)
    const date = await far()
    await visitStep(page, `/checkout?tour=persian-heartland&departure=${date.id}&adults=2&rooms=1&extras=ext-balloon-cappadocia,ext-insurance-plus&coupon=NOPE`, "extras")
    await expect(page.locator("[data-dropped-extras='1']")).toBeVisible()
    await expect(page.locator('[data-insurance="ext-insurance-plus"]')).toHaveAttribute("data-on", "")
    await page.locator("[data-step-continue]").click()
    await expect(page.locator('[data-coupon-issue="unknown"]')).toContainText("NOPE")
    await expect(page.locator('[data-line="discount"]')).toHaveCount(0)
  })

  test("an unknown step goes to the first one and says so; a later step with an earlier unfinished goes back and says why", async ({ page }) => {
    await fresh(page)
    const date = await far()
    await page.goto(`/checkout?tour=persian-heartland&departure=${date.id}&adults=2&rooms=1&step=banana`)
    await flow(page, "travelers").waitFor({ state: "visible" })
    await expect(page.locator('[data-step-notice="unknownStep"]')).toBeVisible()
    await page.goto(`/checkout?tour=persian-heartland&departure=${date.id}&adults=2&rooms=1&step=review`)
    await flow(page, "travelers").waitFor({ state: "visible" })
    await expect(page.locator('[data-step-notice="finishTravelers"]')).toBeVisible()
    expect(new URL(page.url()).searchParams.get("step")).toBe("travelers")
  })

  test("/checkout/success: a reference that can't be one is a 404, one this browser hasn't got says so, and the registry's example renders", async ({ page, browser }) => {
    await fresh(page)
    const problems = watch(page)
    for (const [ref, status] of [["NOPE", 404], ["TRV-0000O0", 404]] as const) {
      const response = await page.goto(`/checkout/success/${ref}`)
      expect(response?.status(), ref).toBe(status)
      await expect(page.locator("[data-success-bad-ref]")).toBeVisible()
    }
    const unknown = await page.goto("/checkout/success/TRV-ZZZZZZ")
    expect(unknown?.status()).toBe(200)
    await expect(page.locator('[data-success-missing="TRV-ZZZZZZ"]')).toBeVisible()
    await page.goto("/checkout/success/TRV-W4CA9N")
    await expect(page.locator('[data-boarding-pass="TRV-W4CA9N"]')).toBeVisible()
    expect(await page.locator("main").innerText()).not.toMatch(/passport/i)
    for (const prefix of ["", "/fa"]) {
      await page.goto(`${prefix}/checkout/failed`)
      await expect(page.locator('[data-failed-page="none"]')).toBeVisible()
    }
    // A booking made in one browser, opened in another.
    const context = await browser.newContext()
    const other = await context.newPage()
    await fresh(other)
    await seedDraft(other)
    const date = await far("persian-heartland", 2)
    await visitStep(other, hrefFor("persian-heartland", date.id), "payment")
    await toReview(other)
    const ref = await confirm(other)
    await context.close()
    await page.goto(`/checkout/success/${ref}`)
    await expect(page.locator(`[data-success-missing="${ref}"]`)).toBeVisible()
    expect(problems).toEqual([])
  })

  test("metadata: a real title and noindex on all three, and they aren't in the sitemap", async ({ page, request }) => {
    await fresh(page)
    const date = await far()
    for (const path of [hrefFor("persian-heartland", date.id), "/checkout/success/TRV-W4CA9N", "/checkout/failed", "/fa/checkout/failed"]) {
      await page.goto(path)
      await expect(page).toHaveTitle(/.+·.+/)
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/)
    }
    const sitemap = await (await request.get("/sitemap.xml")).text()
    expect(sitemap).not.toContain("/checkout")
  })
})

// ---- The hold -----------------------------------------------------------------------------------------------------------

test.describe("the hold", () => {
  const left = (page: Page) => page.locator("[data-hold]").first().getAttribute("data-left").then(Number)

  test("one start: it survives a reload and a second tab, and moves on the clock with no hydration error", async ({ page, context }) => {
    await fresh(page)
    await seedDraft(page)
    const problems = watch(page)
    await page.clock.install()
    const date = await far()
    const href = hrefFor("persian-heartland", date.id)
    await visitStep(page, href, "extras")
    await page.clock.runFor(1500)
    const started = await left(page)
    expect(started).toBeGreaterThan(HOLD_MINUTES * 60 - 10)
    expect(started).toBeLessThanOrEqual(HOLD_MINUTES * 60)
    await page.clock.fastForward(5 * 60_000)
    await page.reload()
    await flow(page, "extras").waitFor({ state: "visible" })
    await page.clock.runFor(1500)
    const after = await left(page)
    expect(after, "a reload doesn't start it again").toBeLessThan(started - 280)
    expect(after).toBeGreaterThan(started - 320)
    const second = await context.newPage()
    await fresh(second)
    await seedDraft(second)
    await visitStep(second, href, "extras")
    await second.clock.runFor(1500)
    expect(Math.abs((await left(second)) - after), "a second tab reads the same moment").toBeLessThanOrEqual(5)
    await second.close()
    expect(problems).toEqual([])
  })

  test("at zero it says so, re-checks the date, and offers to hold again, with nothing typed lost; Confirm waits", async ({ page }) => {
    await fresh(page)
    await seedDraft(page)
    const problems = watch(page)
    await page.clock.install()
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "payment")
    await toReview(page)
    const form = page.locator('[data-step-body="review"]')
    // After the step's own entrance: read in its last frames, it's half a pixel off.
    await form.evaluate((element) => Promise.all(element.getAnimations().map((animation) => animation.finished)))
    const formAt = (await form.boundingBox())?.y
    await page.clock.fastForward(HOLD_MINUTES * 60_000 + 2000)
    await page.clock.runFor(1500)
    const banner = page.locator("[data-hold-ended]")
    await expect(banner).toBeVisible()
    expect((await form.boundingBox())?.y, "the notice floats: what someone's reading doesn't move").toBe(formAt)
    await expect(banner).toHaveAttribute("data-hold-ended", "ready")
    await expect(banner).toContainText(`${HOLD_MINUTES} minutes are up`)
    await expect(page.locator("[data-confirm]")).toBeDisabled()
    await expect(page.locator("[data-hold-again]")).toBeFocused()
    await expect(page.locator("[data-review-name]").first()).toContainText("Alex Morgan")
    await page.locator("[data-hold-again]").click()
    await page.clock.runFor(1500)
    await expect(banner).toHaveCount(0)
    expect((await form.boundingBox())?.y).toBe(formAt)
    expect(await left(page)).toBeGreaterThan(HOLD_MINUTES * 60 - 10)
    await expect(page.locator("[data-confirm]")).toBeEnabled()
    // A card typed in memory has to survive this: the page must not have remounted while it checked.
    await expect(page.locator('[data-step-body="review"]')).toBeVisible()
    await expect(page.locator('[data-review-method="card"]')).toContainText("4242")
    expect(problems).toEqual([])
  })

  test("if the seats went while the time ran, the page says so and offers other dates", async ({ page }) => {
    await fresh(page)
    await seedDraft(page)
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "extras")
    // Another tab of this browser books every seat: the storage event reaches this one, and the book is asked.
    const other = await page.context().newPage()
    await other.goto("/checkout/failed")
    await other.evaluate(
      ({ key, departureId, seats }) => {
        const booking = { id: "TRV-AAAAAA", customerId: "cus-001", tourId: "tr-persian-heartland", departureId, startDate: "2030-01-01", endDate: "2030-01-02", adults: seats, children: 0, infants: 0, travelerIds: [], singleRooms: 0, lines: [], totalCents: 1, schedule: [], status: "confirmed", channel: "direct", agentId: null, assigneeId: "stf-daniel-rezaei", couponId: null, currency: "USD", createdAt: new Date().toISOString(), cancelledAt: null, notes: [] }
        localStorage.setItem(key, JSON.stringify({ v: 1, collections: { bookings: { created: { [booking.id]: booking }, patched: {}, removed: [] } } }))
      },
      { key: OVERLAY, departureId: date.id, seats: date.seatsLeft },
    )
    await other.close()
    await expect(page.locator('[data-checkout-problem="sold_out"]')).toBeVisible({ timeout: 60_000 })
  })
})

// ---- The card -----------------------------------------------------------------------------------------------------------

test.describe("the card", () => {
  test.beforeEach(async ({ page }) => {
    await fresh(page)
    await seedDraft(page)
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "payment")
    await pickMethod(page, "card")
    await page.locator("[data-card-form]").waitFor({ state: "visible" })
  })

  test("brand, grouping and the preview follow what's typed, Persian digits included, and the fields say what they are", async ({ page }) => {
    const number = page.locator('[data-card-field="number"]')
    await expect(number).toHaveAttribute("autocomplete", "cc-number")
    await expect(page.locator('[data-card-field="name"]')).toHaveAttribute("autocomplete", "cc-name")
    await expect(page.locator('[data-card-field="expiry"]')).toHaveAttribute("autocomplete", "cc-exp")
    await expect(page.locator('[data-card-field="cvc"]')).toHaveAttribute("autocomplete", "cc-csc")
    await expect(number).toHaveAttribute("dir", "ltr")
    await number.click()
    await page.keyboard.type("۴۲۴۲۴۲۴۲۴۲۴۲۴۲۴۲")
    await expect(number).toHaveValue("4242 4242 4242 4242")
    await expect(page.locator("[data-card-brand]")).toHaveAttribute("data-card-brand", "visa")
    await expect(page.locator("[data-preview-number]")).toHaveText("4242 4242 4242 4242")
    await number.fill("378282246310005")
    await expect(number).toHaveValue("3782 822463 10005")
    await expect(page.locator("[data-card-brand]")).toHaveAttribute("data-card-brand", "amex")
    await page.locator('[data-card-field="expiry"]').fill("۰۸۲۹")
    await expect(page.locator('[data-card-field="expiry"]')).toHaveValue("08/29")
    await expect(page.locator("[data-preview-expiry]")).toHaveText("08/29")
  })

  test("the preview turns over for a code on the back, and not for one on the front", async ({ page }) => {
    await page.locator('[data-card-field="number"]').fill("4242424242424242")
    await page.locator('[data-card-field="cvc"]').focus()
    await expect(page.locator(".card-preview")).toHaveAttribute("data-flipped", "")
    await page.locator('[data-card-field="cvc"]').pressSequentially("123")
    await expect(page.locator("[data-preview-cvc]")).toHaveText("123")
    await page.locator('[data-card-field="name"]').focus()
    await expect(page.locator(".card-preview")).not.toHaveAttribute("data-flipped", "")
    await page.locator('[data-card-field="number"]').fill("378282246310005")
    await page.locator('[data-card-field="cvc"]').focus()
    await expect(page.locator(".card-preview")).not.toHaveAttribute("data-flipped", "")
    await expect(page.locator(".card-front-cvc")).toBeVisible()
    await expect(page.locator("[data-card-form]")).toContainText("4 digits on the front")
  })

  test("each mistake is named beside its field, and focus goes to the first", async ({ page }) => {
    await page.locator('[data-card-field="number"]').fill("4242424242424241")
    await acceptTerms(page)
    await page.locator("[data-step-continue]").click()
    await expect(page.locator('[data-card-field="number"]')).toBeFocused()
    await expect(page.locator('[data-field-error="card_number_luhn"]')).toBeVisible()
    await expect(page.locator('[data-field-error="card_name_empty"]')).toBeVisible()
    await expect(page.locator('[data-card-field="number"]')).toHaveAttribute("aria-invalid", "true")
    await expect(page.locator('[data-step-body="payment"]')).toBeVisible()
  })

  test("the full number and the code never reach storage, the overlay, an address or a log", async ({ page }) => {
    const logged: string[] = []
    page.on("console", (message) => logged.push(message.text()))
    const requested: string[] = []
    page.on("request", (request) => requested.push(request.url() + (request.postData() ?? "")))
    await typeCard(page, { number: "4242 4242 4242 4242", cvc: "987" })
    await acceptTerms(page)
    await page.locator("[data-step-continue]").click()
    await page.locator('[data-step-body="review"]').waitFor({ state: "visible" })
    const during = await allStorage(page)
    expect(during).not.toContain("4242424242424242")
    expect(during).not.toContain("4242 4242")
    expect(during).not.toContain("987")
    expect(page.url()).not.toMatch(/4242|987/)
    await confirm(page)
    const after = await allStorage(page)
    expect(after).not.toContain("4242424242424242")
    expect(after).not.toMatch(/"cvc"|987/)
    expect(after).toContain("Visa •••• 4242")
    expect(logged.join(" ")).not.toContain("4242424242424242")
    expect(requested.join(" ")).not.toContain("4242424242424242")
  })

  test("a documented number that declines reaches /checkout/failed; nothing is booked, and Retry comes back with what was typed", async ({ page }) => {
    await typeCard(page, { number: "4000 0000 0000 0002" })
    await acceptTerms(page)
    await page.locator("[data-step-continue]").click()
    await page.locator('[data-step-body="review"]').waitFor({ state: "visible" })
    const before = (await rows(page, "bookings")).length
    await page.locator("[data-confirm]").click()
    await page.waitForURL(/\/checkout\/failed\?reason=declined/)
    await expect(page.locator('[data-failed-page="declined"]')).toBeVisible()
    await expect(page.locator("[data-nothing-charged]")).toBeVisible()
    await expect(page.locator("[data-failed-alternatives]")).toBeVisible()
    await expect(page.locator("[data-failed-contact]")).toBeVisible()
    expect((await rows(page, "bookings")).length).toBe(before)
    await page.locator("[data-failed-retry]").click()
    await flow(page, "payment").waitFor({ state: "visible" })
    await expect(page.locator('[data-method="card"]')).toHaveAttribute("data-checked", "")
    await expect(page.locator('[data-card-field="number"]'), "a card's details are never kept").toHaveValue("")
    await expect(page.locator("input#billing-city")).toHaveValue("London")
  })
})

// ---- Other ways to pay ---------------------------------------------------------------------------------------------------

test("/checkout/failed from a kept link says what it can know, and no more: nothing here is held", async ({ page }) => {
  await fresh(page)
  await page.goto("/checkout/failed?reason=declined")
  const note = page.locator("[data-nothing-charged]")
  await expect(note).toHaveText("Nothing has been charged and nothing has been booked.")
  await expect(page.locator("[data-failed-tours]")).toBeVisible()
  await page.goto("/fa/checkout/failed?reason=declined")
  await expect(note).not.toContainText("نگه داشته")
})

test.describe("other ways to pay", () => {
  test.beforeEach(async ({ page }) => {
    await fresh(page)
    await seedDraft(page)
  })

  test("a wallet opens our own step, says what a real site would do, loads no third party, and can fail", async ({ page }) => {
    const hosts = new Set<string>()
    page.on("request", (request) => hosts.add(new URL(request.url()).host))
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "payment")
    for (const method of ["paypal", "apple_pay", "google_pay"]) {
      await pickMethod(page, method)
      await page.locator(`[data-wallet-open="${method}"]`).click()
      const step = page.locator(`[data-wallet-step="${method}"]`)
      await expect(step).toBeVisible()
      await expect(step).toContainText("On a live site")
      await expect(step).toContainText("doesn't connect")
      await page.keyboard.press("Escape")
      await expect(step).toBeHidden()
      await expect(page.locator(`[data-wallet-open="${method}"]`), "focus comes back").toBeFocused()
    }
    expect([...hosts].filter((host) => /paypal|apple|google|stripe/.test(host))).toEqual([])
    await page.locator('[data-wallet-open="google_pay"]').click()
    await page.locator("[data-wallet-decline]").click()
    await page.waitForURL(/\/checkout\/failed\?reason=wallet/)
    await expect(page.locator('[data-failed-page="wallet"] h1')).toContainText("Google Pay")
  })

  test("bank transfer shows the sample IBAN and says it's one; USDT's QR holds exactly the address beside it", async ({ page }) => {
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "payment")
    await pickMethod(page, "bank_transfer")
    await expect(page.locator('[data-copy-value="iban"]')).toHaveText(siteConfig.payment.bank.iban)
    await expect(page.locator('[data-bank-panel] [data-sample-chip]')).toBeVisible()
    await pickMethod(page, "usdt")
    await expect(page.locator('[data-copy-value="usdt"]')).toHaveText(siteConfig.payment.usdtTrc20)
    await expect(page.locator('[data-usdt-panel] [data-sample-chip]')).toBeVisible()
    expect(await decodeQr(page.locator("[data-usdt-qr]"))).toBe(siteConfig.payment.usdtTrc20)
    await expect(page.locator('[data-charge-note="usdt"]')).toContainText("USDT")
  })

  test("with no navigator.clipboard, the copy still works or says it didn't, and nothing celebrates either way", async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true }))
    const problems = watch(page)
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "payment")
    await pickMethod(page, "usdt")
    await page.locator('[data-copy="usdt"]').click()
    await expect(page.locator('[data-copy="usdt"]')).toContainText(/Copied|Couldn't copy/)
    expect(problems).toEqual([])
  })

  test("inside 60 days the deposit and three payments explain why not, and the whole price is due", async ({ page }) => {
    const { slug, departure } = await near()
    await visitStep(page, hrefFor(slug, departure.id, { adults: 2 }), "payment")
    for (const plan of ["deposit", "installments"]) {
      const card = page.locator(`[data-plan="${plan}"]`)
      await expect(card).toBeVisible()
      await expect(card).toHaveAttribute("data-plan-problem", "inside_balance_days")
      await expect(card.locator("[data-plan-why]")).toContainText("60")
      await expect(card.locator("input")).toBeDisabled()
    }
    await expect(page.locator('[data-plan="full"]')).toHaveAttribute("data-checked", "")
    await expect(page.locator("[data-summary-schedule]").first()).toHaveAttribute("data-summary-schedule", "full")
  })

  test("all three plans: dates on the demo's clock, adding up to the total shown, in dollars and in tomans", async ({ page }) => {
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "payment")
    const total = Number(await page.locator("[data-summary-total]").first().getAttribute("data-summary-total"))
    for (const plan of ["deposit", "installments", "full"]) {
      await page.locator(`[data-plan-radio="${plan}"]`).check()
      const parts = page.locator(`[data-plan-schedule="${plan}"] li`)
      const cents = await parts.evaluateAll((items) => items.map((item) => Number(item.getAttribute("data-cents"))))
      expect(cents.reduce((sum, value) => sum + value, 0), plan).toBe(total)
      const dues = await parts.evaluateAll((items) => items.map((item) => item.getAttribute("data-due")))
      expect(dues[0]).toBe(TODAY)
      if (plan !== "full") expect(dues.at(-1)).toBe(addDays(date.startDate, -BALANCE_DUE_DAYS))
      await expect(page.locator("[data-schedule-part]").first()).toHaveAttribute("data-cents", String(cents[0]))
    }
  })

  test("a gift card that covers what's due today needs no method, books, and keeps what's left on the card", async ({ page }) => {
    const code = "KARVAN-TEST-2345"
    await page.addInitScript(
      ({ key, code }) => {
        if (sessionStorage.getItem("qa-card")) return
        sessionStorage.setItem("qa-card", "1")
        const card = { id: "gft-vtest", code, initialCents: 1_000_000, purchaserId: null, recipientName: { en: "Alex", fa: "Alex" }, recipientEmail: "a@example.com", message: null, issuedAt: "2026-01-01", expiresAt: "2099-01-01" }
        localStorage.setItem(key, JSON.stringify({ v: 1, collections: { giftCards: { created: { [card.id]: card }, patched: {}, removed: [] } } }))
      },
      { key: OVERLAY, code },
    )
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "payment")
    await page.locator("[data-code-input]").fill(code)
    await page.locator("[data-code-apply]").click()
    await expect(page.locator(`[data-applied-gift="${code}"]`)).toBeVisible()
    await expect(page.locator("[data-no-card-needed]")).toBeVisible()
    await expect(page.locator("[data-method-picker]")).toHaveCount(0)
    await expect(page.locator("[data-pay-now]").first()).toHaveAttribute("data-pay-now", "0")
    await acceptTerms(page)
    await page.locator("[data-step-continue]").click()
    await page.locator('[data-step-body="review"]').waitFor({ state: "visible" })
    await expect(page.locator('[data-review-method="gift"]')).toBeVisible()
    await confirm(page)
    const payments = await rows(page, "payments")
    expect(payments).toHaveLength(1)
    expect((payments[0] as { method: string }).method).toBe("gift_card")
    expect(((await rows(page, "bookings"))[0] as { status: string }).status).toBe("deposit_paid")
  })

  test("a gift card pays part and says what's left; a coupon with it comes off first; a bad code says so", async ({ page }) => {
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "payment")
    const small = live().giftCards.find((card) => card.initialCents === 10_000 && card.expiresAt > TODAY) as { code: string }
    await page.locator("[data-code-input]").fill(small.code.toLowerCase())
    await page.locator("[data-code-apply]").click()
    await expect(page.locator(`[data-applied-gift="${small.code}"]`)).toBeVisible()
    await expect(page.locator("[data-gift-line]").first()).toHaveAttribute("data-gift-line", "10000")
    const dueBefore = Number(await page.locator("[data-schedule-part]").first().getAttribute("data-cents"))
    await expect(page.locator("[data-pay-now]").first()).toHaveAttribute("data-pay-now", String(dueBefore - 10_000))
    await page.locator("[data-code-input]").fill("WELCOME10")
    await page.locator("[data-code-apply]").click()
    await expect(page.locator('[data-applied-coupon="WELCOME10"]')).toBeVisible()
    await expect(page.locator('[data-line="discount"]').first()).toBeVisible()
    expect(page.url()).toContain("coupon=WELCOME10")
    const box = page.locator("[data-code-box]")
    await expect(box).toContainText("a coupon comes off the price before tax")
    await page.locator("[data-remove-gift]").click()
    await page.locator("[data-code-input]").fill("NOPE")
    await page.locator("[data-code-apply]").click()
    await expect(page.locator('[data-field-error="coupon_unknown"]')).toBeVisible()
  })
})

// ---- The journey ----------------------------------------------------------------------------------------------------------

const METHODS = ["card", "paypal", "apple_pay", "google_pay", "bank_transfer", "usdt"] as const
const PAYS_NOW = new Set(["card", "paypal", "apple_pay", "google_pay"])
const WORDS = {
  en: { mr: "Mr", ms: "Ms", female: "Female", male: "Male", country: "turkey", booked: /You're going to/, waiting: /Almost there/ },
  fa: { mr: "آقا", ms: "خانم", female: "زن", male: "مرد", country: "تركيه", booked: /راهی/, waiting: /تقریباً تمام است/ },
}

test.describe("from the home page to a booking, by each method, in both languages", () => {
  for (const lang of ["en", "fa"] as const) {
    for (const method of METHODS) {
      test(`${lang}: ${method}`, async ({ page }) => {
        test.setTimeout(240_000)
        await page.setViewportSize({ width: 1440, height: 900 })
        await fresh(page)
        const problems = watch(page)
        const words = WORDS[lang]
        const urls: string[] = []
        page.on("framenavigated", (frame) => urls.push(frame.url()))
        const prefix = lang === "fa" ? "/fa" : ""
        await page.goto(`${prefix}/`)
        await page.locator("[data-dock][data-ready]").waitFor({ state: "attached" })
        await page.keyboard.press("/")
        await page.locator("[data-palette] input").fill(lang === "fa" ? "قلب ایران" : "Persian Heartland")
        // The tour's own row: while the index is still loading, the only match is "Ask Karvan", which opens the concierge (LESSONS P5a.24).
        await page.locator('[data-palette] [role="option"][data-value^="persian-heartland "]').click()
        await page.waitForURL(/\/tours\/persian-heartland/)
        const reserve = page.locator("a[data-reserve]").first()
        await reserve.waitFor({ state: "visible" })
        const href = (await reserve.getAttribute("href")) as string
        expect(href).toContain("/checkout?tour=persian-heartland")
        const widgetPlan = new URL(href, "http://x").searchParams
        await reserve.click()
        await flow(page, "travelers").waitFor({ state: "visible" })
        await page.locator('[data-step-body="travelers"]').waitFor({ state: "visible" })
        // A Persian keyboard's digits, in a passport number.
        await fillTraveler(page, 0, { title: words.ms, given: "Sara", family: "Rahimi", gender: words.female, birth: "1988-05-01", country: words.country, passport: lang === "fa" ? "U۱۲۳۴۵۶۷" : "U1234567", expiry: "2034-06-15" }, lang)
        await page.locator('[data-traveler-index="1"] [data-traveler-toggle]').click()
        await fillTraveler(page, 1, { title: words.mr, given: "Omid", family: "Rahimi", gender: words.male, birth: "1985-02-20", country: words.country, passport: "U7654321", expiry: "2035-03-10" }, lang)
        await page.locator("#contact-email").fill("sara@example.com")
        await page.locator("#contact-phone").click()
        await page.locator("#contact-phone").fill("۰۹۱۲ ۳۴۵ ۶۷۸۹")
        await page.locator("[data-step-continue]").click()
        await flow(page, "extras").waitFor({ state: "visible" })
        await page.locator('[data-step-body="extras"]').waitFor({ state: "visible" })
        await page.locator('[data-insurance-choose="ext-insurance-plus"]').click()
        await expect(page.locator('[data-insurance="ext-insurance-plus"]')).toHaveAttribute("data-on", "")
        await page.locator("[data-step-continue]").click()
        await flow(page, "payment").waitFor({ state: "visible" })
        await page.locator('[data-step-body="payment"]').waitFor({ state: "visible" })
        await page.locator("#billing-country").click()
        await page.locator("[data-country-search]").fill(words.country)
        await page.locator('[data-country-list] [role="option"]').first().click()
        await page.locator("#billing-city").fill("Istanbul")
        await page.locator("#billing-address").fill("Meşrutiyet 41")
        await page.locator("#billing-postal").fill(lang === "fa" ? "۳۴۴۳۰" : "34430")
        const total = Number(await page.locator("[data-summary-total]").first().getAttribute("data-summary-total"))
        const dueToday = Number(await page.locator("[data-schedule-part]").first().getAttribute("data-cents"))
        const totalShown = (await page.locator("[data-summary-total]").first().innerText()).trim()
        await toReview(page, method)
        await expect(page.locator(`[data-review-method="${method}"]`)).toBeVisible()
        const ref = await confirm(page)

        // The book.
        const bookings = await rows(page, "bookings")
        expect(bookings).toHaveLength(1)
        const booking = bookings[0] as Record<string, unknown>
        expect(booking.id).toBe(ref)
        expect(booking.totalCents).toBe(total)
        expect(booking.adults).toBe(Number(widgetPlan.get("adults")))
        const payments = await rows(page, "payments")
        expect(payments).toHaveLength(1)
        const payment = payments[0] as Record<string, unknown>
        expect(payment.amountCents).toBe(dueToday)
        expect((await rows(page, "invoices")).length).toBe(1)
        const expectedStatus = PAYS_NOW.has(method) ? (dueToday >= total ? "fully_paid" : "deposit_paid") : "pending"
        expect(booking.status).toBe(expectedStatus)
        expect(payment.status).toBe(PAYS_NOW.has(method) ? "succeeded" : "pending")
        expect(payment.method).toBe(method === "apple_pay" || method === "google_pay" ? "wallet" : method)
        const customers = await rows(page, "customers")
        expect((customers[0] as { email: string }).email).toBe("sara@example.com")
        const travelers = await rows(page, "travelers")
        expect(travelers.map((row) => (row as { name: { en: string } }).name.en)).toEqual(["Sara Rahimi", "Omid Rahimi"])
        expect(travelers.map((row) => (row as { passport: { masked: string } }).passport.masked)).toEqual(["•••• 4567", "•••• 4321"])
        expect(((await rows(page, "invoices"))[0] as { billing: { postal: string } }).billing.postal, "read as digits, whichever keyboard").toBe("34430")

        // The success page says what's true of this method.
        await expect(page.locator("[data-success-title]")).toContainText(PAYS_NOW.has(method) ? words.booked : words.waiting)
        await expect(page.locator("[data-success-ref]")).toHaveText(ref)
        await expect(page.locator('[data-pass="total"]')).toHaveText(totalShown)
        if (PAYS_NOW.has(method)) {
          await expect(page.locator('[data-step-id="paid"]')).toHaveAttribute("data-state", "done")
          await expect(page.locator("[data-waiting]")).toHaveCount(0)
          await expect(page.locator('[data-document="voucher"]')).toBeVisible()
        } else {
          await expect(page.locator('[data-step-id="waiting"]')).toHaveAttribute("data-state", "next")
          await expect(page.locator('[data-step-id="paid"]')).toHaveCount(0)
          await expect(page.locator(`[data-waiting="${method === "usdt" ? "usdt" : "bank"}"]`)).toBeVisible()
          await expect(page.locator('[data-document="voucher"]'), "no voucher before the money").toHaveCount(0)
          await expect(page.locator("main")).toContainText(lang === "en" ? "isn't confirmed yet" : "هنوز تأیید نشده")
        }

        // Nothing personal is in any address, and nothing typed is left in the tab.
        const addresses = decodeURIComponent(urls.join(" "))
        expect(addresses).not.toMatch(/Sara|Rahimi|Omid|sara@|U1234567|U7654321|0912|1988-05-01|2034-06-15/)
        expect(await page.evaluate(() => sessionStorage.getItem("karvan-booking-draft"))).toBeNull()
        const stored = await allStorage(page)
        expect(stored).not.toContain("U1234567")
        expect(stored).not.toContain("U7654321")

        // /track-booking finds it, by name, and reads right for this method.
        await page.locator("[data-success-track]").click()
        await page.waitForURL(/\/track-booking/)
        await expect(page.locator('input[name="karvan-ref"]')).toHaveValue(ref)
        await page.locator('input[name="karvan-who"]').fill("Rahimi")
        await page.keyboard.press("Enter")
        await expect(page.locator("[data-track-ref-shown]")).toHaveText(ref, { timeout: 30_000 })
        await expect(page.locator("[data-track-paid]")).toHaveAttribute("data-track-paid", String(PAYS_NOW.has(method) ? dueToday : 0))
        await expect(page.locator("[data-track-next]")).toHaveAttribute("data-track-next", PAYS_NOW.has(method) ? (dueToday >= total ? /briefing|ready/ : "balance") : "confirmed")
        // Read what each state says: "nothing to do yet" would be a lie to someone who has money to send (LESSONS P4c.20).
        await expect(page.locator('[data-track-documents] [data-document="invoice"]')).toBeVisible()
        await expect(page.locator('[data-track-documents] [data-document="voucher"]')).toHaveCount(PAYS_NOW.has(method) ? 1 : 0)
        if (PAYS_NOW.has(method)) await expect(page.locator("[data-track-waiting]")).toHaveCount(0)
        else await expect(page.locator(`[data-track-waiting="${method}"]`)).toBeVisible()
        expect(decodeURIComponent(page.url())).not.toMatch(/Rahimi/)
        expect(problems).toEqual([])
      })
    }
  }
})

test.describe("the journey doesn't lose anything or book twice", () => {
  test("Back and Forward walk the steps, a reload stays, and the summary keeps up", async ({ page }) => {
    await fresh(page)
    await seedDraft(page)
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "travelers")
    await page.locator("[data-step-continue]").click()
    await flow(page, "extras").waitFor({ state: "visible" })
    await page.locator('[data-extra-toggle="ext-night-before"]').click()
    expect(page.url()).toContain("ext-night-before")
    await page.locator("[data-step-continue]").click()
    await flow(page, "payment").waitFor({ state: "visible" })
    await page.goBack()
    await flow(page, "extras").waitFor({ state: "visible" })
    await expect(page.locator('[data-extra="ext-night-before"]')).toHaveAttribute("data-on", "")
    await page.goBack()
    await flow(page, "travelers").waitFor({ state: "visible" })
    await page.goForward()
    await flow(page, "extras").waitFor({ state: "visible" })
    await page.reload()
    await flow(page, "extras").waitFor({ state: "visible" })
    await expect(page.locator('[data-extra="ext-night-before"]')).toHaveAttribute("data-on", "")
    await expect(page.locator('[data-line="extra"]').first()).toBeVisible()
    await expect(page.locator("[data-step-heading]")).toHaveAttribute("data-step-heading", "extras")
  })

  test("a double click, Back after success and a reload of success make one booking; seats fall by the party, once", async ({ page }) => {
    await fresh(page)
    await seedDraft(page)
    const date = await far()
    const href = hrefFor("persian-heartland", date.id)
    await visitStep(page, href, "payment")
    await toReview(page)
    await page.locator("[data-confirm]").dblclick()
    await page.waitForURL(/\/checkout\/success\//, { timeout: 60_000 })
    await page.locator("[data-success-page]").waitFor({ state: "visible" })
    expect(await rows(page, "bookings")).toHaveLength(1)
    expect(await rows(page, "payments")).toHaveLength(1)
    expect(await rows(page, "invoices")).toHaveLength(1)
    await page.reload()
    await page.locator("[data-success-page]").waitFor({ state: "visible" })
    expect(await rows(page, "bookings")).toHaveLength(1)
    await page.goBack()
    await expect(page.locator("[data-already-booked]")).toBeVisible()
    expect(await rows(page, "bookings")).toHaveLength(1)
    const ref = await page.locator("[data-done-ref]").innerText()
    await page.locator("[data-done-see]").click()
    await expect(page.locator(`[data-boarding-pass="${ref}"]`)).toBeVisible()
    // The tour page counts the same seats.
    await page.goto("/tours/persian-heartland")
    await expect.poll(async () => page.locator(`[data-departure="${date.id}"]`).first().getAttribute("data-seats")).toBe(String(date.seatsLeft - 2))
  })

  test("a slow click: a second press while the book is loading does nothing", async ({ page }) => {
    await fresh(page)
    await seedDraft(page)
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "payment")
    await toReview(page)
    await page.route(/_next\/static\/chunks/, async (route) => {
      await new Promise((done) => setTimeout(done, 400))
      await route.continue()
    })
    const button = page.locator("[data-confirm]")
    await button.click()
    await button.click({ force: true }).catch(() => undefined)
    await button.click({ force: true }).catch(() => undefined)
    await page.waitForURL(/\/checkout\/success\//, { timeout: 60_000 })
    expect(await rows(page, "bookings")).toHaveLength(1)
  })

  test("leaving and coming back keeps the draft, the logo goes home without a trap, and there's no beforeunload nag", async ({ page }) => {
    await fresh(page)
    const date = await far()
    const href = hrefFor("persian-heartland", date.id)
    await page.goto(href)
    await flow(page, "travelers").waitFor({ state: "visible" })
    await page.locator('[data-step-body="travelers"]').waitFor({ state: "visible" })
    const given = page.locator('[data-traveler-index="0"] input[id$="-givenName"]')
    await given.fill("Alex")
    let dialogs = 0
    page.on("dialog", (dialog) => {
      dialogs += 1
      void dialog.dismiss()
    })
    await page.locator("[data-checkout-home]").click()
    await page.waitForURL((url) => url.pathname === "/")
    expect(dialogs).toBe(0)
    await page.goBack()
    await flow(page, "travelers").waitFor({ state: "visible" })
    await expect(page.locator('[data-traveler-index="0"] input[id$="-givenName"]')).toHaveValue("Alex")
  })

  test("reading the terms loses nothing: they open in a new tab, and acceptance is never ticked for anyone", async ({ page, context }) => {
    await fresh(page)
    await seedDraft(page)
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "payment")
    await expect(page.locator("[data-terms-box]")).not.toBeChecked()
    await page.locator("#billing-city").fill("Bergen")
    const [tab] = await Promise.all([context.waitForEvent("page"), page.locator("[data-terms-link]").click()])
    await tab.waitForLoadState()
    expect(tab.url()).toContain("/legal/terms")
    await tab.close()
    await expect(page.locator("#billing-city")).toHaveValue("Bergen")
    await expect(page.locator("[data-terms-box]"), "following a link inside the label ticks nothing").not.toBeChecked()
    await page.locator("[data-step-continue]").click()
    await pickMethod(page, "bank_transfer")
    await page.locator("[data-step-continue]").click()
    await expect(page.locator('[data-field-error="terms"]')).toBeVisible()
  })

  test("with storage blocked it says so and still works; a reload loses only what it warned about", async ({ page }) => {
    await page.addInitScript(() => {
      for (const name of ["localStorage", "sessionStorage"]) {
        Object.defineProperty(window, name, {
          get() {
            throw new DOMException("blocked", "SecurityError")
          },
        })
      }
    })
    const problems = watch(page)
    const date = await far()
    await page.goto(hrefFor("persian-heartland", date.id))
    await flow(page, "travelers").waitFor({ state: "visible" })
    await expect(page.locator("[data-storage-blocked]")).toBeVisible()
    await page.locator('[data-step-body="travelers"]').waitFor({ state: "visible" })
    await page.locator('[data-traveler-index="0"] input[id$="-givenName"]').fill("Alex")
    await page.locator("[data-step-continue]").click()
    await expect(page.locator('[data-field-error="title"]').first()).toBeVisible()
    await page.reload()
    await flow(page, "travelers").waitFor({ state: "visible" })
    await expect(page.locator("[data-storage-blocked]")).toBeVisible()
    await page.locator('[data-step-body="travelers"]').waitFor({ state: "visible" })
    await expect(page.locator('[data-traveler-index="0"] input[id$="-givenName"]')).toHaveValue("")
    expect(problems).toEqual([])
  })
})

// ---- The travelers step ----------------------------------------------------------------------------------------------

test.describe("the travelers step", () => {
  test("a Persian typist gets a sentence, age counts on the day of travel, and the fix moves the party without losing a word", async ({ page }) => {
    await fresh(page)
    const family = "swiss-alps-family"
    const date = await far(family, 3)
    const start = date.startDate
    const child = (years: number, days = 0) => addDays(`${Number(start.slice(0, 4)) - years}${start.slice(4)}`, days)
    await seedDraft(page, { travelers: [person("a0", "Alex"), person("c0", "Kid", { kind: "child", dateOfBirth: child(12, -1) })], contact: DRAFT.contact })
    await visitStep(page, hrefFor(family, date.id, { adults: 1, children: 1 }), "travelers")
    await page.locator('[data-traveler-index="0"] [data-traveler-toggle]').click()
    const first = page.locator('[data-traveler-index="0"] input[id$="-givenName"]')
    await first.fill("الکس")
    await expect(page.locator("[data-latin-note]")).toContainText("Latin letters")
    await first.fill("Alex")
    await page.locator("[data-step-continue]").click()
    // Born twelve years and a day before the tour: a child's fare doesn't apply on the day they travel.
    const childCard = page.locator('[data-traveler-index="1"]')
    await expect(childCard.locator('[data-field-error="fare"]')).toContainText("12")
    await expect(childCard.locator('[data-date-field$="-dateOfBirth"] button').first()).toBeFocused()
    const before = Number(await page.locator("[data-summary-total]").first().getAttribute("data-summary-total"))
    await childCard.locator("[data-fare-fix]").click()
    await expect(page.locator('[data-summary-party]').first()).toContainText("2 adults")
    expect(page.url()).toContain("adults=2")
    expect(page.url()).not.toContain("children=")
    const after = Number(await page.locator("[data-summary-total]").first().getAttribute("data-summary-total"))
    expect(after, "the fare went up").toBeGreaterThan(before)
    await expect(page.locator('[data-traveler-index="1"] input[id$="-givenName"]')).toHaveValue("Kid")
    await expect(page.locator('[data-field-error="fare"]')).toHaveCount(0)
  })

  test("the tour's minimum age, an expired passport blocks, and one running out soon only warns", async ({ page }) => {
    await fresh(page)
    const date = await far()
    const soon = addDays(date.endDate, 40)
    await seedDraft(page, { travelers: [person("a0", "Alex", { dateOfBirth: `${Number(date.startDate.slice(0, 4)) - 10}-01-01`, passportExpiry: "2020-01-01" }), person("a1", "Sam", { passportExpiry: soon })] })
    await visitStep(page, hrefFor("persian-heartland", date.id), "travelers")
    await page.locator("[data-step-continue]").click()
    const lead = page.locator('[data-traveler-index="0"]')
    await expect(lead.locator('[data-field-error="tooYoung"]')).toContainText("12")
    await expect(lead.locator('[data-field-error="expired"]')).toBeVisible()
    await page.locator('[data-traveler-index="1"] [data-traveler-toggle]').click()
    await expect(page.locator('[data-traveler-index="1"] [data-field-warning]')).toContainText("six months")
    await expect(page.locator('[data-traveler-index="1"] [data-field-error]')).toHaveCount(0)
  })

  test("the picked day is the day that reaches the booking, east of UTC: Tehran and Kiritimati", async ({ browser }) => {
    test.setTimeout(180_000)
    for (const [timezoneId, lang] of [["Asia/Tehran", "fa"], ["Pacific/Kiritimati", "en"], ["America/Los_Angeles", "en"]] as const) {
      const context = await browser.newContext({ timezoneId, viewport: { width: 1440, height: 900 } })
      const page = await context.newPage()
      await fresh(page)
      await seedDraft(page, { travelers: [person("a0", "Alex", { dateOfBirth: null }), person("a1", "Sam", { passportExpiry: null })] })
      const date = await far()
      await visitStep(page, hrefFor("persian-heartland", date.id), "travelers", lang)
      await pickDate(page, page.locator('[data-traveler-index="0"] [data-date-field$="-dateOfBirth"]'), "1988-05-01", lang)
      await expect(page.locator('[data-traveler-index="0"] [data-date-field$="-dateOfBirth"] button').first()).toHaveAttribute("data-date-trigger", "1988-05-01")
      await page.locator('[data-traveler-index="1"] [data-traveler-toggle]').click()
      await pickDate(page, page.locator('[data-traveler-index="1"] [data-date-field$="-passportExpiry"]'), "2034-03-21", lang)
      const stored = await page.evaluate(() => JSON.parse(sessionStorage.getItem("karvan-booking-draft") as string).travelers)
      expect(stored[0].dateOfBirth, timezoneId).toBe("1988-05-01")
      expect(stored[1].passportExpiry, timezoneId).toBe("2034-03-21")
      await context.close()
    }
  })

  test("the country list finds Arabic and Persian spellings, opens themed, closes on Escape, and has no hydration error", async ({ page }) => {
    await fresh(page)
    const problems = watch(page)
    await seedDraft(page, { travelers: [person("a0", "Alex", { nationality: null }), person("a1", "Sam")] })
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "travelers", "fa")
    const field = page.locator('[data-traveler-index="0"] [data-country-field$="-nationality"] button').first()
    await field.click()
    const search = page.locator("[data-country-search]")
    await search.fill("ايران")
    await expect(page.locator('[data-country-list] [role="option"]').first()).toHaveAttribute("data-country", "ir")
    await search.fill("۱۲۳")
    await expect(page.locator("[data-country-none]")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.locator("[data-country-list]")).toHaveCount(0)
    await expect(field).toBeFocused()
    await field.click()
    await search.fill("ترکیه")
    await page.keyboard.press("Enter")
    await expect(field).toHaveAttribute("data-country-value", "tr")
    expect(problems).toEqual([])
  })

  test("the phone takes Persian digits, loads its metadata only on reaching for it, and shows a themed list of countries", async ({ page }) => {
    await fresh(page)
    await seedDraft(page, { contact: { email: "", phone: "", phoneCountry: "ir" } })
    const heavy = heavyScripts(page)
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "travelers", "fa")
    expect(await heavy.settled(), "the step alone").not.toContain("phone")
    const phone = page.locator("#contact-phone")
    await phone.focus()
    await expect.poll(() => heavy.has("phone"), { message: "reaching for the field brings it" }).toBe(true)
    await phone.fill("۰۹۱۲ ۳۴۵ ۶۷۸۹")
    await page.locator("#contact-email").fill("a@example.com")
    await page.locator("[data-step-continue]").click()
    await flow(page, "extras").waitFor({ state: "visible" })
    await page.goBack()
    await flow(page, "travelers").waitFor({ state: "visible" })
    await page.locator("#contact-phone-country").click()
    await expect(page.locator('[data-country-list] [data-country="ir"]')).toContainText("+98")
    await page.keyboard.press("Escape")
  })

  test("a signed-in traveler is prefilled from the demo's customer, picks from saved travelers, and the checkbox writes through the overlay", async ({ page }) => {
    test.setTimeout(180_000)
    await fresh(page)
    await page.addInitScript(() => localStorage.setItem("karvan-role", JSON.stringify({ state: { role: "traveler" }, version: 0 })))
    const heavy = heavyScripts(page)
    const date = await far()
    const href = hrefFor("persian-heartland", date.id, { adults: 3, rooms: 2 })
    await visitStep(page, href, "travelers")
    const me = (await (await page.request.get("/api/checkout/me")).json()) as { id: string; email: string; saved: { id: string; name: string; kind: string }[] }
    await expect(page.locator('[data-traveler-index="0"] input[id$="-familyName"]')).toHaveValue("Ahmadi")
    await expect(page.locator("#contact-email")).toHaveValue(me.email)
    expect(await heavy.settled(), "prefilling doesn't need the book").not.toContain("book")

    // The second from the saved ones, and a saved one can't be chosen twice.
    const second = page.locator('[data-traveler-index="1"]')
    await second.locator("[data-traveler-toggle]").click()
    const chip = second.locator("[data-saved-traveler]").first()
    const chipId = (await chip.getAttribute("data-saved-traveler")) as string
    const chipName = (await chip.innerText()).trim()
    await chip.click()
    await expect(second.locator('input[id$="-givenName"]')).toHaveValue(chipName.split(" ")[0] as string)
    await page.locator('[data-traveler-index="0"] [data-traveler-toggle]').click()
    await expect(page.locator(`[data-traveler-index="0"] [data-saved-traveler="${chipId}"]`)).toHaveCount(0)

    // The third by hand, kept for next time.
    const third = page.locator('[data-traveler-index="2"]')
    await third.locator("[data-traveler-toggle]").click()
    await fillTraveler(page, 2, { title: "Mr", given: "Bahram", family: "Sohrabi", gender: "Male", birth: "1979-03-14", country: "turkey", passport: "S1234567", expiry: "2035-01-20" })
    await third.locator("[data-save-traveler] button, [data-save-traveler] [role=checkbox]").first().click()

    for (const index of [0, 1]) {
      const card = page.locator(`[data-traveler-index="${index}"]`)
      if (!(await card.locator('input[id$="-passportNumber"]').isVisible())) await card.locator("[data-traveler-toggle]").click()
      const passport = card.locator('input[id$="-passportNumber"]')
      if (!(await passport.inputValue())) await passport.fill(index ? "U7654321" : "U1234567")
    }
    await page.locator("[data-step-continue]").click()
    await flow(page, "extras").waitFor({ state: "visible" })
    await page.locator("[data-step-continue]").click()
    await flow(page, "payment").waitFor({ state: "visible" })
    await page.locator("#billing-city").fill("Istanbul")
    await page.locator("#billing-address").fill("Meşrutiyet 41")
    await toReview(page)
    await confirm(page)

    const booking = (await rows(page, "bookings"))[0] as { customerId: string }
    expect(booking.customerId, "the booking is theirs, not a guest's").toBe(me.id)
    expect(await rows(page, "customers"), "no second customer for someone signed in").toEqual([])
    const added = (await rows(page, "travelers")) as { customerId: string; name: { en: string }; bookingOnly?: boolean }[]
    const kept = added.filter((row) => !row.bookingOnly)
    expect(kept.map((row) => row.name.en)).toEqual(["Bahram Sohrabi"])
    expect(kept[0]?.customerId).toBe(me.id)

    // The next booking offers them. Another tour, since this link now says it's booked.
    await visitStep(page, hrefFor("kyoto-autumn-colours", (await far("kyoto-autumn-colours")).id), "travelers")
    await page.locator('[data-traveler-index="1"] [data-traveler-toggle]').click()
    await expect(page.locator('[data-traveler-index="1"] [data-saved-travelers]')).toContainText("Bahram Sohrabi")
  })

  test("Persian and Arabic digits in every field that takes digits, all the way to the book", async ({ page }) => {
    test.setTimeout(180_000)
    await fresh(page)
    await seedDraft(page, {
      contact: { email: "", phone: "", phoneCountry: "ir" },
      travelers: [person("a0", "Alex", { passportNumber: "" }), person("a1", "Sam", { passportNumber: "" })],
      billing: { ...DRAFT.billing, postal: "" },
    })
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "travelers", "fa")
    for (const [index, passport] of [[0, "X۱۲۳۴۵۶۷"], [1, "Y٧٦٥٤٣٢١"]] as const) {
      const card = page.locator(`[data-traveler-index="${index}"]`)
      if (!(await card.locator('input[id$="-passportNumber"]').isVisible())) await card.locator("[data-traveler-toggle]").click()
      await card.locator('input[id$="-passportNumber"]').fill(passport)
    }
    await page.locator("#contact-email").fill("a۱@example.com")
    await page.locator("#contact-phone").click()
    await page.locator("#contact-phone").fill("۰۹۱۲ ۳۴۵ ۶۷۸۹")
    await page.locator("[data-step-continue]").click()
    await flow(page, "extras").waitFor({ state: "visible" })
    await page.locator("[data-step-continue]").click()
    await flow(page, "payment").waitFor({ state: "visible" })
    await page.locator('[data-step-body="payment"]').waitFor({ state: "visible" })
    await page.locator("#billing-postal").fill("۳۴۴۳۰")
    // An address can be in either script: "12 Main Street" mustn't read "Main Street 12" on a Persian page.
    await expect(page.locator("#billing-address")).toHaveAttribute("dir", "auto")
    await expect(page.locator("#billing-city")).toHaveAttribute("dir", "auto")
    await page.locator("[data-code-input]").fill("welcome۱۰")
    await page.locator("[data-code-apply]").click()
    await expect(page.locator('[data-applied-coupon="WELCOME10"]')).toBeVisible()
    await pickMethod(page, "card")
    await typeCard(page, { number: "۴۲۴۲ ۴۲۴۲ ٤٢٤٢ ٤٢٤٢", expiry: "۰۸/۲۹", cvc: "۱۲۳" })
    await expect(page.locator('[data-card-field="number"]')).toHaveValue("4242 4242 4242 4242")
    await expect(page.locator('[data-card-field="expiry"]')).toHaveValue("08/29")
    await expect(page.locator('[data-card-field="cvc"]')).toHaveValue("123")
    await acceptTerms(page)
    await page.locator("[data-step-continue]").click()
    await page.locator('[data-step-body="review"]').waitFor({ state: "visible" })
    await confirm(page)

    const customer = (await rows(page, "customers"))[0] as { email: string; phone: string }
    expect(customer.email).toBe("a1@example.com")
    expect(customer.phone).toBe("+989123456789")
    const travelers = (await rows(page, "travelers")) as { passport: { masked: string } }[]
    expect(travelers.map((row) => row.passport.masked)).toEqual(["•••• 4567", "•••• 4321"])
    expect(((await rows(page, "invoices"))[0] as { billing: { postal: string } }).billing.postal).toBe("34430")
    expect(((await rows(page, "payments"))[0] as { reference: string }).reference).toBe("Visa •••• 4242")
    expect(((await rows(page, "bookings"))[0] as { couponId: string }).couponId).toBe(live().coupons.find((coupon) => coupon.code === "WELCOME10")?.id)
  })
})

// ---- Everything agrees ------------------------------------------------------------------------------------------------

test.describe("one booking, one set of numbers", () => {
  for (const currency of ["USD", "IRT"] as const) {
    test(`summary, review, the book, the payment, invoice, voucher, tracking and success agree, in ${currency}, with a coupon, extras, single rooms, children and infants`, async ({ page, browser }) => {
      test.setTimeout(180_000)
      test.skip(!existsSync(join(PDFJS, "pdf.min.mjs")), "pdf.js isn't in .cache/tools/pdfjs")
      await page.setViewportSize({ width: 1440, height: 900 })
      await fresh(page, { currency })
      const tour = live().tours.find((item) => item.ageMin <= 1 && item.durationDays > 1)
      if (!tour) throw new Error("no tour takes infants")
      const date = await far(tour.slug, 5)
      const start = date.startDate
      const year = Number(start.slice(0, 4))
      await seedDraft(page, {
        travelers: [
          person("a0", "Alex"),
          person("a1", "Sam", { passportNumber: "Y7654321" }),
          person("c0", "Kid", { kind: "child", dateOfBirth: `${year - 8}-01-15`, passportNumber: "Z1112223" }),
          person("i0", "Baby", { kind: "infant", dateOfBirth: addDays(start, -300), passportNumber: "W9998887" }),
        ],
      })
      const extras = ["ext-insurance-plus", "ext-night-before"]
      await visitStep(page, hrefFor(tour.slug, date.id, { adults: 2, children: 1, infants: 1, rooms: 2, extras, coupon: "WELCOME10" }), "payment")

      const money = page.locator("aside [data-summary-money]")
      const total = await money.locator("[data-summary-total]").innerText()
      const totalCents = Number(await money.locator("[data-summary-total]").getAttribute("data-summary-total"))
      const parts = await money.locator("[data-schedule-part]").evaluateAll((items) => items.map((item) => ({ cents: Number(item.getAttribute("data-cents")), shown: item.querySelector("[data-part-shown]")?.textContent ?? "" })))
      const lines = await money.locator("[data-line]").evaluateAll((items) => items.map((item) => ({ kind: item.getAttribute("data-line"), cents: Number(item.getAttribute("data-cents")), shown: item.querySelector("[data-line-shown]")?.textContent ?? "" })))
      for (const kind of ["adult", "child", "infant", "single_supplement", "extra", "discount", "tax"]) expect(lines.some((line) => line.kind === kind), kind).toBe(true)
      // The lines shown add up to the total shown, in this currency's own steps.
      const amount = (text: string) => Number(text.replace(/[^\d.]/g, ""))
      const signed = lines.reduce((sum, line) => sum + (line.kind === "discount" ? -amount(line.shown) : amount(line.shown)), 0)
      expect(Math.round(signed * 100) / 100).toBe(amount(total))
      expect(Math.round((amount(parts[0]?.shown ?? "") + amount(parts[1]?.shown ?? "")) * 100) / 100).toBe(amount(total))

      await toReview(page)
      await expect(page.locator('[data-review-part-row="deposit"] dd')).toHaveText(parts[0]?.shown ?? "")
      await expect(page.locator('[data-review-part-row="balance"] dd')).toHaveText(parts[1]?.shown ?? "")
      const ref = await confirm(page)

      const booking = (await rows(page, "bookings"))[0] as { totalCents: number; lines: { kind: string; amountCents: number }[]; schedule: { amountCents: number }[]; currency: string; couponId: string }
      expect(booking.totalCents).toBe(totalCents)
      expect(booking.currency).toBe(currency)
      expect(booking.couponId).not.toBeNull()
      expect(booking.lines.map((line) => line.amountCents)).toEqual(lines.map((line) => line.cents))
      expect(booking.schedule.map((item) => item.amountCents)).toEqual(parts.map((part) => part.cents))
      const payment = (await rows(page, "payments"))[0] as { amountCents: number; chargedAmount: number; currency: string; reference: string }
      expect(payment.amountCents).toBe(parts[0]?.cents)
      expect(payment.currency).toBe(currency)
      expect(payment.chargedAmount, "what's charged is what was shown").toBe(amount(parts[0]?.shown ?? ""))
      expect(payment.reference).toBe("Visa •••• 4242")
      await expect(page.locator('[data-pass="total"]')).toHaveText(total)

      const invoice = await pdfText(browser, (await download(page, page.locator('[data-document="invoice"]'))).bytes)
      expect(invoice).toContain(total)
      expect(invoice).toContain(parts[0]?.shown ?? "")
      expect(invoice).toContain(parts[1]?.shown ?? "")
      for (const line of lines) expect(invoice, String(line.kind)).toContain(line.shown.replace(/^−/, ""))
      expect(invoice).toMatch(/INV-\d{6}/)
      expect(invoice).toContain("Taxes and fees")
      expect(invoice).toContain("**** 4242".replace("****", "Visa ****"))
      expect(invoice).not.toContain("4242424242424242")
      expect(invoice).not.toMatch(/X1234567|Y7654321/)

      const voucher = await pdfText(browser, (await download(page, page.locator('[data-document="voucher"]'))).bytes)
      expect(voucher).toContain(total)
      expect(voucher).toContain(ref)
      expect(voucher).toContain("Alex Morgan")
      expect(voucher).toContain("****")
      expect(voucher).not.toContain("X1234567")

      await page.locator("[data-success-track]").click()
      await page.waitForURL(/\/track-booking/)
      await page.locator('input[name="karvan-who"]').fill("alex@example.com")
      await page.keyboard.press("Enter")
      const shownOnTrack = page.locator("[data-track-ref-shown]")
      await expect(shownOnTrack).toHaveText(ref, { timeout: 30_000 })
      await expect(page.locator("[data-track-paid]")).toHaveText(parts[0]?.shown ?? "")
      await expect(page.locator("[data-track-due]")).toContainText(parts[1]?.shown ?? "")
      await expect(page.locator("main")).toContainText(total)
    })
  }

  test("exact money reads the same here as in the code", () => {
    expect(exactPartsText("en", [87_210, 261_630], "USD")).toEqual(["$872.10", "$2,616.30"])
    expect(exactMoney("en", 348_840, "USD")).toBe("$3,488.40")
    expect(formatMoney("en", 348_840, { currency: "USD" })).toBe("$3,488")
  })
})

test.describe("the documents in Persian", () => {
  test("the words are all there: a Text that shrinks to fit once lost its first letter, with no error", async ({ page, browser }) => {
    test.setTimeout(180_000)
    test.skip(!existsSync(join(PDFJS, "pdf.min.mjs")), "pdf.js isn't in .cache/tools/pdfjs")
    await fresh(page)
    await seedDraft(page)
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "payment", "fa")
    await toReview(page)
    await confirm(page)
    const words = JSON.parse(readFileSync("messages/fa.json", "utf8")).documents as Record<string, string>
    // What pdf.js reads back breaks words at half-spaces and has no hamza marks: compare letters only, on both sides.
    const flat = (text: string) => text.replace(/[\u200c\u0654\s]/g, "")
    const expectWords = (text: string, keys: string[]) => {
      for (const key of keys) expect(flat(text), key).toContain(flat(words[key] as string))
    }
    // In the order a person would press them: it's the second document in a tab that lost its letters (LESSONS P5a.8).
    const voucher = await pdfText(browser, (await download(page, page.locator('[data-document="voucher"]'))).bytes)
    expectWords(voucher, ["voucherTitle", "dates", "route", "partyLabel", "statusLabel", "status_deposit_paid", "travelersTitle", "lead", "passportShort", "total", "paid", "due", "voucherHowTitle", "contactTitle"])
    const invoice = await pdfText(browser, (await download(page, page.locator('[data-document="invoice"]'))).bytes)
    expectWords(invoice, ["invoiceTitle", "billTo", "from", "booking", "trip", "currency", "item", "qty", "amount", "total", "paid", "due", "paymentsTitle", "scheduleTitle", "sampleNote"])
    const ticket = await pdfText(browser, (await download(page, page.locator('[data-document="ticket"]'))).bytes)
    expectWords(ticket, ["ticketTitle", "dates", "route", "partlyPaid", "ticketNoteTitle", "ticketNote"])
    expect(invoice + voucher + ticket).not.toMatch(/X1234567|Y7654321/)
  })
})

// ---- Success --------------------------------------------------------------------------------------------------------

test.describe("the success page", () => {
  test("the QR is a real link to tracking and holds no name; the calendar file parses; the reference reads left to right", async ({ page }) => {
    await fresh(page)
    await seedDraft(page)
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "payment", "fa")
    await toReview(page)
    const ref = await confirm(page)
    const value = await decodeQr(page.locator("[data-pass-qr] svg"))
    expect(value).toMatch(new RegExp(`/fa/track-booking\\?ref=${ref}$`))
    expect(value).not.toMatch(/Alex|Morgan/)
    await expect(page.locator("[data-success-ref]")).toHaveAttribute("dir", "ltr")
    const { name, bytes } = await download(page, page.locator("[data-calendar]"))
    expect(name).toContain(ref)
    const text = bytes.toString("utf8")
    expect(text).toContain("\r\n")
    expect(text.replace(/\r\n/g, "")).not.toMatch(/\n/)
    const event = new ICAL.Event(new ICAL.Component(ICAL.parse(text)).getFirstSubcomponent("vevent") as ICAL.Component)
    expect(event.uid).toBe(`${ref}@karvan.example`)
    expect(event.startDate.toString()).toBe(date.startDate)
    expect(event.endDate.toString()).toBe(addDays(date.endDate, 1))
    expect(event.summary).toMatch(/[؀-ۿ]/)
  })

  test("no confetti for a booking still waiting for its money", async ({ page }) => {
    await fresh(page)
    await seedDraft(page)
    const heavy = heavyScripts(page)
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "payment")
    await toReview(page, "bank_transfer")
    await confirm(page)
    await expect(page.locator("[data-success-title]")).toContainText("Almost there")
    await expect(page.locator("[data-confetti]")).toHaveCount(0)
    expect(await heavy.settled()).not.toContain("confetti")
  })

  test("confetti: once, on arriving from a real confirmation; never on a reload or a shared link, and none under reduced motion", async ({ page, browser }) => {
    await fresh(page)
    await seedDraft(page)
    const loaded: string[] = []
    page.on("response", (response) => {
      if (response.url().includes(".js")) loaded.push(response.url())
    })
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "payment")
    await toReview(page)
    await confirm(page)
    const painted = () =>
      page.evaluate(() => {
        const canvas = document.querySelector<HTMLCanvasElement>("[data-confetti]")
        if (!canvas || canvas.width === 0) return false
        return canvas.getContext("2d")?.getImageData(0, 0, canvas.width, canvas.height).data.some((value) => value !== 0) ?? false
      })
    await expect.poll(painted, { timeout: 10_000 }).toBe(true)
    // It never covers the reference: the pass stacks above the canvas.
    const onTop = await page.evaluate(() => {
      const box = document.querySelector("[data-success-ref]")?.getBoundingClientRect()
      if (!box) return false
      const element = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
      return Boolean(element?.closest("[data-boarding-pass]"))
    })
    expect(onTop).toBe(true)
    await page.reload()
    await page.locator("[data-success-page]").waitFor({ state: "visible" })
    await page.waitForTimeout(1200)
    expect(await painted(), "not on a reload").toBe(false)

    const context = await browser.newContext({ reducedMotion: "reduce" })
    const reduced = await context.newPage()
    await fresh(reduced)
    await seedDraft(reduced)
    await visitStep(reduced, hrefFor("persian-heartland", date.id, { adults: 1, rooms: 1 }), "payment")
    await toReview(reduced)
    await confirm(reduced)
    await reduced.waitForTimeout(1200)
    const none = await reduced.evaluate(() => {
      const canvas = document.querySelector<HTMLCanvasElement>("[data-confetti]")
      return !canvas || canvas.width === 0 || !canvas.getContext("2d")?.getImageData(0, 0, canvas.width, canvas.height).data.some((value) => value !== 0)
    })
    expect(none).toBe(true)
    await context.close()
  })

  test("share uses navigator.share when there is one, copies when not, and says so when it can't", async ({ page }) => {
    await fresh(page)
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "share", { value: undefined, configurable: true })
      Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true })
    })
    await seedDraft(page)
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "payment")
    await toReview(page)
    await confirm(page)
    await page.locator("[data-share]").click()
    await expect(page.locator("[data-share]")).toContainText(/Link copied|Couldn't copy/)
    await page.evaluate(() => {
      const calls: unknown[] = []
      Object.defineProperty(navigator, "share", { value: (data: unknown) => (calls.push(data), Promise.resolve()), configurable: true })
      Object.assign(window, { calls })
    })
    await page.locator("[data-share]").click()
    const calls = await page.evaluate(() => (window as unknown as { calls: { url: string }[] }).calls)
    expect(calls).toHaveLength(1)
    expect(calls[0]?.url).toContain("/track-booking?ref=")
  })

  test("a guest is asked to make an account with nothing in the address; the rail is chosen for a reason and its cards are real; only P5b's and P6a's links wait", async ({ page }) => {
    await fresh(page)
    await seedDraft(page)
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "payment")
    await toReview(page)
    await confirm(page)
    const prompt = page.locator("[data-create-account-link]")
    await expect(prompt).toHaveAttribute("href", /\/register$/)
    await expect(page.locator("[data-upsell]")).toBeVisible()
    await expect(page.locator("[data-upsell] [data-tour-card]").first()).toBeVisible()
    const links = await page.locator("main a").evaluateAll((items) => [...new Set(items.map((item) => (item as HTMLAnchorElement).getAttribute("href") ?? ""))])
    const bad: string[] = []
    for (const href of links) {
      if (!href.startsWith("/")) continue
      const response = await page.request.get(href)
      if (response.status() >= 400 && !/^(\/fa)?\/(register|account)/.test(href)) bad.push(`${href} ${response.status()}`)
    }
    expect(bad).toEqual([])
  })
})

// ---- The gift path ----------------------------------------------------------------------------------------------------

test.describe("the gift path", () => {
  const GIFT = { design: "route", amount: 250, currency: "USD", cents: 25_000, to: "Alex Morgan", toEmail: "alex@example.com", from: "Sam Rivera", message: "For the trip you keep promising", deliverOn: "2026-12-24" }
  const seedGift = (page: Page, draft = GIFT) =>
    page.addInitScript((value) => {
      if (sessionStorage.getItem("qa-gift")) return
      sessionStorage.setItem("qa-gift", "1")
      sessionStorage.setItem("karvan-gift-draft", JSON.stringify(value))
    }, draft)

  test("with no draft it goes back to /gift-cards with a sentence", async ({ page }) => {
    await fresh(page)
    const problems = watch(page)
    const response = await page.goto("/checkout?gift=draft")
    expect(response?.status()).toBe(200)
    await page.waitForURL(/\/gift-cards$/)
    await expect(page.getByText("There's no gift card waiting in this tab")).toBeVisible()
    expect(problems).toEqual([])
  })

  test("no travelers, no extras, no hold: the same card as the preview, a row in giftCards, and its code works at payment", async ({ page }) => {
    await fresh(page)
    await seedGift(page)
    const problems = watch(page)
    await page.goto("/checkout?gift=draft")
    await page.locator("[data-gift-flow]").waitFor({ state: "visible" })
    await expect(page.locator("[data-gift-ticket]").first()).toBeVisible()
    await expect(page.locator("[data-hold]")).toHaveCount(0)
    await expect(page.locator('[data-step-link], [data-step="travelers"]')).toHaveCount(0)
    await expect(page.locator('[data-method="bank_transfer"]'), "waiting for money doesn't sell a gift").toHaveAttribute("aria-disabled", "true")
    await pickMethod(page, "card")
    await typeCard(page)
    await page.locator("#billing-name").fill("Sam Rivera")
    await page.locator("#billing-email").fill("sam@example.com")
    await page.locator("#billing-country").click()
    await page.locator("[data-country-search]").fill("united kingdom")
    await page.locator('[data-country-list] [role="option"]').first().click()
    await page.locator("#billing-city").fill("London")
    await page.locator("#billing-address").fill("1 Road")
    await acceptTerms(page)
    await page.locator("[data-step-continue]").click()
    await page.locator('[data-step-body="review"]').waitFor({ state: "visible" })
    await expect(page.locator("[data-gift-ticket] [data-gift-date]")).toHaveText(formatDay("en", GIFT.deliverOn))
    await expect(page.locator("[data-gift-ticket] [data-gift-to]")).toHaveText("Alex Morgan")
    await page.locator("[data-confirm]").dblclick()
    await page.waitForURL(/\/checkout\/success\/KARVAN-/, { timeout: 60_000 })
    await page.locator("[data-gift-success]").waitFor({ state: "visible" })
    await expect(page.locator("[data-gift-ticket]")).toBeVisible()
    await expect(page.locator("[data-gift-ticket] [data-gift-date]")).toHaveText(formatDay("en", GIFT.deliverOn))
    expect(await page.evaluate(() => sessionStorage.getItem("karvan-gift-draft"))).toBeNull()
    expect(await page.evaluate(() => sessionStorage.getItem("karvan-booking-draft"))).toBeNull()
    const cards = await rows(page, "giftCards")
    expect(cards).toHaveLength(1)
    const card = cards[0] as { code: string; initialCents: number; purchase: { deliverOn: string; reference: string } }
    expect(card.initialCents).toBe(25_000)
    expect(card.purchase.deliverOn).toBe(GIFT.deliverOn)
    expect(card.purchase.reference).toBe("Visa •••• 4242")
    await expect(page.locator(`[data-gift-code="${card.code}"]`)).toBeVisible()
    await page.reload()
    await expect(page.locator(`[data-gift-code="${card.code}"]`)).toBeVisible()

    await seedDraft(page)
    const date = await far()
    await page.evaluate((draft) => sessionStorage.setItem("karvan-booking-draft", JSON.stringify(draft)), DRAFT)
    await page.goto(`${hrefFor("persian-heartland", date.id)}&step=payment`)
    await flow(page, "payment").waitFor({ state: "visible" })
    await page.locator("[data-code-input]").fill(card.code)
    await page.locator("[data-code-apply]").click()
    await expect(page.locator(`[data-applied-gift="${card.code}"]`)).toBeVisible()
    await expect(page.locator("[data-gift-line]").first()).toHaveAttribute("data-gift-line", "25000")
    expect(problems).toEqual([])
  })

  test("in Tehran's time zone the delivery day chosen on /gift-cards reaches the review exactly", async ({ browser }) => {
    test.setTimeout(120_000)
    const context = await browser.newContext({ timezoneId: "Asia/Tehran", viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()
    await fresh(page)
    const problems = watch(page)
    await page.goto("/gift-cards")
    await page.locator("[data-gift-composer]").waitFor({ state: "visible" })
    const day = addDays(TODAY, 10)
    await page.locator("[data-gift-when]").click()
    await page.locator('[role="grid"]').first().waitFor({ state: "visible" })
    const button = page.getByRole("button", { name: formatDay("en", day, "long"), exact: true })
    if (!(await button.isVisible().catch(() => false))) await page.getByRole("button", { name: /next month/i }).click()
    await button.click()
    await page.getByLabel("Their name").fill("Alex Morgan")
    await page.getByLabel("Their e-mail").fill("alex@example.com")
    await page.getByLabel("Your name").fill("Sam Rivera")
    await page.locator("[data-gift-continue]").click()
    await page.waitForURL(/\/checkout\?gift=draft$/)
    await page.locator("[data-gift-flow]").waitFor({ state: "visible" })
    expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem("karvan-gift-draft") as string).deliverOn)).toBe(day)
    await pickMethod(page, "card")
    await typeCard(page)
    await page.locator("#billing-name").fill("Sam Rivera")
    await page.locator("#billing-email").fill("sam@example.com")
    await page.locator("#billing-country").click()
    await page.locator("[data-country-search]").fill("united kingdom")
    await page.locator('[data-country-list] [role="option"]').first().click()
    await page.locator("#billing-city").fill("London")
    await page.locator("#billing-address").fill("1 Road")
    await acceptTerms(page)
    await page.locator("[data-step-continue]").click()
    await page.locator('[data-step-body="review"]').waitFor({ state: "visible" })
    await expect(page.locator("[data-gift-ticket] [data-gift-date]")).toHaveText(formatDay("en", day))
    await page.locator("[data-confirm]").click()
    await page.waitForURL(/\/checkout\/success\/KARVAN-/, { timeout: 60_000 })
    const card = (await rows(page, "giftCards"))[0] as { purchase: { deliverOn: string } }
    expect(card.purchase.deliverOn, "the very day that was clicked, in a zone east of UTC").toBe(day)
    expect(problems).toEqual([])
    await context.close()
  })
})

// ---- Weight and what loads when -----------------------------------------------------------------------------------------

test.describe("what loads when", () => {
  test("no book, no PDF kit, no confetti and no phone metadata to show a step; each arrives when it's reached for", async ({ page }) => {
    await fresh(page)
    await seedDraft(page)
    const heavy = heavyScripts(page)
    const date = await far()
    for (const step of ["travelers", "extras", "payment"]) {
      await visitStep(page, hrefFor("persian-heartland", date.id), step)
      expect(await heavy.settled(), step).toEqual([])
    }
    await pickMethod(page, "card")
    expect(await heavy.settled(), "the card").toEqual([])
    await typeCard(page)
    await acceptTerms(page)
    await page.locator("[data-step-continue]").click()
    await page.locator('[data-step-body="review"]').waitFor({ state: "visible" })
    expect(await heavy.settled(), "the review").toEqual([])
    await page.locator("[data-confirm]").click()
    await page.waitForURL(/\/checkout\/success\//, { timeout: 60_000 })
    await page.locator("[data-success-page]").waitFor({ state: "visible" })
    await expect.poll(() => heavy.has("book"), { message: "the book arrives at confirmation" }).toBe(true)
    await expect.poll(() => heavy.has("confetti"), { message: "and confetti, for a real confirmation" }).toBe(true)
    expect(await heavy.settled(), "the PDF kit waits for a press").not.toContain("pdf")
    await download(page, page.locator('[data-document="voucher"]'))
    expect(heavy.has("pdf"), "and it comes when pressed").toBe(true)
  })

  test("a booking made here reloads with no book", async ({ page }) => {
    await fresh(page)
    await seedDraft(page)
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "payment")
    await toReview(page)
    await confirm(page)
    const cdp = await page.context().newCDPSession(page)
    await cdp.send("Network.enable")
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true })
    const heavy = heavyScripts(page)
    const shown = await page.locator('[data-pass="total"]').innerText()
    await page.reload()
    await page.locator("[data-success-page]").waitFor({ state: "visible" })
    await expect(page.locator('[data-pass="total"]')).toHaveText(shown)
    expect(await heavy.settled(), "the pass reads from this browser's own row").toEqual([])
  })
})

// ---- Keyboard, focus, axe, phones ---------------------------------------------------------------------------------------

test.describe("with a keyboard alone", () => {
  test("a whole checkout, no mouse", async ({ page }) => {
    test.setTimeout(180_000)
    await page.setViewportSize({ width: 1440, height: 900 })
    await fresh(page)
    await seedDraft(page, { travelers: [person("a0", "Alex", { title: null, gender: null, nationality: null })] })
    const date = await far("persian-heartland", 2)
    await page.goto(`${hrefFor("persian-heartland", date.id, { adults: 1, rooms: 1 })}&step=travelers`)
    await page.locator('[data-step-body="travelers"]').waitFor({ state: "visible" })
    const tabTo = async (matches: (element: Element) => boolean, label: string, limit = 120) => {
      for (let press = 0; press < limit; press++) {
        await page.keyboard.press("Tab")
        const here = await page.evaluateHandle(() => document.activeElement)
        const hit = await page.evaluate(matches, here as never)
        if (hit) return
      }
      throw new Error(`Tab never reached ${label}`)
    }
    const near = (selector: string) => tabTo(new Function("element", `return Boolean(element.closest(${JSON.stringify(selector)}))`) as (element: Element) => boolean, selector)
    // A title, from its themed list.
    await near('[data-traveler-index="0"] [data-mini-select]')
    await page.keyboard.press("Enter")
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press("Enter")
    await near('[data-traveler-index="0"] .checkout-segment')
    await page.keyboard.press("Space")
    await near('[data-country-field$="-nationality"]')
    await page.keyboard.press("Enter")
    await page.locator("[data-country-search]").waitFor({ state: "visible" })
    await page.keyboard.type("türkiye")
    await page.keyboard.press("Enter")
    await near("[data-step-continue]")
    await page.keyboard.press("Enter")
    await flow(page, "extras").waitFor({ state: "visible" })
    await expect(page.locator('[data-step-heading="extras"]')).toBeFocused()
    await near('[data-insurance-choose="ext-insurance-basic"]')
    await page.keyboard.press("Enter")
    await near("[data-step-continue]")
    await page.keyboard.press("Enter")
    await flow(page, "payment").waitFor({ state: "visible" })
    await expect(page.locator('[data-step-heading="payment"]')).toBeFocused()
    await near('[data-method-radio]')
    await page.keyboard.press("Space")
    await near('[data-card-field="number"]')
    await page.keyboard.type("4242424242424242")
    await page.keyboard.press("Tab")
    await page.keyboard.type("ALEX MORGAN")
    await page.keyboard.press("Tab")
    await page.keyboard.type("0829")
    await page.keyboard.press("Tab")
    await page.keyboard.type("123")
    await near("[data-terms-box]")
    await page.keyboard.press("Space")
    await near("[data-step-continue]")
    await page.keyboard.press("Enter")
    await flow(page, "review").waitFor({ state: "visible" })
    await expect(page.locator('[data-step-heading="review"]')).toBeFocused()
    await near("[data-confirm]")
    await page.keyboard.press("Enter")
    await page.waitForURL(/\/checkout\/success\//, { timeout: 60_000 })
    await expect(page.locator("[data-success-title]")).toBeFocused()
  })

  test("errors focus the first; a closed traveler opens for its error", async ({ page }) => {
    await fresh(page)
    await seedDraft(page, { travelers: [person("a0", "Alex"), person("a1", "", { familyName: "" })] })
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "travelers")
    await expect(page.locator('[data-traveler-index="1"]'), "it opens on the first card with something left to fill in").toHaveAttribute("data-open", "")
    await page.locator('[data-traveler-index="1"] [data-traveler-toggle]').click()
    await expect(page.locator('[data-traveler-index="1"]')).not.toHaveAttribute("data-open", "")
    await page.locator("[data-step-continue]").click()
    await expect(page.locator('[data-traveler-index="1"]')).toHaveAttribute("data-open", "")
    await expect(page.locator('[data-traveler-index="1"] input[id$="-givenName"]')).toBeFocused()
  })
})

test.describe("in the focused layout", () => {
  test("no menu, footer links, dock or announcement; the consent card and the error switch still work", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await seedDraft(page)
    const date = await far()
    await page.addInitScript(() => localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: "light" }, version: 0 })))
    await visitStep(page, hrefFor("persian-heartland", date.id), "extras")
    await expect(page.locator("[data-site-header], [data-site-footer], [data-concierge-trigger], [data-palette-trigger]")).toHaveCount(0)
    await expect(page.locator("[data-secure-badge]")).toBeVisible()
    await expect(page.locator("[data-checkout-help]")).toHaveAttribute("target", "_blank")
    await expect(page.locator("[data-cookie-consent]")).toBeVisible({ timeout: 15_000 })
    await page.evaluate(() => {
      localStorage.setItem("karvan:demo-network", JSON.stringify({ errorRate: 1 }))
    })
    await page.reload()
    await expect(page.locator("[data-page-error]")).toBeVisible()
    await expect(page.locator("[data-page-error] h1")).toContainText("checkout wouldn't load")
    for (const path of ["/checkout/failed", "/checkout/success/TRV-W4CA9N"]) {
      await page.goto(path)
      await expect(page.locator("[data-page-error]")).toBeVisible()
    }
    await page.evaluate(() => localStorage.removeItem("karvan:demo-network"))
  })

  test("the summary stays under the top on a wide screen, and on a phone it's a bar that opens over the form without moving it", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await fresh(page)
    await seedDraft(page)
    const date = await far()
    await visitStep(page, hrefFor("persian-heartland", date.id), "extras")
    const aside = page.locator("aside .checkout-side-inner")
    await page.mouse.move(400, 500)
    await page.mouse.wheel(0, 900)
    await page.waitForTimeout(500)
    const box = await aside.boundingBox()
    expect(box?.y).toBeGreaterThanOrEqual(60)
    expect(box?.y).toBeLessThanOrEqual(90)

    await page.setViewportSize({ width: 390, height: 844 })
    await page.reload()
    await flow(page, "extras").waitFor({ state: "visible" })
    await page.locator('[data-step-body="extras"]').waitFor({ state: "visible" })
    const heading = page.locator("[data-step-heading]")
    const before = await heading.boundingBox()
    const open = page.locator("[data-summary-open]")
    await expect(open).toBeVisible()
    await expect(page.locator("[data-bar-total]")).not.toBeEmpty()
    await open.click()
    const sheet = page.locator("[data-summary-sheet]")
    await expect(sheet).toBeVisible()
    await expect(sheet.locator("[data-summary-total]")).toBeVisible()
    const after = await heading.boundingBox()
    expect(after?.y).toBe(before?.y)
    await page.keyboard.press("Escape")
    await expect(sheet).toBeHidden()
    await expect(open).toBeFocused()
    await noSideways(page)
  })

  test("nothing shifts: CLS at 390 and 1440, apart from the font swap", async ({ browser }) => {
    test.setTimeout(180_000)
    const date = await far()
    for (const [width, height] of [[390, 844], [1440, 900]] as const) {
      for (const lang of ["en", "fa"] as const) {
        for (const step of ["travelers", "extras", "payment"]) {
          const context = await browser.newContext({ viewport: { width, height } })
          const page: Page = await context.newPage()
          await fresh(page)
          await seedDraft(page)
          await page.addInitScript(() => {
            Object.assign(window, { shift: 0 })
            new PerformanceObserver((list) => {
              for (const entry of list.getEntries() as unknown as { hadRecentInput: boolean; value: number }[]) if (!entry.hadRecentInput) Object.assign(window, { shift: (window as unknown as { shift: number }).shift + entry.value })
            }).observe({ type: "layout-shift", buffered: true })
          })
          await visitStep(page, hrefFor("persian-heartland", date.id), step, lang)
          await page.waitForTimeout(800)
          const shift = await page.evaluate(() => (window as unknown as { shift: number }).shift)
          // Persian's font swap is the known exception, and it's all this page has: measured and reported in docs/PROGRESS.md. It moves text only, and English has none.
          expect(shift, `${step} ${lang} ${width}`).toBeLessThan(lang === "fa" ? 0.03 : 0.005)
          await context.close()
        }
      }
    }
  })

  test("axe on each step at the phone and the desktop, both directions, light and dark, with errors showing", async ({ browser }) => {
    test.setTimeout(420_000)
    const date = await far()
    for (const [width, height] of [[390, 844], [1440, 900]] as const) {
      for (const theme of ["light", "dark"] as const) {
        for (const lang of ["en", "fa"] as const) {
          const context = await browser.newContext({ viewport: { width, height } })
          const page: Page = await context.newPage()
          await fresh(page, { theme })
          await seedDraft(page)
          for (const step of ["travelers", "extras", "payment"]) {
            await visitStep(page, hrefFor("persian-heartland", date.id), step, lang)
            await axe(page, `${step} ${width} ${theme} ${lang}`)
            await noSideways(page)
          }
          await pickMethod(page, "card")
          await page.locator("[data-step-continue]").click()
          await page.locator("[data-field-error]").first().waitFor({ state: "visible" })
          await axe(page, `errors ${width} ${theme} ${lang}`)
          await context.close()
        }
      }
    }
  })
})

test.describe("every link pointing here lands right", () => {
  const landed = async (page: Page) => {
    await flow(page, "travelers").waitFor({ state: "visible" })
    await page.locator('[data-step-body="travelers"]').waitFor({ state: "visible" })
    await expect(page.locator("[data-checkout-problem]")).toHaveCount(0)
  }

  test("the tour widget, in both languages", async ({ page }) => {
    await fresh(page)
    for (const prefix of ["", "/fa"]) {
      await page.goto(`${prefix}/tours/persian-heartland`)
      const reserve = page.locator("a[data-reserve]").first()
      await reserve.waitFor({ state: "visible" })
      expect(await reserve.getAttribute("href")).toContain(`${prefix}/checkout?tour=persian-heartland`)
      await reserve.click()
      await landed(page)
    }
  })

  test("its phone bar: Reserve opens the sheet, and the sheet's link lands", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await fresh(page)
    await page.goto("/tours/persian-heartland")
    await page.locator("[data-booking-bar] [data-open-booking]").click()
    const reserve = page.locator('[role="dialog"] a[data-reserve]').first()
    await reserve.waitFor({ state: "visible" })
    await reserve.click()
    await landed(page)
  })

  test("/compare: its Book link", async ({ page }) => {
    await fresh(page)
    await page.goto("/compare?tours=persian-heartland,kyoto-autumn-colours")
    const book = page.locator("a[data-book='persian-heartland']")
    await book.waitFor({ state: "visible" })
    await page.locator("[data-col='tr-persian-heartland'] [data-pick-departure]").first().click()
    await expect(book).toHaveAttribute("href", /\/checkout\?tour=persian-heartland/)
    await book.click()
    await landed(page)
  })

  // Neither deals nor the wizard links to the checkout itself: each goes to a tour page, whose widget is the way on. So the test follows that road.
  test("deals: a deal, its tour, Reserve", async ({ page }) => {
    await fresh(page)
    await page.goto("/deals")
    await page.locator('main a[href*="/tours/"]:not([href*="?"])').first().waitFor({ state: "attached" })
    const tours = [...new Set(await page.locator('main a[href*="/tours/"]:not([href*="?"])').evaluateAll((links) => links.map((link) => link.getAttribute("href") as string)))]
    // Some deals' widgets start disabled, saying why (a family tour wants a child in the party); the first that has a link is the road.
    let href: string | null = null
    for (const tour of tours.slice(0, 8)) {
      await page.goto(tour)
      await page.locator("[data-reserve]").first().waitFor({ state: "visible" })
      href = await page.locator("a[data-reserve]").first().getAttribute("href", { timeout: 1500 }).catch(() => null)
      if (href) break
    }
    expect(href, "one of the first deals can be reserved").toBeTruthy()
    await page.goto(href as string)
    await landed(page)
  })

  test("the wizard: its last step's link, a tour, Reserve", async ({ page }) => {
    await fresh(page)
    await page.goto("/plan-a-trip")
    const next = page.locator("[data-plan-next]")
    await page.locator("[data-place='kyoto']").click()
    await next.click()
    await page.locator("[data-plan-step='when'] input[type='radio']").nth(2).check()
    await next.click()
    await next.click()
    await next.click()
    await page.locator("[data-field='budget']").fill("3000")
    await next.click()
    await page.locator("[data-plan-step='stay'] input[type='radio']").first().check()
    await next.click()
    await next.click()
    await page.locator("[data-field='name']").fill("Jane Doe")
    await page.locator("[data-field='email']").fill("jane@example.com")
    await next.click()
    await page.locator('[data-plan-success] a[href$="/tours"]').click()
    await page.waitForURL(/\/tours$/)
    const card = page.locator('main a[href*="/tours/"]:not([href*="?"])').first()
    await card.waitFor({ state: "attached" })
    await page.goto((await card.getAttribute("href")) as string)
    const reserve = page.locator("a[data-reserve]").first()
    await reserve.waitFor({ state: "visible" })
    await page.goto((await reserve.getAttribute("href")) as string)
    await landed(page)
  })

  // Pressing /gift-cards' own button is "in Tehran's time zone…" above; the words on both sides of it are "the gift path".
  test("/gift-cards: where its button goes answers, in both languages", async ({ request }) => {
    expect((await request.get("/checkout?gift=draft")).status()).toBe(200)
    expect((await request.get("/fa/checkout?gift=draft")).status()).toBe(200)
  })
})
