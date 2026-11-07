import { z } from "zod"

import { channel, contentLocale, displayCurrency, isoDate, isoInstant, localizedText, positiveCents, travelStyle } from "./common"
import { TRAVELER_KINDS, DIETARY, ROLES, PERMISSIONS } from "./vocabulary"

export { TRAVELER_KINDS, DIETARY, ROLES, PERMISSIONS }

/** Everyone in the book. All invented (BUILD-RULES); phones are in the reserved 555-01xx range (DECISIONS B13). */

// ---- Customers and their travelers (§11, §9.8, §10.9) ----------------------------------------------------------

export const customer = z.object({
  id: z.string().regex(/^cus-[a-z0-9-]+$/),
  name: localizedText,
  email: z.string(),
  phone: z.string(),
  /** ISO 3166 alpha-2, lower case. */
  countryCode: z.string().length(2),
  city: localizedText,
  locale: contentLocale,
  currency: displayCurrency,
  avatarSeed: z.string(),
  tags: z.array(z.enum(["vip", "repeat", "honeymooner", "family", "solo", "corporate", "newsletter", "press"])),
  preferences: z.object({
    styles: z.array(travelStyle),
    /** Hand-written note of the kind a designer keeps, in the customer's language, or null. */
    note: localizedText.nullable(),
    /** From onboarding (P5b): a trip's budget per person in dollars, how full the days are, and the city flown from (`VISITOR_CITIES`). */
    budget: z.enum(["under-1500", "1500-3000", "3000-5000", "5000-plus"]).optional(),
    pace: z.enum(["slow", "balanced", "full"]).optional(),
    homeCity: z.string().optional(),
    /** From My Karvan's settings (P6b). One record with onboarding's answers, so both read and write the same fields (DECISIONS P6b.9). */
    calendar: z.enum(["gregorian", "jalali"]).optional(),
    units: z.enum(["metric", "imperial"]).optional(),
    dietary: z.array(z.enum(DIETARY)).optional(),
    seat: z.enum(["window", "aisle", "any"]).optional(),
    room: z.enum(["double", "twin", "single", "any"]).optional(),
    marketing: z.boolean().optional(),
    bio: z.string().optional(),
    /** Topic → channel → on, and the hours nothing but security comes through (§9.10). */
    notify: z
      .object({
        matrix: z.record(z.string(), z.record(z.string(), z.boolean())),
        quiet: z.object({ on: z.boolean(), from: z.string(), to: z.string() }),
      })
      .optional(),
  }),
  referredBy: z.string().nullable(),
  source: channel,
  createdAt: isoInstant,
  deactivated: z.boolean(),
})
export type Customer = z.infer<typeof customer>


export const traveler = z.object({
  id: z.string().regex(/^trv-[a-z0-9-]+$/),
  customerId: z.string(),
  name: localizedText,
  kind: z.enum(TRAVELER_KINDS),
  relationship: z.enum(["self", "spouse", "child", "parent", "sibling", "friend"]),
  gender: z.enum(["female", "male"]),
  dateOfBirth: isoDate,
  nationality: z.string().length(2),
  passport: z.object({
    /** Masked on purpose: "•••• 4821". The book never holds a whole passport number. */
    masked: z.string(),
    expiry: isoDate,
  }),
  dietary: z.array(z.enum(DIETARY)),
  /** A flag for the manifest, never a diagnosis. */
  medicalFlag: z.boolean(),
  accessibilityFlag: z.boolean(),
  /** Named on one booking and not kept in the customer's saved travelers: "Save to my travelers" was left unticked (§8.15). */
  bookingOnly: z.boolean().optional(),
})
export type Traveler = z.infer<typeof traveler>

/** A saved board of tours (§9.4). */
export const wishlistCollection = z.object({
  id: z.string().regex(/^col-[a-z0-9-]+$/),
  customerId: z.string(),
  name: localizedText,
  items: z.array(z.object({ tourId: z.string(), addedAt: isoDate, note: localizedText.nullable(), priceAlert: z.boolean() })),
  createdAt: isoDate,
})
export type WishlistCollection = z.infer<typeof wishlistCollection>

/** Points move only through these rows: a balance and a tier are always their sum (§9.6). */
export const rewardEvent = z.object({
  id: z.string(),
  customerId: z.string(),
  kind: z.enum(["trip", "review", "referral", "redeemed"]),
  /** Negative when redeemed. */
  points: z.number().int(),
  bookingId: z.string().nullable(),
  label: localizedText,
  createdAt: isoDate,
  /** A redemption from the rewards catalog (P6b): what was bought, its voucher code, and the gift card a travel credit became. */
  redemption: z.object({ itemId: z.string(), code: z.string(), giftCardId: z.string().nullable() }).optional(),
})
export type RewardEvent = z.infer<typeof rewardEvent>

/**
 * A friend a traveler invited (§9.6): the inviter's own record, so it holds the friend's first name and initial only, never their
 * customer id or e-mail. "travelled" is when the inviter's 1,000 points arrive (a `referral` reward row).
 */
