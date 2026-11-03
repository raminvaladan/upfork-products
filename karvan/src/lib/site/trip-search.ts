import type { ISODate } from "@/lib/clock"
import type { RegionId, TravelStyle } from "@/lib/schemas/common"

/**
 * The Trip Search Console's state and its URL (§7.2). One file, so P4a's hero, the header's sheet and P4b's /tours all read the same words.
 *
 * Dates are calendar days as strings, always. react-day-picker hands back local midnight, and `toISOString()` of that is the day before
 * anywhere east of UTC, which is all of Iran (UpFork L-VHAN). `dayOf` reads the local parts instead, and there's no Date in the URL.
 */

export type Where =
  | { kind: "anywhere" }
  | { kind: "surprise"; slug: string; label: string }
  | { kind: "destination"; slug: string; label: string }
  | { kind: "region"; id: RegionId; label: string }

export type TripTab = "tours" | "experiences" | "custom"
export type DateMode = "any" | "exact" | "month"
export type TripLength = "weekend" | "week" | "two-weeks"

export type TripSearch = {
  tab: TripTab
  where: Where
  dateMode: DateMode
  from: ISODate | null
  to: ISODate | null
  /** ± days around exact dates. */
  flex: 0 | 1 | 2 | 3
  length: TripLength | null
  adults: number
  /** One age per child. */
  children: number[]
  infants: number
  rooms: number
  pets: boolean
  access: boolean
  styles: TravelStyle[]
  /** Whole US dollars; null means no limit on that side. */
  minPrice: number | null
  maxPrice: number | null
}

export const EMPTY_TRIP: TripSearch = {
  tab: "tours",
  where: { kind: "anywhere" },
  dateMode: "any",
  from: null,
  to: null,
  flex: 0,
  length: null,
  adults: 2,
  children: [],
  infants: 0,
  rooms: 1,
  pets: false,
  access: false,
  styles: [],
  minPrice: null,
  maxPrice: null,
}

export const DEFAULT_CHILD_AGE = 7

const pad = (value: number) => String(value).padStart(2, "0")

/** The calendar day a picker's Date means: its local parts, never `toISOString`. */
export const dayOf = (date: Date): ISODate => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

/** The Date a picker wants for a calendar day: local midnight of that day. */
export const dateOf = (day: ISODate) => new Date(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)))

const DAY = /^\d{4}-\d{2}-\d{2}$/

/** What the console writes to the URL. Defaults stay out, so a plain search is a plain link. */
export function tripQuery(trip: TripSearch) {
  const query = new URLSearchParams()
  if (trip.where.kind === "destination" || trip.where.kind === "surprise") query.set("dest", trip.where.slug)
  if (trip.where.kind === "region") query.set("region", trip.where.id)
  if (trip.dateMode !== "any" && trip.from && trip.to) {
    query.set("from", trip.from)
    query.set("to", trip.to)
    if (trip.dateMode === "month") query.set("dates", "month")
    if (trip.dateMode === "exact" && trip.flex) query.set("flex", String(trip.flex))
  }
  if (trip.length) query.set("length", trip.length)
  if (trip.adults !== EMPTY_TRIP.adults) query.set("adults", String(trip.adults))
  if (trip.children.length) query.set("ages", trip.children.join(","))
  if (trip.infants) query.set("infants", String(trip.infants))
  if (trip.rooms !== EMPTY_TRIP.rooms) query.set("rooms", String(trip.rooms))
  if (trip.pets) query.set("pets", "1")
  if (trip.access) query.set("access", "1")
  if (trip.styles.length) query.set("style", trip.styles.join(","))
  if (trip.minPrice !== null) query.set("minPrice", String(trip.minPrice))
  if (trip.maxPrice !== null) query.set("maxPrice", String(trip.maxPrice))
  if (trip.tab === "experiences") query.set("kind", "experiences")
  return query
}

/** Where a search goes: /tours (Experiences is a filtered view, DECISIONS B2), or the custom-trip page with the same answers. */
export function tripHref(trip: TripSearch) {
  const query = tripQuery(trip).toString()
  const path = trip.tab === "custom" ? "/plan-a-trip" : "/tours"
  return query ? `${path}?${query}` : path
}

const clampInt = (value: string | null, min: number, max: number) => {
  const number = Number(value)
  return value !== null && Number.isInteger(number) && number >= min && number <= max ? number : null
}

/** The reverse, for P4b: anything odd in a hand-typed URL falls back to the default rather than crashing a page. */
export function parseTripQuery(query: URLSearchParams, labels: { destination: (slug: string) => string | null; region: (id: string) => string | null }): TripSearch {
  const dest = query.get("dest")
  const region = query.get("region")
  const destLabel = dest ? labels.destination(dest) : null
  const regionLabel = region ? labels.region(region) : null
  const from = query.get("from")
  const to = query.get("to")
  const validRange = Boolean(from && to && DAY.test(from) && DAY.test(to) && from <= to)
  const flex = clampInt(query.get("flex"), 0, 3) ?? 0
  const length = query.get("length")
  return {
    ...EMPTY_TRIP,
    tab: query.get("kind") === "experiences" ? "experiences" : "tours",
    where: dest && destLabel ? { kind: "destination", slug: dest, label: destLabel } : region && regionLabel ? { kind: "region", id: region as RegionId, label: regionLabel } : { kind: "anywhere" },
    dateMode: validRange ? (query.get("dates") === "month" ? "month" : "exact") : "any",
    from: validRange ? from : null,
    to: validRange ? to : null,
    flex: flex as TripSearch["flex"],
    length: length === "weekend" || length === "week" || length === "two-weeks" ? length : null,
    adults: clampInt(query.get("adults"), 1, 9) ?? EMPTY_TRIP.adults,
    children: (query.get("ages") ?? "")
      .split(",")
      // `Number("")` is 0: with no `ages` at all this used to invent a child of nought.
      .filter(Boolean)
      .flatMap((age) => clampInt(age, 0, 17) ?? [])
      .slice(0, 6),
    infants: clampInt(query.get("infants"), 0, 4) ?? 0,
    rooms: clampInt(query.get("rooms"), 1, 5) ?? EMPTY_TRIP.rooms,
    pets: query.get("pets") === "1",
    access: query.get("access") === "1",
    styles: (query.get("style")?.split(",").filter(Boolean) ?? []) as TravelStyle[],
    minPrice: clampInt(query.get("minPrice"), 0, 100_000),
    maxPrice: clampInt(query.get("maxPrice"), 0, 100_000),
  }
}
