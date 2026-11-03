import { expect, test } from "@playwright/test"

import "../../src/lib/mock/runtime"

import { bookingsApi } from "../../src/lib/api/bookings"
import { departuresApi, destinationsApi, toursApi } from "../../src/lib/api/catalog"
import { leadsApi } from "../../src/lib/api/operations"
import { addDays, demoToday } from "../../src/lib/clock"
import { isEmail, isPhone, normalizeName, normalizePhone, parseWhole, toLatinDigits } from "../../src/lib/digits"
import { bestMonthName, monthOrder } from "../../src/lib/format"
import { COMPARE_ROWS, idOfTour, parseCompareIds, rowDiffers, slugOfTour, type CompareTour } from "../../src/lib/site/compare"
import { closesAt, dealCard, dealsFor, DEAL_KINDS, EARLY_BIRD_DAYS, FLASH_DAYS, LAST_MINUTE_DAYS, SEASONAL_MONTHS, type DealTour } from "../../src/lib/site/deals"
import { crowdLevels, parseMonth } from "../../src/lib/site/destination-page"
import { answersFromUrl, EMPTY_PLAN, firstInvalid, PLAN_STEPS, stepProblems, type PlanAnswers } from "../../src/lib/site/plan-trip"
import { BRIEFING_DAYS, bookingTimeline, normalizeRef, READY_DAYS, whoMatches } from "../../src/lib/site/track"
import { flightMinutes, greatCircleKm, VISITOR_CITIES, zoneOffsetMinutes } from "../../src/lib/site/visitor-cities"

const today = demoToday()

test.describe("digits", () => {
  test("Persian and Arabic digits, separators and mixed input all read", () => {
    expect(toLatinDigits("۰۹۱۲ ٣٤٥ 678")).toBe("0912 345 678")
    expect(parseWhole("۱۵۰٬۰۰۰٬۰۰۰")).toBe(150_000_000)
    expect(parseWhole("3,000")).toBe(3000)
    expect(parseWhole("۲")).toBe(2)
    expect(parseWhole("۱۲ نفر")).toBeNull()
    expect(parseWhole("")).toBeNull()
    expect(normalizePhone("۰۹۱۲ ۳۴۵ 67۸۹")).toBe("09123456789")
    expect(normalizePhone("+98 (912) 345-6789")).toBe("+989123456789")
    expect(isPhone("۰۹۱۲ ۳۴۵ 67۸۹")).toBe(true)
    expect(isPhone("۰۹۱۲")).toBe(false)
    expect(isEmail(" a@b.co ")).toBe(true)
    expect(isEmail("a@b")).toBe(false)
    expect(normalizeName("احمدي")).toBe(normalizeName("احمدی"))
  })
})

test.describe("destinations", () => {
  test("the crowd reading is the same line the book prices by, on every departure in the book", async () => {
    const cards = await destinationsApi.cards()
    let checked = 0
    for (const tour of await toursApi.cards()) {
      const home = cards.find((place) => place.id === tour.destinationIds[0])
      if (!home) continue
      const levels = crowdLevels(home.bestMonths)
      for (const departure of await departuresApi.forTour(tour.id)) {
        const month = Number(departure.startDate.slice(5, 7))
        expect(["low", "shoulder", "high"][levels[month - 1] as number], `${tour.slug} ${departure.startDate}`).toBe(departure.band)
        checked += 1
      }
    }
    expect(checked).toBeGreaterThan(300)
  })

  test("a Persian month and the chart's column name the same Gregorian month: Mehr is October, Esfand is March", () => {
    expect(bestMonthName("fa", 10)).toBe("مهر")
    expect(bestMonthName("fa", 3)).toBe("اسفند")
    expect(monthOrder("fa")[0]).toBe(4)
    expect(bestMonthName("fa", monthOrder("fa")[0] as number)).toBe("فروردین")
    expect(new Set(monthOrder("fa")).size).toBe(12)
    expect(new Set(monthOrder("fa").map((month) => bestMonthName("fa", month))).size).toBe(12)
    expect(parseMonth("10")).toBe(10)
    expect(parseMonth("13")).toBeNull()
  })

  test("flight times are the great circle, and a nearby place isn't a flight", () => {
    const tehran = VISITOR_CITIES.find((city) => city.id === "tehran")!
    const london = VISITOR_CITIES.find((city) => city.id === "london")!
    const km = greatCircleKm(tehran, london)
    expect(km).toBeGreaterThan(4300)
    expect(km).toBeLessThan(4500)
    expect(flightMinutes(tehran, london)).toBe(Math.round(((km / 850) * 60 + 30) / 30) * 30)
    expect(flightMinutes(tehran, { lat: 35.7, lng: 51.5 })).toBeNull()
    expect(zoneOffsetMinutes("Asia/Tehran", "2026-11-03")).toBe(210)
    expect(zoneOffsetMinutes("America/New_York", "2026-07-01")).toBe(-240)
  })
})

