import { dayOfInstant, diffDays, type ISODate } from "@/lib/clock"
import { byId, type Db } from "@/lib/mock/db"
import { effectivePrice } from "@/lib/mock/gen/departures"
import { commissionOf } from "@/lib/mock/gen/relations"
import type { Departure, TourCore } from "@/lib/schemas/catalog"
import type { Booking, Coupon, GiftCard, Invoice, Payment, Refund, Review } from "@/lib/schemas/commerce"
import type { Customer } from "@/lib/schemas/people"

/**
 * Everything that's computed. A number on any screen comes from one of these, never from a field somebody typed: seats from
 * bookings, ratings from reviews, money from the ledger (brief §11, §15). They read only the book, so they run on the seed
 * on the server and on seed + overlay in the browser.
 *
 * Each collection's summary is built once per Db object: the overlay makes a new Db when anything changes.
 */

function memo<T>(build: (db: Db) => T) {
  const cache = new WeakMap<Db, T>()
  return (db: Db) => {
    let value = cache.get(db)
    if (value === undefined) {
      value = build(db)
      cache.set(db, value)
    }
    return value
  }
}

export const seatsOf = (booking: Pick<Booking, "adults" | "children" | "infants">) => booking.adults + booking.children + booking.infants

/** What a tour can add on: its own list, and on any tour with a night in it, a night before and a night after (§8.15). */
export const offeredExtraIds = (tour: Pick<TourCore, "extraIds" | "durationDays">) => (tour.durationDays > 1 ? [...tour.extraIds, "ext-night-before", "ext-night-after"] : [...tour.extraIds])

/** Held by a pending booking; sold by everything else short of a cancellation. */
const SOLD_STATUSES = new Set<Booking["status"]>(["confirmed", "deposit_paid", "fully_paid", "completed"])

// ---- Departures --------------------------------------------------------------------------------------------------

export type DepartureStatus = "available" | "guaranteed" | "few_seats" | "sold_out" | "waitlist" | "departed" | "cancelled"

export type DepartureView = Departure & {
  sold: number
  held: number
  waitlisted: number
  seatsLeft: number
  /** What a seat costs now. */
  effectivePriceCents: number
  status: DepartureStatus
  guaranteed: boolean
  /** Close, and short of the seats it needs to run. */
  atRisk: boolean
}

const FEW_SEATS = 3

const seatsByDeparture = memo((db) => {
  const seats = new Map<string, { sold: number; held: number }>()
  for (const booking of db.bookings) {
    const entry = seats.get(booking.departureId) ?? { sold: 0, held: 0 }
    if (booking.status === "pending") entry.held += seatsOf(booking)
    else if (SOLD_STATUSES.has(booking.status)) entry.sold += seatsOf(booking)
    seats.set(booking.departureId, entry)
  }
  return seats
})

const waitlistByDeparture = memo((db) => {
  const counts = new Map<string, number>()
  for (const entry of db.waitlist) counts.set(entry.departureId, (counts.get(entry.departureId) ?? 0) + entry.seats)
  return counts
})

const toView = (db: Db, departure: Departure): DepartureView => {
  const { sold, held } = seatsByDeparture(db).get(departure.id) ?? { sold: 0, held: 0 }
  const waitlisted = waitlistByDeparture(db).get(departure.id) ?? 0
  const seatsLeft = departure.capacity - sold - held
  const tour = byId(db.tours, departure.tourId) as TourCore
  const guaranteed = sold >= tour.minGroup
  const past = departure.startDate <= db.today
  let status: DepartureStatus
  if (departure.cancelled) status = "cancelled"
  else if (past) status = "departed"
  else if (seatsLeft <= 0) status = waitlisted > 0 ? "waitlist" : "sold_out"
  else if (seatsLeft <= FEW_SEATS) status = "few_seats"
  else if (guaranteed) status = "guaranteed"
  else status = "available"
  return {
    ...departure,
    sold,
    held,
    waitlisted,
    seatsLeft,
    effectivePriceCents: effectivePrice(departure),
    status,
    guaranteed,
    atRisk: !past && !guaranteed && diffDays(db.today, departure.startDate) <= 30,
  }
}

