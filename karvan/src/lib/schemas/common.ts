import { z } from "zod"
import { REGIONS, TRAVEL_STYLES, GROUP_TYPES, ACCOMMODATION_LEVELS, CHANNELS, DISPLAY_CURRENCIES } from "./vocabulary"

export { REGIONS, TRAVEL_STYLES, GROUP_TYPES, ACCOMMODATION_LEVELS, CHANNELS, DISPLAY_CURRENCIES }

/**
 * Vocabulary shared by every entity. Zod schemas are the single source of types (brief §11): nothing else in the data
 * layer declares a record's shape, it says `z.infer`. Client code takes these with `import type`, so zod stays out of
 * its bundle; the seed check and forms run them for real.
 */

/** Text in both languages. Written, not translated: the two sides need not say the same words (brief §13). */
export const localizedText = z.object({ en: z.string().min(1), fa: z.string().min(1) })
export type LocalizedText = z.infer<typeof localizedText>

export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
export const isoInstant = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
/** USD minor units. Always a whole number: every total is a sum of parts and never drifts by a cent. */
export const cents = z.number().int()
export const positiveCents = z.number().int().min(0)

export const photoId = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
export type PhotoId = z.infer<typeof photoId>

export const coords = z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) })
export type Coords = z.infer<typeof coords>

export const regionId = z.enum(REGIONS)
export type RegionId = z.infer<typeof regionId>

export const travelStyle = z.enum(TRAVEL_STYLES)
export type TravelStyle = z.infer<typeof travelStyle>

export const groupType = z.enum(GROUP_TYPES)
export type GroupType = z.infer<typeof groupType>

export const accommodationLevel = z.enum(ACCOMMODATION_LEVELS)
export type AccommodationLevel = z.infer<typeof accommodationLevel>

export const channel = z.enum(CHANNELS)
export type Channel = z.infer<typeof channel>

export const displayCurrency = z.enum(DISPLAY_CURRENCIES)
export type DisplayCurrency = z.infer<typeof displayCurrency>

export const contentLocale = z.enum(["en", "fa"])
export type ContentLocale = z.infer<typeof contentLocale>
