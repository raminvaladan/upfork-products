import { readFileSync } from "node:fs"

import { expect, test } from "@playwright/test"

import { readOverlay, reloadOverlayForTests, resetOverlay } from "../../src/lib/api/overlay-store"
import { accountRows, EMPTY_SLICE, type AccountSlice } from "../../src/lib/account/rows"
import { catalogFor, sliceFor } from "../../src/lib/account/slice"
import { cancelQuote, nextAction, readinessOf, statsOf, timelineOf, tripPhase, tripsOf } from "../../src/lib/account/trips"
import { addDays, diffDays } from "../../src/lib/clock"
import { buildDb, type Db } from "../../src/lib/mock/db"
import { SARA_ID } from "../../src/lib/mock/ids"
import { addBookingExtra, cancelOwnBooking, extraUnits, moveBookingDates, saveBookingTraveler } from "../../src/lib/mock/mutations"
import { applyOverlay } from "../../src/lib/mock/overlay"
import { bookingMoney, departureById } from "../../src/lib/mock/selectors/core"
import { amendSchedule, refundPct, requote } from "../../src/lib/pricing"
import type { Booking } from "../../src/lib/schemas/commerce"
import { bookingTimeline } from "../../src/lib/site/track"

const TODAY = process.env.NEXT_PUBLIC_DEMO_TODAY ?? new Date(Date.now() + 3 * 3_600_000).toISOString().slice(0, 10)

/** Sara's file as `/api/account/me` serves it, from the seed, and the catalog in English. */
const saraSlice = (db: Db): AccountSlice => sliceFor(db, SARA_ID)
const tripCatalogOf = (db: Db) => catalogFor(db, "en")

test.describe("whose trips: the session's customer, and nobody else", () => {
  test.beforeEach(() => {
    resetOverlay()
    reloadOverlayForTests()
  })

  test("another customer's booking in the overlay, or in the slice by mistake, never reaches the traveler's rows", () => {
    const db = buildDb(TODAY)
    const theirs = db.bookings.find((booking) => booking.customerId !== SARA_ID) as Booking
    const slice = saraSlice(db)
    // A file that wrongly carried someone else's booking, and an overlay that created one for them: both filtered out.
    const leaky: AccountSlice = { ...slice, bookings: [...slice.bookings, theirs] }
    const overlay = { v: 1, collections: { bookings: { created: { "TRV-ZZZZZZ": { ...theirs, id: "TRV-ZZZZZZ" } as unknown as Record<string, unknown> & { id: string } }, patched: {}, removed: [] } } }
    const rows = accountRows(leaky, overlay, SARA_ID)
    expect(rows.bookings.map((booking) => booking.customerId)).toEqual(rows.bookings.map(() => SARA_ID))
    expect(rows.bookings.some((booking) => booking.id === theirs.id || booking.id === "TRV-ZZZZZZ")).toBe(false)
    expect(rows.bookings).toHaveLength(slice.bookings.length)
  })

  test("an account made in this browser has only its overlay rows; Sara's file isn't read for it", () => {
    const rows = accountRows(EMPTY_SLICE, { v: 1, collections: {} }, "cus-vabc123")
    expect(rows.bookings).toEqual([])
    expect(rows.customer).toBeNull()
  })

  test("a cancellation through the overlay reads the same in the account as in the book", () => {
    const db = buildDb(TODAY)
    const next = db.bookings.find((booking) => booking.customerId === SARA_ID && booking.startDate > TODAY) as Booking
    cancelOwnBooking(db, next.id, SARA_ID, { en: "My plans changed", fa: "برنامه‌ام عوض شد" })
    const live = applyOverlay(db, readOverlay())
    const rows = accountRows(saraSlice(db), readOverlay(), SARA_ID)
    const mine = rows.bookings.find((booking) => booking.id === next.id) as Booking
    expect(mine.status).toBe("cancelled")
    expect(bookingMoney(rows, mine)).toEqual(bookingMoney(live, live.bookings.find((booking) => booking.id === next.id) as Booking))
    expect(rows.refunds.filter((refund) => refund.bookingId === next.id)).toHaveLength(live.refunds.filter((refund) => refund.bookingId === next.id).length)
  })

  test("the mutations refuse another customer's booking as not found", () => {
    const db = buildDb(TODAY)
    const theirs = db.bookings.find((booking) => booking.customerId !== SARA_ID && booking.startDate > TODAY && booking.status !== "cancelled") as Booking
    expect(() => cancelOwnBooking(db, theirs.id, SARA_ID, { en: "x", fa: "x" })).toThrow(/booking/)
    expect(() => addBookingExtra(db, theirs.id, SARA_ID, "ext-insurance-basic")).toThrow(/booking/)
    expect(readOverlay().collections.bookings).toBeUndefined()
  })
})

