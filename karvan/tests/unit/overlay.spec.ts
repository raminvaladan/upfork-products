import { expect, test } from "@playwright/test"

import { checkInvariants } from "../../scripts/seed/invariants"
import { bookingsApi, reviewsApi } from "../../src/lib/api/bookings"
import { departuresApi } from "../../src/lib/api/catalog"
import { ApiError } from "../../src/lib/api/errors"
import { reportsApi, resetDemoData } from "../../src/lib/api/operations"
import { hasOverlayChanges, isPersistent, OVERLAY_KEY, OVERLAY_VERSION, parseOverlay, readOverlay, reloadOverlayForTests } from "../../src/lib/api/overlay-store"
import { addDays } from "../../src/lib/clock"
import { live } from "../../src/lib/mock/runtime"
import { netRevenue, tourStats, upcomingDepartures } from "../../src/lib/mock/selectors/core"
import { funnel, rangeOfLastDays } from "../../src/lib/mock/selectors/dashboard"

// The overlay in a stand-in browser: a real Storage shape on a stand-in window, with what a browser can do to it.

const TODAY = "2026-11-02"

type FakeStore = Map<string, string>

function installWindow(options: { store?: FakeStore; blockedGetter?: boolean; failingWrites?: boolean } = {}) {
  const store = options.store ?? new Map<string, string>()
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (options.failingWrites) throw new DOMException("QuotaExceededError")
      store.set(key, value)
    },
    removeItem: (key: string) => void store.delete(key),
  }
  const fakeWindow = {
    addEventListener() {},
    removeEventListener() {},
    get localStorage() {
      if (options.blockedGetter) throw new DOMException("SecurityError")
      return storage
    },
  }
  Object.assign(globalThis, { window: fakeWindow })
  reloadOverlayForTests()
  // The stand-in window would turn on the simulated network; these tests don't need to wait for it.
  return store
}

test.describe.configure({ mode: "serial" })

test.beforeAll(() => {
  process.env.NEXT_PUBLIC_DEMO_TODAY = TODAY
  process.env.NEXT_PUBLIC_DEMO_LATENCY = "0-0"
})

test.afterEach(() => {
  delete (globalThis as { window?: unknown }).window
  reloadOverlayForTests()
})

/** A real upcoming departure with room, for a booking. */
function roomyDeparture() {
  return upcomingDepartures(live()).find((view) => view.seatsLeft >= 6 && view.startDate > addDays(TODAY, 90)) as ReturnType<typeof upcomingDepartures>[number]
}

const newBooking = (departureId: string, adults = 2) => ({
  customerId: "cus-sara-ahmadi",
  departureId,
  adults,
  children: 0,
  infants: 0,
  travelerIds: ["trv-sara"],
  singleRooms: 0,
  extraIds: [],
  pay: "deposit" as const,
  method: "card" as const,
})

test("a booking persists, moves every number, and survives a reload", async () => {
  const store = installWindow()
  expect(hasOverlayChanges()).toBe(false)
  const departure = roomyDeparture()
  const before = { seats: departure.seatsLeft, revenue: netRevenue(live(), rangeOfLastDays(TODAY, 30)), tour: tourStats(live(), departure.tourId).bookingCount, funnel: funnel(live(), rangeOfLastDays(TODAY, 30)) }

  const booking = await bookingsApi.create(newBooking(departure.id))
  expect(booking.id).toMatch(/^TRV-[A-HJ-NP-Z2-9]{6}$/)
  expect(booking.status).toBe("deposit_paid")
  expect(hasOverlayChanges()).toBe(true)
  expect(store.get(OVERLAY_KEY)).toContain(booking.id)

  const after = live()
  expect((await departuresApi.byId(departure.id))?.seatsLeft).toBe(before.seats - 2)
  expect(netRevenue(after, rangeOfLastDays(TODAY, 30))).toBe(before.revenue + (booking.schedule[0]?.amountCents as number))
  expect(tourStats(after, departure.tourId).bookingCount).toBe(before.tour + 1)
  expect(after.bookings.length).toBe(321)
  expect(after.invoices.length).toBe(321)
  const steps = funnel(after, rangeOfLastDays(TODAY, 30))
  steps.forEach((step, position) => {
    expect(step.count, step.id).toBe((before.funnel[position]?.count as number) + 1)
  })
  expect(checkInvariants(after).filter((problem) => !problem.startsWith("Sara"))).toEqual([])
  // The dashboard, through the service, sees it too.
  const dashboard = await reportsApi.dashboard(rangeOfLastDays(TODAY, 30))
  expect(dashboard.funnel[0]?.count).toBe(steps[0]?.count)

  // A reload: same storage, fresh in-memory state.
  installWindow({ store })
  expect((await bookingsApi.detail(booking.id))?.booking.id).toBe(booking.id)
  expect((await departuresApi.byId(departure.id))?.seatsLeft).toBe(before.seats - 2)
})

test("reset brings the seed back", async () => {
  const store = installWindow()
  const departure = roomyDeparture()
  const before = departure.seatsLeft
  const booking = await bookingsApi.create(newBooking(departure.id))
  expect((await departuresApi.byId(departure.id))?.seatsLeft).toBe(before - 2)

  resetDemoData()
  expect(store.has(OVERLAY_KEY)).toBe(false)
  expect(hasOverlayChanges()).toBe(false)
  expect((await departuresApi.byId(departure.id))?.seatsLeft).toBe(before)
  expect(await bookingsApi.detail(booking.id)).toBeNull()
  expect(live().bookings.length).toBe(320)
})

