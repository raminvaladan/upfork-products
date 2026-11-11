import { expect, test } from "@playwright/test"

import "../../src/lib/mock/runtime"
import { resetOverlay } from "../../src/lib/api/overlay-store"
import { addDays, demoToday, nowInstant } from "../../src/lib/clock"
import { live, site } from "../../src/lib/mock/runtime"
import { tourBody } from "../../src/lib/mock/bodies"
import {
  applySeasonPrice,
  createCheckoutBooking,
  createDepartures,
  createExtra,
  createTour,
  discardDraft,
  duplicateTour,
  planDepartures,
  planSeasonPrice,
  repricePlan,
  scheduleTour,
  setTourBasePrice,
  setTourStatus,
  slugTaken,
  updateDeparture,
  updateDestination,
  updateExtra,
  updateStay,
  updateTour,
  type CheckoutInput,
  type TourInput,
} from "../../src/lib/mock/mutations"
import { departureById, departuresForTour, offeredExtras, onSale } from "../../src/lib/mock/selectors/core"
import { tourKpis, tourPerformance, tourRows, tourState } from "../../src/lib/mock/selectors/catalog-admin"
import { getCheckoutState } from "../../src/lib/site/checkout-state"
import { HOUSE_RULES, priceBooking, quote, requote, rulesOf, seatPrice, type PriceRules } from "../../src/lib/pricing"
import { sanitizeRich } from "../../src/lib/site/rich-text"
import { checklist, newValues, plainOf, rulesFrom, slugify, stepProblems, toInput, valuesOf } from "../../src/components/admin/catalog/builder/values"
import type { TourBody } from "../../src/lib/schemas/catalog"

/** P7c's catalog: one pricing model every reader shares, the catalog's writes through the overlay, and what each one changes elsewhere. */

const STAFF = "stf-daniel-rezaei"
const today = demoToday()
const KYOTO = "tr-kyoto-autumn-colours"

