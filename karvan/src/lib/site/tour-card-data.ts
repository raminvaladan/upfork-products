import type { ISODate } from "@/lib/clock"
import type { Locale } from "@/lib/i18n/locales"
import type { GroupType, LocalizedText } from "@/lib/schemas/common"
import type { TourCard } from "@/lib/tour-cards"

/**
 * What Tour Card v2 draws, and nothing else: every prop of a client component lands in the document, and `TourCard` from the book is
 * 1.2 KB of JSON per tour. No zod and no book in this file: a page computes these on the server, and a list can hold them in the browser.
 */
export type TourCardData = {
  id: string
  slug: string
  title: string
  /** The first destination's name, or the first of several. */
  place: string
  countryCode: string
  days: number
  groupType: GroupType
  maxGroup: number
  rating: number
  reviews: number
  /** In USD cents; the card shows them in the visitor's currency. */
  from: number
  was: number | null
  next: ISODate | null
  seats: number | null
  /** The first is always loaded; the rest only when someone hovers the card. */
  photos: string[]
  signature: boolean
  bestSeller: boolean
  isNew: boolean
  freeCancellation: boolean
  /** Only the list variant shows it: send it when you use that variant. */
  summary?: string
}

const NEW_TOURS = 8

/** The newest tours are the last ones added to the catalogue. The book has no launch date, so this is the catalogue number. */
export const newestCodes = (cards: readonly { code: number }[]) => new Set([...cards].sort((a, b) => b.code - a.code).slice(0, NEW_TOURS).map((card) => card.code))

export function toTourCardData(card: TourCard, locale: Locale, options: { newest?: ReadonlySet<number>; summary?: boolean } = {}): TourCardData {
  return {
    id: card.id,
    slug: card.slug,
    title: card.title[locale],
    place: (card.destinationNames[0] as LocalizedText)[locale],
    countryCode: card.countryCode,
    days: card.durationDays,
    groupType: card.groupType,
    maxGroup: card.maxGroup,
    rating: card.rating,
    reviews: card.reviewCount,
    from: card.fromPriceCents,
    was: card.wasPriceCents,
    next: card.nextDeparture,
    seats: card.nextSeatsLeft,
    photos: card.photoIds.slice(0, 3),
    signature: card.signature,
    bestSeller: card.bestSeller,
    isNew: options.newest?.has(card.code) ?? false,
    freeCancellation: card.freeCancellation,
    ...(options.summary ? { summary: card.summary[locale] } : {}),
  }
}