const dealSources = async (): Promise<DealTour[]> => {
  const cards = await toursApi.cards()
  const rows = await Promise.all(
    cards.map(async (card) => ({
      id: card.id,
      styles: card.styles,
      days: card.durationDays,
      seasonMonths: card.seasonMonths,
      sales: (await departuresApi.forTour(card.id)).filter((view) => view.salePriceCents !== null && view.seatsLeft > 0).map((view) => ({ id: view.id, start: view.startDate, price: view.priceCents, sale: view.salePriceCents as number, seats: view.seatsLeft })),
    })),
  )
  return rows.filter((row) => row.sales.length > 0) as unknown as DealTour[]
}

test.describe("deals", () => {
  test("each kind holds exactly what its rule says, against the book", async () => {
    const tours = await dealSources()
    for (const kind of DEAL_KINDS) {
      for (const view of dealsFor(tours, kind, today)) {
        const days = (Date.parse(view.sale.start) - Date.parse(today)) / 86_400_000
        expect(view.sale.seats).toBeGreaterThan(0)
        expect(days).toBeGreaterThan(0)
        if (kind === "flash") expect(days).toBeLessThanOrEqual(FLASH_DAYS)
        if (kind === "last-minute") expect(days).toBeLessThanOrEqual(LAST_MINUTE_DAYS)
        if (kind === "early-bird") expect(days).toBeGreaterThanOrEqual(EARLY_BIRD_DAYS)
        if (kind === "seasonal") expect(view.tour.seasonMonths.length).toBeLessThanOrEqual(SEASONAL_MONTHS)
        if (kind === "honeymoon") expect(view.tour.styles).toContain("honeymoon")
        if (kind === "weekend") expect(view.tour.days).toBeLessThanOrEqual(5)
      }
    }
    expect(dealsFor(tours, null, today).length).toBe(tours.length)
  })

  test("a card's numbers are the sale's, and it closes at the start of that day in the operator's zone", async () => {
    const [view] = dealsFor(await dealSources(), "early-bird", today)
    expect(view).toBeTruthy()
    const card = dealCard(view!)
    expect(card.from).toBe(view!.sale.sale)
    expect(card.was).toBe(view!.sale.price)
    expect(card.next).toBe(view!.sale.start)
    expect(card.seats).toBe(view!.sale.seats)
    expect(closesAt("2027-01-10")).toBe("2027-01-09T21:00:00.000Z")
  })

  test("no kind is ever an empty page: on any day the page's fallback has something to show", async () => {
    const tours = await dealSources()
    for (let offset = 0; offset < 30; offset += 3) {
      const day = addDays(today, offset)
      expect(dealsFor(tours, null, day).length, day).toBeGreaterThan(0)
    }
  })
})

