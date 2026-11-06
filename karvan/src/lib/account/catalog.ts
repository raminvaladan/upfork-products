import type { ISODate } from "@/lib/clock"

/**
 * The public facts My Karvan draws trips with, one static file per language (`/api/account/<locale>/catalog`): every tour's name,
 * photo, route and policy, every destination's place on the map, and the people who coordinate trips. All of it is already on the
 * public pages; none of it says who booked what. A trip's day-by-day comes with its own page (`/api/tours/<locale>/<slug>/trip`).
 */

export type CatalogTour = {
  id: string
  slug: string
  title: string
  photoId: string
  place: string
  /** ISO alpha-2, lower case, every country the tour visits. */
  countries: string[]
  destinationIds: string[]
  startCity: string
  endCity: string
  days: number
  freeCancellation: boolean
  ageMin: number
  styles: string[]
  singleSupplement: number
}

export type CatalogDestination = { id: string; slug: string; name: string; country: string; countryCode: string; lat: number; lng: number }

export type CatalogStaff = { id: string; name: string; title: string; seed: string; email: string; languages: string[] }

export type TripCatalog = { day: ISODate; tours: CatalogTour[]; destinations: CatalogDestination[]; staff: CatalogStaff[] }