const departureViews = memo((db) => {
  const views = db.departures.map((departure) => toView(db, departure))
  return { views, byId: new Map(views.map((view) => [view.id, view])) }
})

export const allDepartures = (db: Db) => departureViews(db).views
export const departureById = (db: Db, id: string) => departureViews(db).byId.get(id)
export const upcomingDepartures = (db: Db) => allDepartures(db).filter((view) => view.startDate > db.today && !view.cancelled)

const upcomingByTour = memo((db) => {
  const byTour = new Map<string, DepartureView[]>()
  for (const view of upcomingDepartures(db)) {
    const list = byTour.get(view.tourId)
    if (list) list.push(view)
    else byTour.set(view.tourId, [view])
  }
  return byTour
})

export const departuresForTour = (db: Db, tourId: string) => upcomingByTour(db).get(tourId) ?? []

// ---- The ledger: the one place money is counted --------------------------------------------------------------------

export type LedgerEntry = {
  id: string
  /** The operator's day it landed. */
  date: ISODate
  kind: "payment" | "refund"
  bookingId: string
  customerId: string
  /** Positive in, negative out. */
  amountCents: number
  method: Payment["method"] | null
  source: Payment | Refund
}

/** Money that really moved: payments that succeeded and refunds that went out, oldest first. */
export const ledger = memo((db): LedgerEntry[] => {
  const entries: LedgerEntry[] = []
  for (const payment of db.payments) {
    if (payment.status !== "succeeded") continue
    entries.push({ id: payment.id, date: dayOfInstant(payment.createdAt), kind: "payment", bookingId: payment.bookingId, customerId: payment.customerId, amountCents: payment.amountCents, method: payment.method, source: payment })
  }
  for (const refund of db.refunds) {
    if (refund.status !== "completed" || !refund.processedAt) continue
    entries.push({ id: refund.id, date: dayOfInstant(refund.processedAt), kind: "refund", bookingId: refund.bookingId, customerId: refund.customerId, amountCents: -refund.amountCents, method: null, source: refund })
  }
  return entries.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
})

const ledgerByBooking = memo((db) => {
  const totals = new Map<string, { paid: number; refunded: number }>()
  for (const entry of ledger(db)) {
    const row = totals.get(entry.bookingId) ?? { paid: 0, refunded: 0 }
    if (entry.kind === "payment") row.paid += entry.amountCents
    else row.refunded -= entry.amountCents
    totals.set(entry.bookingId, row)
  }
  return totals
})

export type BookingMoney = {
  paidCents: number
  refundedCents: number
  /** What the booking still owes; a cancelled booking owes nothing. */
  dueCents: number
  /** What stayed with the company. */
  netCents: number
  paymentStatus: "unpaid" | "partial" | "paid" | "refunded" | "partly_refunded"
  /** 0 to 1, for the progress bars. */
  progress: number
}

export function bookingMoney(db: Db, booking: Booking): BookingMoney {
  const { paid, refunded } = ledgerByBooking(db).get(booking.id) ?? { paid: 0, refunded: 0 }
  const dueCents = booking.status === "cancelled" ? 0 : Math.max(0, booking.totalCents - paid)
  let paymentStatus: BookingMoney["paymentStatus"]
  if (refunded > 0) paymentStatus = refunded >= paid ? "refunded" : "partly_refunded"
  else if (paid === 0) paymentStatus = "unpaid"
  else paymentStatus = paid >= booking.totalCents ? "paid" : "partial"
  return { paidCents: paid, refundedCents: refunded, dueCents, netCents: paid - refunded, paymentStatus, progress: booking.totalCents === 0 ? 1 : Math.min(1, paid / booking.totalCents) }
}

export type DayRange = { from: ISODate; to: ISODate }
export const inRange = (day: ISODate, range: DayRange) => day >= range.from && day <= range.to