const compareRow = (tour: Awaited<ReturnType<typeof toursApi.detail>>): CompareTour => {
  const { card, tour: core, body, departures } = tour!
  return {
    id: core.id,
    slug: core.slug,
    title: core.title.en,
    place: "",
    countryCode: card.countryCode,
    photoId: core.photoIds[0] as string,
    alt: "",
    days: core.durationDays,
    from: card.fromPriceCents,
    was: card.wasPriceCents,
    rating: card.rating,
    reviews: card.reviewCount,
    groupType: core.groupType,
    minGroup: core.minGroup,
    maxGroup: core.maxGroup,
    ageMin: core.ageMin,
    level: core.activityLevel,
    stay: core.accommodation,
    languages: core.guideLanguages,
    flights: core.includesFlights,
    guide: core.includesGuide,
    meals: core.mealsIncluded,
    instant: core.instantConfirmation,
    freeCancellation: core.freeCancellation,
    highlights: body.highlights.slice(0, 3).map((item) => item.text.en),
    departures: departures.filter((view) => view.seatsLeft > 0).slice(0, 4).map((view) => ({ id: view.id, start: view.startDate, price: view.priceCents, sale: view.salePriceCents, seats: view.seatsLeft })),
  }
}

test.describe("compare", () => {
  test("highlight differences marks exactly the rows where the book's values differ, for every pair of a set of tours", async () => {
    const slugs = ["persian-heartland", "kyoto-autumn-colours", "swiss-alps-family", "bali-slow-retreat"]
    const rows = await Promise.all(slugs.map(async (slug) => compareRow(await toursApi.detail(slug))))
    const facts: Record<string, (tour: CompareTour) => unknown> = { price: (t) => t.from, duration: (t) => t.days, group: (t) => `${t.minGroup}/${t.maxGroup}`, type: (t) => t.groupType, age: (t) => t.ageMin, level: (t) => t.level, stay: (t) => t.stay, flights: (t) => t.flights, guide: (t) => t.guide, meals: (t) => t.meals, instant: (t) => t.instant, cancellation: (t) => t.freeCancellation }
    for (const a of rows) {
      for (const b of rows) {
        for (const row of COMPARE_ROWS) {
          const fact = facts[row.id]
          if (!fact) continue
          expect(rowDiffers(row, [a, b]), `${a.slug}/${b.slug} ${row.id}`).toBe(fact(a) !== fact(b))
        }
      }
      // A tour against itself differs nowhere, and alone it has nothing to differ from.
      expect(COMPARE_ROWS.filter((row) => rowDiffers(row, [a, a]))).toEqual([])
      expect(COMPARE_ROWS.filter((row) => rowDiffers(row, [a]))).toEqual([])
    }
  })

  test("a link carries slugs or ids, each once", () => {
    expect(parseCompareIds("a, b,a,,c")).toEqual(["a", "b", "c"])
    expect(parseCompareIds(null)).toEqual([])
    expect(idOfTour("kyoto")).toBe("tr-kyoto")
    expect(idOfTour("tr-kyoto")).toBe("tr-kyoto")
    expect(slugOfTour("tr-kyoto")).toBe("kyoto")
  })
})

