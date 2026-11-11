import { z } from "zod"

import { cents, channel, displayCurrency, isoDate, isoInstant, localizedText, positiveCents } from "./common"
import { BOOKING_STATUSES, PAYMENT_METHODS, REVIEW_SCORES, LEAD_STAGES } from "./vocabulary"

export { BOOKING_STATUSES, PAYMENT_METHODS, REVIEW_SCORES, LEAD_STAGES }

/**
 * Money. All of it in USD minor units as whole numbers, with what the customer actually saw kept beside it. Nothing here
 * stores what can be summed: what a booking has paid, a coupon's uses and a gift card's balance come from these rows
 * through selectors/, so no two screens can disagree (brief §11, §15).
 */

// ---- Booking (§11, §10.3, §10.4) --------------------------------------------------------------------------------

export const bookingStatus = z.enum(BOOKING_STATUSES)
export type BookingStatus = z.infer<typeof bookingStatus>

export const bookingLine = z.object({
  kind: z.enum(["adult", "child", "infant", "group_discount", "single_supplement", "extra", "discount", "adjustment", "tax"]),
  /** What the line says on an invoice. */
  label: localizedText,
  /** Set on `extra` lines. */
  extraId: z.string().nullable(),
  quantity: z.number().int().min(1),
  unitCents: cents,
  /** Always quantity × unit. A discount is negative; an `adjustment` (P7b: staff's price override, discount or manual change, with its reason in the label) is either. */
  amountCents: cents,
})
export type BookingLine = z.infer<typeof bookingLine>

export const scheduleItem = z.object({
  kind: z.enum(["deposit", "balance", "full", "installment"]),
  dueDate: isoDate,
  amountCents: positiveCents,
})
export type ScheduleItem = z.infer<typeof scheduleItem>

export const booking = z.object({
  /** The reference: "TRV-" + 6 letters and digits without 0, O, 1 or I (DECISIONS B17). Also its id. */
  id: z.string().regex(/^TRV-[A-HJ-NP-Z2-9]{6}$/),
  customerId: z.string(),
  tourId: z.string(),
  departureId: z.string(),
  /** Kept on the booking too, so a booking saved by a visitor keeps its absolute dates (DECISIONS B4). */
  startDate: isoDate,
  endDate: isoDate,
  adults: z.number().int().min(1),
  children: z.number().int().min(0),
  infants: z.number().int().min(0),
  /** Named travelers. An agent's group may name fewer than its seats until nearer the date. */
  travelerIds: z.array(z.string()),
  singleRooms: z.number().int().min(0),
  lines: z.array(bookingLine).min(1),
  /** The sum of `lines`, written down because a real API would send it. A test fails if it ever differs. */
  totalCents: positiveCents,
  schedule: z.array(scheduleItem).min(1),
  status: bookingStatus,
  channel,
  agentId: z.string().nullable(),
  assigneeId: z.string(),
  couponId: z.string().nullable(),
  /** The currency the customer chose. Line and payment amounts are USD; this says how to show them. */
  currency: displayCurrency,
  createdAt: isoInstant,
  cancelledAt: isoInstant.nullable(),
  /** Internal notes, hand-written, in order. */
  notes: z.array(z.object({ staffId: z.string(), body: localizedText, createdAt: isoInstant })),
  /** The checkout's draft that made this booking: a second confirm of the same draft finds it instead of booking again. */
  draftId: z.string().optional(),
  /**
   * Staff's pricing inputs from the console's wizard (P7b), as typed: a seat price instead of the departure's, a share off, an amount either
   * way, and the one reason for them. The lines hold what they came to; these let an edit show and change them.
   */
  pricing: z
    .object({ unitPriceCents: positiveCents.nullable(), discountPct: z.number().min(0).max(100).nullable(), adjustmentCents: cents.nullable(), reason: z.string().nullable() })
    .optional(),
})
export type Booking = z.infer<typeof booking>
export type BookingPricing = NonNullable<Booking["pricing"]>

