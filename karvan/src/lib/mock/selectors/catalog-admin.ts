import type { TourState, TourView } from "@/lib/admin/catalog"
import { addDays, addMonths, dayOfInstant, type ISODate } from "@/lib/clock"
import { byId, type Db } from "@/lib/mock/db"
import { bandOf } from "@/lib/mock/gen/departures"
import { createRng } from "@/lib/mock/rng"
import type { Departure, DestinationCore, Extra, Stay, TourCore } from "@/lib/schemas/catalog"
import type { Booking } from "@/lib/schemas/commerce"

import { tourCard } from "./catalog"
import { allDepartures, departuresForTour, ledger, onSale, reviewsOfTour, seatsOf, summarizeRatings, tourStats } from "./core"

/**
 * The console's catalog (P7c, §10.7, §10.8): every tour whatever its state, a tour's performance, and the destinations, extras and stays with
 * what reads them. Numbers are computed from the book, never typed (§15): a view's count is its selector's length (P7b.4).
 */


/** What a tour is now: a scheduled tour whose moment has passed is published, by the demo's clock (P2a.12). */
export const tourState = (tour: Pick<TourCore, "status" | "publishAt">, now: string): TourState =>
  !tour.status || tour.status === "published" ? "published" : tour.status === "scheduled" ? (onSale(tour, now) ? "published" : "scheduled") : tour.status


/** Which views a tour belongs to: All is every tour not archived; Signature the premium line, not archived. */
export function tourViewsOf(state: TourState, tour: Pick<TourCore, "signature">): TourView[] {
  if (state === "archived") return ["archived"]
  const views: TourView[] = ["all", state]
  if (tour.signature) views.push("signature")
  return views
}

export function tourRows(db: Db, now: string) {
  const bookings = new Map<string, number>()
  for (const booking of db.bookings) if (booking.status !== "cancelled") bookings.set(booking.tourId, (bookings.get(booking.tourId) ?? 0) + 1)
  return db.tours.map((tour) => {
    const state = tourState(tour, now)
    const stats = tourStats(db, tour.id)
    return {
      tour,
      state,
      views: tourViewsOf(state, tour),
      card: tourCard(db, tour),
      bookings: bookings.get(tour.id) ?? 0,
      revenueCents: stats.revenueCents,
      occupancy: stats.occupancy,
      upcoming: stats.upcomingCount,
    }
  })
}
export type TourRow = ReturnType<typeof tourRows>[number]

/** §10.7's KPIs: total (every tour not archived), published (on the site now), draft and premium (Signature, not archived). */
export function tourKpis(rows: readonly Pick<TourRow, "state" | "views">[]) {
  const count = (view: TourView) => rows.filter((row) => row.views.includes(view)).length
  return { total: count("all"), published: count("published"), draft: count("draft"), scheduled: count("scheduled"), premium: count("signature"), archived: count("archived") }
}

// ---- A tour's overview (row 56) -----------------------------------------------------------------------------------------------------------

const monthKey = (day: ISODate) => day.slice(0, 7)

/**
 * A tour's views by month. The book counts sessions for the whole site (B5's \`metrics\`), not per tour: each month's tour views are shared out
 * by each tour's bookings that month and a steady interest of its own (seeded by its id, 0.6 to 1.6), so the tours' views add up to the site's
 * and a tour never has fewer views than bookings. Conversion is bookings over views, computed (DECISIONS P7c.8).
 */
const viewsTable = (db: Db) => {
  const months = new Map<string, number>()
  for (const day of db.metrics) {
    let views = 0
    for (const channel of Object.values(day.channels)) views += channel.views + channel.abandoned
    months.set(monthKey(day.date), (months.get(monthKey(day.date)) ?? 0) + views)
  }
  const booked = new Map<string, Map<string, number>>()
  for (const booking of db.bookings) {
    const month = monthKey(dayOfInstant(booking.createdAt))
    const row = booked.get(month) ?? new Map<string, number>()
    row.set(booking.tourId, (row.get(booking.tourId) ?? 0) + 1)
    booked.set(month, row)
  }
  const interest = new Map(db.tours.map((tour) => [tour.id, 0.6 + createRng("tour-interest", tour.id).int(0, 100) / 100]))
  const out = new Map<string, Map<string, number>>()
  for (const [month, total] of months) {
    const row = booked.get(month) ?? new Map<string, number>()
    const weights = db.tours.map((tour) => ((row.get(tour.id) ?? 0) + 1) * (interest.get(tour.id) as number))
    const sum = weights.reduce((a, b) => a + b, 0)
    const byTour = new Map<string, number>()
    db.tours.forEach((tour, index) => byTour.set(tour.id, Math.max(row.get(tour.id) ?? 0, Math.round(((total + [...row.values()].reduce((a, b) => a + b, 0)) * (weights[index] as number)) / sum))))
    out.set(month, byTour)
  }
  return out
}

const viewsCache = new WeakMap<Db, ReturnType<typeof viewsTable>>()

