import type { ISODate } from "@/lib/clock"
import type { DepartureView } from "@/lib/mock/selectors/core"
import { TRAVEL_STYLES } from "@/lib/schemas/vocabulary"
import { filterTours, tourFacets, type TourQuery } from "@/lib/tour-cards"
import type { Extra } from "@/lib/schemas/catalog"
import type { RegionId } from "@/lib/schemas/common"

import { paginate, service, withBook, type Book, type ListQuery } from "./client"

type Db = ReturnType<Book["live"]>

/** Everything /tours/[slug] renders, from one book: the site's (`toursApi.detail`) or the console's, for its preview of a draft (P7c.6). */
export async function tourDetailOf(book: Book, db: Db, tour: Db["tours"][number]) {
  const body = await book.bodies.tourBody(db, tour.id)
  if (!body) return null
  const stayIds = [...new Set(body.itinerary.flatMap((day) => (day.stayId ? [day.stayId] : [])))]
  return {
    tour,
    body,
    card: book.catalog.tourCard(db, tour),
    stats: book.core.tourStats(db, tour.id),
    departures: book.core.departuresForTour(db, tour.id),
    destinations: tour.destinationIds.map((id) => book.byId(db.destinations, id)).filter((item) => item !== undefined),
    stays: stayIds.map((id) => book.byId(db.stays, id)).filter((item) => item !== undefined),
    extras: book.core.offeredExtras(db, tour),
    designer: book.byId(db.staff, tour.designerId) ?? null,
    similar: book.catalog.similarTours(db, tour.id),
  }
}

/** Tours, destinations, styles, stays and extras (§8.2 to §8.6, §10.7, §10.8). */

export const toursApi = service("tours", {
  cards: () => withBook("tours.cards", (book) => book.catalog.tourCards(book.site())),
  search: (query: TourQuery = {}) => withBook("tours.search", (book) => filterTours(book.catalog.tourCards(book.site()), query)),
  facets: (query: TourQuery = {}) => withBook("tours.facets", (book) => tourFacets(filterTours(book.catalog.tourCards(book.site()), query))),
  /** Every tour's record, for what the cards don't carry (who designed it). */
  coreList: () => withBook("tours.coreList", (book) => book.site().tours),
  bySlug: (slug: string) => withBook("tours.bySlug", (book) => book.site().tours.find((tour) => tour.slug === slug) ?? null),
  byId: (id: string) => withBook("tours.byId", (book) => book.byId(book.site().tours, id) ?? null),
  /** Everything /tours/[slug] renders, computed. Null for an unknown slug: the page calls notFound(). */
  detail: (slug: string) =>
    withBook("tours.detail", async (book) => {
      const db = book.site()
      const tour = db.tours.find((item) => item.slug === slug)
      return tour ? tourDetailOf(book, db, tour) : null
    }),
  /** What /checkout reads of a tour and a date: seats as the book counts them, and the extras the tour offers. The departure can be one that has left, or another tour's: the page says so. */
  checkout: (slug: string, departureId: string | null) =>
    withBook("tours.checkout", (book) => {
      const db = book.site()
      const tour = db.tours.find((item) => item.slug === slug)
      if (!tour) return null
      return {
        tour,
        place: book.byId(db.destinations, tour.destinationIds[0] as string) ?? null,
        departure: departureId ? (book.core.departureById(db, departureId) ?? null) : null,
        upcoming: book.core.departuresForTour(db, tour.id),
        extras: book.core.offeredExtras(db, tour),
      }
    }),
  /** What the success page offers after a booking, and why: the same place first, since someone just chose it, and otherwise what people who took this tour also booked. */
  afterBooking: (tourId: string) =>
    withBook("tours.afterBooking", (book) => {
      const db = book.site()
      const tour = book.byId(db.tours, tourId)
      if (!tour) return null
      const place = book.byId(db.destinations, tour.destinationIds[0] as string) ?? null
      const samePlace = db.tours.filter((other) => other.id !== tourId && other.destinationIds.some((id) => tour.destinationIds.includes(id))).map((other) => book.catalog.tourCard(db, other))
      const near = samePlace.length >= 3
      return { tour, place, next: near ? samePlace.slice(0, 6) : book.catalog.alsoBooked(db, tourId, [], 6), reason: near ? ("place" as const) : ("also" as const), reasonPlace: near ? (place?.name ?? null) : null }
    }),
  destinationBody: (destinationId: string) => withBook("tours.destinationBody", (book) => book.bodies.destinationBody(book.site(), destinationId)),
  /** Other tours the people who booked this one also booked (§8.3). The book has bookings, not page views, so that's what it counts. */
  alsoBooked: (tourId: string, exclude: readonly string[] = []) => withBook("tours.alsoBooked", (book) => book.catalog.alsoBooked(book.site(), tourId, exclude)),
  /** A question from the tour page: it lands in the overlay until a real inbox answers it. */
  askQuestion: (input: { tourId: string; name: string; question: string }) => withBook("tours.askQuestion", (book) => book.mutations.askQuestion(input)),
  /** An itinerary alone, for the traveler's trip page and the admin's tour page. */
  body: (tourId: string) => withBook("tours.body", (book) => book.bodies.tourBody(book.site(), tourId)),
  deals: () => withBook("tours.deals", (book) => book.catalog.dealTours(book.site())),
  lastMinute: (limit = 6) => withBook("tours.lastMinute", (book) => book.catalog.lastMinute(book.site(), limit)),
  trending: (limit = 8) => withBook("tours.trending", (book) => book.catalog.trendingTours(book.site(), limit)),
  /** Every published slug, for generateStaticParams and the sitemap. */
  slugs: () => withBook("tours.slugs", (book) => book.site().tours.map((tour) => tour.slug)),
})

