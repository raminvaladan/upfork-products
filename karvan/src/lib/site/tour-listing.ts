import { addDays, diffDays, type ISODate } from "@/lib/clock"
import type { AccommodationLevel, RegionId, TravelStyle } from "@/lib/schemas/common"
import type { TourCardData } from "@/lib/site/tour-card-data"
import type { TourSort } from "@/lib/tour-cards"

/**
 * /tours as data: what the server sends per tour, what a query means, and the counts beside every filter (§8.2). Pure, with no book and no URL code, so the browser filters
 * with this file alone and a unit test can check it against the book.
 */

export type ListingTour = TourCardData & {
  code: number
  /** The other language's title and place names, so a search in either finds it. */
  alt: string
  dest: string[]
  regions: RegionId[]
  styles: TravelStyle[]
  level: number
  stay: AccommodationLevel
  langs: string[]
  flights: boolean
  meals: boolean
  guide: boolean
  instant: boolean
  /** Position in "Recommended" and in "Most popular", computed on the server. */
  rank: number
  popular: number
  lat: number
  lng: number
  /** Departures with seats, as days after `ListingData.day`. */
  deps: number[]
}

export type ListingData = {
  tours: ListingTour[]
  day: ISODate
  /** Whole dollars, the catalogue's own bounds. */
  price: { min: number; max: number }
  days: { min: number; max: number }
  langs: string[]
}

export type Inclusion = "flights" | "meals" | "guide"
export type ListingView = "grid" | "list" | "map"
export type Flex = 0 | 1 | 2 | 3

export type ListingQuery = {
  q: string
  dest: string[]
  region: RegionId[]
  from: ISODate | null
  to: ISODate | null
  flex: Flex
  /** The range is a month chip's, so a chip can show as chosen. */
  month: boolean
  minDays: number | null
  maxDays: number | null
  /** Whole dollars. */
  minPrice: number | null
  maxPrice: number | null
  style: TravelStyle[]
  group: string[]
  level: number[]
  rating: number | null
  stay: AccommodationLevel[]
  inc: Inclusion[]
  lang: string[]
  deals: boolean
  signature: boolean
  instant: boolean
  free: boolean
  /** West, south, east, north: "Search as I move the map". */
  area: [number, number, number, number] | null
}

export const EMPTY_QUERY: ListingQuery = {
  q: "",
  dest: [],
  region: [],
  from: null,
  to: null,
  flex: 0,
  month: false,
  minDays: null,
  maxDays: null,
  minPrice: null,
  maxPrice: null,
  style: [],
  group: [],
  level: [],
  rating: null,
  stay: [],
  inc: [],
  lang: [],
  deals: false,
  signature: false,
  instant: false,
  free: false,
  area: null,
}

export type Facet =
  | "where"
  | "dates"
  | "duration"
  | "price"
  | "style"
  | "group"
  | "level"
  | "rating"
  | "stay"
  | "inc"
  | "lang"
  | "deals"
  | "signature"
  | "instant"
  | "free"
  | "q"
  | "area"

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹"
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩"

/** What a search compares: Arabic ي and ك are Persian's, digits are one kind, and a half-space is a space. */
export const searchText = (text: string) =>
  text
    .replace(/[۰-۹]/g, (digit) => String(PERSIAN_DIGITS.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String(ARABIC_DIGITS.indexOf(digit)))
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[‌‏‎]/g, " ")
    .toLocaleLowerCase("en")
    .trim()

const anyOf = <T>(wanted: readonly T[], has: readonly T[]) =>
  wanted.length === 0 || wanted.some((item) => has.includes(item))

/** A departure inside the range, widened by `flex`. Both ends are calendar days as strings, never a Date (UpFork L-VHAN). */
export function leavesBetween(tour: Pick<ListingTour, "deps">, day: ISODate, from: ISODate, to: ISODate, flex: number) {
  const start = diffDays(day, addDays(from, -flex))
  const end = diffDays(day, addDays(to, flex))
  return tour.deps.some((offset) => offset >= start && offset <= end)
}