test.describe("a booked price, changed: one function for the preview and the booking", () => {
  test.beforeEach(() => {
    resetOverlay()
    reloadOverlayForTests()
  })

  test("re-pricing a booking with no change gives back its own total, to the cent, for every booking in the book", () => {
    const db = buildDb(TODAY)
    const units = extraUnits(db)
    const off = db.bookings.filter((booking) => requote(booking.lines, units).totalCents !== booking.totalCents).map((booking) => booking.id)
    expect(off).toEqual([])
  })

  test("a schedule after a change always adds up to the new total, keeps what's paid, and turns an overpayment into a refund", () => {
    const schedule = [
      { kind: "deposit" as const, dueDate: "2026-08-14", amountCents: 147_150 },
      { kind: "balance" as const, dueDate: "2026-11-16", amountCents: 441_450 },
    ]
    const dearer = amendSchedule(schedule, 147_150, 620_000, "2026-11-06")
    expect(dearer.schedule.reduce((sum, item) => sum + item.amountCents, 0)).toBe(620_000)
    expect(dearer.schedule[0]).toEqual(schedule[0])
    expect(dearer.refundCents).toBe(0)
    const cheaper = amendSchedule(schedule, 147_150, 500_000, "2026-11-06")
    expect(cheaper.schedule.reduce((sum, item) => sum + item.amountCents, 0)).toBe(500_000)
    const below = amendSchedule(schedule, 588_600, 500_000, "2026-11-06")
    expect(below).toEqual({ schedule: [{ kind: "full", dueDate: "2026-08-14", amountCents: 500_000 }], refundCents: 88_600 })
    const paidUp = amendSchedule(schedule, 588_600, 600_000, "2026-11-20")
    expect(paidUp.schedule.at(-1)).toEqual({ kind: "balance", dueDate: "2026-11-20", amountCents: 11_400 })
    const late = amendSchedule(schedule, 147_150, 600_000, "2026-11-20")
    expect(late.schedule.at(-1)?.dueDate).toBe("2026-11-20")
  })

  test("an extra, a traveler and a new date: the booking ends with exactly the total the preview computed", () => {
    const db = buildDb(TODAY)
    const booking = db.bookings.find((item) => item.customerId === SARA_ID && item.startDate > TODAY) as Booking
    const units = extraUnits(db)
    const transfer = db.extras.find((extra) => extra.id === "ext-transfer-airport-private")
    expect(transfer).toBeDefined()
    const preview = requote(booking.lines, units, { addExtras: [{ id: transfer!.id, name: transfer!.name, priceCents: transfer!.priceCents, unit: transfer!.unit }] })
    const added = addBookingExtra(db, booking.id, SARA_ID, transfer!.id)
    expect(added.booking.totalCents).toBe(preview.totalCents)
    expect(added.booking.schedule.reduce((sum, item) => sum + item.amountCents, 0)).toBe(preview.totalCents)

    const after = applyOverlay(db, readOverlay())
    const now = after.bookings.find((item) => item.id === booking.id) as Booking
    const adultPreview = requote(now.lines, units, { adults: now.adults + 1 })
    const traveler = saveBookingTraveler(after, booking.id, SARA_ID, { save: false, name: { en: "Leila Ahmadi", fa: "لیلا احمدی" }, kind: "adult", relationship: "friend", gender: "female", dateOfBirth: "1992-03-04", nationality: "ir", passport: { masked: "•••• 1234", expiry: "2032-01-01" }, dietary: [], medicalFlag: false, accessibilityFlag: false })
    expect(traveler.booking.totalCents).toBe(adultPreview.totalCents)
    expect(traveler.booking.adults).toBe(now.adults + 1)
    expect(traveler.booking.travelerIds).toContain(traveler.traveler.id)

    const third = applyOverlay(db, readOverlay())
    const current = third.bookings.find((item) => item.id === booking.id) as Booking
    const other = third.departures.find((departure) => departure.tourId === booking.tourId && departure.id !== booking.departureId && departure.startDate > TODAY && (departureById(third, departure.id)?.seatsLeft ?? 0) >= current.adults + current.children + current.infants)
    if (other) {
      const datePreview = requote(current.lines, units, { unitPriceCents: other.salePriceCents ?? other.priceCents })
      const moved = moveBookingDates(third, booking.id, SARA_ID, other.id)
      expect(moved.booking.totalCents).toBe(datePreview.totalCents)
      expect(moved.booking.startDate).toBe(other.startDate)
    }
  })
})