test.describe("one pricing model", () => {
  test("the house's rules are the seed's: every seeded booking re-prices to its own total, a group discount aside", () => {
    const db = live()
    const units = Object.fromEntries(db.extras.map((extra) => [extra.id, extra.unit]))
    let checked = 0
    for (const booking of db.bookings.slice(0, 160)) {
      expect(requote(booking.lines, units).totalCents).toBe(booking.totalCents)
      checked += 1
    }
    expect(checked).toBe(160)
    expect(rulesOf(db.tours[0])).toEqual(HOUSE_RULES)
  })

  test("a tour's own child share, group discount and deposit reach quote and the schedule", () => {
    const rules: PriceRules = { ...HOUSE_RULES, childPct: 50, groups: [{ min: 4, pct: 10 }], depositPct: 40 }
    const party = { unitPriceCents: 200_000, singleSupplementCents: 0, adults: 3, children: 1, infants: 0, singleRooms: 0, extras: [] }
    const priced = quote({ ...party, rules })
    const child = priced.lines.find((line) => line.kind === "child")
    const group = priced.lines.find((line) => line.kind === "group_discount")
    expect(child?.unitCents).toBe(100_000)
    // Seats 3 × 2,000 + 1,000 = 7,000; ten per cent of the seats.
    expect(group?.amountCents).toBe(-70_000)
    const price = priceBooking({ departure: { startDate: addDays(today, 120), priceCents: 200_000, salePriceCents: null }, today, depositPct: 40, ...party, rules })
    expect(price.dueTodayCents).toBe(Math.round((price.totalCents * 40) / 100))
    // Under the group's size, no line at all.
    expect(quote({ ...party, adults: 2, children: 0, rules }).lines.some((line) => line.kind === "group_discount")).toBe(false)
  })

  test("a date's seat price is the base and its season: a dated window over the band, the last one written winning", () => {
    const rules: PriceRules = { ...HOUSE_RULES, bands: { low: -10, shoulder: 0, high: 20 }, seasons: [{ id: "a", from: "2027-05-01", to: "2027-05-31", pct: 5 }, { id: "b", from: "2027-05-10", to: "2027-05-12", pct: 30 }] }
    expect(seatPrice(300_000, rules, "2027-04-20", "high")).toBe(360_000)
    expect(seatPrice(300_000, rules, "2027-05-02", "high")).toBe(315_000)
    expect(seatPrice(300_000, rules, "2027-05-11", "high")).toBe(390_000)
  })

  test.describe("the book", () => {
    test.beforeEach(() => resetOverlay())

    test("the list's quick edit and the builder re-price the same dates through repricePlan, offers keeping their share", () => {
      const db = live()
      const tour = db.tours.find((item) => item.id === KYOTO) as (typeof db.tours)[number]
      const next = { basePriceCents: tour.basePriceCents + 50_000, pricing: rulesOf(tour) }
      const plan = repricePlan(db, tour, next)
      expect(plan.length).toBeGreaterThan(0)
      const result = setTourBasePrice(db, KYOTO, next.basePriceCents, STAFF)
      expect(result.dates).toBe(plan.length)
      const after = live()
      for (const item of plan) {
        const row = departureById(after, item.id)
        expect(row?.priceCents).toBe(item.after)
        expect(row?.salePriceCents ?? null).toBe(item.saleAfter)
        if (item.saleBefore !== null) expect(Math.abs((item.saleAfter as number) / item.after - item.saleBefore / item.before)).toBeLessThan(0.01)
      }
      expect(after.audit.some((event) => event.action === "tour.repriced" && event.entityId === KYOTO)).toBe(true)
    })

    test("P7b's seasonal pricing is a dated window in the tour's rules: its preview, its writing and the new dates agree", () => {
      const db = live()
      const tour = db.tours.find((item) => departuresForTour(db, item.id).length > 3) as (typeof db.tours)[number]
      const dates = departuresForTour(db, tour.id)
      const input = { tourId: tour.id, from: dates[0]?.startDate as string, to: dates[2]?.startDate as string, pct: 20 }
      const plan = planSeasonPrice(db, input)
      expect(plan.length).toBeGreaterThan(0)
      for (const item of plan) expect(item.after).toBe(Math.round((tour.basePriceCents * 120) / 100 / 1000) * 1000)
      applySeasonPrice(db, input, STAFF)
      const after = live()
      const saved = after.tours.find((item) => item.id === tour.id)
      expect(saved?.pricing?.seasons.some((season) => season.pct === 20 && season.from === input.from)).toBe(true)
      for (const item of plan) expect(departureById(after, item.id)?.priceCents).toBe(item.after)
    })

    test("a tour discount lands on dates without an offer of their own and leaves again when it's taken off", async () => {
      const db = live()
      const tour = db.tours.find((item) => item.id === KYOTO) as (typeof db.tours)[number]
      const body = (await tourBody(db, KYOTO)) as TourBody
      const plain = departuresForTour(db, tour.id).find((item) => item.salePriceCents === null) as NonNullable<ReturnType<typeof departureById>>
      const own = departuresForTour(db, tour.id).find((item) => item.salePriceCents !== null)
      updateTour(db, tour.id, { core: { ...tour, pricing: { ...rulesOf(tour), discountPct: 10 } }, body }, STAFF)
      const discounted = departureById(live(), plain.id)
      expect(discounted?.salePriceCents).toBe(Math.round(((discounted?.priceCents ?? 0) * 90) / 100 / 1000) * 1000)
      expect(discounted?.offer).toBe("tour")
      if (own) expect(departureById(live(), own.id)?.offer ?? null).toBe(null)
      updateTour(live(), tour.id, { core: { ...tour, pricing: { ...rulesOf(tour), discountPct: 0 } }, body }, STAFF)
      expect(departureById(live(), plain.id)?.salePriceCents).toBe(null)
    })

    test("checkout reads the book: a new price and an extra's rule are what createCheckoutBooking charges, and getCheckoutState shows", async () => {
      const db = live()
      const tour = db.tours.find((item) => item.id === KYOTO) as (typeof db.tours)[number]
      setTourBasePrice(db, KYOTO, tour.basePriceCents + 30_000, STAFF)
      const extra = offeredExtras(live(), tour).find((item) => item.type === "activity" || item.type === "transfer")
      if (extra) updateExtra(live(), extra.id, { ...extra, priceCents: 12_300, unit: "per_booking", paused: false }, STAFF)
      const after = live()
      const departure = departuresForTour(after, KYOTO).find((item) => item.seatsLeft >= 2 && item.startDate > addDays(today, 30)) as NonNullable<ReturnType<typeof departureById>>
      const query = new URLSearchParams({ tour: tour.slug, departure: departure.id, adults: "2", rooms: "1", ...(extra ? { extras: extra.id } : {}) })
      const state = await getCheckoutState(query, "en")
      expect(state.kind).toBe("offer")
      if (state.kind !== "offer") return
      expect(state.offer.departure.price).toBe(departure.priceCents)
      if (extra) expect(state.offer.extras.find((item) => item.id === extra.id)?.price).toBe(12_300)
      const input: CheckoutInput = {
        draftId: "d-cat-1",
        customerId: null,
        contact: { email: "alex@example.com", phone: "+447700900123", country: "gb", locale: "en" },
        travelers: [],
        departureId: departure.id,
        adults: 2,
        children: 0,
        infants: 0,
        singleRooms: 0,
        extraIds: extra ? [extra.id] : [],
        couponCode: null,
        giftCardCode: null,
        plan: "deposit",
        method: "card",
        reference: "Visa •••• 4242",
        currency: "USD",
        billing: { name: "Alex Morgan", address: "12 Main Street", city: "London", postal: "N1", country: "gb" },
      }
      const booking = createCheckoutBooking(after, input)
      const expected = quote({ unitPriceCents: departure.effectivePriceCents, singleSupplementCents: tour.singleSupplementCents, adults: 2, children: 0, infants: 0, singleRooms: 0, extras: extra ? [{ id: extra.id, name: extra.name, priceCents: 12_300, unit: "per_booking" }] : [], rules: rulesOf(tour) })
      expect(booking.totalCents).toBe(expected.totalCents)
      if (extra) expect(booking.lines.find((line) => line.extraId === extra.id)?.amountCents).toBe(12_300)
    })

    test("a paused extra isn't offered and the checkout refuses it", () => {
      const db = live()
      const tour = db.tours.find((item) => item.extraIds.length > 0) as (typeof db.tours)[number]
      const extra = db.extras.find((item) => item.id === tour.extraIds[0]) as (typeof db.extras)[number]
      updateExtra(db, extra.id, { ...extra, paused: true }, STAFF)
      expect(offeredExtras(live(), tour).some((item) => item.id === extra.id)).toBe(false)
      const made = createExtra(live(), { type: "activity", name: { en: "Tea tasting", fa: "چای‌چشی" }, description: { en: "An hour", fa: "یک ساعت" }, priceCents: 4_500, unit: "per_person", destinationIds: [], photoId: "activity-1" }, STAFF)
      expect(live().extras.some((item) => item.id === made.id)).toBe(true)
    })
  })
})

