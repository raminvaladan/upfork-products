import type { Filters, LngLat, Property, PropertyType } from "../types"
import { amenityMeta, furnishingLabel, sortOptions, statusMeta, typeMeta } from "./meta"
import { distanceKm, formatPriceCompact, savings } from "./format"

export const PRICE_MAX = 10000
export const PRICE_STEP = 100

export const defaultFilters: Filters = {
  selectedTypes: [],
  rentRange: [0, PRICE_MAX],
  selectedBedrooms: "any",
  selectedBathrooms: "any",
  furnishing: "any",
  parkingAvailable: false,
  minRating: 0,
  selectedAmenities: [],
  availableNow: false,
  status: "any",
  sortBy: "recommended",
  searchQuery: "",
  showFavourites: false,
  city: null,
  neighbourhood: null,
  agentId: null,
  area: null,
}

export type FilterContext = { favourites: ReadonlySet<string>; userLocation: LngLat | null }
/** A dimension left out when counting facets (type tiles, the price histogram, status counts). */
type Skip = "type" | "price" | "status" | null

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

export function searchText(p: Property) {
  return fold(`${p.name} ${p.neighbourhood} ${p.city} ${p.country} ${typeMeta[p.type].label} ${typeMeta[p.type].plural}`)
}

function atLeast(value: number, wanted: Filters["selectedBedrooms"]) {
  if (wanted === "any") return true
  return wanted === 4 ? value >= 4 : value === wanted
}

export function matches(p: Property, f: Filters, ctx: FilterContext, skip: Skip = null) {
  if (skip !== "type" && f.selectedTypes.length && !f.selectedTypes.includes(p.type)) return false
  if (skip !== "price" && (p.price < f.rentRange[0] || (f.rentRange[1] < PRICE_MAX && p.price > f.rentRange[1]))) return false
  if (skip !== "status" && f.status !== "any" && p.status !== f.status) return false
  if (!atLeast(p.bedrooms, f.selectedBedrooms)) return false
  if (!atLeast(p.bathrooms, f.selectedBathrooms)) return false
  if (f.furnishing !== "any" && p.furnishing !== f.furnishing) return false
  if (f.parkingAvailable && !p.parking) return false
  if (f.minRating && p.rating < f.minRating) return false
  if (f.selectedAmenities.some((a) => !p.amenities.includes(a))) return false
  if (f.showFavourites && !ctx.favourites.has(p.id)) return false
  if (f.city && p.city !== f.city) return false
  if (f.neighbourhood && p.neighbourhood !== f.neighbourhood) return false
  if (f.agentId && p.agent.id !== f.agentId) return false
  if (f.area) {
    const [w, s, e, n] = f.area
    const [lng, lat] = p.coordinates
    if (lat < s || lat > n || (w <= e ? lng < w || lng > e : lng < w && lng > e)) return false
  }
  const q = fold(f.searchQuery.trim())
  if (q) {
    const text = searchText(p)
    if (!q.split(/\s+/).every((word) => text.includes(word))) return false
  }
  return true
}

const recommended = (p: Property) =>
  p.rating * 2 + Math.log10(p.reviewCount + 1) + (p.status === "available" ? 1 : 0) + (savings(p) ?? 0) / 50

export function sortProperties(list: Property[], f: Filters, ctx: FilterContext) {
  const sorted = list.slice()
  const by = f.sortBy === "distance" && !ctx.userLocation ? "recommended" : f.sortBy
  const key: Record<string, (p: Property) => number> = {
    recommended: (p) => -recommended(p),
    "price-asc": (p) => p.price,
    "price-desc": (p) => -p.price,
    newest: (p) => -new Date(p.listedAt).getTime(),
    rating: (p) => -p.rating * 1000 - p.reviewCount / 1000,
    reviews: (p) => -p.reviewCount,
    distance: (p) => distanceKm(ctx.userLocation!, p.coordinates),
  }
  return sorted.sort((a, b) => key[by](a) - key[by](b) || a.name.localeCompare(b.name))
}

export const applyFilters = (all: Property[], f: Filters, ctx: FilterContext) =>
  sortProperties(
    all.filter((p) => matches(p, f, ctx)),
    f,
    ctx,
  )

export const facet = (all: Property[], f: Filters, ctx: FilterContext, skip: Skip) => all.filter((p) => matches(p, f, ctx, skip))

/** The number on the Filters button: dimensions set in the Filters panel. */
export function activeFilterCount(f: Filters) {
  return [
    f.selectedTypes.length > 0,
    f.rentRange[0] > 0 || f.rentRange[1] < PRICE_MAX,
    f.status !== "any",
    f.selectedBedrooms !== "any",
    f.selectedBathrooms !== "any",
    f.furnishing !== "any",
    f.parkingAvailable,
    f.minRating > 0,
    f.selectedAmenities.length > 0,
  ].filter(Boolean).length
}

export const priceLabel = ([min, max]: [number, number]) =>
  `${formatPriceCompact(min)} – ${max >= PRICE_MAX ? `${formatPriceCompact(PRICE_MAX)}+` : formatPriceCompact(max)}`

export type ActiveChip = { id: string; label: string; clear: (f: Filters) => Partial<Filters> }

