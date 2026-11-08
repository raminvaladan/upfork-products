import { z } from "zod"

import {
  accommodationLevel,
  coords,
  groupType,
  isoDate,
  localizedText,
  photoId,
  positiveCents,
  regionId,
  travelStyle,
} from "./common"
import { DESTINATION_PHOTO_SLOTS, STAY_TYPES, AMENITIES, EXTRA_TYPES, EXTRA_UNITS, MEALS } from "./vocabulary"

export { DESTINATION_PHOTO_SLOTS, STAY_TYPES, AMENITIES, EXTRA_TYPES, EXTRA_UNITS, MEALS }

/**
 * What the shop sells. Destinations and tours are split into a light *core* (a list needs it) and a heavy *body*
 * (only their own page does), because the bodies are most of the book's weight (DECISIONS P2a.3).
 */

// ---- Destination (§11, §6.1) -----------------------------------------------------------------------------------


/** Twelve monthly values, January first. */
const twelve = z.array(z.number()).length(12)

export const destinationCore = z.object({
  id: z.string().regex(/^dst-[a-z-]+$/),
  slug: z.string().regex(/^[a-z-]+$/),
  region: regionId,
  name: localizedText,
  country: localizedText,
  /** ISO 3166 alpha-2, lower case, for flag-icons. */
  countryCode: z.string().regex(/^[a-z]{2}$/),
  coords,
  /** ISO 4217. */
  currency: z.string().regex(/^[A-Z]{3}$/),
  language: localizedText,
  /** IANA zone. */
  timezone: z.string().min(3),
  /** 1 to 12. */
  bestMonths: z.array(z.number().int().min(1).max(12)).min(1),
  /** One line for a card. */
  tagline: localizedText,
  /** Daily cost of a tour here, in whole USD for one adult in a comfort room: drives coherent prices (§11). */
  costPerDayUsd: z.number().int().min(60).max(900),
})
export type DestinationCore = z.infer<typeof destinationCore>

export const stop = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: localizedText,
  coords,
  /** A whole sentence or two, ready to stand alone as a day's text. */
  blurb: localizedText,
})
export type Stop = z.infer<typeof stop>

export const destinationBody = z.object({
  /** The destination page's opening, two to four sentences. */
  description: localizedText,
  highlights: z.array(localizedText).min(3),
  visaNote: localizedText,
  /** Practical money and tipping note. */
  moneyNote: localizedText,
  /** Daily high, daily low (°C), and rain (mm), January first. Rounded climate normals. */
  climate: z.object({ high: twelve, low: twelve, rainMm: twelve }),
  /** Real places here, the itinerary pool of generated tours. */
  stops: z.array(stop).min(4),
})
export type DestinationBody = z.infer<typeof destinationBody>

// ---- Travel styles and regions ---------------------------------------------------------------------------------

export const travelStyleRecord = z.object({
  slug: travelStyle,
  name: localizedText,
  tagline: localizedText,
  description: localizedText,
  photoId,
})
export type TravelStyleRecord = z.infer<typeof travelStyleRecord>

export const regionRecord = z.object({ id: regionId, name: localizedText })
export type RegionRecord = z.infer<typeof regionRecord>

// ---- Stays and extras (§11) ------------------------------------------------------------------------------------


export const roomType = z.object({
  id: z.string(),
  name: localizedText,
  sleeps: z.number().int().min(1).max(6),
  /** Per person per night on top of the tour's price; 0 for the room included. */
  supplementCents: positiveCents,
})
export type RoomType = z.infer<typeof roomType>

export const stay = z.object({
  id: z.string().regex(/^sty-[a-z0-9-]+$/),
  destinationId: z.string(),
  supplierId: z.string(),
  name: localizedText,
  type: z.enum(STAY_TYPES),
  stars: z.number().int().min(2).max(5),
  summary: localizedText,
  roomTypes: z.array(roomType).min(1),
  amenities: z.array(z.enum(AMENITIES)).min(2),
  photoIds: z.array(photoId).min(1),
})
export type Stay = z.infer<typeof stay>


export const extra = z.object({
  id: z.string().regex(/^ext-[a-z0-9-]+$/),
  type: z.enum(EXTRA_TYPES),
  name: localizedText,
  description: localizedText,
  priceCents: positiveCents,
  unit: z.enum(EXTRA_UNITS),
  /** Empty means any tour may offer it. */
  destinationIds: z.array(z.string()),
  photoId,
})
export type Extra = z.infer<typeof extra>

// ---- Tour (§11, §8.2, §8.3) ------------------------------------------------------------------------------------

