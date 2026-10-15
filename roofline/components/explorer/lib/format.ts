import type { AreaUnit, Property } from "../types"

const full = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })
const grouped = new Intl.NumberFormat("en-US")

/** "$3,200": the detail panel's form. */
export const formatPrice = (n: number) => full.format(n)

/** "$720", "$1.0k", "$3.2k": cards and map pills. Thousands always carry one decimal. */
export function formatPriceCompact(n: number) {
  if (n < 1000) return `$${Math.round(n)}`
  if (n >= 10000) return `$${Math.round(n / 1000)}k`
  return `$${(Math.round(n / 100) / 10).toFixed(1)}k`
}

export const formatNumber = (n: number) => grouped.format(n)

/** "−16%" with a real minus sign, or null below 1%. */
export function savings(p: Pick<Property, "price" | "originalPrice">) {
  if (!p.originalPrice || p.originalPrice <= p.price) return null
  const pct = Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
  return pct >= 1 ? pct : null
}

export const plural = (n: number, one: string, many = `${one}s`) => `${formatNumber(n)} ${n === 1 ? one : many}`

export const countLabel = (n: number) => plural(n, "property", "properties")

export function formatArea(sqft: number, unit: AreaUnit) {
  return unit === "m2" ? `${formatNumber(Math.round(sqft * 0.092903))} m²` : `${formatNumber(sqft)} sq ft`
}

export const location = (p: Pick<Property, "neighbourhood" | "city" | "country">) => `${p.neighbourhood}, ${p.city}, ${p.country}`

const dateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" })
const longDateFmt = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" })
const monthFmt = new Intl.DateTimeFormat("en-US", { month: "short" })

export const parseDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d)
}
export const formatDay = (iso: string) => dateFmt.format(parseDate(iso))
export const formatLongDate = (d: Date | string) => longDateFmt.format(typeof d === "string" ? parseDate(d) : d)
export const monthLabel = (offset: number) => {
  const d = new Date()
  d.setDate(1)
  d.setMonth(d.getMonth() + offset)
  return monthFmt.format(d)
}

/** "Available now" or "Available from Nov 1". */
export function availability(p: Pick<Property, "status" | "availableFrom">) {
  if (p.status === "available") return "Available now"
  if (p.status === "occupied") return "Occupied"
  return `Available from ${formatDay(p.availableFrom)}`
}

export function formatResponse(mins: number) {
  return mins < 60 ? `Replies in ~${mins} min` : `Replies in ~${Math.round(mins / 60)} h`
}

/** Great-circle distance in kilometres. */
export function distanceKm(a: [number, number], b: [number, number]) {
  const rad = Math.PI / 180
  const dLat = (b[1] - a[1]) * rad
  const dLng = (b[0] - a[0]) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLng / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

export const formatDistance = (km: number) =>
  km < 1 ? `${Math.round(km * 1000)} m` : km < 100 ? `${km.toFixed(1)} km` : `${formatNumber(Math.round(km))} km`

/**
 * The accessible name of a map marker: "Chelsea Studio, Studio, $3,200 per month, Available". A price pill names
 * its price as it shows it ("$3.2k"), so the words spoken match the words seen.
 */
export const markerLabel = (p: Property, typeLabel: string, statusLabel: string, pill = false) =>
  `${p.name}, ${typeLabel}, ${pill ? formatPriceCompact(p.price) : formatPrice(p.price)} per month, ${statusLabel}`