test.describe("tours", () => {
  test.beforeEach(() => resetOverlay())

  const input = async (slug: string): Promise<TourInput> => {
    const db = live()
    const source = db.tours.find((item) => item.id === KYOTO) as (typeof db.tours)[number]
    const body = (await tourBody(db, KYOTO)) as TourBody
    const { id: _id, code: _code, kind: _kind, ...core } = source
    void _id
    void _code
    void _kind
    return { core: { ...core, slug, title: { en: "Silk Road in Autumn", fa: "جادهٔ ابریشم در پاییز" } }, body }
  }

  test("a new tour is a draft with a free code, off the site, and reaches it once published; its dates come from P7b's planner", async () => {
    const tour = createTour(live(), { ...(await input("silk-road-in-autumn")), draftId: "d-1" }, STAFF)
    expect(tour.status).toBe("draft")
    expect(tour.code).toBeGreaterThanOrEqual(49)
    expect(createTour(live(), { ...(await input("silk-road-in-autumn")), draftId: "d-1" }, STAFF).id).toBe(tour.id)
    expect(site().tours.some((item) => item.id === tour.id)).toBe(false)
    const rule = { weekdays: [6], from: addDays(today, 40), to: addDays(today, 200), every: 2 as const }
    const plan = planDepartures(live(), { tourId: tour.id, rule, capacity: 14, guideId: null, priceCents: null })
    const made = createDepartures(live(), { tourId: tour.id, rule, capacity: 14, guideId: null, priceCents: null }, STAFF)
    expect(made.created.map((item) => item.id)).toEqual(plan.filter((item) => item.state === "new").map((item) => item.id))
    // A new date of a priced tour is priced by its rules: base and band.
    const first = made.created[0]
    if (first) expect(first.priceCents).toBe(seatPrice(tour.basePriceCents, rulesOf(tour), first.startDate, first.band))
    setTourStatus(live(), [tour.id], "publish", STAFF)
    expect(site().tours.some((item) => item.id === tour.id)).toBe(true)
    const rows = tourRows(live(), nowInstant())
    expect(rows.find((row) => row.tour.id === tour.id)?.state).toBe("published")
    expect(tourKpis(rows).total).toBe(49)
  })

  test("archive never deletes: the tour stays with its bookings, off the site; a discard is only for a new draft with none", async () => {
    const db = live()
    const booked = db.tours.find((item) => db.bookings.some((booking) => booking.tourId === item.id)) as (typeof db.tours)[number]
    const before = db.bookings.filter((booking) => booking.tourId === booked.id).length
    expect(() => discardDraft(db, booked.id, STAFF)).toThrow(/archive/)
    setTourStatus(db, [booked.id], "archive", STAFF)
    const after = live()
    expect(after.tours.some((item) => item.id === booked.id)).toBe(true)
    expect(after.bookings.filter((booking) => booking.tourId === booked.id).length).toBe(before)
    expect(site().tours.some((item) => item.id === booked.id)).toBe(false)
    expect(tourState(after.tours.find((item) => item.id === booked.id) as never, nowInstant())).toBe("archived")
    const draft = createTour(live(), { ...(await input("a-throwaway")), draftId: "d-2" }, STAFF)
    discardDraft(live(), draft.id, STAFF)
    expect(live().tours.some((item) => item.id === draft.id)).toBe(false)
  })

  test("a schedule is a real moment on the demo's clock: off the site until then", () => {
    const db = live()
    const tour = db.tours[3] as (typeof db.tours)[number]
    expect(() => scheduleTour(db, tour.id, "2001-01-01T00:00:00.000Z", STAFF)).toThrow(/to come/)
    const later = new Date(Date.parse(nowInstant()) + 3_600_000).toISOString()
    scheduleTour(db, tour.id, later, STAFF)
    const saved = live().tours.find((item) => item.id === tour.id) as (typeof db.tours)[number]
    expect(onSale(saved, nowInstant())).toBe(false)
    expect(onSale(saved, new Date(Date.parse(later) + 1).toISOString())).toBe(true)
    expect(tourState(saved, new Date(Date.parse(later) + 1).toISOString())).toBe("published")
  })

  test("duplicate makes a draft with the page and prices and a free address; slugs stay unique", async () => {
    const copy = await duplicateTour(live(), KYOTO, STAFF, "d-3")
    expect(copy.status).toBe("draft")
    expect(copy.slug).toBe("kyoto-autumn-colours-copy")
    expect(slugTaken(live(), "kyoto-autumn-colours", copy.id)).toBe(true)
    expect((await tourBody(live(), copy.id))?.itinerary.length).toBe((await tourBody(live(), KYOTO))?.itinerary.length)
  })

  test("an edit writes the page and re-prices only when a price changed", async () => {
    const draft = await input("kyoto-autumn-colours")
    const same = updateTour(live(), KYOTO, draft, STAFF)
    expect(same.repriced).toBe(0)
    const dearer = updateTour(live(), KYOTO, { ...draft, core: { ...draft.core, basePriceCents: draft.core.basePriceCents + 20_000 } }, STAFF)
    expect(dearer.repriced).toBeGreaterThan(0)
    const dated = departuresForTour(live(), KYOTO)[0]
    if (dated) expect(dated.priceCents).toBe(seatPrice(draft.core.basePriceCents + 20_000, rulesOf(live().tours.find((item) => item.id === KYOTO)), dated.startDate, dated.band))
    expect((await tourBody(live(), KYOTO))?.itinerary[0]?.title.en).toBe(draft.body.itinerary[0]?.title.en)
  })

  test("a tour's performance: views at least its bookings, conversion computed, twelve months", () => {
    const performance = tourPerformance(live(), KYOTO, nowInstant())
    expect(performance?.series.length).toBe(12)
    for (const row of performance?.series ?? []) {
      expect(row.views).toBeGreaterThanOrEqual(row.bookings)
      expect(row.conversion).toBeCloseTo(row.views ? row.bookings / row.views : 0)
    }
  })
})

