import type { ISODate } from "@/lib/clock"
import type { RegionId, TravelStyle } from "@/lib/schemas/common"
import type { DestinationCardData } from "@/components/site/cards/destination-card"
import type { TourCardData } from "@/lib/site/tour-card-data"
import type { Climate } from "@/lib/site/tour-page"

/** What the destination pages show, in one language. No book and no zod: a client component may take these types (DECISIONS P2a.3). */

export type DestinationTourRow = TourCardData & { styles: TravelStyle[] }

export type DestinationStop = { name: string; lat: number; lng: number; blurb: string }

export type DestinationExperience = { id: string; name: string; description: string; price: number; unit: "per_person" | "per_booking"; photoId: string; alt: string }

export type DestinationStory = { slug: string; title: string; excerpt: string; photoId: string; alt: string; minutes: number; category: string }

export type DestinationPageData = {
  day: ISODate
  slug: string
  name: string
  country: string
  countryCode: string
  region: RegionId
  regionName: string
  tagline: string
  description: string
  lat: number
  lng: number
  currency: string
  currencyName: string
  language: string
  timezone: string
  /** Minutes from UTC, on the day this page was rendered. */
  offset: number
  visa: string
  money: string
  climate: Climate
  bestMonths: number[]
  /** One level per month, January first: 0 quiet, 1 in between, 2 busy. */
  crowd: number[]
  coverAlt: string
  coverColor: string | null
  gallery: { id: string; alt: string; caption: string | null }[]
  highlights: string[]
  tours: DestinationTourRow[]
  from: number | null
  rating: number
  reviews: number
  experiences: DestinationExperience[]
  stops: DestinationStop[]
  stories: DestinationStory[]
  faqs: { id: string; q: string; a: string }[]
  related: DestinationCardData[]
}

/**
 * How busy a month is, as far as the book can say. It has no visitor counts, so this is the same reading the prices are set by: a destination's best months are its high season, the months beside them are in between, the rest are quiet
 * (`priceBand` in the book's departures, tested against it). The page says so in a sentence, because a crowd figure that came from nowhere is exactly what this template doesn't do.
 */
export function crowdLevels(bestMonths: readonly number[]) {
  return Array.from({ length: 12 }, (_, index) => {
    const month = index + 1
    if (bestMonths.includes(month)) return 2
    return bestMonths.includes((month % 12) + 1) || bestMonths.includes(((month + 10) % 12) + 1) ? 1 : 0
  })
}

export type DestinationIndexData = {
  day: ISODate
  /** January first, whole degrees: the day's high in each month, for a chip beside "where to go". */
  highs: Record<string, number[]>
  bestMonths: Record<string, number[]>
  taglines: Record<string, string>
}

/** The month a page opens on, from the URL. */
export const parseMonth = (value: string | undefined | null) => {
  const month = Number(value)
  return Number.isInteger(month) && month >= 1 && month <= 12 ? month : null
}