/** Net revenue between two days, from the ledger and nothing else. */
export const netRevenue = (db: Db, range: DayRange) => ledger(db).reduce((sum, entry) => (inRange(entry.date, range) ? sum + entry.amountCents : sum), 0)

export const bookingDay = (booking: Pick<Booking, "createdAt">) => dayOfInstant(booking.createdAt)

/** The value of the bookings made in a period, without those cancelled since. */
export const grossBookingsValue = (db: Db, range: DayRange) =>
  db.bookings.reduce((sum, booking) => (booking.status !== "cancelled" && inRange(bookingDay(booking), range) ? sum + booking.totalCents : sum), 0)

export type InvoiceView = Invoice & { paidCents: number; dueCents: number; status: "paid" | "partial" | "unpaid" | "overdue" | "void" }

export function invoiceView(db: Db, invoice: Invoice): InvoiceView {
  const booking = byId(db.bookings, invoice.bookingId) as Booking
  const money = bookingMoney(db, booking)
  const dueCents = invoice.voided ? 0 : money.dueCents
  let status: InvoiceView["status"]
  if (invoice.voided) status = "void"
  else if (dueCents === 0) status = "paid"
  else if (invoice.dueDate < db.today) status = money.paidCents > 0 ? "partial" : "overdue"
  else status = money.paidCents > 0 ? "partial" : "unpaid"
  return { ...invoice, paidCents: money.paidCents, dueCents, status }
}

// ---- Reviews and tours ---------------------------------------------------------------------------------------------

export type RatingSummary = {
  count: number
  /** Average to one decimal, 0 with no reviews. */
  average: number
  /** How many at 1 to 5 stars: [one, two, three, four, five]. */
  distribution: [number, number, number, number, number]
  scores: Record<keyof Review["scores"], number>
  withPhotos: number
  byLanguage: Record<Review["language"], number>
}

const roundTo1 = (value: number) => Math.round(value * 10) / 10

export function summarizeRatings(reviews: readonly Review[]): RatingSummary {
  const published = reviews.filter((review) => review.status === "published")
  const distribution: RatingSummary["distribution"] = [0, 0, 0, 0, 0]
  const totals = { guide: 0, accommodation: 0, value: 0, itinerary: 0 }
  const byLanguage = { en: 0, fa: 0 }
  let sum = 0
  let withPhotos = 0
  for (const review of published) {
    sum += review.rating
    distribution[review.rating - 1] = (distribution[review.rating - 1] as number) + 1
    for (const key of Object.keys(totals) as (keyof typeof totals)[]) totals[key] += review.scores[key]
    byLanguage[review.language] += 1
    if (review.photoIds.length > 0) withPhotos += 1
  }
  const count = published.length
  const mean = (value: number) => (count === 0 ? 0 : roundTo1(value / count))
  return {
    count,
    average: mean(sum),
    distribution,
    scores: { guide: mean(totals.guide), accommodation: mean(totals.accommodation), value: mean(totals.value), itinerary: mean(totals.itinerary) },
    withPhotos,
    byLanguage,
  }
}

const reviewsByTour = memo((db) => {
  const byTour = new Map<string, Review[]>()
  for (const review of db.reviews) {
    const list = byTour.get(review.tourId)
    if (list) list.push(review)
    else byTour.set(review.tourId, [review])
  }
  return byTour
})

export const reviewsOfTour = (db: Db, tourId: string) => reviewsByTour(db).get(tourId) ?? []

export type TourStats = {
  rating: RatingSummary
  fromPriceCents: number
  /** The lowest regular price on that same date, when the lowest is a deal. */
  wasPriceCents: number | null
  nextDeparture: DepartureView | null
  upcomingCount: number
  /** Bookings not cancelled, any time. */
  bookingCount: number
  seatsSold: number
  /** Net from the ledger. */
  revenueCents: number
  /** Sold over capacity across departures that have left or have someone on them. */
  occupancy: number
  bestSeller: boolean
}