// ---- Payments, refunds, invoices (§11, §10.14) --------------------------------------------------------------------

export const paymentMethod = z.enum(PAYMENT_METHODS)
export type PaymentMethod = z.infer<typeof paymentMethod>

export const payment = z.object({
  id: z.string().regex(/^pay-[a-z0-9]+$/),
  bookingId: z.string(),
  customerId: z.string(),
  kind: z.enum(["deposit", "balance", "full", "installment"]),
  amountCents: positiveCents,
  method: paymentMethod,
  status: z.enum(["succeeded", "failed", "pending"]),
  /** The currency charged, the amount in it, and the rate that made it. A checkout's charge keeps its cents; the seed's are whole units. */
  currency: displayCurrency,
  chargedAmount: z.number(),
  fxRate: z.number().positive(),
  /** Masked card, or a transfer or TRON reference. */
  reference: z.string(),
  giftCardId: z.string().nullable(),
  createdAt: isoInstant,
})
export type Payment = z.infer<typeof payment>

export const refund = z.object({
  id: z.string().regex(/^rfd-[a-z0-9]+$/),
  bookingId: z.string(),
  customerId: z.string(),
  paymentId: z.string(),
  amountCents: positiveCents,
  status: z.enum(["pending", "completed", "rejected"]),
  reason: localizedText,
  requestedAt: isoInstant,
  processedAt: isoInstant.nullable(),
  processedBy: z.string().nullable(),
})
export type Refund = z.infer<typeof refund>

export const invoice = z.object({
  /** "INV-104417". Stable; the number never holds a date, because dates move with today. */
  id: z.string().regex(/^INV-\d{6}$/),
  bookingId: z.string(),
  customerId: z.string(),
  lines: z.array(bookingLine).min(1),
  totalCents: positiveCents,
  issueDate: isoDate,
  dueDate: isoDate,
  voided: z.boolean(),
  /** Who it's made out to, from the checkout's billing address. The seed has none: the customer's own name stands in. */
  billing: z.object({ name: z.string(), address: z.string(), city: z.string(), postal: z.string(), country: z.string() }).optional(),
})
export type Invoice = z.infer<typeof invoice>

// ---- Reviews (§11, §8.3, §10.10) ----------------------------------------------------------------------------------


export const review = z.object({
  id: z.string().regex(/^rev-[a-z0-9]+$/),
  tourId: z.string(),
  /** Set when it comes from a booking still in the book; a review older than the book's 18 months has none. */
  bookingId: z.string().nullable(),
  customerId: z.string().nullable(),
  authorName: z.string(),
  authorCountry: z.string().length(2),
  /** A review is written in one language and shown in it, never translated (§8.3 filters by language). */
  language: z.enum(["en", "fa"]),
  rating: z.number().int().min(1).max(5),
  scores: z.object({
    guide: z.number().int().min(1).max(5),
    accommodation: z.number().int().min(1).max(5),
    value: z.number().int().min(1).max(5),
    itinerary: z.number().int().min(1).max(5),
  }),
  travelerType: z.enum(["solo", "couple", "family", "friends"]),
  body: z.string().min(1),
  photoIds: z.array(z.string()),
  helpful: z.number().int().min(0),
  /** Published without a name (§9.7): every public reading shows "A traveler from <country>", and only the console sees who (P6b). */
  anonymous: z.boolean().optional(),
  status: z.enum(["published", "pending", "hidden"]),
  reply: z.object({ staffId: z.string(), body: z.string(), createdAt: isoInstant }).nullable(),
  createdAt: isoInstant,
})
export type Review = z.infer<typeof review>

// ---- Marketing (§11, §10.13) ------------------------------------------------------------------------------------