test("a sold-out departure refuses, with a reason a page can show", async () => {
  installWindow()
  const departure = roomyDeparture()
  const error = await bookingsApi.create(newBooking(departure.id, departure.seatsLeft + 1)).catch((caught: unknown) => caught)
  expect(error).toBeInstanceOf(ApiError)
  expect((error as ApiError).code).toBe("sold_out")
  expect(hasOverlayChanges()).toBe(false)
})

test("cancelling gives the seats back and files the policy's refund", async () => {
  installWindow()
  const departure = roomyDeparture()
  const before = departure.seatsLeft
  const booking = await bookingsApi.create(newBooking(departure.id))
  const { refund } = await bookingsApi.cancel(booking.id, { en: "Change of plans", fa: "تغییر برنامه" })
  expect((await departuresApi.byId(departure.id))?.seatsLeft).toBe(before)
  expect(refund?.status).toBe("pending")
  expect(refund?.amountCents).toBeGreaterThan(0)
  expect((refund?.amountCents as number) <= (booking.schedule[0]?.amountCents as number)).toBe(true)
})

test("a new review moves its tour's rating, from the same computation", async () => {
  installWindow()
  const tourId = live().tours[0]?.id as string
  const before = tourStats(live(), tourId).rating
  await reviewsApi.submit({
    tourId,
    bookingId: null,
    customerId: null,
    authorName: "Test Reader",
    authorCountry: "de",
    language: "en",
    rating: 1,
    scores: { guide: 1, accommodation: 1, value: 1, itinerary: 1 },
    travelerType: "solo",
    body: "Not what I hoped for.",
    photoIds: [],
  })
  const after = tourStats(live(), tourId).rating
  expect(after.count).toBe(before.count + 1)
  expect(after.average).toBeLessThanOrEqual(before.average)
})

test("blocked storage: everything works for the session, and says it won't last", async () => {
  installWindow({ blockedGetter: true })
  expect(hasOverlayChanges()).toBe(false)
  const departure = roomyDeparture()
  const booking = await bookingsApi.create(newBooking(departure.id))
  expect(isPersistent()).toBe(false)
  expect((await bookingsApi.detail(booking.id))?.booking.id).toBe(booking.id)
  resetDemoData()
  expect(await bookingsApi.detail(booking.id)).toBeNull()
})

test("storage full: same thing", async () => {
  installWindow({ failingWrites: true })
  const departure = roomyDeparture()
  const booking = await bookingsApi.create(newBooking(departure.id))
  expect(isPersistent()).toBe(false)
  expect((await bookingsApi.detail(booking.id))?.booking.id).toBe(booking.id)
})

test("an older schema, a newer one, or garbage: start clean, never crash", async () => {
  const cases: [string, string][] = [
    ["older version", JSON.stringify({ v: 0, collections: { bookings: { created: { x: { id: "x" } }, patched: {}, removed: [] } } })],
    ["newer version", JSON.stringify({ v: OVERLAY_VERSION + 5, collections: {} })],
    ["not JSON", "{ this isn't json"],
    ["wrong shape", JSON.stringify({ v: OVERLAY_VERSION, collections: { bookings: "nope" } })],
    ["a list", "[1,2,3]"],
    ["a row with no id", JSON.stringify({ v: OVERLAY_VERSION, collections: { bookings: { created: { x: { total: 1 } }, patched: {}, removed: [] } } })],
    ["null", "null"],
  ]
  for (const [name, raw] of cases) {
    expect(parseOverlay(raw).collections, name).toEqual({})
    const store = new Map([[OVERLAY_KEY, raw]])
    installWindow({ store })
    expect(hasOverlayChanges(), name).toBe(false)
    expect(readOverlay().v, name).toBe(OVERLAY_VERSION)
    expect(live().bookings.length, name).toBe(320)
    // It can still save on top of what it refused.
    const departure = roomyDeparture()
    await bookingsApi.create(newBooking(departure.id))
    expect(JSON.parse(store.get(OVERLAY_KEY) as string).v, name).toBe(OVERLAY_VERSION)
    resetDemoData()
  }
})

test("a booking saved days ago keeps its absolute dates as the seed rolls on (B4)", async () => {
  const store = installWindow()
  const departure = roomyDeparture()
  const booking = await bookingsApi.create(newBooking(departure.id))

  // Come back when that departure has already left: the seed no longer lists it.
  process.env.NEXT_PUBLIC_DEMO_TODAY = addDays(departure.endDate, 20)
  installWindow({ store })
  const later = await bookingsApi.detail(booking.id)
  expect(later?.booking.startDate).toBe(departure.startDate)
  expect(later?.departure?.id).toBe(departure.id)
  expect(later?.departure?.startDate).toBe(departure.startDate)
  // The seed's own records are still all there, with the same ids.
  expect(live().bookings.length).toBe(321)
  process.env.NEXT_PUBLIC_DEMO_TODAY = TODAY
})
