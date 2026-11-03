import {
  createParser,
  createLoader,
  parseAsArrayOf,
  parseAsBoolean,
  parseAsFloat,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  type inferParserType,
} from "nuqs/server"

import type { ISODate } from "@/lib/clock"
import { ACCOMMODATION_LEVELS, GROUP_TYPES, REGIONS, TRAVEL_STYLES } from "@/lib/schemas/vocabulary"
import type { AccommodationLevel, RegionId, TravelStyle } from "@/lib/schemas/common"
import type { Flex, Inclusion, ListingQuery, ListingView } from "@/lib/site/tour-listing"
import { TOUR_SORTS, type TourSort } from "@/lib/tour-cards"

/**
 * The words in /tours' URL, read the same on the server and in the browser. The mega menus, the home page, the palette and the Trip Search Console already link with them
 * (`tour-links.ts`, `trip-search.ts`), so these names aren't free to change. Anything odd in a typed URL reads as "not set".
 */

/** A calendar day stays a string on both sides: `parseAsIsoDate` writes local midnight a day early anywhere east of UTC, which is all of Iran (UpFork L-VHAN). */
const parseAsDay = createParser<ISODate>({
  parse: (value) =>
    /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) ? value : null,
  serialize: (value) => value,
})

const parseAsList = parseAsArrayOf(parseAsString, ",").withDefault([])

export const listingParsers = {
  q: parseAsString.withDefault(""),
  dest: parseAsList,
  region: parseAsList,
  from: parseAsDay,
  to: parseAsDay,
  flex: parseAsInteger.withDefault(0),
  dates: parseAsString,
  length: parseAsString,
  kind: parseAsString,
  minDays: parseAsInteger,
  maxDays: parseAsInteger,
  minPrice: parseAsInteger,
  maxPrice: parseAsInteger,
  style: parseAsList,
  group: parseAsList,
  level: parseAsList,
  rating: parseAsFloat,
  stay: parseAsList,
  inc: parseAsList,
  lang: parseAsList,
  deals: parseAsBoolean.withDefault(false),
  signature: parseAsBoolean.withDefault(false),
  instant: parseAsBoolean.withDefault(false),
  free: parseAsBoolean.withDefault(false),
  area: parseAsArrayOf(parseAsFloat, ","),
  // Not filters: who is traveling and what they asked for, carried from the Trip Search Console to the booking widget.
  adults: parseAsInteger,
  ages: parseAsString,
  infants: parseAsInteger,
  rooms: parseAsInteger,
  pets: parseAsString,
  access: parseAsString,
  sort: parseAsStringLiteral(TOUR_SORTS).withDefault("recommended"),
  view: parseAsStringLiteral(["grid", "list", "map"] as const).withDefault("grid"),
}

export type ListingUrl = inferParserType<typeof listingParsers>

export const loadListingUrl = createLoader(listingParsers)

/** The console's lengths, as ranges, the same ones the Tours menu uses. */
const LENGTHS: Record<string, [number, number]> = { weekend: [1, 2], week: [3, 9], "two-weeks": [10, 16] }

const oneOf = <T extends string>(list: readonly T[], values: readonly string[]) =>
  values.filter((value): value is T => (list as readonly string[]).includes(value))
const clampFlex = (value: number): Flex => (value >= 1 && value <= 3 ? (value as Flex) : 0)

/** What a URL means. The shortcuts other pages link with (`length`, `kind=experiences`) become plain ranges here and leave the URL with the next change. */
export function queryFromUrl(url: ListingUrl): ListingQuery {
  const length = url.length ? LENGTHS[url.length] : undefined
  // §7.2's Experiences tab is the short tours: DECISIONS B2.
  const experiences = url.kind === "experiences"
  const validRange = Boolean(url.from && url.to && url.from <= url.to)
  const area =
    url.area?.length === 4 && url.area.every(Number.isFinite) ? (url.area as [number, number, number, number]) : null
  return {
    q: url.q,
    dest: url.dest,
    region: oneOf<RegionId>(REGIONS, url.region),
    from: validRange ? url.from : null,
    to: validRange ? url.to : null,
    flex: validRange ? clampFlex(url.flex) : 0,
    month: validRange && url.dates === "month",
    minDays: url.minDays ?? length?.[0] ?? null,
    maxDays: url.maxDays ?? length?.[1] ?? (experiences ? 2 : null),
    minPrice: url.minPrice,
    maxPrice: url.maxPrice,
    style: oneOf<TravelStyle>(TRAVEL_STYLES, url.style),
    group: oneOf(GROUP_TYPES, url.group),
    level: url.level.map(Number).filter((level) => Number.isInteger(level) && level >= 1 && level <= 5),
    rating: url.rating,
    stay: oneOf<AccommodationLevel>(ACCOMMODATION_LEVELS, url.stay),
    inc: oneOf<Inclusion>(["flights", "meals", "guide"], url.inc),
    lang: url.lang,
    deals: url.deals,
    signature: url.signature,
    instant: url.instant,
    free: url.free,
    area,
  }
}

/** The reverse, as what `setQueryStates` takes. A null clears the word, and the two shortcuts always go. */
export function urlFromQuery(query: ListingQuery): Partial<ListingUrl> {
  return {
    q: query.q,
    dest: query.dest,
    region: query.region,
    from: query.from,
    to: query.to,
    flex: query.flex,
    dates: query.month ? "month" : null,
    length: null,
    kind: null,
    minDays: query.minDays,
    maxDays: query.maxDays,
    minPrice: query.minPrice,
    maxPrice: query.maxPrice,
    style: query.style,
    group: query.group,
    level: query.level.map(String),
    rating: query.rating,
    stay: query.stay,
    inc: query.inc,
    lang: query.lang,
    deals: query.deals,
    signature: query.signature,
    instant: query.instant,
    free: query.free,
    area: query.area,
  }
}

export type { ListingView, TourSort }
