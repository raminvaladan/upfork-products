import type { ISODate } from "@/lib/clock"
import type { AccommodationLevel, GroupType } from "@/lib/schemas/common"

/** /compare's data, one small file per tour and language (`/api/tours/<locale>/<slug>/compare`), and what "differs" means. No book: the page holds at most three of these. */

export type CompareDeparture = { id: string; start: ISODate; price: number; sale: number | null; seats: number }

export type CompareTour = {
  id: string
  slug: string
  title: string
  place: string
  countryCode: string
  photoId: string
  alt: string
  days: number
  from: number
  was: number | null
  rating: number
  reviews: number
  groupType: GroupType
  minGroup: number
  maxGroup: number
  ageMin: number
  level: number
  stay: AccommodationLevel
  languages: string[]
  flights: boolean
  guide: boolean
  meals: number
  instant: boolean
  freeCancellation: boolean
  highlights: string[]
  departures: CompareDeparture[]
}

export type CompareRowId = "price" | "duration" | "rating" | "group" | "type" | "age" | "level" | "stay" | "languages" | "flights" | "guide" | "meals" | "instant" | "cancellation" | "highlights" | "departures"

/** What each row is really comparing, as plain values: two cells are the same when these are the same, whatever they look like on the screen. Written once, so a test can hold it against the book. */
export const COMPARE_ROWS: readonly { id: CompareRowId; key: (tour: CompareTour) => string }[] = [
  { id: "price", key: (tour) => String(tour.from) },
  { id: "duration", key: (tour) => String(tour.days) },
  { id: "rating", key: (tour) => `${tour.rating}/${tour.reviews}` },
  { id: "group", key: (tour) => `${tour.minGroup}-${tour.maxGroup}` },
  { id: "type", key: (tour) => tour.groupType },
  { id: "age", key: (tour) => String(tour.ageMin) },
  { id: "level", key: (tour) => String(tour.level) },
  { id: "stay", key: (tour) => tour.stay },
  { id: "languages", key: (tour) => [...tour.languages].sort().join(",") },
  { id: "flights", key: (tour) => String(tour.flights) },
  { id: "guide", key: (tour) => String(tour.guide) },
  { id: "meals", key: (tour) => String(tour.meals) },
  { id: "instant", key: (tour) => String(tour.instant) },
  { id: "cancellation", key: (tour) => String(tour.freeCancellation) },
  { id: "highlights", key: (tour) => tour.highlights.join("|") },
  { id: "departures", key: (tour) => tour.departures.map((departure) => departure.start).join(",") },
]

/** A row differs when two tours on the table have different values in it. One tour, or none, has nothing to differ from. */
export function rowDiffers(row: { key: (tour: CompareTour) => string }, tours: readonly CompareTour[]) {
  if (tours.length < 2) return false
  return new Set(tours.map(row.key)).size > 1
}

/** A shared link's `tours` word: ids or slugs, comma-separated, each once. */
export function parseCompareIds(value: string | null) {
  if (!value) return []
  return [...new Set(value.split(",").map((item) => item.trim()).filter(Boolean))]
}

/** A tour's id is its slug with `tr-` in front, and the file is by slug, so a link can carry either. */
export const slugOfTour = (idOrSlug: string) => idOrSlug.replace(/^tr-/, "")
export const idOfTour = (idOrSlug: string) => (idOrSlug.startsWith("tr-") ? idOrSlug : `tr-${idOrSlug}`)
