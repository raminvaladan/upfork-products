import {
  AirVent,
  ArrowUpDown,
  Building,
  DoorOpen,
  Dumbbell,
  Fence,
  House,
  PawPrint,
  ShieldCheck,
  Store,
  Trees,
  WavesLadder,
  type LucideIcon,
} from "lucide-react"
import type { Amenity, Furnishing, PropertyType, SortKey, Status } from "../types"

/** Type colours are the semantic marker colours: blue apartments, emerald villas, violet studios, amber commercial. */
export const typeMeta: Record<PropertyType, { label: string; plural: string; icon: LucideIcon; bg: string; text: string }> = {
  apartment: { label: "Apartment", plural: "Apartments", icon: Building, bg: "bg-blue-500", text: "text-blue-500" },
  villa: { label: "Villa", plural: "Villas", icon: House, bg: "bg-emerald-500", text: "text-emerald-500" },
  studio: { label: "Studio", plural: "Studios", icon: DoorOpen, bg: "bg-violet-500", text: "text-violet-500" },
  commercial: { label: "Commercial", plural: "Commercial", icon: Store, bg: "bg-amber-500", text: "text-amber-500" },
}
export const propertyTypes = Object.keys(typeMeta) as PropertyType[]

export const statusMeta: Record<Status, { label: string; badge: string }> = {
  available: { label: "Available", badge: "bg-primary text-primary-foreground" },
  renting_soon: {
    label: "Renting soon",
    badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300 backdrop-blur-md",
  },
  occupied: { label: "Occupied", badge: "bg-muted text-muted-foreground" },
}

export const amenityMeta: Record<Amenity, { label: string; icon: LucideIcon }> = {
  pool: { label: "Pool", icon: WavesLadder },
  gym: { label: "Gym", icon: Dumbbell },
  balcony: { label: "Balcony", icon: Fence },
  elevator: { label: "Elevator", icon: ArrowUpDown },
  security: { label: "Security", icon: ShieldCheck },
  ac: { label: "Air Conditioning", icon: AirVent },
  pet: { label: "Pet Friendly", icon: PawPrint },
  garden: { label: "Garden", icon: Trees },
}
export const amenities = Object.keys(amenityMeta) as Amenity[]

export const furnishingLabel: Record<Furnishing, string> = {
  furnished: "Furnished",
  semi: "Semi-furnished",
  none: "Unfurnished",
}

export const sortOptions: { value: SortKey; label: string }[] = [
  { value: "recommended", label: "Recommended" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "newest", label: "Newest First" },
  { value: "rating", label: "Best Rated" },
  { value: "reviews", label: "Most Reviews" },
]
export const distanceSort = { value: "distance" as const, label: "Distance" }

/** One look for every floating surface: panels, filters, the detail panel, map controls and popovers. */
export const surface =
  "rounded-3xl border border-border/60 bg-card/90 text-card-foreground shadow-xl shadow-black/5 backdrop-blur-xl dark:shadow-black/30"