test.describe("track", () => {
  test("a reference reads in any case, with spaces and Persian digits", () => {
    expect(normalizeRef("trv-k7m4qz")).toBe("TRV-K7M4QZ")
    expect(normalizeRef(" trv k۷m۴qz ")).toBe("TRV-K7M4QZ")
    expect(normalizeRef("K7M4QZ")).toBe("TRV-K7M4QZ")
    expect(normalizeRef("TRV_K7M4QZ")).toBe("TRV-K7M4QZ")
  })

  test("a last name in either script, a whole name or an e-mail matches, and nothing else", () => {
    const customer = { email: "Sara.Ahmadi@example.com", name: { en: "Sara Ahmadi", fa: "سارا احمدی" } }
    expect(whoMatches("sara.ahmadi@EXAMPLE.com", { ...customer, email: customer.email.toLowerCase() })).toBe(true)
    for (const yes of ["ahmadi", "AHMADI ", "احمدی", "احمدي", "Sara Ahmadi", "سارا احمدی"]) expect(whoMatches(yes, customer), yes).toBe(true)
    for (const no of ["", "sara", "ahmad", "someone@example.com"]) expect(whoMatches(no, customer), no).toBe(false)
  })

  test("a wrong reference and a wrong name get the same answer, and a right pair finds the booking", async () => {
    const samples = await bookingsApi.trackSamples()
    expect(samples.length).toBeGreaterThanOrEqual(6)
    for (const sample of samples) expect((await bookingsApi.track(sample.ref, sample.lastName))?.ref, sample.id).toBe(sample.ref)
    const [first] = samples
    expect(await bookingsApi.track(first!.ref, "nobody")).toBeNull()
    expect(await bookingsApi.track("TRV-ZZZZZZ", first!.lastName)).toBeNull()
  })

  test("every status in the book has a sample, and every way a cancellation can end", async () => {
    const samples = await bookingsApi.trackSamples()
    for (const status of ["pending", "confirmed", "deposit_paid", "fully_paid", "completed", "cancelled"]) expect(samples.some((sample) => sample.status === status), status).toBe(true)
    for (const refund of ["pending", "completed", "rejected", "none"]) expect(samples.some((sample) => sample.refund === refund), refund).toBe(true)
  })

  test("the timeline never ticks a step past money nobody has paid", () => {
    const base = { createdOn: "2026-01-01", startDate: "2026-06-01", endDate: "2026-06-08", paidOn: [], balanceDue: "2026-04-02", today: "2026-05-30" } as const
    const states = (status: Parameters<typeof bookingTimeline>[0]["status"], paidOn: string[] = []) => Object.fromEntries(bookingTimeline({ ...base, status, paidOn }).map((step) => [step.id, step.state]))
    expect(states("pending")).toMatchObject({ requested: "done", confirmed: "now", deposit: "later", ready: "later", completed: "later" })
    expect(states("confirmed")).toMatchObject({ confirmed: "done", deposit: "now", documents: "later" })
    // Close to departure with the balance unpaid, the briefing date has passed and still isn't done.
    expect(states("deposit_paid", ["2026-02-01"])).toMatchObject({ deposit: "done", documents: "done", balance: "now", briefing: "later", ready: "later" })
    expect(states("fully_paid", ["2026-02-01", "2026-04-01"])).toMatchObject({ balance: "done", briefing: "done", ready: "now", completed: "later" })
    expect(states("completed", ["2026-02-01", "2026-04-01"])).toMatchObject({ completed: "done" })
    expect(bookingTimeline({ ...base, status: "fully_paid", paidOn: ["2026-02-01"], today: "2026-03-01" }).find((step) => step.id === "briefing")).toMatchObject({ state: "now", on: addDays(base.startDate, -BRIEFING_DAYS), expected: true })
    expect(bookingTimeline({ ...base, status: "fully_paid", paidOn: ["2026-02-01"], today: addDays(base.startDate, -READY_DAYS) }).find((step) => step.id === "ready")?.state).toBe("done")
    // A date that has already passed isn't "expected": the balance is still unpaid and the briefing's day has gone by.
    expect(bookingTimeline({ ...base, status: "deposit_paid", paidOn: ["2026-02-01"] }).find((step) => step.id === "briefing")).toMatchObject({ state: "later", on: null })
  })
})