export const destinationsApi = service("destinations", {
  cards: (region?: RegionId) =>
    withBook("destinations.cards", (book) => book.catalog.destinationCards(book.site()).filter((card) => !region || card.region === region)),
  bySlug: (slug: string) => withBook("destinations.bySlug", (book) => book.site().destinations.find((item) => item.slug === slug) ?? null),
  detail: (slug: string) =>
    withBook("destinations.detail", async (book) => {
      const db = book.site()
      const destination = db.destinations.find((item) => item.slug === slug)
      if (!destination) return null
      const body = await book.bodies.destinationBody(db, destination.id)
      if (!body) return null
      return {
        destination,
        body,
        card: book.catalog.destinationCard(db, destination),
        tours: db.tours.filter((tour) => tour.destinationIds.includes(destination.id)).map((tour) => book.catalog.tourCard(db, tour)),
        stays: db.stays.filter((stay) => stay.destinationId === destination.id),
      }
    }),
  /** What a destination's own tours can add on, the things to do there: only extras tied to this place. */
  activities: (destinationId: string) => withBook("destinations.activities", (book) => book.site().extras.filter((extra) => extra.type === "activity" && extra.destinationIds.includes(destinationId))),
  regions: () => withBook("destinations.regions", (book) => book.site().regions),
  slugs: () => withBook("destinations.slugs", (book) => book.site().destinations.map((item) => item.slug)),
})

export const stylesApi = service("styles", {
  list: () => withBook("styles.list", (book) => book.site().travelStyles),
  /** A style page's own words. A chunk of their own, read only by these pages, not part of the book. */
  editorial: async (slug: string) => {
    if (!TRAVEL_STYLES.includes(slug as never)) return null
    const { STYLE_EDITORIAL } = await import("@/lib/mock/content/styles-editorial")
    return STYLE_EDITORIAL[slug as keyof typeof STYLE_EDITORIAL]
  },
  detail: (slug: string) =>
    withBook("styles.detail", (book) => {
      const db = book.site()
      const style = db.travelStyles.find((item) => item.slug === slug)
      if (!style) return null
      return { style, tours: db.tours.filter((tour) => (tour.styles as string[]).includes(slug)).map((tour) => book.catalog.tourCard(db, tour)) }
    }),
})

export const extrasApi = service("extras", {
  list: (query?: ListQuery<Extra>) => withBook("extras.list", (book) => paginate(book.live().extras, { pageSize: 0, ...query })),
  stays: () => withBook("extras.stays", (book) => book.live().stays),
})

/** Departures with their computed seats. */
export const departuresApi = service("departures", {
  forTour: (tourId: string) => withBook("departures.forTour", (book) => book.core.departuresForTour(book.live(), tourId)),
  byId: (id: string) => withBook("departures.byId", (book) => book.core.departureById(book.live(), id) ?? null),
  /** A full departure's waitlist (§8.3), as the demo traveler until P5b signs anyone in. */
  joinWaitlist: (id: string, seats: number) => withBook("departures.joinWaitlist", (book) => book.mutations.joinWaitlist(book.live(), id, seats)),
  list: (query?: ListQuery<DepartureView>) =>
    withBook("departures.list", (book) => paginate(book.core.allDepartures(book.live()), { pageSize: 50, ...query })),
  between: (from: ISODate, to: ISODate) =>
    withBook("departures.between", (book) => book.core.allDepartures(book.live()).filter((view) => view.startDate >= from && view.startDate <= to)),
  /** The manifest of §10.5: everyone on it, with what operations must know. */
  manifest: (id: string) =>
    withBook("departures.manifest", (book) => {
      const db = book.live()
      const departure = book.core.departureById(db, id)
      if (!departure) return null
      const bookings = db.bookings.filter((booking) => booking.departureId === id && booking.status !== "cancelled")
      const travelers = bookings.flatMap((booking) =>
        booking.travelerIds.flatMap((travelerId) => {
          const traveler = book.byId(db.travelers, travelerId)
          return traveler ? [{ traveler, bookingId: booking.id, customerId: booking.customerId }] : []
        }),
      )
      const named = travelers.length
      const seats = bookings.reduce((sum, booking) => sum + book.core.seatsOf(booking), 0)
      return { departure, tour: book.byId(db.tours, departure.tourId) ?? null, guide: book.byId(db.guides, departure.guideId) ?? null, bookings, travelers, seats, namesPending: seats - named }
    }),
})
