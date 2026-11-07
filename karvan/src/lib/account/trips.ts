import { nextDueOf, pendingOf } from "@/lib/api/bookings"
import { addDays, diffDays, type ISODate } from "@/lib/clock"
import { bookingMoney, REWARD_TIERS, rewardStanding, type BookingMoney } from "@/lib/mock/selectors/money"

export { rewardStanding, REWARD_TIERS }
import { refundPct } from "@/lib/pricing"
import type { Booking, Invoice, Payment, Refund, Review } from "@/lib/schemas/commerce"
import type { Thread } from "@/lib/schemas/content"
import type { Traveler } from "@/lib/schemas/people"
import { passportWarning } from "@/lib/site/checkout"
import { BRIEFING_DAYS, bookingTimeline, type TrackStepView } from "@/lib/site/track"

import type { CatalogStaff, CatalogTour, TripCatalog } from "./catalog"
import type { AccountRows } from "./rows"

/**
 * What a traveler's trips mean, from their rows alone: which tab a trip sits in, what it still needs, what to do next, and the numbers
 * the overview counts. No book, no React, no words: pages and unit tests take this file as it is.
 */

export const TRIP_TABS = ["itinerary", "documents", "travelers", "payments", "addons", "messages", "manage"] as const
export type TripTab = (typeof TRIP_TABS)[number]
export const isTripTab = (value: string | null): value is TripTab => TRIP_TABS.includes(value as TripTab)

export type TripPhase = "upcoming" | "past" | "cancelled"

/** Cancelled is its own tab; a trip that has ended, or that the book calls completed, is past; everything else is still ahead, a trip under way included. */
export function tripPhase(booking: Pick<Booking, "status" | "endDate">, today: ISODate): TripPhase {
  if (booking.status === "cancelled") return "cancelled"
  if (booking.status === "completed" || booking.endDate < today) return "past"
  return "upcoming"
}

export type Trip = {
  booking: Booking
  tour: CatalogTour | null
  money: BookingMoney
  phase: TripPhase
  seats: number
  travelers: Traveler[]
  payments: Payment[]
  refunds: Refund[]
  invoice: Invoice | null
  review: Review | null
  thread: Thread | null
  coordinator: CatalogStaff | null
}