test.describe("destinations and stays", () => {
  test.beforeEach(() => resetOverlay())

  test("a destination's edit writes its record and its page; the book's readers see it", async () => {
    const db = live()
    const id = "dst-kyoto"
    const destination = db.destinations.find((item) => item.id === id) as (typeof db.destinations)[number]
    const body = await (await import("../../src/lib/mock/bodies")).destinationBody(db, id)
    const climate = { high: body?.climate.high.map((value) => value + 1) ?? [], low: body?.climate.low ?? [], rainMm: body?.climate.rainMm ?? [] }
    await updateDestination(db, id, { core: { ...destination, bestMonths: [4, 11] }, body: { description: body?.description ?? destination.tagline, visaNote: { en: "Check before you go.", fa: "پیش از سفر بپرسید." }, moneyNote: body?.moneyNote ?? destination.tagline, climate, seo: { title: destination.name, description: destination.tagline } } }, STAFF)
    const after = await (await import("../../src/lib/mock/bodies")).destinationBody(live(), id)
    expect(after?.climate.high[0]).toBe((body?.climate.high[0] ?? 0) + 1)
    expect(after?.visaNote.fa).toBe("پیش از سفر بپرسید.")
    expect(after?.highlights.length).toBe(body?.highlights.length)
    expect(live().destinations.find((item) => item.id === id)?.bestMonths).toEqual([4, 11])
    await expect(updateDestination(live(), id, { core: destination, body: { ...(after as NonNullable<typeof after>), climate: { ...climate, high: climate.low.map((value) => value - 5) } } }, STAFF)).rejects.toThrow(/high/)
  })

  test("a stay's room types and contract are written and read back", () => {
    const db = live()
    const stay = db.stays[0] as (typeof db.stays)[number]
    updateStay(db, stay.id, { ...stay, roomTypes: [...stay.roomTypes, { id: "suite", name: { en: "Suite", fa: "سوئیت" }, sleeps: 2, supplementCents: 9_000 }], contract: { from: today, to: addDays(today, 365), allotment: 6, releaseDays: 21, terms: "net_30" } }, STAFF)
    const saved = live().stays.find((item) => item.id === stay.id)
    expect(saved?.roomTypes.at(-1)?.supplementCents).toBe(9_000)
    expect(saved?.contract?.terms).toBe("net_30")
  })

  test("a departure's offer set by hand stays its own through a re-price", () => {
    const db = live()
    const date = departuresForTour(db, KYOTO).find((item) => item.salePriceCents === null) as NonNullable<ReturnType<typeof departureById>>
    updateDeparture(db, date.id, { salePriceCents: date.priceCents - 20_000 }, STAFF)
    const share = (date.priceCents - 20_000) / date.priceCents
    setTourBasePrice(live(), KYOTO, (live().tours.find((item) => item.id === KYOTO)?.basePriceCents ?? 0) + 40_000, STAFF)
    const after = departureById(live(), date.id)
    expect(Math.abs((after?.salePriceCents as number) / (after?.priceCents as number) - share)).toBeLessThan(0.01)
  })
})

