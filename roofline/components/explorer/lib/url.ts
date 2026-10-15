import type { Amenity, CountFilter, Filters, ListViewMode, MapStyleId, PropertyType, SortKey, Status } from "../types"
import type { Camera, ExplorerState } from "../store"
import { defaultFilters, PRICE_MAX } from "./filter"
import { amenities, propertyTypes, sortOptions } from "./meta"

/** The view mirrored in the address bar, so it can be shared. */
const OWN = [
  "q",
  "types",
  "min",
  "max",
  "beds",
  "baths",
  "rating",
  "amen",
  "sort",
  "view",
  "p",
  "ll",
  "z",
  "style",
  "city",
  "hood",
  "status",
  "furn",
  "parking",
  "agent",
  "fav",
]

const count = (v: string | null): CountFilter | undefined => {
  const n = Number(v)
  return n >= 1 && n <= 4 ? (Math.round(n) as CountFilter) : undefined
}

export type UrlView = {
  filters: Partial<Filters>
  view?: ListViewMode
  style?: MapStyleId
  propertyId?: string
  camera?: Camera
}

export function readUrl(): UrlView {
  const u = new URLSearchParams(window.location.search)
  const f: Partial<Filters> = {}
  if (u.get("q")) f.searchQuery = u.get("q")!
  const types = u
    .get("types")
    ?.split(",")
    .filter((t): t is PropertyType => propertyTypes.includes(t as PropertyType))
  if (types?.length) f.selectedTypes = types
  if (u.has("min") || u.has("max"))
    f.rentRange = [Math.max(0, Number(u.get("min")) || 0), Math.min(PRICE_MAX, Number(u.get("max")) || PRICE_MAX)]
  if (count(u.get("beds"))) f.selectedBedrooms = count(u.get("beds"))
  if (count(u.get("baths"))) f.selectedBathrooms = count(u.get("baths"))
  const rating = Number(u.get("rating"))
  if ([3, 4, 4.5].includes(rating)) f.minRating = rating
  const amen = u
    .get("amen")
    ?.split(",")
    .filter((a): a is Amenity => amenities.includes(a as Amenity))
  if (amen?.length) f.selectedAmenities = amen
  const sort = u.get("sort") as SortKey | null
  if (sort && (sortOptions.some((o) => o.value === sort) || sort === "distance")) f.sortBy = sort
  if (u.get("city")) f.city = u.get("city")
  if (u.get("hood")) f.neighbourhood = u.get("hood")
  if (u.get("agent")) f.agentId = u.get("agent")
  const status = u.get("status") as Status | null
  if (status === "available" || status === "renting_soon" || status === "occupied") f.status = status
  const furn = u.get("furn")
  if (furn === "furnished" || furn === "semi" || furn === "none") f.furnishing = furn
  if (u.get("parking") === "1") f.parkingAvailable = true
  if (u.get("fav") === "1") f.showFavourites = true

  const out: UrlView = { filters: f }
  const view = u.get("view")
  if (view === "card" || view === "list") out.view = view
  const style = u.get("style")
  if (style === "default" || style === "streets" || style === "outdoors") out.style = style
  if (u.get("p")) out.propertyId = u.get("p")!
  const [lat, lng] = (u.get("ll") ?? "").split(",").map(Number)
  const z = Number(u.get("z"))
  if (Number.isFinite(lat) && Number.isFinite(lng) && u.get("ll") && z > 0) out.camera = { center: [lng, lat], zoom: z }
  return out
}

export function urlFor(s: Pick<ExplorerState, "filters" | "listViewMode" | "mapStyle" | "detailId" | "camera">) {
  const u = new URLSearchParams(window.location.search)
  for (const k of OWN) u.delete(k)
  const f = s.filters
  const d = defaultFilters
  if (f.searchQuery.trim()) u.set("q", f.searchQuery.trim())
  if (f.selectedTypes.length) u.set("types", f.selectedTypes.join(","))
  if (f.rentRange[0] > 0) u.set("min", String(f.rentRange[0]))
  if (f.rentRange[1] < PRICE_MAX) u.set("max", String(f.rentRange[1]))
  if (f.selectedBedrooms !== "any") u.set("beds", String(f.selectedBedrooms))
  if (f.selectedBathrooms !== "any") u.set("baths", String(f.selectedBathrooms))
  if (f.minRating) u.set("rating", String(f.minRating))
  if (f.selectedAmenities.length) u.set("amen", f.selectedAmenities.join(","))
  if (f.sortBy !== d.sortBy) u.set("sort", f.sortBy)
  if (f.city) u.set("city", f.city)
  if (f.neighbourhood) u.set("hood", f.neighbourhood)
  if (f.agentId) u.set("agent", f.agentId)
  if (f.status !== "any") u.set("status", f.status)
  if (f.furnishing !== "any") u.set("furn", f.furnishing)
  if (f.parkingAvailable) u.set("parking", "1")
  if (f.showFavourites) u.set("fav", "1")
  if (s.listViewMode !== "card") u.set("view", s.listViewMode)
  if (s.detailId) u.set("p", s.detailId)
  if (s.camera) {
    u.set("ll", `${s.camera.center[1].toFixed(4)},${s.camera.center[0].toFixed(4)}`)
    u.set("z", s.camera.zoom.toFixed(2))
  }
  if (s.mapStyle !== "default") u.set("style", s.mapStyle)
  const query = u.toString().replace(/%2C/g, ",")
  return `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`
}

export function writeUrl(s: Parameters<typeof urlFor>[0]) {
  const next = urlFor(s)
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`
  if (next !== current) window.history.replaceState(window.history.state, "", next)
}
