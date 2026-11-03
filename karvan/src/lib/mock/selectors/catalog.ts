import { addDays } from "@/lib/clock"
import { byId, type Db } from "@/lib/mock/db"
import type { TourCard } from "@/lib/tour-cards"
import type { DestinationCore, TourCore } from "@/lib/schemas/catalog"

import { departuresForTour, tourStats } from "./core"

/** The list views of the shop: what a card or a mega menu needs, with its numbers computed. */

export function tourCard(db: Db, tour: TourCore): TourCard {
  const stats = tourStats(db, tour.id)
  const destinations = tour.destinationIds.map((id) => byId(db.destinations, id) as DestinationCore)
  const home = destinations[0] as DestinationCore
  // A card promises a departure someone can still book: a full one three weeks away says nothing useful.
  const nextOpen = departuresForTour(db, tour.id).find((view) => view.seatsLeft > 0) ?? null
  return {
    id: tour.id,
    slug: tour.slug,
    code: tour.code,
    kind: tour.kind,
    title: tour.title,
    summary: tour.summary,
    destinationIds: tour.destinationIds,
    destinationNames: destinations.map((item) => item.name),
    regions: [...new Set(destinations.map((item) => item.region))],
    countryCode: home.countryCode,
    coords: home.coords,
    startCity: tour.startCity,
    endCity: tour.endCity,
    styles: tour.styles,
    durationDays: tour.durationDays,
    groupType: tour.groupType,
    minGroup: tour.minGroup,
    maxGroup: tour.maxGroup,
    ageMin: tour.ageMin,
    activityLevel: tour.activityLevel,
    accommodation: tour.accommodation,
    guideLanguages: tour.guideLanguages,
    includesFlights: tour.includesFlights,
    includesGuide: tour.includesGuide,
    mealsIncluded: tour.mealsIncluded,
    instantConfirmation: tour.instantConfirmation,
    freeCancellation: tour.freeCancellation,
    signature: tour.signature,
    bestSeller: stats.bestSeller,
    photoIds: tour.photoIds.slice(0, 5),
    rating: stats.rating.average,
    reviewCount: stats.rating.count,
    fromPriceCents: stats.fromPriceCents,
    wasPriceCents: stats.wasPriceCents,
    nextDeparture: nextOpen?.startDate ?? null,
    nextSeatsLeft: nextOpen?.seatsLeft ?? null,
    upcomingCount: stats.upcomingCount,
    seasonMonths: tour.seasonMonths,
    bookingCount: stats.bookingCount,
  }
}

export const tourCards = (db: Db) => db.tours.map((tour) => tourCard(db, tour))

export type DestinationCard = DestinationCore & {
  tourCount: number
  fromPriceCents: number | null
  rating: number
  reviewCount: number
  coverPhotoId: string
}

export function destinationCard(db: Db, destination: DestinationCore): DestinationCard {
  const tours = db.tours.filter((tour) => tour.destinationIds.includes(destination.id))
  const stats = tours.map((tour) => tourStats(db, tour.id))
  const reviewCount = stats.reduce((sum, item) => sum + item.rating.count, 0)
  const weighted = stats.reduce((sum, item) => sum + item.rating.average * item.rating.count, 0)
  return {
    ...destination,
    tourCount: tours.length,
    fromPriceCents: stats.length ? Math.min(...stats.map((item) => item.fromPriceCents)) : null,
    rating: reviewCount === 0 ? 0 : Math.round((weighted / reviewCount) * 10) / 10,
    reviewCount,
    coverPhotoId: `dest-${destination.slug}-cover`,
  }
}

export const destinationCards = (db: Db) => db.destinations.map((destination) => destinationCard(db, destination))

/** Tours with the same places or styles, the closest first. */
export function similarTours(db: Db, tourId: string, limit = 6) {
  const tour = byId(db.tours, tourId)
  if (!tour) return []
  return db.tours
    .filter((other) => other.id !== tourId)
    .map((other) => ({
      other,
      score:
        other.destinationIds.filter((id) => tour.destinationIds.includes(id)).length * 3 +
        other.styles.filter((style) => tour.styles.includes(style)).length +
        (byId(db.destinations, other.destinationIds[0] as string)?.region === byId(db.destinations, tour.destinationIds[0] as string)?.region ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score || a.other.code - b.other.code)
    .slice(0, limit)
    .map(({ other }) => tourCard(db, other))
}

/** Tours booked by the same customers, the most shared first; if the book has too few, the best rated with a style in common fill the row. */
export function alsoBooked(db: Db, tourId: string, exclude: readonly string[] = [], limit = 6) {
  const tour = byId(db.tours, tourId)
  if (!tour) return []
  const customers = new Set(db.bookings.filter((booking) => booking.tourId === tourId).map((booking) => booking.customerId))
  const counts = new Map<string, number>()
  for (const booking of db.bookings) {
    if (booking.tourId !== tourId && customers.has(booking.customerId)) counts.set(booking.tourId, (counts.get(booking.tourId) ?? 0) + 1)
  }
  const skip = new Set([tourId, ...exclude])
  return db.tours
    .filter((other) => !skip.has(other.id))
    .map((other) => ({ card: tourCard(db, other), shared: counts.get(other.id) ?? 0, style: other.styles.some((style) => tour.styles.includes(style)) ? 1 : 0 }))
    .sort((a, b) => b.shared - a.shared || b.style - a.style || b.card.rating - a.card.rating || a.card.code - b.card.code)
    .slice(0, limit)
    .map(({ card }) => card)
}

/** §8.6: tours with a deal on a departure that still has seats. */
export const dealTours = (db: Db) => tourCards(db).filter((card) => card.wasPriceCents !== null)

/** What people booked lately (§8.1's Trending tab): bookings made in the last `days` days, ties broken by reviews. */
export function trendingTours(db: Db, limit = 8, days = 120) {
  const since = addDays(db.today, -days)
  const counts = new Map<string, number>()
  for (const booking of db.bookings) {
    if (booking.status !== "cancelled" && booking.createdAt.slice(0, 10) >= since) counts.set(booking.tourId, (counts.get(booking.tourId) ?? 0) + 1)
  }
  return tourCards(db)
    .sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0) || b.reviewCount - a.reviewCount)
    .slice(0, limit)
}

/** §7.1's "Last-minute departures": the next few weeks, with room left. */
export function lastMinute(db: Db, limit = 6) {
  return db.tours
    .flatMap((tour) => departuresForTour(db, tour.id).filter((view) => view.seatsLeft > 0).slice(0, 1).map((view) => ({ tour: tourCard(db, tour), departure: view })))
    .sort((a, b) => a.departure.startDate.localeCompare(b.departure.startDate))
    .slice(0, limit)
}
