import type { Extra, Stay, TourCore } from "@/lib/schemas/catalog"
import type { AccommodationLevel, GroupType, LocalizedText, TravelStyle } from "@/lib/schemas/common"
import type { Coupon } from "@/lib/schemas/commerce"
import type { Thread } from "@/lib/schemas/content"
import type { Agent, Guide, Staff, Supplier } from "@/lib/schemas/people"

/**
 * The shapes the hand-written content is written in, where they differ from the finished record: the generator adds what
 * depends on the rest of the book (a stay's supplier, a coupon's dates relative to today, a person's dates).
 */

/** The generator picks `supplierId` and `photoIds` from `type`. */
export type StayContent = Omit<Stay, "supplierId" | "photoIds">

export type ExtraContent = Extra

/** One of the 36 generated tours: facts and hand-written words. Prices, days and photos are composed from these. */
export type GeneratedTourRow = {
  code: number
  slug: string
  title: LocalizedText
  summary: LocalizedText
  /** One short, personal line for the designer's note. */
  note: LocalizedText
  destinationIds: string[]
  /** Ids from those destinations' `stops`, in visiting order. A tour with more days gets free days between them. */
  stopIds: string[]
  styles: TravelStyle[]
  durationDays: number
  groupType: GroupType
  activityLevel: number
  accommodation: AccommodationLevel
  signature: boolean
  /** Ids of real extras that suit it, on top of insurance. */
  extraIds: string[]
  designerId: string
  guideLanguages: string[]
  seasonMonths: TourCore["seasonMonths"]
  departureWeekday: number
}

/** Words every generated tour shares. Whole sentences: nothing here is built by slotting a name into grammar. */
export type GenericTourWords = {
  arrivalBody: LocalizedText
  departureBody: LocalizedText
  freeDayTitle: LocalizedText
  freeDayBody: LocalizedText
  travelDayTitle: LocalizedText
  travelDayBody: LocalizedText
  inclusions: { base: LocalizedText[]; flights: LocalizedText; guide: LocalizedText }
  exclusions: LocalizedText[]
  questions: { q: LocalizedText; a: LocalizedText }[]
  /** By region. */
  health: Record<string, LocalizedText>
  packing: Record<"default" | "adventure" | "beach" | "cold", LocalizedText[]>
  customs: LocalizedText[]
  connectivity: LocalizedText
}

export type StaffContent = Omit<Staff, "joinedAt" | "onDuty"> & { joinedYearsAgo: number }
export type GuideContent = Guide
export type AgentContent = Omit<Agent, "joinedAt"> & { joinedYearsAgo: number }
export type SupplierContent = Omit<Supplier, "contractStart" | "contractEnd">

/** A first or last name in both scripts, with its Latin spelling for e-mail addresses. */
export type NamePart = { en: string; fa: string }
export type NamePools = {
  /** Persian-speaking customers: locale `fa`, currency IRT, mostly in Iran, some in the diaspora. */
  persian: { female: NamePart[]; male: NamePart[]; last: NamePart[] }
  /** Everyone else: names from many countries, with a Persian spelling for the `fa` console. */
  international: { female: NamePart[]; male: NamePart[]; last: NamePart[]; countries: { code: string; city: LocalizedText }[] }
  persianCities: { code: string; city: LocalizedText }[]
}

/** A window in the calendar, the same every year: `[month, day]` to `[month, day]`, which may run over New Year. */
export type SeasonWindow = { from: readonly [number, number]; to: readonly [number, number] }

export type CouponContent = Omit<Coupon, "id" | "startsAt" | "endsAt"> & {
  /** Days from today: negative is past. A window that has ended reads as expired, one that hasn't begun as scheduled. */
  startsInDays: number
  endsInDays: number
  /** For a code that names a season: real dates instead, so "NOWRUZ18" is never on offer in August (DECISIONS P2a.6). */
  season?: SeasonWindow
}

/** A whole conversation in both languages, with no name, reference or date inside it. */
export type ThreadScript = {
  topic: Thread["topic"]
  priority: Thread["priority"]
  en: { subject: string; messages: { from: "customer" | "staff"; body: string }[] }
  fa: { subject: string; messages: { from: "customer" | "staff"; body: string }[] }
}

/** Sentences for reviews, each complete on its own, grouped by what they speak about and how warmly. */
export type ReviewPhrases = {
  openers: Record<"great" | "good" | "mixed" | "poor", string[]>
  details: Record<"guide" | "accommodation" | "value" | "itinerary", Record<"high" | "low", string[]>>
  closers: Record<"high" | "low", string[]>
  replies: Record<"high" | "low", string[]>
}

export type NotificationPhrase = {
  audience: "traveler" | "staff"
  kind: "booking" | "payment" | "deal" | "system"
  /** May hold {ref} (a booking reference) where the grammar doesn't care. Nothing else is filled in. */
  title: LocalizedText
  body: LocalizedText
  /** Which page it opens: the generator fills it. */
  target: "trip" | "payments" | "deals" | "tour" | "settings" | "admin_booking" | "admin_refunds" | "admin_reviews" | "admin_leads" | "admin_support" | "admin_departures"
}
