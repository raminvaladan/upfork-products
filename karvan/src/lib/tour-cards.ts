import type { AccommodationLevel, GroupType, LocalizedText, PhotoId, RegionId, TravelStyle } from "@/lib/schemas/common"

/**
 * A tour as a list shows it, and how a list filters and sorts it (§8.2). No book, no zod: the /tours page sends these from the
 * server, localized, and the browser filters them with this file alone (DECISIONS P2a.3).
 */

export type TourCard<Text = LocalizedText> = {
  id: string
  slug: string
  code: number
  kind: "flagship" | "generated"
  title: Text
  summary: Text
  destinationIds: string[]
  destinationNames: Text[]
  regions: RegionId[]
  countryCode: string
  coords: { lat: number; lng: number }
  startCity: Text
  endCity: Text
  styles: TravelStyle[]
  durationDays: number
  groupType: GroupType
  minGroup: number
  maxGroup: number
  ageMin: number
  activityLevel: number
  accommodation: AccommodationLevel
  guideLanguages: string[]
  includesFlights: boolean
  includesGuide: boolean
  mealsIncluded: number
  instantConfirmation: boolean
  freeCancellation: boolean
  signature: boolean
  bestSeller: boolean
  photoIds: PhotoId[]
  rating: number
  reviewCount: number
  fromPriceCents: number
  /** The regular price when `fromPriceCents` is a deal, otherwise null. */
  wasPriceCents: number | null
  nextDeparture: string | null
  /** Seats left on that next departure, so urgency only ever comes from data (§8.3). */
  nextSeatsLeft: number | null
  upcomingCount: number
  /** Each 1 to 12: the months it leaves in (§8.2's departure-month filter). */
  seasonMonths: number[]
  bookingCount: number
}

export const DURATION_PRESETS = [
  { id: "weekend", min: 1, max: 2 },
  { id: "short", min: 3, max: 4 },
  { id: "week-minus", min: 5, max: 6 },
  { id: "week", min: 7, max: 9 },
  { id: "long", min: 10, max: 13 },
  { id: "epic", min: 14, max: 99 },
] as const

export const TOUR_SORTS = ["recommended", "price_asc", "price_desc", "rating", "duration", "soonest", "popular"] as const
export type TourSort = (typeof TOUR_SORTS)[number]

export type TourQuery = {
  q?: string
  destinationIds?: string[]
  regions?: RegionId[]
  styles?: TravelStyle[]
  month?: number
  minDays?: number
  maxDays?: number
  minPriceCents?: number
  maxPriceCents?: number
  groupTypes?: GroupType[]
  activityLevels?: number[]
  minRating?: number
  accommodation?: AccommodationLevel[]
  guideLanguages?: string[]
  flights?: boolean
  meals?: boolean
  guide?: boolean
  dealsOnly?: boolean
  signatureOnly?: boolean
  instantOnly?: boolean
  freeCancellationOnly?: boolean
  sort?: TourSort
}

const overlaps = <T>(wanted: readonly T[] | undefined, has: readonly T[]) => !wanted?.length || wanted.some((item) => has.includes(item))
const textOf = (value: unknown) => (typeof value === "string" ? value : Object.values(value as Record<string, string>).join(" "))