export const tourCore = z.object({
  id: z.string().regex(/^tr-[a-z0-9-]+$/),
  slug: z.string().regex(/^[a-z0-9-]+$/),
  /** 1 to 48. Stable, and the part of a departure's id that names its tour. */
  code: z.number().int().min(1).max(48),
  kind: z.enum(["flagship", "generated"]),
  title: localizedText,
  summary: localizedText,
  destinationIds: z.array(z.string()).min(1),
  startCity: localizedText,
  endCity: localizedText,
  styles: z.array(travelStyle).min(1).max(3),
  durationDays: z.number().int().min(1).max(16),
  groupType,
  /** A departure is guaranteed from this many seats. */
  minGroup: z.number().int().min(1),
  /** Departure capacities vary around this, within 8 to 24. */
  maxGroup: z.number().int().min(8).max(24),
  ageMin: z.number().int().min(0),
  activityLevel: z.number().int().min(1).max(5),
  accommodation: accommodationLevel,
  /** ISO 639-1. */
  guideLanguages: z.array(z.string().length(2)).min(1),
  includesFlights: z.boolean(),
  includesGuide: z.boolean(),
  /** Whole-day meals count across the trip; flagship tours sum it from their itinerary (tested). */
  mealsIncluded: z.number().int().min(0),
  instantConfirmation: z.boolean(),
  freeCancellation: z.boolean(),
  /** The premium "Signature" line (§8.2). */
  signature: z.boolean(),
  /** Per adult, twin share, in a shoulder-season month. */
  basePriceCents: positiveCents,
  singleSupplementCents: positiveCents,
  /** 1 to 12: when it runs. A departure never falls outside these months. */
  seasonMonths: z.array(z.number().int().min(1).max(12)).min(1),
  /** The day of the week it leaves, 0 is Sunday. */
  departureWeekday: z.number().int().min(0).max(6),
  /** The cover first. */
  photoIds: z.array(photoId).min(3),
  extraIds: z.array(z.string()),
  /** Staff id of the designer who signs the note on the page. */
  designerId: z.string(),
})
export type TourCore = z.infer<typeof tourCore>


export const itineraryDay = z.object({
  day: z.number().int().min(1),
  title: localizedText,
  body: localizedText,
  /** In visiting order, for the map's route line. */
  stops: z.array(z.object({ name: localizedText, coords })).min(1),
  meals: z.array(z.enum(MEALS)),
  /** The stay of that night; null on the last day or a night in transit. */
  stayId: z.string().nullable(),
  photoId,
  optionalExtraIds: z.array(z.string()),
})
export type ItineraryDay = z.infer<typeof itineraryDay>

export const cancellationTier = z.object({ daysBefore: z.number().int().min(0), refundPct: z.number().int().min(0).max(100) })

export const tourBody = z.object({
  highlights: z.array(z.object({ text: localizedText, photoId })).min(3),
  designerNote: localizedText,
  itinerary: z.array(itineraryDay).min(1),
  inclusions: z.array(localizedText).min(3),
  exclusions: z.array(localizedText).min(2),
  questions: z.array(z.object({ q: localizedText, a: localizedText })).min(2),
  know: z.object({
    health: localizedText,
    packing: z.array(localizedText).min(3),
    customs: z.array(localizedText).min(2),
    connectivity: localizedText,
  }),
  seo: z.object({ title: localizedText, description: localizedText }),
})
export type TourBody = z.infer<typeof tourBody>

// ---- Departure (§11, §10.5) -------------------------------------------------------------------------------------

/**
 * A scheduled date of a tour. It stores no seat counts: sold, held, left and the status come from the bookings
 * (selectors/departures.ts). A scheduled departure's id holds its date, so it never moves and a booking saved on it
 * survives every daily rebuild (DECISIONS P2a.2).
 */
export const departure = z.object({
  id: z.string().regex(/^dep_\d{2}_(\d{8}|[a-z]+)$/),
  tourId: z.string(),
  startDate: isoDate,
  endDate: isoDate,
  capacity: z.number().int().min(8).max(24),
  /** Before any deal. */
  priceCents: positiveCents,
  /** The deal's price when it has one. */
  salePriceCents: positiveCents.nullable(),
  band: z.enum(["low", "shoulder", "high"]),
  guideId: z.string(),
  cancelled: z.boolean(),
  /** How the group moves (§10.5's transport assignment, P7b): set from the manifest, none in the seed. */
  transport: z
    .object({
      kind: z.enum(["coach", "minibus", "van", "train", "boat", "flight"]),
      supplierId: z.string().nullable(),
      /** As the operator writes it: a plate, a coach number, a flight. */
      vehicle: z.string(),
      pickup: z.string(),
      /** "07:30", the operator's clock on the first day. */
      pickupTime: z.string(),
    })
    .optional(),
})
export type Departure = z.infer<typeof departure>

/** Days a tour (or every tour, `tourId` null) doesn't leave (§10.5, P7b): bulk-create skips them and says so. */
export const blackout = z.object({
  id: z.string().regex(/^blk-[a-z0-9-]+$/),
  tourId: z.string().nullable(),
  from: isoDate,
  to: isoDate,
  reason: localizedText,
})
export type Blackout = z.infer<typeof blackout>

export const waitlistEntry = z.object({
  id: z.string(),
  departureId: z.string(),
  customerId: z.string(),
  seats: z.number().int().min(1),
  createdAt: isoDate,
})
export type WaitlistEntry = z.infer<typeof waitlistEntry>

export const tourQuestion = z.object({
  id: z.string(),
  tourId: z.string(),
  name: z.string(),
  question: z.string(),
  createdAt: isoDate,
})
export type TourQuestion = z.infer<typeof tourQuestion>