export const coupon = z.object({
  id: z.string().regex(/^cpn-[a-z0-9]+$/),
  code: z.string().regex(/^[A-Z0-9-]+$/),
  description: localizedText,
  kind: z.enum(["percent", "fixed"]),
  /** Percent, or USD minor units. */
  value: z.number().int().min(1),
  minSpendCents: positiveCents,
  startsAt: isoDate,
  endsAt: isoDate,
  usageLimit: z.number().int().min(1),
  firstBookingOnly: z.boolean(),
  featured: z.boolean(),
})
export type Coupon = z.infer<typeof coupon>

export const giftCard = z.object({
  id: z.string().regex(/^gft-[a-z0-9]+$/),
  code: z.string(),
  initialCents: positiveCents,
  purchaserId: z.string().nullable(),
  recipientName: localizedText,
  recipientEmail: z.string(),
  message: localizedText.nullable(),
  issuedAt: isoDate,
  expiresAt: isoDate,
  /** Only a card bought at checkout: what the buyer composed and how it was paid. The seed's cards have none. */
  purchase: z
    .object({
      draftId: z.string(),
      design: z.string(),
      fromName: z.string(),
      amount: z.number(),
      currency: displayCurrency,
      deliverOn: isoDate,
      method: z.enum(PAYMENT_METHODS),
      reference: z.string(),
      billing: z.object({ name: z.string(), email: z.string(), address: z.string(), city: z.string(), postal: z.string(), country: z.string() }),
    })
    .optional(),
})
export type GiftCard = z.infer<typeof giftCard>

export const banner = z.object({
  id: z.string(),
  text: localizedText,
  href: z.string(),
  startsAt: isoDate,
  endsAt: isoDate,
  active: z.boolean(),
})
export type Banner = z.infer<typeof banner>

// ---- Pipeline (§11, §10.6) ------------------------------------------------------------------------------------


export const lead = z.object({
  id: z.string().regex(/^led-[a-z0-9]+$/),
  name: localizedText,
  email: z.string(),
  phone: z.string(),
  countryCode: z.string().length(2),
  destinationId: z.string(),
  stage: z.enum(LEAD_STAGES),
  valueCents: positiveCents,
  travelers: z.number().int().min(1),
  preferredMonth: z.number().int().min(1).max(12),
  request: localizedText,
  ownerId: z.string(),
  source: channel,
  bookingId: z.string().nullable(),
  createdAt: isoInstant,
  lastContactAt: isoInstant.nullable(),
  /** What a visitor answered in /plan-a-trip, word for word. Seeded leads have none; `request` is the same thing as one sentence. P7f's lead page reads both. */
  brief: z
    .object({
      destinations: z.array(z.string()),
      when: z.string(),
      from: z.string().nullable(),
      to: z.string().nullable(),
      days: z.number().nullable(),
      adults: z.number(),
      children: z.number(),
      infants: z.number(),
      styles: z.array(z.string()),
      pace: z.string().nullable(),
      budget: z.number().nullable(),
      budgetCurrency: z.string(),
      stay: z.string().nullable(),
      interests: z.array(z.string()),
      notes: z.string(),
      contactBy: z.string(),
      city: z.string().nullable(),
      locale: z.string(),
      via: z.enum(["wizard", "draft"]),
      draftTourSlug: z.string().nullable(),
    })
    .optional(),
})
export type Lead = z.infer<typeof lead>

// ---- Traffic (DECISIONS B5) ------------------------------------------------------------------------------------

/**
 * One day's traffic by channel, as the parts that never turned into the next funnel step. The funnel adds the live
 * bookings on top, so its steps decrease by construction, on any range, and a booking made in the demo moves it.
 */
export const metricDay = z.object({
  date: isoDate,
  channels: z.record(
    channel,
    z.object({
      /** Sessions that never opened a tour. */
      visits: z.number().int().min(0),
      /** Sessions that opened a tour and went no further. */
      views: z.number().int().min(0),
      /** Sessions that started a checkout and left it. */
      abandoned: z.number().int().min(0),
    }),
  ),
})
export type MetricDay = z.infer<typeof metricDay>
