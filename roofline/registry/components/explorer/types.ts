export type PropertyType = "apartment" | "villa" | "studio" | "commercial"
export type Status = "available" | "renting_soon" | "occupied"
export type Amenity = "pool" | "gym" | "balcony" | "elevator" | "security" | "ac" | "pet" | "garden"
export type Furnishing = "furnished" | "semi" | "none"
export type LngLat = [number, number]
/** West, south, east, north. */
export type Bounds = [number, number, number, number]

/** A listing as it comes from your data source. */
export type ListingSeed = {
  id: string
  name: string
  neighbourhood: string
  city: string
  country: string
  coordinates: LngLat
  type: PropertyType
  /** 0 for commercial listings, which show no bedrooms. */
  bedrooms: number
  bathrooms: number
  sqft: number
  /** Monthly rent in US dollars. */
  price: number
  originalPrice?: number
  rating: number
  reviewCount: number
  status: Status
  amenities: Amenity[]
  agentId: string
  description: string
}

export type Agent = {
  id: string
  name: string
  phone: string
  email: string
  /** Average first-reply time in minutes. */
  responseMins: number
  rating: number
}

export type Reviewer = { id: string; name: string }

export type Review = { id: string; reviewer: Reviewer; rating: number; date: string; text: string }

export type NearbyCategory = "transit" | "school" | "grocery" | "park"
export type NearbyPlace = { name: string; category: NearbyCategory; minutes: number; coordinates: LngLat }

/** A listing with everything the explorer shows. */
export type Property = ListingSeed & {
  tags: string[]
  /** Photo keys: the listing's own hero first, then four gallery photos. */
  photos: string[]
  /** ISO date (yyyy-mm-dd) the property can be moved into. */
  availableFrom: string
  /** ISO date the listing went live (sorts "Newest first"). */
  listedAt: string
  deposit: number
  fees: number
  furnishing: Furnishing
  parking: boolean
  yearBuilt: number
  /** 0 = ground floor or a whole house. */
  floor: number
  /** Monthly rent for the last six months, oldest first; the last is today's price. */
  priceHistory: number[]
  nearby: NearbyPlace[]
  reviews: Review[]
  /** How many of `reviewCount` gave 5, 4, 3, 2 and 1 stars. */
  ratingBreakdown: [number, number, number, number, number]
  agent: Agent & { listings: number }
}

export type SortKey = "recommended" | "price-asc" | "price-desc" | "newest" | "rating" | "reviews" | "distance"
export type CountFilter = "any" | 1 | 2 | 3 | 4

export type Filters = {
  selectedTypes: PropertyType[]
  rentRange: [number, number]
  selectedBedrooms: CountFilter
  selectedBathrooms: CountFilter
  furnishing: "any" | Furnishing
  parkingAvailable: boolean
  minRating: number
  selectedAmenities: Amenity[]
  /** Mirrors `status === "available"`: the switch and the segmented choice stay in sync. */
  availableNow: boolean
  status: "any" | Status
  sortBy: SortKey
  searchQuery: string
  showFavourites: boolean
  city: string | null
  neighbourhood: string | null
  agentId: string | null
  /** "Search this area": only listings inside these bounds. */
  area: Bounds | null
}

export type ListViewMode = "card" | "list"
export type MapStyleId = "default" | "streets" | "outdoors"
export type AreaUnit = "sqft" | "m2"
export type Layout = "mobile" | "tablet" | "desktop" | "wide"