const tourStatsTable = memo((db) => {
  const stats = new Map<string, TourStats>()
  const bookingsByTour = new Map<string, Booking[]>()
  for (const booking of db.bookings) {
    const list = bookingsByTour.get(booking.tourId)
    if (list) list.push(booking)
    else bookingsByTour.set(booking.tourId, [booking])
  }
  const revenue = new Map<string, number>()
  for (const entry of ledger(db)) {
    const booking = byId(db.bookings, entry.bookingId)
    if (booking) revenue.set(booking.tourId, (revenue.get(booking.tourId) ?? 0) + entry.amountCents)
  }
  const views = allDepartures(db)
  const counts = db.tours.map((tour) => (bookingsByTour.get(tour.id) ?? []).filter((booking) => booking.status !== "cancelled").length)
  const bestSellerFloor = [...counts].sort((a, b) => b - a)[5] ?? 0
  db.tours.forEach((tour, position) => {
    const upcoming = departuresForTour(db, tour.id).filter((view) => view.seatsLeft > 0)
    const cheapest = upcoming.reduce<DepartureView | null>((best, view) => (!best || view.effectivePriceCents < best.effectivePriceCents ? view : best), null)
    const own = views.filter((view) => view.tourId === tour.id && (view.sold > 0 || view.startDate <= db.today))
    const capacity = own.reduce((sum, view) => sum + view.capacity, 0)
    const sold = own.reduce((sum, view) => sum + view.sold, 0)
    stats.set(tour.id, {
      rating: summarizeRatings(reviewsOfTour(db, tour.id)),
      fromPriceCents: cheapest?.effectivePriceCents ?? tour.basePriceCents,
      wasPriceCents: cheapest?.salePriceCents != null ? cheapest.priceCents : null,
      nextDeparture: departuresForTour(db, tour.id)[0] ?? null,
      upcomingCount: departuresForTour(db, tour.id).length,
      bookingCount: counts[position] as number,
      seatsSold: sold,
      revenueCents: revenue.get(tour.id) ?? 0,
      occupancy: capacity === 0 ? 0 : sold / capacity,
      bestSeller: (counts[position] as number) >= bestSellerFloor && bestSellerFloor > 0,
    })
  })
  return stats
})

export const tourStats = (db: Db, tourId: string) => tourStatsTable(db).get(tourId) as TourStats

// ---- Customers ------------------------------------------------------------------------------------------------------

/** §9.6's tiers, by points ever earned. */
export const REWARD_TIERS = [
  { id: "explorer", name: { en: "Explorer", fa: "کاوشگر" }, min: 0 },
  { id: "voyager", name: { en: "Voyager", fa: "رهنورد" }, min: 5_000 },
  { id: "nomad_elite", name: { en: "Nomad Elite", fa: "کوچ‌نشین ویژه" }, min: 15_000 },
] as const

export type RewardTierId = (typeof REWARD_TIERS)[number]["id"]

export type CustomerView = Customer & {
  /** Net, from the ledger. */
  ltvCents: number
  tripCount: number
  bookingCount: number
  nextTrip: Booking | null
  lastTrip: Booking | null
  points: number
  lifetimePoints: number
  tier: RewardTierId
}

const customerTable = memo((db) => {
  const money = new Map<string, number>()
  for (const entry of ledger(db)) money.set(entry.customerId, (money.get(entry.customerId) ?? 0) + entry.amountCents)
  const trips = new Map<string, Booking[]>()
  for (const booking of db.bookings) {
    const list = trips.get(booking.customerId)
    if (list) list.push(booking)
    else trips.set(booking.customerId, [booking])
  }
  const points = new Map<string, { balance: number; lifetime: number }>()
  for (const event of db.rewards) {
    const entry = points.get(event.customerId) ?? { balance: 0, lifetime: 0 }
    entry.balance += event.points
    if (event.points > 0) entry.lifetime += event.points
    points.set(event.customerId, entry)
  }
  return { money, trips, points }
})