export function matchesListing(tour: ListingTour, query: ListingQuery, day: ISODate, skip?: Facet) {
  if (skip !== "q" && query.q) {
    const needle = searchText(query.q)
    if (needle && !searchText(`${tour.title} ${tour.place} ${tour.alt} ${tour.summary ?? ""}`).includes(needle))
      return false
  }
  if (skip !== "where" && (query.dest.length > 0 || query.region.length > 0)) {
    if (!tour.dest.some((slug) => query.dest.includes(slug)) && !tour.regions.some((id) => query.region.includes(id)))
      return false
  }
  if (skip !== "dates" && query.from && query.to && !leavesBetween(tour, day, query.from, query.to, query.flex))
    return false
  if (skip !== "duration") {
    if (query.minDays !== null && tour.days < query.minDays) return false
    if (query.maxDays !== null && tour.days > query.maxDays) return false
  }
  if (skip !== "price") {
    if (query.minPrice !== null && tour.from < query.minPrice * 100) return false
    if (query.maxPrice !== null && tour.from > query.maxPrice * 100) return false
  }
  if (skip !== "style" && !anyOf(query.style, tour.styles)) return false
  if (skip !== "group" && !anyOf(query.group, [tour.groupType as string])) return false
  if (skip !== "level" && !anyOf(query.level, [tour.level])) return false
  if (skip !== "rating" && query.rating !== null && (tour.reviews === 0 || tour.rating < query.rating)) return false
  if (skip !== "stay" && !anyOf(query.stay, [tour.stay])) return false
  if (skip !== "inc") {
    if (query.inc.includes("flights") && !tour.flights) return false
    if (query.inc.includes("meals") && !tour.meals) return false
    if (query.inc.includes("guide") && !tour.guide) return false
  }
  if (skip !== "lang" && !anyOf(query.lang, tour.langs)) return false
  if (skip !== "deals" && query.deals && tour.was === null) return false
  if (skip !== "signature" && query.signature && !tour.signature) return false
  if (skip !== "instant" && query.instant && !tour.instant) return false
  if (skip !== "free" && query.free && !tour.freeCancellation) return false
  if (skip !== "area" && query.area) {
    const [west, south, east, north] = query.area
    if (tour.lat < south || tour.lat > north || tour.lng < west || tour.lng > east) return false
  }
  return true
}

const SORTS: Record<TourSort, (a: ListingTour, b: ListingTour) => number> = {
  recommended: (a, b) => a.rank - b.rank,
  price_asc: (a, b) => a.from - b.from,
  price_desc: (a, b) => b.from - a.from,
  rating: (a, b) => b.rating - a.rating || b.reviews - a.reviews,
  duration: (a, b) => a.days - b.days,
  soonest: (a, b) => (a.next ?? "9999").localeCompare(b.next ?? "9999"),
  popular: (a, b) => a.popular - b.popular,
}

export function searchListing(tours: readonly ListingTour[], query: ListingQuery, sort: TourSort, day: ISODate) {
  return tours.filter((tour) => matchesListing(tour, query, day)).sort((a, b) => SORTS[sort](a, b) || a.code - b.code)
}

const tally = <T extends string | number>(values: readonly T[]) => {
  const counts: Partial<Record<T, number>> = {}
  for (const value of values) counts[value] = (counts[value] ?? 0) + 1
  return counts
}

export const HISTOGRAM_BARS = 24
export const RATING_STEPS = [4.5, 4, 3.5] as const
export const DURATION_RANGES = [
  { id: "weekend", min: 1, max: 2 },
  { id: "short", min: 3, max: 4 },
  { id: "week-minus", min: 5, max: 6 },
  { id: "week", min: 7, max: 9 },
  { id: "long", min: 10, max: 13 },
  { id: "epic", min: 14, max: 99 },
] as const

/**
 * The count beside each option is how many tours you'd see with that option chosen and everything else as it is. Inside a group where options add to each other (styles, places)
 * that means leaving the group's own filter out; where they narrow (inclusions and the switches) it means adding the option. So a count is never a promise the list can't keep.
 */
