import type { ISODate } from "@/lib/clock"
import type { DepartureStatus } from "@/lib/mock/selectors/core"
import type { AccommodationLevel, GroupType } from "@/lib/schemas/common"
import type { TourCardData } from "@/lib/site/tour-card-data"

/** What /tours/[slug] shows, in one language and no heavier than it must be. No book and no zod: a client component may take these types (DECISIONS P2a.3). */

export type DepartureRow = {
  id: string
  start: ISODate
  end: ISODate
  price: number
  sale: number | null
  status: DepartureStatus
  seats: number
  capacity: number
}

export type TourExtra = {
  id: string
  type: "insurance" | "transfer" | "activity" | "upgrade" | "night"
  name: string
  description: string
  price: number
  unit: "per_person" | "per_booking"
  photoId: string
}

export type DayStop = { name: string; lat: number; lng: number }

export type TourDay = {
  day: number
  title: string
  body: string
  stops: DayStop[]
  meals: ("breakfast" | "lunch" | "dinner")[]
  stay: string | null
  photoId: string
  extraIds: string[]
  /** The console's rich text (P7c), a safe subset of HTML; `body` is the same words as plain text. */
  html?: string | null
  activities?: string[]
}

export type StayCard = {
  id: string
  name: string
  type: string
  stars: number
  summary: string
  place: string
  rooms: string[]
  amenities: string[]
  photos: string[]
  alt: string
  fromDay: number
  toDay: number
}

export type ReviewCard = {
  id: string
  author: string
  country: string
  language: "en" | "fa"
  rating: number
  type: "solo" | "couple" | "family" | "friends"
  body: string
  photos: string[]
  helpful: number
  date: ISODate
  verified: boolean
  reply: { by: string; body: string } | null
}

export type ReviewSummary = {
  count: number
  average: number
  distribution: [number, number, number, number, number]
  scores: { guide: number; accommodation: number; value: number; itinerary: number }
  withPhotos: number
  byLanguage: { en: number; fa: number }
  byType: Record<ReviewCard["type"], number>
}

export type ReviewChip = { id: string; mentions: number; average: number }

export type Climate = { high: number[]; low: number[]; rainMm: number[] }

export type BookingFacts = {
  tourId: string
  slug: string
  title: string
  ageMin: number
  nights: number
  singleSupplement: number
  freeCancellation: boolean
  instant: boolean
  /** The tour's price rules as `quote` reads them (P7c.2). */
  rules: { childPct: number; infantPct: number; groups: readonly { min: number; pct: number }[]; depositPct: number }
  /** False when this browser's book has taken the tour off sale (P7c.4): the widget says so and books nothing. */
  onSale?: boolean
}

export type TourPageData = {
  day: ISODate
  booking: BookingFacts
  id: string
  slug: string
  code: number
  kind: "flagship" | "generated"
  title: string
  summary: string
  place: string
  country: string
  countryCode: string
  places: string[]
  startCity: string
  endCity: string
  days: number
  groupType: GroupType
  minGroup: number
  maxGroup: number
  ageMin: number
  level: number
  accommodation: AccommodationLevel
  languages: string[]
  flights: boolean
  guide: boolean
  meals: number
  signature: boolean
  bestSeller: boolean
  styles: string[]
  from: number
  was: number | null
  photos: string[]
  coverSrc: string
  /** Alt text for the five photos in the page; the rest come with the lightbox. */
  photoAlts: string[]
  highlights: { text: string; photoId: string; alt: string }[]
  designer: { name: string; role: string; seed: string; note: string } | null
  itinerary: TourDay[]
  departures: DepartureRow[]
  stays: StayCard[]
  inclusions: string[]
  exclusions: string[]
  extras: TourExtra[]
  summaryReviews: ReviewSummary
  reviews: ReviewCard[]
  chips: ReviewChip[]
  questions: { q: string; a: string }[]
  know: {
    visa: string
    health: string
    money: string
    currency: string
    language: string
    timezone: string
    packing: string[]
    customs: string[]
    connectivity: string
    climate: Climate
    climatePlace: string
    bestMonths: number[]
  }
  similar: TourCardData[]
  alsoBooked: TourCardData[]
  seo: { title: string; description: string }
  /** The tour's own crops, by photo id (P7c's media step): `[x, y]` in per cent, what `KarvanImage` crops by. */
  focal?: Record<string, readonly [number, number]>
  videoUrl?: string | null
}

export type PhotoExtra = { id: string; alt: string; credit: string | null }

/** What the checkout reads: the URL is the handover, so a reload or a shared link keeps the choice. P5a's `parseBookingHref` is the other side of this. */
export type BookingSelection = {
  slug: string
  departureId: string
  adults: number
  children: number
  infants: number
  rooms: number
  extraIds: string[]
  coupon: string | null
}

export function bookingHref(selection: BookingSelection) {
  const query = new URLSearchParams({
    tour: selection.slug,
    departure: selection.departureId,
    adults: String(selection.adults),
  })
  if (selection.children) query.set("children", String(selection.children))
  if (selection.infants) query.set("infants", String(selection.infants))
  query.set("rooms", String(selection.rooms))
  if (selection.extraIds.length) query.set("extras", selection.extraIds.join(","))
  if (selection.coupon) query.set("coupon", selection.coupon)
  return `/checkout?${query}`
}

const asInt = (value: string | null, min: number, max: number) => {
  const number = Number(value)
  return value !== null && Number.isInteger(number) && number >= min && number <= max ? number : null
}

/** The reverse, for /checkout (P5a). Null when it can't say what's being booked. */
export function parseBookingHref(query: URLSearchParams): BookingSelection | null {
  const slug = query.get("tour")
  const departureId = query.get("departure")
  const adults = asInt(query.get("adults"), 1, 30)
  if (!slug || !departureId || adults === null) return null
  return {
    slug,
    departureId,
    adults,
    children: asInt(query.get("children"), 0, 30) ?? 0,
    infants: asInt(query.get("infants"), 0, 30) ?? 0,
    rooms: asInt(query.get("rooms"), 0, 30) ?? 1,
    extraIds: query.get("extras")?.split(",").filter(Boolean) ?? [],
    coupon: query.get("coupon"),
  }
}