export function tourPerformance(db: Db, tourId: string, now: string) {
  const tour = byId(db.tours, tourId)
  if (!tour) return null
  let table = viewsCache.get(db)
  if (!table) {
    table = viewsTable(db)
    viewsCache.set(db, table)
  }
  const first = addMonths(`${db.today.slice(0, 7)}-01`, -11)
  const months = Array.from({ length: 12 }, (_, index) => monthKey(addMonths(first, index)))
  const own = db.bookings.filter((booking) => booking.tourId === tourId)
  const revenue = new Map<string, number>()
  for (const entry of ledger(db)) {
    const booking = byId(db.bookings, entry.bookingId)
    if (booking?.tourId === tourId) revenue.set(monthKey(entry.date), (revenue.get(monthKey(entry.date)) ?? 0) + entry.amountCents)
  }
  const departures = allDepartures(db).filter((view) => view.tourId === tourId && !view.cancelled)
  const reviews = reviewsOfTour(db, tourId)
  const series = months.map((month) => {
    const views = table.get(month)?.get(tourId) ?? 0
    const booked = own.filter((booking) => monthKey(dayOfInstant(booking.createdAt)) === month).length
    const leaving = departures.filter((view) => monthKey(view.startDate) === month && (view.sold > 0 || view.startDate <= db.today))
    const capacity = leaving.reduce((sum, view) => sum + view.capacity, 0)
    const upTo = reviews.filter((review) => monthKey(dayOfInstant(review.createdAt)) <= month)
    return {
      month,
      views,
      bookings: booked,
      conversion: views > 0 ? booked / views : 0,
      revenueCents: revenue.get(month) ?? 0,
      occupancy: capacity > 0 ? leaving.reduce((sum, view) => sum + view.sold, 0) / capacity : null,
      rating: upTo.length ? summarizeRatings(upTo).average : null,
    }
  })
  const recent = [...own].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6)
  return {
    tour,
    state: tourState(tour, now),
    stats: tourStats(db, tourId),
    series,
    totals: {
      views: series.reduce((sum, row) => sum + row.views, 0),
      bookings: series.reduce((sum, row) => sum + row.bookings, 0),
      revenueCents: series.reduce((sum, row) => sum + row.revenueCents, 0),
    },
    upcoming: departuresForTour(db, tourId).slice(0, 6),
    recent: recent.map((booking) => ({ booking, customer: byId(db.customers, booking.customerId) ?? null, seats: seatsOf(booking) })),
    reviews: [...reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4),
    rating: summarizeRatings(reviews),
  }
}

// ---- Destinations, extras, stays (§10.8) -----------------------------------------------------------------------------------------------

/** Each month's band for a tour starting here, as new departures will be priced (P7c.2's bands). */
export const monthBands = (db: Db, destinationId: string): Departure["band"][] =>
  Array.from({ length: 12 }, (_, index) => bandOf({ destinationIds: [destinationId] } as TourCore, db.destinations, index + 1))

export function destinationRows(db: Db) {
  return db.destinations.map((destination) => {
    const tours = db.tours.filter((tour) => tour.destinationIds.includes(destination.id))
    const upcoming = tours.reduce((sum, tour) => sum + departuresForTour(db, tour.id).length, 0)
    const stays = db.stays.filter((stay) => stay.destinationId === destination.id).length
    const region = db.regions.find((item) => item.id === destination.region)
    return { destination, region: region?.name ?? null, tours: tours.length, upcoming, stays, edited: Boolean(byId(db.destinationBodies, destination.id)) }
  })
}
export type DestinationRow = ReturnType<typeof destinationRows>[number]

/** Who offers an extra: the tours that list it, or every tour with a night for the night before and after. */
export function extraRows(db: Db) {
  const sold = new Map<string, number>()
  for (const booking of db.bookings) {
    if (booking.status === "cancelled") continue
    for (const line of booking.lines) if (line.kind === "extra" && line.extraId) sold.set(line.extraId, (sold.get(line.extraId) ?? 0) + 1)
  }
  return db.extras.map((extra) => {
    const night = extra.id === "ext-night-before" || extra.id === "ext-night-after"
    const tours = db.tours.filter((tour) => (night ? tour.durationDays > 1 : tour.extraIds.includes(extra.id))).length
    return { extra, tours, sold: sold.get(extra.id) ?? 0, places: extra.destinationIds.map((id) => byId(db.destinations, id)?.name ?? null).filter((name) => name !== null) }
  })
}
export type ExtraRow = ReturnType<typeof extraRows>[number]

/** A stay's contract: its own when the console wrote one, otherwise what its supplier's contract says (dates and payment terms). */
export function stayContract(db: Db, stay: Stay): NonNullable<Stay["contract"]> & { supplier: string | null; own: boolean } {
  const supplier = db.suppliers.find((item) => item.id === stay.supplierId) ?? null
  if (stay.contract) return { ...stay.contract, supplier: supplier?.name.en ?? null, own: true }
  const terms = !supplier ? "prepaid" : supplier.paymentTermsDays <= 0 ? "prepaid" : supplier.paymentTermsDays <= 30 ? "net_30" : "net_60"
  const rng = createRng("stay-allotment", stay.id)
  return { from: supplier?.contractStart ?? db.today, to: supplier?.contractEnd ?? addDays(db.today, 365), allotment: rng.int(4, 14), releaseDays: rng.pick([14, 21, 30]), terms, supplier: supplier?.name.en ?? null, own: false }
}

export function stayRows(db: Db) {
  const nights = new Map<string, number>()
  for (const tour of db.tours) for (const stay of db.stays) if (tour.destinationIds.includes(stay.destinationId)) nights.set(stay.id, (nights.get(stay.id) ?? 0) + 1)
  return db.stays.map((stay) => ({
    stay,
    destination: byId(db.destinations, stay.destinationId) as DestinationCore,
    supplier: db.suppliers.find((item) => item.id === stay.supplierId) ?? null,
    contract: stayContract(db, stay),
    tours: nights.get(stay.id) ?? 0,
    rooms: stay.roomTypes.length,
    fromSupplement: stay.roomTypes.reduce((low, room) => Math.min(low, room.supplementCents), Number.POSITIVE_INFINITY),
  }))
}
export type StayRow = ReturnType<typeof stayRows>[number]

export type { Booking, Extra, TourState, TourView }