export const referral = z.object({
  id: z.string().regex(/^ref-[a-z0-9]+$/),
  customerId: z.string(),
  friendName: localizedText,
  status: z.enum(["invited", "joined", "booked", "travelled"]),
  invitedAt: isoDate,
  /** The reward row it earned, once the friend has travelled. */
  rewardId: z.string().nullable(),
})
export type Referral = z.infer<typeof referral>

/**
 * A document in the vault (§9.8): what it is, whose, and when it ends. The file itself is never in the book: it stays in the browser that
 * added it (DECISIONS P6b.6), and a passport's number is never here either, only its last four through the traveler row.
 */
export const travelDocument = z.object({
  id: z.string().regex(/^doc-[a-z0-9]+$/),
  customerId: z.string(),
  travelerId: z.string(),
  kind: z.enum(["passport", "visa", "vaccination", "insurance", "other"]),
  /** ISO 3166 alpha-2 for a visa or a passport, else null. */
  country: z.string().length(2).nullable(),
  label: localizedText,
  /** Null for a document that doesn't end (a yellow fever certificate is for life). */
  expiry: isoDate.nullable(),
  file: z.object({ name: z.string(), size: z.number().int().nonnegative(), type: z.string() }).nullable(),
  addedAt: isoDate,
})
export type TravelDocument = z.infer<typeof travelDocument>

export const savedPaymentMethod = z.object({
  id: z.string(),
  customerId: z.string(),
  brand: z.enum(["visa", "mastercard", "amex"]),
  last4: z.string().length(4),
  expiryMonth: z.number().int().min(1).max(12),
  expiryYear: z.number().int(),
  isDefault: z.boolean(),
})
export type SavedPaymentMethod = z.infer<typeof savedPaymentMethod>

// ---- The company (§11, §10.12, §10.17) -------------------------------------------------------------------------

export const role = z.enum(ROLES)
export type Role = z.infer<typeof role>

export const permission = z.enum(PERMISSIONS)
export type Permission = z.infer<typeof permission>

export const roleRecord = z.object({ id: role, name: localizedText, description: localizedText, permissions: z.array(permission) })
export type RoleRecord = z.infer<typeof roleRecord>

export const staff = z.object({
  id: z.string().regex(/^stf-[a-z0-9-]+$/),
  name: localizedText,
  title: localizedText,
  email: z.string(),
  role,
  isOwner: z.boolean(),
  avatarSeed: z.string(),
  languages: z.array(z.string().length(2)),
  onDuty: z.boolean(),
  joinedAt: isoDate,
})
export type Staff = z.infer<typeof staff>

export const guide = z.object({
  id: z.string().regex(/^gde-[a-z0-9-]+$/),
  name: localizedText,
  bio: localizedText,
  avatarSeed: z.string(),
  languages: z.array(z.string().length(2)),
  destinationIds: z.array(z.string()).min(1),
  skills: z.array(z.enum(["history", "trekking", "wildlife", "food", "photography", "diving", "family", "mountain_first_aid"])),
  yearsOfExperience: z.number().int(),
})
export type Guide = z.infer<typeof guide>

export const agent = z.object({
  id: z.string().regex(/^agt-[a-z0-9-]+$/),
  company: localizedText,
  contact: localizedText,
  email: z.string(),
  countryCode: z.string().length(2),
  tier: z.enum(["bronze", "silver", "gold"]),
  commissionPct: z.number().int().min(5).max(20),
  joinedAt: isoDate,
})
export type Agent = z.infer<typeof agent>

/** Someone asking to work with the company, from /partners ("agent") or /careers ("role"). Only the overlay holds them: the seed has none, and P7f reads them. */
export const application = z.object({
  id: z.string().regex(/^app-[a-z0-9]+$/),
  kind: z.enum(["agent", "role"]),
  name: z.string().min(1),
  email: z.string().min(1),
  /** An agency's name; null for a person applying for a role. */
  company: z.string().nullable(),
  /** A website or portfolio, as typed. */
  link: z.string().nullable(),
  /** The agency's country, as typed. */
  country: z.string().nullable(),
  /** The open role's slug in `careersContent`. */
  roleSlug: z.string().nullable(),
  message: z.string(),
  locale: z.enum(["en", "fa"]),
  status: z.enum(["new", "reviewing", "accepted", "declined"]),
  createdAt: isoInstant,
})
export type Application = z.infer<typeof application>

export const supplier = z.object({
  id: z.string().regex(/^sup-[a-z0-9-]+$/),
  name: localizedText,
  type: z.enum(["hotel", "transport", "local_operator", "activity", "guide_agency"]),
  destinationId: z.string(),
  contact: localizedText,
  email: z.string(),
  rating: z.number().min(1).max(5),
  contractStart: isoDate,
  contractEnd: isoDate,
  paymentTermsDays: z.number().int(),
})
export type Supplier = z.infer<typeof supplier>

/** Money going out. Agent payouts are the sum of their commissions; a test proves it. */
export const payout = z.object({
  id: z.string(),
  payeeType: z.enum(["agent", "supplier"]),
  payeeId: z.string(),
  amountCents: positiveCents,
  status: z.enum(["scheduled", "paid"]),
  /** The calendar month it settles, "YYYY-MM". */
  period: z.string(),
  dueDate: isoDate,
  paidAt: isoDate.nullable(),
})
export type Payout = z.infer<typeof payout>