/** A tour that passes every set filter. Works on a card whose text is one language or both. */
export function matchesTour<Text>(card: TourCard<Text>, query: TourQuery) {
  if (query.q) {
    const needle = query.q.toLocaleLowerCase()
    const haystack = [card.title, card.summary, ...card.destinationNames].map(textOf).join(" ").toLocaleLowerCase()
    if (!haystack.includes(needle)) return false
  }
  if (!overlaps(query.destinationIds, card.destinationIds)) return false
  if (!overlaps(query.regions, card.regions)) return false
  if (!overlaps(query.styles, card.styles)) return false
  if (query.month && !card.seasonMonths.includes(query.month)) return false
  if (query.minDays && card.durationDays < query.minDays) return false
  if (query.maxDays && card.durationDays > query.maxDays) return false
  if (query.minPriceCents && card.fromPriceCents < query.minPriceCents) return false
  if (query.maxPriceCents && card.fromPriceCents > query.maxPriceCents) return false
  if (!overlaps(query.groupTypes, [card.groupType])) return false
  if (!overlaps(query.activityLevels, [card.activityLevel])) return false
  if (query.minRating && card.rating < query.minRating) return false
  if (!overlaps(query.accommodation, [card.accommodation])) return false
  if (!overlaps(query.guideLanguages, card.guideLanguages)) return false
  if (query.flights && !card.includesFlights) return false
  if (query.meals && card.mealsIncluded === 0) return false
  if (query.guide && !card.includesGuide) return false
  if (query.dealsOnly && card.wasPriceCents === null) return false
  if (query.signatureOnly && !card.signature) return false
  if (query.instantOnly && !card.instantConfirmation) return false
  if (query.freeCancellationOnly && !card.freeCancellation) return false
  return true
}

/** Sold first, then the better rated, among flagship tours and the rest. */
const recommendedScore = <Text>(card: TourCard<Text>) => card.bookingCount * 2 + card.rating * 4 + (card.kind === "flagship" ? 6 : 0) + (card.signature ? 2 : 0)

const COMPARE: Record<TourSort, <Text>(a: TourCard<Text>, b: TourCard<Text>) => number> = {
  recommended: (a, b) => recommendedScore(b) - recommendedScore(a),
  price_asc: (a, b) => a.fromPriceCents - b.fromPriceCents,
  price_desc: (a, b) => b.fromPriceCents - a.fromPriceCents,
  rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
  duration: (a, b) => a.durationDays - b.durationDays,
  soonest: (a, b) => (a.nextDeparture ?? "9999").localeCompare(b.nextDeparture ?? "9999"),
  popular: (a, b) => b.bookingCount - a.bookingCount,
}

export function filterTours<Text>(cards: readonly TourCard<Text>[], query: TourQuery) {
  return cards.filter((card) => matchesTour(card, query)).sort((a, b) => COMPARE[query.sort ?? "recommended"](a, b) || a.code - b.code)
}

/** The counts next to each filter option and the bars of the price histogram (§8.2), for the cards passing the other filters. */
export function tourFacets<Text>(cards: readonly TourCard<Text>[]) {
  const count = (values: readonly (string | number)[]) => {
    const counts: Record<string, number> = {}
    for (const value of values) counts[value] = (counts[value] ?? 0) + 1
    return counts
  }
  const prices = cards.map((card) => card.fromPriceCents)
  const min = prices.length ? Math.min(...prices) : 0
  const max = prices.length ? Math.max(...prices) : 0
  const bucketCount = 20
  const width = Math.max(1, (max - min) / bucketCount)
  const histogram = Array.from({ length: bucketCount }, (_, index) => ({ from: Math.round(min + index * width), to: Math.round(min + (index + 1) * width), count: 0 }))
  for (const price of prices) {
    const index = Math.min(bucketCount - 1, Math.floor((price - min) / width))
    ;(histogram[index] as (typeof histogram)[number]).count += 1
  }
  return {
    destinations: count(cards.flatMap((card) => card.destinationIds)),
    regions: count(cards.flatMap((card) => card.regions)),
    styles: count(cards.flatMap((card) => card.styles)),
    groupTypes: count(cards.map((card) => card.groupType)),
    activityLevels: count(cards.map((card) => card.activityLevel)),
    accommodation: count(cards.map((card) => card.accommodation)),
    guideLanguages: count(cards.flatMap((card) => card.guideLanguages)),
    durations: Object.fromEntries(DURATION_PRESETS.map((preset) => [preset.id, cards.filter((card) => card.durationDays >= preset.min && card.durationDays <= preset.max).length])),
    price: { min, max, histogram },
    deals: cards.filter((card) => card.wasPriceCents !== null).length,
    signature: cards.filter((card) => card.signature).length,
  }
}
