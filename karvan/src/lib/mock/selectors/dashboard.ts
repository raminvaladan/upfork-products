import { addDays, diffDays, monthKeyOf, type ISODate, type ISOInstant } from "@/lib/clock"
import { byId, type Db } from "@/lib/mock/db"
import type { DestinationCore, TourCore } from "@/lib/schemas/catalog"
import type { Channel } from "@/lib/schemas/common"
import type { Booking } from "@/lib/schemas/commerce"
import { BOOKING_STATUSES, CHANNELS } from "@/lib/schemas/vocabulary"
import type { Staff } from "@/lib/schemas/people"

import {
  bookingDay,
  bookingMoney,
  grossBookingsValue,
  inRange,
  ledger,
  netRevenue,
  seatsOf,
  tourStats,
  upcomingDepartures,
  type DayRange,
  type DepartureView,
} from "./core"

/** Everything the operations dashboard shows (§10.3), computed from records for any period. */

export const rangeOfLastDays = (today: ISODate, days: number): DayRange => ({ from: addDays(today, -(days - 1)), to: today })

/** The equally long period just before. */
export function previousRange(range: DayRange): DayRange {
  const length = diffDays(range.from, range.to) + 1
  return { from: addDays(range.from, -length), to: addDays(range.from, -1) }
}

const bookingsIn = (db: Db, range: DayRange) => db.bookings.filter((booking) => inRange(bookingDay(booking), range))

// ---- The funnel (§10.3 row 5, DECISIONS B5) ------------------------------------------------------------------------

const bookingsWithAttempts = new WeakMap<Db, Set<string>>()

function attempted(db: Db, bookingId: string) {
  let seen = bookingsWithAttempts.get(db)
  if (!seen) {
    seen = new Set(db.payments.map((payment) => payment.bookingId))
    bookingsWithAttempts.set(db, seen)
  }
  return seen.has(bookingId)
}

const reachedPayment = (db: Db, booking: Booking) => booking.status !== "pending" || attempted(db, booking.id)
const confirmed = (db: Db, booking: Booking) =>
  booking.status === "cancelled" ? bookingMoney(db, booking).paidCents > 0 : booking.status !== "pending"

export type FunnelStep = { id: "sessions" | "views" | "checkouts" | "payment" | "confirmed"; count: number; fromPrevious: number; dropOff: number }

function trafficBetween(db: Db, range: DayRange, channel?: Channel) {
  let visits = 0
  let views = 0
  let abandoned = 0
  for (const day of db.metrics) {
    if (!inRange(day.date, range)) continue
    for (const name of channel ? [channel] : CHANNELS) {
      const row = day.channels[name]
      if (!row) continue
      visits += row.visits
      views += row.views
      abandoned += row.abandoned
    }
  }
  return { visits, views, abandoned }
}

function funnelCounts(db: Db, range: DayRange, channel?: Channel) {
  const traffic = trafficBetween(db, range, channel)
  const booked = bookingsIn(db, range).filter((booking) => !channel || booking.channel === channel)
  const payment = booked.filter((booking) => reachedPayment(db, booking))
  const done = booked.filter((booking) => confirmed(db, booking))
  const checkouts = traffic.abandoned + booked.length
  const views = traffic.views + checkouts
  const sessions = traffic.visits + views
  return { sessions, views, checkouts, payment: payment.length, confirmed: done.length, booked: booked.length }
}

/** Each step is the one before it minus those who left there, so it can't go up on any range or channel. */
export function funnel(db: Db, range: DayRange): FunnelStep[] {
  const counts = funnelCounts(db, range)
  const order = ["sessions", "views", "checkouts", "payment", "confirmed"] as const
  return order.map((id, position) => {
    const count = counts[id]
    const before = position === 0 ? count : counts[order[position - 1] as (typeof order)[number]]
    return { id, count, fromPrevious: before === 0 ? 0 : count / before, dropOff: before - count }
  })
}

// ---- KPI row (§10.3 row 1) ------------------------------------------------------------------------------------------

const KPI_IDS = ["grossBookings", "netRevenue", "bookings", "travelers", "averageOrder", "conversion"] as const
export type KpiId = (typeof KPI_IDS)[number]

export type Kpi = {
  id: KpiId
  value: number
  previous: number
  /** A share, 0.12 is up 12%. Null with nothing to compare against. */
  delta: number | null
  /** One value per bucket of the period, oldest first. */
  sparkline: number[]
  /** Cents for money, a ratio for conversion, a count otherwise. */
  unit: "cents" | "count" | "ratio"
}

function kpiValues(db: Db, range: DayRange): Record<KpiId, number> {
  const live = bookingsIn(db, range).filter((booking) => booking.status !== "cancelled")
  const gross = grossBookingsValue(db, range)
  const counts = funnelCounts(db, range)
  return {
    grossBookings: gross,
    netRevenue: netRevenue(db, range),
    bookings: live.length,
    travelers: live.reduce((sum, booking) => sum + seatsOf(booking), 0),
    averageOrder: live.length === 0 ? 0 : Math.round(gross / live.length),
    conversion: counts.sessions === 0 ? 0 : counts.booked / counts.sessions,
  }
}

