import type { ISODate } from "@/lib/clock"
import type { GroupType, RegionId, TravelStyle } from "@/lib/schemas/common"

/**
 * What the shell shows from the book, in one language and as small as it can be. The server computes it once
 * (`shell-data.server.ts`) and it reaches the client as a prop of the (site) layout, so the mega menus open with real numbers and
 * no fetch, and no page has to load the 125 KB book for them. Its size in the document is in docs/PROGRESS.md, P3.
 */
export type ShellDestination = {
  slug: string
  name: string
  country: string
  countryCode: string
  region: RegionId
  /** Cents, or null when no tour goes there. */
  from: number | null
  tours: number
  lat: number
  lng: number
}

export type ShellStyle = { slug: TravelStyle; name: string; tagline: string; tours: number; photoId: string }

export type ShellTour = {
  slug: string
  title: string
  days: number
  from: number
  was: number | null
  rating: number
  reviews: number
  photoId: string
  place: string
  next: ISODate | null
  seats: number | null
}

export type LengthBucket = { id: "weekend" | "week" | "long"; min: number; max: number; count: number; photoId: string }
export type BudgetBucket = { id: "under1500" | "to3000" | "to6000" | "over6000"; min: number; max: number; count: number }
export type GroupBucket = { id: GroupType; count: number }

export type ShellData = {
  regions: { id: RegionId; name: string }[]
  destinations: ShellDestination[]
  /** Most reviewed first: what "Trending now" means here, computed, not typed. */
  trending: string[]
  styles: ShellStyle[]
  tours: {
    total: number
    byLength: LengthBucket[]
    byBudget: BudgetBucket[]
    byGroup: GroupBucket[]
    featured: ShellTour
    lastMinute: ShellTour[]
  }
  search: {
    /** Tours per price bucket, for the budget histogram; `min` and `max` in cents. */
    histogram: number[]
    min: number
    max: number
    /** One digit per day from `from`: 0 none, 1 a few, 2 more, 3 many departures leaving that day. */
    availability: string
    from: ISODate
  }
  totals: { tours: number; destinations: number; countries: number; reviews: number; rating: number }
  announcements: { id: string; text: string; href: string; endsAt: ISODate }[]
  /** The two demo identities, until P5b signs anyone in: who the header shows, from the book. */
  people: { traveler: { name: string; seed: string; tier: string }; admin: { name: string; seed: string } }
}

/** One entry in the on-intent tour index: what a palette row, a wishlist row or a compare chip needs, and no more. */
export type TourIndexItem = {
  id: string
  slug: string
  title: string
  /** The other language's title, so a search in either language finds it. */
  alt: string
  place: string
  days: number
  from: number
  was: number | null
  rating: number
  reviews: number
  photoId: string
  /** For the home's "Picked for you" after onboarding (P5b): the tour's styles and how active its days are, 1 to 5. */
  styles: string[]
  level: number
}

export type TourIndex = {
  tours: TourIndexItem[]
  help: { category: string; slug: string; title: string }[]
  journal: { slug: string; title: string }[]
}