export function tripsOf(rows: AccountRows, catalog: TripCatalog | undefined, today: ISODate): Trip[] {
  const tours = new Map(catalog?.tours.map((tour) => [tour.id, tour]))
  const staff = new Map(catalog?.staff.map((person) => [person.id, person]))
  const people = new Map(rows.travelers.map((person) => [person.id, person]))
  return rows.bookings.map((booking) => ({
    booking,
    tour: tours.get(booking.tourId) ?? null,
    money: bookingMoney(rows, booking),
    phase: tripPhase(booking, today),
    seats: booking.adults + booking.children + booking.infants,
    travelers: booking.travelerIds.flatMap((id) => people.get(id) ?? []),
    payments: rows.payments.filter((payment) => payment.bookingId === booking.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    refunds: rows.refunds.filter((refund) => refund.bookingId === booking.id),
    invoice: rows.invoices.find((invoice) => invoice.bookingId === booking.id) ?? null,
    review: rows.reviews.find((review) => review.bookingId === booking.id) ?? null,
    thread: rows.threads.filter((thread) => thread.bookingId === booking.id).sort((a, b) => (b.messages.at(-1)?.createdAt ?? "").localeCompare(a.messages.at(-1)?.createdAt ?? ""))[0] ?? null,
    coordinator: staff.get(booking.assigneeId) ?? null,
  }))
}

/** Soonest first for what's ahead; most recent first for what's behind. */
export const byNearest = (a: Trip, b: Trip) => (a.phase === "upcoming" ? a.booking.startDate.localeCompare(b.booking.startDate) : b.booking.startDate.localeCompare(a.booking.startDate))

export const nextTripOf = (trips: readonly Trip[]) => trips.filter((trip) => trip.phase === "upcoming").sort(byNearest)[0] ?? null

const paidDays = (trip: Trip) => trip.payments.filter((payment) => payment.status === "succeeded").map((payment) => payment.createdAt.slice(0, 10))

/** The status line, from the same function `/track-booking` draws (DECISIONS P4c.16). Empty for a cancelled trip, which has its own panel. */
export function timelineOf(trip: Trip, today: ISODate): TrackStepView[] {
  if (trip.phase === "cancelled") return []
  const { booking } = trip
  return bookingTimeline({ status: booking.status, createdOn: booking.createdAt.slice(0, 10), startDate: booking.startDate, endDate: booking.endDate, paidOn: paidDays(trip), balanceDue: nextDueOf(booking.schedule, trip.money.paidCents), today })
}

export const balanceDueOf = (trip: Pick<Trip, "booking" | "money">) => (trip.money.dueCents > 0 ? nextDueOf(trip.booking.schedule, trip.money.paidCents) : null)
export const waitingOf = (trip: Pick<Trip, "booking" | "payments">) => (trip.booking.status === "pending" ? pendingOf(trip.payments) : null)

export type NextAction =
  | { id: "awaiting"; tab: "payments"; cents: number; method: "bank_transfer" | "usdt" }
  | { id: "pay"; tab: "payments"; cents: number; due: ISODate | null }
  | { id: "name"; tab: "travelers"; missing: number }
  | { id: "itinerary"; tab: "itinerary" }
  | { id: "documents"; tab: "documents" }
  | { id: "review"; tab: null }
  | { id: "refund"; tab: "payments"; cents: number }
  | { id: "rebook"; tab: null }

/** The one thing a trip asks of its traveler now, in the order they'd want it: money that's waiting, money that's due, names, then the trip itself. */
export function nextAction(trip: Trip, today: ISODate): NextAction {
  if (trip.phase === "cancelled") {
    const open = trip.refunds.find((refund) => refund.status === "pending")
    return open ? { id: "refund", tab: "payments", cents: open.amountCents } : { id: "rebook", tab: null }
  }
  if (trip.phase === "past") return trip.review ? { id: "rebook", tab: null } : { id: "review", tab: null }
  const waiting = waitingOf(trip)
  if (waiting) return { id: "awaiting", tab: "payments", cents: waiting.cents, method: waiting.method }
  if (trip.money.dueCents > 0) return { id: "pay", tab: "payments", cents: trip.money.dueCents, due: balanceDueOf(trip) }
  if (trip.travelers.length < trip.seats) return { id: "name", tab: "travelers", missing: trip.seats - trip.travelers.length }
  if (diffDays(today, trip.booking.startDate) <= BRIEFING_DAYS) return { id: "itinerary", tab: "itinerary" }
  return { id: "documents", tab: "documents" }
}

export type ReadinessId = "passports" | "named" | "dietary" | "insurance" | "balance" | "documents" | "packing"
export type ReadinessItem = { id: ReadinessId; done: boolean; tab: TripTab; on: ISODate | null; count: number }

/** The insurance extras, by id prefix: the seed's three, and any a real catalogue adds under the same name. */
export const isInsuranceExtra = (id: string | null) => id !== null && id.startsWith("ext-insurance-")

/**
 * §9.1's checklist, every item from the booking and its traveler rows (DECISIONS P6a.6). Done means the record says so or our side is
 * ready, never that a visa was granted: the visa line is about the support letter being ready, and its words say so.
 */
export function readinessOf(trip: Trip, today: ISODate): ReadinessItem[] {
  const { booking, travelers } = trip
  const steps = timelineOf(trip, today)
  const done = (id: string) => steps.find((step) => step.id === id)?.state === "done"
  const shortPassports = travelers.filter((person) => person.passport.expiry <= today || passportWarning(person.passport.expiry, today, booking.endDate) !== null)
  const named = travelers.length >= trip.seats
  const insured = booking.lines.some((line) => line.kind === "extra" && isInsuranceExtra(line.extraId))
  return [
    { id: "passports", done: named && shortPassports.length === 0, tab: "travelers", on: null, count: shortPassports.length },
    { id: "named", done: named, tab: "travelers", on: null, count: Math.max(0, trip.seats - travelers.length) },
    { id: "dietary", done: named, tab: "travelers", on: null, count: travelers.filter((person) => person.dietary.length > 0).length },
    { id: "insurance", done: insured, tab: "addons", on: null, count: 0 },
    { id: "balance", done: trip.money.dueCents === 0, tab: "payments", on: balanceDueOf(trip), count: 0 },
    { id: "documents", done: done("documents"), tab: "documents", on: null, count: 0 },
    { id: "packing", done: done("briefing"), tab: "itinerary", on: addDays(booking.startDate, -BRIEFING_DAYS), count: 0 },
  ]
}

/** What cancelling today gives back, from the same rule the tour page, the conditions and the e-ticket print (DECISIONS P4d.12, P4d.13), rounded as `cancelBooking` rounds it. */
export function cancelQuote(trip: Pick<Trip, "booking" | "money" | "tour">, today: ISODate) {
  const daysBefore = diffDays(today, trip.booking.startDate)
  const pct = refundPct(daysBefore, trip.tour?.freeCancellation ?? false)
  const refundCents = trip.money.paidCents > 0 && pct > 0 ? Math.round((trip.money.paidCents * pct) / 100) : 0
  return { daysBefore, pct, refundCents, keptCents: trip.money.paidCents - refundCents }
}

/** The overview's four numbers and how each grew, trip by trip: counted from completed trips and reward rows, never typed. */
export function statsOf(trips: readonly Trip[], rows: Pick<AccountRows, "rewards">) {
  const done = trips.filter((trip) => trip.booking.status === "completed").sort((a, b) => a.booking.endDate.localeCompare(b.booking.endDate))
  const seen = new Set<string>()
  const series = { trips: [] as number[], countries: [] as number[], nights: [] as number[], points: [] as number[] }
  let nights = 0
  done.forEach((trip, index) => {
    for (const code of trip.tour?.countries ?? []) seen.add(code)
    nights += Math.max(0, (trip.tour?.days ?? 1) - 1)
    series.trips.push(index + 1)
    series.countries.push(seen.size)
    series.nights.push(nights)
  })
  let running = 0
  for (const event of [...rows.rewards].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    running += event.points
    series.points.push(running)
  }
  return { trips: done.length, countries: seen.size, nights, points: rewardStanding(rows.rewards).balance, series, visited: [...seen], completed: done }
}

export type TripSort = "soonest" | "booked" | "price"
export const TRIP_SORTS: readonly TripSort[] = ["soonest", "booked", "price"]

/** §9.2's sorts. "Soonest" is nearest first in whichever tab: upcoming by how soon it leaves, past by how recently it ended. */
export function sortTrips(trips: readonly Trip[], sort: TripSort) {
  const list = [...trips]
  if (sort === "booked") return list.sort((a, b) => b.booking.createdAt.localeCompare(a.booking.createdAt))
  if (sort === "price") return list.sort((a, b) => b.booking.totalCents - a.booking.totalCents || a.booking.id.localeCompare(b.booking.id))
  return list.sort(byNearest)
}

/** A search over what a trip card shows: its reference, title, place, cities and the travelers' names, in any case and either script's digits. */
export function tripMatches(trip: Trip, query: string, normalize: (text: string) => string) {
  const needle = normalize(query)
  if (!needle) return true
  const hay = [trip.booking.id, trip.tour?.title, trip.tour?.place, trip.tour?.startCity, trip.tour?.endCity, ...trip.travelers.flatMap((person) => [person.name.en, person.name.fa])].filter(Boolean).map((text) => normalize(text as string))
  return hay.some((text) => text.includes(needle))
}