const KPI_UNIT: Record<KpiId, Kpi["unit"]> = { grossBookings: "cents", netRevenue: "cents", bookings: "count", travelers: "count", averageOrder: "cents", conversion: "ratio" }

export function kpis(db: Db, range: DayRange): Kpi[] {
  const current = kpiValues(db, range)
  const previous = kpiValues(db, previousRange(range))
  const buckets = bucketsOf(range)
  const series = buckets.map((bucket) => kpiValues(db, bucket))
  return KPI_IDS.map((id) => ({
    id,
    value: current[id],
    previous: previous[id],
    delta: previous[id] === 0 ? null : (current[id] - previous[id]) / previous[id],
    sparkline: series.map((row) => row[id]),
    unit: KPI_UNIT[id],
  }))
}

/** Days for a short period, weeks for a season, months for a year or more. */
export function bucketsOf(range: DayRange): DayRange[] {
  const length = diffDays(range.from, range.to) + 1
  const step = length <= 31 ? 1 : length <= 120 ? 7 : 30
  const buckets: DayRange[] = []
  for (let from = range.from; from <= range.to; from = addDays(from, step)) {
    const to = addDays(from, step - 1)
    buckets.push({ from, to: to > range.to ? range.to : to })
  }
  return buckets
}

export type RevenuePoint = DayRange & { revenueCents: number; bookings: number; previousRevenueCents: number }

/** §10.3 row 2: revenue from the ledger, bookings from their records, with the same buckets a period before. */
export function revenueSeries(db: Db, range: DayRange): RevenuePoint[] {
  const before = previousRange(range)
  const shift = diffDays(before.from, range.from)
  return bucketsOf(range).map((bucket) => ({
    ...bucket,
    revenueCents: netRevenue(db, bucket),
    bookings: bookingsIn(db, bucket).filter((booking) => booking.status !== "cancelled").length,
    previousRevenueCents: netRevenue(db, { from: addDays(bucket.from, -shift), to: addDays(bucket.to, -shift) }),
  }))
}

/** A month per bucket, from the ledger: the shape of a finance report. */
export function revenueByMonth(db: Db) {
  const months = new Map<string, number>()
  for (const entry of ledger(db)) months.set(monthKeyOf(entry.date), (months.get(monthKeyOf(entry.date)) ?? 0) + entry.amountCents)
  return [...months].map(([month, revenueCents]) => ({ month, revenueCents })).sort((a, b) => a.month.localeCompare(b.month))
}

// ---- Tables and lists -------------------------------------------------------------------------------------------------

export function bookingPipeline(db: Db) {
  const counts = Object.fromEntries(BOOKING_STATUSES.map((status) => [status, 0])) as Record<Booking["status"], number>
  for (const booking of db.bookings) counts[booking.status] += 1
  return BOOKING_STATUSES.map((status) => ({ status, count: counts[status] }))
}

export type WeekDeparture = DepartureView & { tour: TourCore; paidShare: number }

/** §10.3 row 3. */
export function departuresThisWeek(db: Db): WeekDeparture[] {
  const end = addDays(db.today, 7)
  return upcomingDepartures(db)
    .filter((view) => view.startDate <= end)
    .map((view) => {
      const own = db.bookings.filter((booking) => booking.departureId === view.id && booking.status !== "cancelled")
      const total = own.reduce((sum, booking) => sum + booking.totalCents, 0)
      const paid = own.reduce((sum, booking) => sum + bookingMoney(db, booking).paidCents, 0)
      return { ...view, tour: byId(db.tours, view.tourId) as TourCore, paidShare: total === 0 ? 0 : paid / total }
    })
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
}

/** §10.3 row 7, the best sellers by money. */
export function topTours(db: Db, limit = 8) {
  return db.tours
    .map((tour) => {
      const stats = tourStats(db, tour.id)
      return { tour, bookings: stats.bookingCount, revenueCents: stats.revenueCents, rating: stats.rating.average, occupancy: stats.occupancy }
    })
    .sort((a, b) => b.revenueCents - a.revenueCents)
    .slice(0, limit)
}

/** §10.3 row 6. A booking counts towards its tour's first destination. */
export function topDestinations(db: Db, range: DayRange, limit = 8) {
  const before = previousRange(range)
  const money = new Map<string, { now: number; then: number; bookings: number }>()
  for (const entry of ledger(db)) {
    const booking = byId(db.bookings, entry.bookingId)
    if (!booking) continue
    const destination = (byId(db.tours, booking.tourId) as TourCore).destinationIds[0] as string
    const row = money.get(destination) ?? { now: 0, then: 0, bookings: 0 }
    if (inRange(entry.date, range)) row.now += entry.amountCents
    else if (inRange(entry.date, before)) row.then += entry.amountCents
    money.set(destination, row)
  }
  for (const booking of bookingsIn(db, range)) {
    const destination = (byId(db.tours, booking.tourId) as TourCore).destinationIds[0] as string
    const row = money.get(destination) ?? { now: 0, then: 0, bookings: 0 }
    row.bookings += 1
    money.set(destination, row)
  }
  return [...money]
    .map(([id, row]) => ({
      destination: byId(db.destinations, id) as DestinationCore,
      revenueCents: row.now,
      bookings: row.bookings,
      growth: row.then === 0 ? null : (row.now - row.then) / row.then,
    }))
    .sort((a, b) => b.revenueCents - a.revenueCents)
    .slice(0, limit)
}

