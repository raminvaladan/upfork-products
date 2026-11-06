import type { Locale } from "@/lib/i18n/locales"

/**
 * Where someone might fly from. The book doesn't know the visitor's city, so a page asks, once, and this short list answers it: no geolocation prompt, ever, and no list of airports to keep up to date. Coordinates and zones are the
 * real ones; flight times from them are a straight-line estimate and every page that shows one says so.
 */
/** `airport` is the city's main international airport (IATA), for onboarding's "home airport" (P5b). */
export type VisitorCity = { id: string; en: string; fa: string; lat: number; lng: number; zone: string; country: string; airport: string }

export const VISITOR_CITIES: readonly VisitorCity[] = [
  { id: "tehran", en: "Tehran", fa: "تهران", lat: 35.69, lng: 51.39, zone: "Asia/Tehran", country: "ir", airport: "IKA" },
  { id: "mashhad", en: "Mashhad", fa: "مشهد", lat: 36.3, lng: 59.61, zone: "Asia/Tehran", country: "ir", airport: "MHD" },
  { id: "shiraz", en: "Shiraz", fa: "شیراز", lat: 29.59, lng: 52.58, zone: "Asia/Tehran", country: "ir", airport: "SYZ" },
  { id: "tabriz", en: "Tabriz", fa: "تبریز", lat: 38.08, lng: 46.29, zone: "Asia/Tehran", country: "ir", airport: "TBZ" },
  { id: "istanbul", en: "Istanbul", fa: "استانبول", lat: 41.01, lng: 28.98, zone: "Europe/Istanbul", country: "tr", airport: "IST" },
  { id: "dubai", en: "Dubai", fa: "دبی", lat: 25.2, lng: 55.27, zone: "Asia/Dubai", country: "ae", airport: "DXB" },
  { id: "doha", en: "Doha", fa: "دوحه", lat: 25.29, lng: 51.53, zone: "Asia/Qatar", country: "qa", airport: "DOH" },
  { id: "london", en: "London", fa: "لندن", lat: 51.51, lng: -0.13, zone: "Europe/London", country: "gb", airport: "LHR" },
  { id: "paris", en: "Paris", fa: "پاریس", lat: 48.86, lng: 2.35, zone: "Europe/Paris", country: "fr", airport: "CDG" },
  { id: "amsterdam", en: "Amsterdam", fa: "آمستردام", lat: 52.37, lng: 4.9, zone: "Europe/Amsterdam", country: "nl", airport: "AMS" },
  { id: "frankfurt", en: "Frankfurt", fa: "فرانکفورت", lat: 50.11, lng: 8.68, zone: "Europe/Berlin", country: "de", airport: "FRA" },
  { id: "stockholm", en: "Stockholm", fa: "استکهلم", lat: 59.33, lng: 18.07, zone: "Europe/Stockholm", country: "se", airport: "ARN" },
  { id: "madrid", en: "Madrid", fa: "مادرید", lat: 40.42, lng: -3.7, zone: "Europe/Madrid", country: "es", airport: "MAD" },
  { id: "rome", en: "Rome", fa: "رم", lat: 41.9, lng: 12.5, zone: "Europe/Rome", country: "it", airport: "FCO" },
  { id: "new-york", en: "New York", fa: "نیویورک", lat: 40.71, lng: -74.01, zone: "America/New_York", country: "us", airport: "JFK" },
  { id: "los-angeles", en: "Los Angeles", fa: "لس‌آنجلس", lat: 34.05, lng: -118.24, zone: "America/Los_Angeles", country: "us", airport: "LAX" },
  { id: "toronto", en: "Toronto", fa: "تورنتو", lat: 43.65, lng: -79.38, zone: "America/Toronto", country: "ca", airport: "YYZ" },
  { id: "vancouver", en: "Vancouver", fa: "ونکوور", lat: 49.28, lng: -123.12, zone: "America/Vancouver", country: "ca", airport: "YVR" },
  { id: "sydney", en: "Sydney", fa: "سیدنی", lat: -33.87, lng: 151.21, zone: "Australia/Sydney", country: "au", airport: "SYD" },
  { id: "delhi", en: "Delhi", fa: "دهلی", lat: 28.61, lng: 77.21, zone: "Asia/Kolkata", country: "in", airport: "DEL" },
  { id: "singapore", en: "Singapore", fa: "سنگاپور", lat: 1.35, lng: 103.82, zone: "Asia/Singapore", country: "sg", airport: "SIN" },
  { id: "tokyo", en: "Tokyo", fa: "توکیو", lat: 35.68, lng: 139.69, zone: "Asia/Tokyo", country: "jp", airport: "HND" },
]

export const cityById = (id: string | null) => VISITOR_CITIES.find((city) => city.id === id) ?? null
export const cityOptions = (locale: Locale) => VISITOR_CITIES.map((city) => ({ id: city.id, label: city[locale] }))

const rad = (degrees: number) => (degrees * Math.PI) / 180

/** The great-circle distance, by the haversine formula, on a sphere of 6,371 km. */
export function greatCircleKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

/** Below this, a flight is the wrong question. */
const NEAR_KM = 300
/** A jet's cruising speed, and half an hour for climbing, landing and taxiing. */
const CRUISE_KMH = 850
const OVERHEAD_MIN = 30

/** A non-stop's rough duration in minutes, to the nearest half hour. Null when the two are close enough that nobody would fly. */
export function flightMinutes(from: { lat: number; lng: number }, to: { lat: number; lng: number }) {
  const km = greatCircleKm(from, to)
  if (km < NEAR_KM) return null
  return Math.round(((km / CRUISE_KMH) * 60 + OVERHEAD_MIN) / 30) * 30
}

/** A zone's offset from UTC in minutes on a given day, read from the runtime's own data ("GMT+03:30"), so daylight saving is right on the day shown. */
export function zoneOffsetMinutes(zone: string, day: string) {
  const part = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "longOffset" }).formatToParts(Date.parse(`${day}T12:00:00Z`)).find((item) => item.type === "timeZoneName")?.value ?? "GMT"
  const match = /GMT([+-])(\d{2}):(\d{2})/.exec(part)
  return match ? (match[1] === "-" ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3])) : 0
}