test.describe("plan a trip", () => {
  const filled: PlanAnswers = { ...EMPTY_PLAN, places: ["kyoto"], when: "flexible", stay: "comfort", budget: "۳۰۰۰", name: "Jane Doe", email: "jane@example.com" }

  test("each step's problems, and nothing traps: every step can be answered or waved through", () => {
    expect(stepProblems("places", EMPTY_PLAN)).toEqual({ places: "places" })
    expect(stepProblems("places", { ...EMPTY_PLAN, unsure: true })).toEqual({})
    expect(stepProblems("when", EMPTY_PLAN)).toEqual({ when: "when" })
    expect(stepProblems("when", { ...EMPTY_PLAN, when: "exact" })).toEqual({ from: "exact" })
    expect(stepProblems("when", { ...EMPTY_PLAN, when: "flexible", days: "۱۰" })).toEqual({})
    expect(stepProblems("when", { ...EMPTY_PLAN, when: "flexible", days: "۹۹" })).toEqual({ days: "days" })
    expect(stepProblems("party", { ...EMPTY_PLAN, adults: "۲", children: "۰", infants: "0" })).toEqual({})
    expect(stepProblems("party", { ...EMPTY_PLAN, adults: "0" })).toEqual({ adults: "adults" })
    expect(stepProblems("party", { ...EMPTY_PLAN, adults: "۲۰", children: "۲۰" })).toEqual({ adults: "tooMany" })
    expect(stepProblems("style", EMPTY_PLAN)).toEqual({})
    expect(stepProblems("budget", EMPTY_PLAN)).toEqual({ budget: "budget" })
    expect(stepProblems("budget", { ...EMPTY_PLAN, budgetUnsure: true })).toEqual({})
    expect(stepProblems("stay", EMPTY_PLAN)).toEqual({ stay: "stay" })
    expect(stepProblems("interests", { ...EMPTY_PLAN, notes: "x".repeat(601) })).toEqual({ notes: "notes" })
    expect(stepProblems("contact", EMPTY_PLAN)).toEqual({ name: "name", email: "email" })
    expect(stepProblems("contact", { ...EMPTY_PLAN, name: "Jo", email: "a@b.co", contactBy: "whatsapp" })).toEqual({ phone: "phone" })
    expect(stepProblems("contact", { ...EMPTY_PLAN, name: "Jo", email: "a@b.co", phone: "۰۹۱۲ ۳۴۵ 67۸۹", contactBy: "whatsapp" })).toEqual({})
    expect(firstInvalid(filled)).toBeNull()
    expect(firstInvalid(EMPTY_PLAN)).toBe(0)
    expect(firstInvalid({ ...filled, stay: null })).toBe(PLAN_STEPS.indexOf("stay"))
  })

  test("a link's answers: the concierge's from isn't a date, and the console's is", () => {
    const yes = () => true
    expect(answersFromUrl(new URLSearchParams("from=concierge&note=hello"), yes, yes)).toEqual({ notes: "hello" })
    expect(answersFromUrl(new URLSearchParams("from=2027-01-01&to=2027-01-09&adults=3&ages=4,9&infants=1&style=beach,nope&maxPrice=2000&dest=kyoto"), (slug) => slug === "kyoto", (slug) => slug === "beach")).toEqual({ places: ["kyoto"], when: "exact", from: "2027-01-01", to: "2027-01-09", adults: "3", children: "2", infants: "1", styles: ["beach"], budget: "2000" })
  })

  test("a request lands as a lead row in the book, in the seeded shape, and goes to a sales designer", async () => {
    const before = (await leadsApi.list()).total
    const { lead, owner } = await leadsApi.create({
      name: "Jane Doe",
      email: "jane@example.com",
      phone: "09123456789",
      countryCode: "ir",
      destinationId: "dst-kyoto",
      valueCents: 600_000,
      travelers: 2,
      preferredMonth: 10,
      request: "Kyoto in autumn",
      brief: { destinations: ["kyoto"], when: "flexible", from: null, to: null, days: 10, adults: 2, children: 0, infants: 0, styles: [], pace: null, budget: 3000, budgetCurrency: "USD", stay: "comfort", interests: [], notes: "", contactBy: "email", city: null, locale: "en", via: "wizard", draftTourSlug: null },
    })
    expect(lead.id).toMatch(/^led-[a-z0-9]+$/)
    expect(lead.stage).toBe("new")
    expect(lead.name).toEqual({ en: "Jane Doe", fa: "Jane Doe" })
    expect(owner?.name.en).toBeTruthy()
    const after = await leadsApi.list()
    expect(after.total).toBe(before + 1)
    const row = after.items.find((item) => item.id === lead.id)
    expect(row?.brief?.budget).toBe(3000)
    const detail = await leadsApi.detail(lead.id)
    expect(detail?.destination?.slug).toBe("kyoto")
    expect(detail?.owner?.role).toBe("sales")
  })
})