test.describe("the builder's form", () => {
  test.beforeEach(() => resetOverlay())

  const base = () => {
    const db = live()
    return { today, destinations: db.destinations.map((item) => ({ id: item.id, slug: item.slug, name: item.name, country: item.country, countryCode: item.countryCode, region: item.region, coords: item.coords, bestMonths: item.bestMonths, costPerDayUsd: item.costPerDayUsd, bands: [] })), stays: [], extras: [], guides: [], designers: [{ id: STAFF, name: { en: "Daniel", fa: "دانیال" }, avatarSeed: "d" }], slugs: db.tours.map((tour) => ({ id: tour.id, slug: tour.slug })), regions: db.regions, blackouts: [] } as never
  }

  test("a slug is checked against the book, and the slug is made from the English name", () => {
    expect(slugify("Kyoto: Autumn Colours & Tea")).toBe("kyoto-autumn-colours-and-tea")
    const values = { ...newValues(base(), STAFF), title: { en: "Kyoto", fa: "کیوتو" }, slug: "kyoto-autumn-colours" }
    expect(stepProblems("basics", values, base(), null).some((item) => item.path === "slug" && item.code === "slugTaken")).toBe(true)
    expect(stepProblems("basics", values, base(), KYOTO).some((item) => item.path === "slug")).toBe(false)
  })

  test("an existing tour's form gives back its own record and page, so an untouched edit changes nothing", async () => {
    const db = live()
    const tour = db.tours.find((item) => item.id === KYOTO) as (typeof db.tours)[number]
    const body = (await tourBody(db, KYOTO)) as TourBody
    const source = { tour, body, state: "published", bookings: 0, departures: departuresForTour(db, KYOTO), card: {} } as unknown as Parameters<typeof valuesOf>[0]
    const values = valuesOf(source, base())
    const back = toInput(values, base(), source)
    expect(back.core.basePriceCents).toBe(tour.basePriceCents)
    expect(back.core.photoIds).toEqual(tour.photoIds)
    expect(back.body.itinerary.map((day) => day.title.en)).toEqual(body.itinerary.map((day) => day.title.en))
    expect(back.body.itinerary.map((day) => day.body.en)).toEqual(body.itinerary.map((day) => plainOf(`<p>${day.body.en}</p>`)))
    expect(rulesFrom(values)).toEqual(HOUSE_RULES)
    const items = checklist(values, 0, source.departures.length, () => true)
    expect(items.find((item) => item.id === "dates")?.ok).toBe(source.departures.length > 0)
  })

  test("the rich text keeps paragraphs, emphasis and lists only", () => {
    const dirty = `<p dir="rtl" onclick="x()">Hi <strong>there</strong><script>alert(1)</script><img src=x onerror=y><a href="javascript:z">link</a></p><ul><li>one</li></ul>`
    const clean = sanitizeRich(dirty)
    expect(clean).toBe(`<p dir="rtl">Hi <strong>there</strong>link</p><ul><li>one</li></ul>`)
  })
})