export function customerView(db: Db, customer: Customer): CustomerView {
  const { money, trips, points } = customerTable(db)
  const own = trips.get(customer.id) ?? []
  const live = own.filter((booking) => booking.status !== "cancelled")
  const completed = live.filter((booking) => booking.status === "completed").sort((a, b) => a.endDate.localeCompare(b.endDate))
  const coming = live.filter((booking) => booking.startDate > db.today).sort((a, b) => a.startDate.localeCompare(b.startDate))
  const reward = points.get(customer.id) ?? { balance: 0, lifetime: 0 }
  const tier = [...REWARD_TIERS].reverse().find((item) => reward.lifetime >= item.min) ?? REWARD_TIERS[0]
  return {
    ...customer,
    ltvCents: money.get(customer.id) ?? 0,
    tripCount: completed.length,
    bookingCount: own.length,
    nextTrip: coming[0] ?? null,
    lastTrip: completed[completed.length - 1] ?? null,
    points: reward.balance,
    lifetimePoints: reward.lifetime,
    tier: tier.id,
  }
}

// ---- Marketing ----------------------------------------------------------------------------------------------------------

export type CouponView = Coupon & { uses: number; status: "active" | "scheduled" | "expired" | "exhausted"; revenueInfluencedCents: number }

const couponUse = memo((db) => {
  const uses = new Map<string, { count: number; value: number }>()
  for (const booking of db.bookings) {
    if (!booking.couponId) continue
    const entry = uses.get(booking.couponId) ?? { count: 0, value: 0 }
    entry.count += 1
    entry.value += booking.totalCents
    uses.set(booking.couponId, entry)
  }
  return uses
})

export function couponView(db: Db, coupon: Coupon): CouponView {
  const use = couponUse(db).get(coupon.id) ?? { count: 0, value: 0 }
  let status: CouponView["status"]
  if (coupon.endsAt < db.today) status = "expired"
  else if (coupon.startsAt > db.today) status = "scheduled"
  else status = use.count >= coupon.usageLimit ? "exhausted" : "active"
  return { ...coupon, uses: use.count, status, revenueInfluencedCents: use.value }
}

export type GiftCardView = GiftCard & { balanceCents: number; status: "active" | "used" | "expired" }

const giftCardSpend = memo((db) => {
  const spent = new Map<string, number>()
  for (const payment of db.payments) {
    if (payment.giftCardId && payment.status === "succeeded") spent.set(payment.giftCardId, (spent.get(payment.giftCardId) ?? 0) + payment.amountCents)
  }
  return spent
})

export function giftCardView(db: Db, card: GiftCard): GiftCardView {
  const balanceCents = card.initialCents - (giftCardSpend(db).get(card.id) ?? 0)
  return { ...card, balanceCents, status: card.expiresAt < db.today ? "expired" : balanceCents <= 0 ? "used" : "active" }
}

// ---- Partners -----------------------------------------------------------------------------------------------------------

export function agentStats(db: Db, agentId: string) {
  const agent = byId(db.agents, agentId)
  if (!agent) return null
  const own = db.bookings.filter((booking) => booking.agentId === agentId && booking.status !== "cancelled")
  const completed = own.filter((booking) => booking.status === "completed")
  const paidOut = db.payouts.filter((payout) => payout.payeeId === agentId && payout.status === "paid").reduce((sum, payout) => sum + payout.amountCents, 0)
  const earned = completed.reduce((sum, booking) => sum + commissionOf(booking, agent), 0)
  return { bookings: own.length, salesCents: own.reduce((sum, booking) => sum + booking.totalCents, 0), commissionCents: earned, paidOutCents: paidOut, owedCents: earned - paidOut }
}

export function guideRating(db: Db, guideId: string) {
  const reviews = db.reviews.filter((review) => {
    if (!review.bookingId || review.status !== "published") return false
    const booking = byId(db.bookings, review.bookingId)
    return booking ? byId(db.departures, booking.departureId)?.guideId === guideId : false
  })
  const count = reviews.length
  return { count, average: count === 0 ? 0 : roundTo1(reviews.reduce((sum, review) => sum + review.scores.guide, 0) / count) }
}