/** Every active restriction as a removable chip, in reading order. */
export function activeChips(f: Filters, agentName: (id: string) => string | undefined): ActiveChip[] {
  const chips: ActiveChip[] = []
  if (f.searchQuery.trim()) chips.push({ id: "q", label: `“${f.searchQuery.trim()}”`, clear: () => ({ searchQuery: "" }) })
  if (f.showFavourites) chips.push({ id: "fav", label: "Saved", clear: () => ({ showFavourites: false }) })
  if (f.neighbourhood) chips.push({ id: "hood", label: f.neighbourhood, clear: () => ({ neighbourhood: null }) })
  else if (f.city) chips.push({ id: "city", label: f.city, clear: () => ({ city: null }) })
  if (f.agentId) chips.push({ id: "agent", label: `Agent: ${agentName(f.agentId) ?? "…"}`, clear: () => ({ agentId: null }) })
  if (f.area) chips.push({ id: "area", label: "Map area", clear: () => ({ area: null }) })
  for (const t of f.selectedTypes)
    chips.push({ id: `t-${t}`, label: typeMeta[t].label, clear: (cur) => ({ selectedTypes: cur.selectedTypes.filter((x) => x !== t) }) })
  if (f.status !== "any")
    chips.push({ id: "status", label: statusMeta[f.status].label, clear: () => ({ status: "any", availableNow: false }) })
  if (f.rentRange[0] > 0 || f.rentRange[1] < PRICE_MAX)
    chips.push({ id: "price", label: priceLabel(f.rentRange), clear: () => ({ rentRange: [0, PRICE_MAX] }) })
  if (f.selectedBedrooms !== "any")
    chips.push({
      id: "beds",
      label: f.selectedBedrooms === 4 ? "4+ beds" : `${f.selectedBedrooms} BHK`,
      clear: () => ({ selectedBedrooms: "any" }),
    })
  if (f.selectedBathrooms !== "any")
    chips.push({
      id: "baths",
      label: `${f.selectedBathrooms}${f.selectedBathrooms === 4 ? "+" : ""} bath${f.selectedBathrooms === 1 ? "" : "s"}`,
      clear: () => ({ selectedBathrooms: "any" }),
    })
  if (f.furnishing !== "any") chips.push({ id: "furn", label: furnishingLabel[f.furnishing], clear: () => ({ furnishing: "any" }) })
  if (f.parkingAvailable) chips.push({ id: "parking", label: "Parking", clear: () => ({ parkingAvailable: false }) })
  if (f.minRating) chips.push({ id: "rating", label: `${f.minRating}+ ★`, clear: () => ({ minRating: 0 }) })
  for (const a of f.selectedAmenities)
    chips.push({
      id: `a-${a}`,
      label: amenityMeta[a].label,
      clear: (cur) => ({ selectedAmenities: cur.selectedAmenities.filter((x) => x !== a) }),
    })
  return chips
}

const typesLabel = (types: PropertyType[]) =>
  types.length === 1
    ? typeMeta[types[0]].plural
    : types.length === 2
      ? `${typeMeta[types[0]].plural} & ${typeMeta[types[1]].plural}`
      : types.length > 2
        ? `${types.length} property types`
        : null

/** "All Properties", "Villas · Dubai", "Saved properties", "Maya Chen's listings"… */
export function contextTitle(f: Filters, cities: string[], agentName: (id: string) => string | undefined) {
  const query = f.searchQuery.trim()
  const queryCity = cities.find((c) => fold(c) === fold(query))
  const place = f.neighbourhood ?? f.city ?? queryCity ?? (f.area ? "Map area" : query ? `“${query}”` : null)
  const types = typesLabel(f.selectedTypes)
  const head = f.showFavourites ? "Saved properties" : f.agentId ? `${agentName(f.agentId) ?? "Agent"}'s listings` : null
  return [head, types, place].filter(Boolean).join(" · ") || "All Properties"
}

export const sortLabel = (key: Filters["sortBy"]) =>
  key === "distance" ? "Distance" : (sortOptions.find((o) => o.value === key)?.label ?? "Recommended")

export type QuickChip = { id: string; label: string; active: (f: Filters) => boolean; toggle: (f: Filters) => Partial<Filters> }

const toggleIn = <T>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item])

export const quickChips: QuickChip[] = [
  {
    id: "now",
    label: "Available now",
    active: (f) => f.status === "available",
    toggle: (f) => (f.status === "available" ? { status: "any", availableNow: false } : { status: "available", availableNow: true }),
  },
  ...(["apartment", "villa", "studio", "commercial"] as const).map((t) => ({
    id: t,
    label: typeMeta[t].label,
    active: (f: Filters) => f.selectedTypes.includes(t),
    toggle: (f: Filters) => ({ selectedTypes: toggleIn(f.selectedTypes, t) }),
  })),
  {
    id: "under2k",
    label: "Under $2k",
    active: (f) => f.rentRange[0] === 0 && f.rentRange[1] === 2000,
    toggle: (f) => ({ rentRange: f.rentRange[0] === 0 && f.rentRange[1] === 2000 ? [0, PRICE_MAX] : [0, 2000] }),
  },
  { id: "rated", label: "4.5+ ★", active: (f) => f.minRating >= 4.5, toggle: (f) => ({ minRating: f.minRating >= 4.5 ? 0 : 4.5 }) },
  {
    id: "pet",
    label: "Pet friendly",
    active: (f) => f.selectedAmenities.includes("pet"),
    toggle: (f) => ({ selectedAmenities: toggleIn(f.selectedAmenities, "pet") }),
  },
  { id: "parking", label: "Parking", active: (f) => f.parkingAvailable, toggle: (f) => ({ parkingAvailable: !f.parkingAvailable }) },
]

export { toggleIn }