test.describe("cancelling: the refund is refundPct, in every tier", () => {
  test("the calculator gives what cancelBooking refunds, on a date in each tier of both policies", () => {
    for (const free of [false, true]) {
      const paid = 147_150
      const days = free ? [30, 7, 3] : [75, 45, 10]
      for (const before of days) {
        const trip = { booking: { startDate: addDays(TODAY, before) } as Booking, money: { paidCents: paid } as ReturnType<typeof bookingMoney>, tour: { freeCancellation: free } as never }
        const quote = cancelQuote(trip, TODAY)
        expect(quote.daysBefore).toBe(before)
        expect(quote.pct).toBe(refundPct(before, free))
        expect(quote.refundCents).toBe(quote.pct > 0 ? Math.round((paid * quote.pct) / 100) : 0)
        expect(quote.refundCents + quote.keptCents).toBe(paid)
      }
    }
    expect([75, 45, 10].map((before) => refundPct(before, false))).toEqual([90, 50, 0])
  })

  test("cancelling Sara's next trip refunds what the calculator said and moves it to Cancelled", () => {
    resetOverlay()
    reloadOverlayForTests()
    const db = buildDb(TODAY)
    const slice = saraSlice(db)
    const catalog = tripCatalogOf(db)
    const before = tripsOf(accountRows(slice, readOverlay(), SARA_ID), catalog, TODAY).find((trip) => trip.phase === "upcoming")
    expect(before).toBeDefined()
    const quote = cancelQuote(before!, TODAY)
    const result = cancelOwnBooking(db, before!.booking.id, SARA_ID, { en: "Work", fa: "کار" })
    expect(result.refund?.amountCents ?? 0).toBe(quote.refundCents)
    const after = tripsOf(accountRows(slice, readOverlay(), SARA_ID), catalog, TODAY).find((trip) => trip.booking.id === before!.booking.id)
    expect(after?.phase).toBe("cancelled")
  })
})

test.describe("what a trip means", () => {
  test("phases, the next action, the checklist and the status line come from the rows, and the line is track-booking's own", () => {
    resetOverlay()
    reloadOverlayForTests()
    const db = buildDb(TODAY)
    const trips = tripsOf(accountRows(saraSlice(db), readOverlay(), SARA_ID), tripCatalogOf(db), TODAY)
    expect(trips.filter((trip) => trip.phase === "past")).toHaveLength(6)
    const next = trips.find((trip) => trip.phase === "upcoming")!
    expect(tripPhase(next.booking, TODAY)).toBe("upcoming")
    expect(nextAction(next, TODAY)).toMatchObject({ id: "pay", tab: "payments", cents: next.money.dueCents })
    const items = readinessOf(next, TODAY)
    expect(items.map((item) => item.id)).toEqual(["passports", "named", "dietary", "insurance", "balance", "documents", "packing"])
    expect(items.find((item) => item.id === "insurance")?.done).toBe(true)
    expect(items.find((item) => item.id === "balance")?.done).toBe(false)
    const line = timelineOf(next, TODAY)
    const paidOn = next.payments.filter((payment) => payment.status === "succeeded").map((payment) => payment.createdAt.slice(0, 10))
    expect(line).toEqual(bookingTimeline({ status: next.booking.status, createdOn: next.booking.createdAt.slice(0, 10), startDate: next.booking.startDate, endDate: next.booking.endDate, paidOn, balanceDue: line.find((step) => step.id === "balance")?.on ?? null, today: TODAY }))
    const unreviewed = trips.find((trip) => trip.phase === "past" && !trip.review)
    expect(unreviewed && nextAction(unreviewed, TODAY).id).toBe("review")
    expect(diffDays(TODAY, next.booking.startDate)).toBeGreaterThan(0)
  })

  test("the overview's numbers are counted: completed trips, their countries and nights, and the reward rows", () => {
    resetOverlay()
    reloadOverlayForTests()
    const db = buildDb(TODAY)
    const rows = accountRows(saraSlice(db), readOverlay(), SARA_ID)
    const stats = statsOf(tripsOf(rows, tripCatalogOf(db), TODAY), rows)
    expect(stats.trips).toBe(6)
    expect(stats.points).toBe(rows.rewards.reduce((sum, event) => sum + event.points, 0))
    expect(stats.series.trips).toEqual([1, 2, 3, 4, 5, 6])
    expect(stats.series.countries.at(-1)).toBe(stats.countries)
    expect(stats.series.nights.at(-1)).toBe(stats.nights)
  })
})

test.describe("the account shell", () => {
  test("the folded sidebar is read before the first paint, from a key the storage notice lists", () => {
    const boot = readFileSync("src/config/theme.ts", "utf8")
    expect(boot).toContain("accountRail")
    expect(boot).toContain('d.setAttribute("data-account-rail","")')
  })
})