/** §10.3 row 8: the next 12 weeks against the best tours. A cell is null when that tour doesn't leave that week. */
export function occupancyHeatmap(db: Db, tourLimit = 8) {
  const weeks = Array.from({ length: 12 }, (_, week) => ({ from: addDays(db.today, week * 7 + 1), to: addDays(db.today, (week + 1) * 7) }))
  const views = upcomingDepartures(db)
  const rows = topTours(db, tourLimit).map(({ tour }) => ({
    tour,
    cells: weeks.map((week) => {
      const inWeek = views.filter((view) => view.tourId === tour.id && inRange(view.startDate, week))
      if (inWeek.length === 0) return null
      const capacity = inWeek.reduce((sum, view) => sum + view.capacity, 0)
      const taken = inWeek.reduce((sum, view) => sum + view.sold + view.held, 0)
      return { departureId: (inWeek[0] as DepartureView).id, occupancy: taken / capacity }
    }),
  }))
  return { weeks, rows }
}

/** §10.3 row 9. Each list holds the records to act on, so its count is always its length. */
export function actionCenter(db: Db) {
  const today = db.today
  const within7 = addDays(today, 7)
  const pendingRefunds = db.refunds.filter((refund) => refund.status === "pending")
  const unpaidBalances = db.bookings.filter((booking) => {
    if (booking.status === "cancelled" || booking.status === "completed" || bookingMoney(db, booking).dueCents === 0) return false
    return booking.schedule.some((item) => item.kind !== "deposit" && item.dueDate >= today && item.dueDate <= within7)
  })
  const reviewsAwaiting = db.reviews.filter((review) => review.status === "pending")
  const silentLeads = db.leads.filter((lead) => {
    if (lead.stage !== "new" || lead.lastContactAt) return false
    return new Date(`${today}T12:00:00.000Z`).getTime() - new Date(lead.createdAt).getTime() > 86_400_000
  })
  const soon = addDays(today, 120)
  const coming = db.bookings.filter((booking) => booking.startDate > today && booking.startDate <= soon && booking.status !== "cancelled")
  // Most countries want six months' validity beyond the end of the trip. One alert per traveler, for their next trip.
  const flagged = new Set<string>()
  const expiring = [...coming].sort((a, b) => a.startDate.localeCompare(b.startDate)).flatMap((booking) =>
    booking.travelerIds.flatMap((id) => {
      const traveler = byId(db.travelers, id)
      if (!traveler || flagged.has(id) || traveler.passport.expiry >= addDays(booking.endDate, 180)) return []
      flagged.add(id)
      return [{ booking, traveler }]
    }),
  )
  return { pendingRefunds, unpaidBalances, reviewsAwaiting, silentLeads, expiringPassports: expiring }
}

/** §10.3 row 10. */
export function channelPerformance(db: Db, range: DayRange) {
  return CHANNELS.map((channel) => {
    const counts = funnelCounts(db, range, channel)
    const booked = bookingsIn(db, range).filter((booking) => booking.channel === channel && booking.status !== "cancelled")
    const revenueCents = ledger(db).reduce((sum, entry) => {
      if (!inRange(entry.date, range)) return sum
      const booking = byId(db.bookings, entry.bookingId)
      return booking?.channel === channel ? sum + entry.amountCents : sum
    }, 0)
    return { channel, sessions: counts.sessions, bookings: booked.length, revenueCents, conversion: counts.sessions === 0 ? 0 : counts.booked / counts.sessions }
  })
}

/**
 * §10.3 row 11, newest first. The overlay adds a visitor's events after the seed's, so the order is taken from the time, not the array (P7a).
 * `until`: the seed spreads today's events over the working day, so in the morning most are still ahead of the clock; what hasn't happened isn't activity.
 */
export const recentActivity = (db: Db, limit = 12, until?: ISOInstant) =>
  db.audit
    .filter((event) => until === undefined || event.createdAt <= until)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit)
    .map((event) => ({ event, actor: byId(db.staff, event.actorId) as Staff }))

export const teamOnDuty = (db: Db) => db.staff.filter((person) => person.onDuty)

/** Everything §10.3 needs, for one period. */
export function dashboard(db: Db, range: DayRange) {
  return {
    range,
    kpis: kpis(db, range),
    revenue: revenueSeries(db, range),
    departures: departuresThisWeek(db),
    pipeline: bookingPipeline(db),
    funnel: funnel(db, range),
    topDestinations: topDestinations(db, range),
    topTours: topTours(db),
    occupancy: occupancyHeatmap(db),
    actions: actionCenter(db),
    channels: channelPerformance(db, range),
    activity: recentActivity(db),
    team: teamOnDuty(db),
  }
}