export function listingFacets(data: Pick<ListingData, "tours" | "day" | "price">, query: ListingQuery) {
  const { tours, day } = data
  const without = (facet: Facet) => tours.filter((tour) => matchesListing(tour, query, day, facet))
  const countWith = (next: Partial<ListingQuery>) =>
    tours.filter((tour) => matchesListing(tour, { ...query, ...next }, day)).length

  const where = without("where")
  const priced = without("price")
  const span = Math.max(1, data.price.max - data.price.min)
  const bars = Array.from<number>({ length: HISTOGRAM_BARS }).fill(0)
  for (const tour of priced) {
    const index = Math.min(HISTOGRAM_BARS - 1, Math.floor(((tour.from / 100 - data.price.min) / span) * HISTOGRAM_BARS))
    bars[Math.max(0, index)] = (bars[Math.max(0, index)] as number) + 1
  }
  const lasting = without("duration")
  const dated = without("dates")
  return {
    dest: tally(where.flatMap((tour) => tour.dest)) as Record<string, number>,
    region: tally(where.flatMap((tour) => tour.regions)) as Record<string, number>,
    style: tally(without("style").flatMap((tour) => tour.styles)) as Record<string, number>,
    group: tally(without("group").map((tour) => tour.groupType as string)) as Record<string, number>,
    level: tally(without("level").map((tour) => tour.level)) as Record<number, number>,
    stay: tally(without("stay").map((tour) => tour.stay)) as Record<string, number>,
    lang: tally(without("lang").flatMap((tour) => tour.langs)) as Record<string, number>,
    rating: Object.fromEntries(RATING_STEPS.map((step) => [step, countWith({ rating: step })])) as Record<
      number,
      number
    >,
    inc: {
      flights: countWith({ inc: [...new Set([...query.inc, "flights" as const])] }),
      meals: countWith({ inc: [...new Set([...query.inc, "meals" as const])] }),
      guide: countWith({ inc: [...new Set([...query.inc, "guide" as const])] }),
    },
    duration: Object.fromEntries(
      DURATION_RANGES.map((range) => [
        range.id,
        lasting.filter((tour) => tour.days >= range.min && tour.days <= range.max).length,
      ]),
    ) as Record<(typeof DURATION_RANGES)[number]["id"], number>,
    bars,
    /** Tours in the range you'd see, for a month chip. */
    inRange: (from: ISODate, to: ISODate) => dated.filter((tour) => leavesBetween(tour, day, from, to, 0)).length,
    deals: countWith({ deals: true }),
    signature: countWith({ signature: true }),
    instant: countWith({ instant: true }),
    free: countWith({ free: true }),
  }
}

export type Relaxation = { facet: Facet; count: number }

/** For "no results": each set filter, and how many tours you'd have without it. The largest first, so the suggestion is real. */
export function relaxations(tours: readonly ListingTour[], query: ListingQuery, day: ISODate): Relaxation[] {
  const active: Facet[] = []
  if (query.q) active.push("q")
  if (query.dest.length || query.region.length) active.push("where")
  if (query.from) active.push("dates")
  if (query.minDays !== null || query.maxDays !== null) active.push("duration")
  if (query.minPrice !== null || query.maxPrice !== null) active.push("price")
  if (query.style.length) active.push("style")
  if (query.group.length) active.push("group")
  if (query.level.length) active.push("level")
  if (query.rating !== null) active.push("rating")
  if (query.stay.length) active.push("stay")
  if (query.inc.length) active.push("inc")
  if (query.lang.length) active.push("lang")
  if (query.deals) active.push("deals")
  if (query.signature) active.push("signature")
  if (query.instant) active.push("instant")
  if (query.free) active.push("free")
  if (query.area) active.push("area")
  return active
    .map((facet) => ({ facet, count: tours.filter((tour) => matchesListing(tour, query, day, facet)).length }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count)
}


/** What removing a facet does to a query: one list, for the chips and the suggestions. */
export function clearFacet(query: ListingQuery, facet: Facet): ListingQuery {
  switch (facet) {
    case "where":
      return { ...query, dest: [], region: [] }
    case "dates":
      return { ...query, from: null, to: null, flex: 0, month: false }
    case "duration":
      return { ...query, minDays: null, maxDays: null }
    case "price":
      return { ...query, minPrice: null, maxPrice: null }
    default:
      return { ...query, [facet]: EMPTY_QUERY[facet] }
  }
}
