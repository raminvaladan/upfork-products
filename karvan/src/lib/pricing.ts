import { addDays, diffDays, type ISODate } from "@/lib/clock"
import type { LocalizedText } from "@/lib/schemas/common"
import type { BookingLine, Coupon, ScheduleItem } from "@/lib/schemas/commerce"

/**
 * How a price is built. The seed, the booking widget (P4b), checkout (P5a) and the admin's wizard (P7b) all call `quote`, so
 * a total can't mean two things. No imports with weight: a client component may take this file directly and never load
 * the book.
 */

export const TAX_RATE = 0.08
export const DEPOSIT_PCT = 25
/** The balance falls due this many days before the departure (help articles and §8.3's policies say the same). */
export const BALANCE_DUE_DAYS = 60
export const CHILD_PRICE_PCT = 75
export const INFANT_PRICE_PCT = 10
const CHILD_MAX_AGE = 11
const INFANT_MAX_AGE = 1

/** Prices end in a tidy $10. */
export const roundPrice = (priceCents: number) => Math.round(priceCents / 1000) * 1000

const LABELS = {
  adult: { en: "Adult", fa: "بزرگ‌سال" },
  child: { en: `Child, up to ${CHILD_MAX_AGE}`, fa: "کودک تا ۱۱ سال" },
  infant: { en: `Infant, up to ${INFANT_MAX_AGE}`, fa: "نوزاد تا یک سال" },
  single: { en: "Single room", fa: "اتاق یک‌نفره" },
  tax: { en: "Taxes and fees", fa: "مالیات و عوارض" },
} satisfies Record<string, LocalizedText>

export type QuoteExtra = { id: string; name: LocalizedText; priceCents: number; unit: "per_person" | "per_booking" }
export type QuoteCoupon = Pick<Coupon, "code" | "kind" | "value" | "minSpendCents">

export type QuoteInput = {
  /** The departure's price per adult, after its deal if it has one. */
  unitPriceCents: number
  singleSupplementCents: number
  adults: number
  children: number
  infants: number
  singleRooms: number
  extras: QuoteExtra[]
  coupon?: QuoteCoupon | null
}

export type Quote = {
  lines: BookingLine[]
  subtotalCents: number
  discountCents: number
  taxCents: number
  /** The sum of `lines`, always. */
  totalCents: number
}

const line = (kind: BookingLine["kind"], label: LocalizedText, quantity: number, unitCents: number, extraId: string | null = null): BookingLine => ({
  kind,
  label,
  extraId,
  quantity,
  unitCents,
  amountCents: quantity * unitCents,
})

/** The discount a coupon gives on this subtotal, 0 when it doesn't apply. */
export function couponDiscount(coupon: QuoteCoupon | null | undefined, subtotalCents: number) {
  if (!coupon || subtotalCents < coupon.minSpendCents) return 0
  const amount = coupon.kind === "percent" ? Math.round((subtotalCents * coupon.value) / 100) : coupon.value
  return Math.min(amount, subtotalCents)
}

export function quote(input: QuoteInput): Quote {
  const lines: BookingLine[] = [line("adult", LABELS.adult, input.adults, input.unitPriceCents)]
  if (input.children > 0) lines.push(line("child", LABELS.child, input.children, roundPrice((input.unitPriceCents * CHILD_PRICE_PCT) / 100)))
  if (input.infants > 0) lines.push(line("infant", LABELS.infant, input.infants, roundPrice((input.unitPriceCents * INFANT_PRICE_PCT) / 100)))
  if (input.singleRooms > 0) lines.push(line("single_supplement", LABELS.single, input.singleRooms, input.singleSupplementCents))
  const seats = input.adults + input.children + input.infants
  for (const extra of input.extras) {
    lines.push(line("extra", extra.name, extra.unit === "per_person" ? seats : 1, extra.priceCents, extra.id))
  }
  const subtotalCents = lines.reduce((sum, item) => sum + item.amountCents, 0)
  const discountCents = couponDiscount(input.coupon, subtotalCents)
  if (discountCents > 0 && input.coupon) {
    const label = { en: `Coupon ${input.coupon.code}`, fa: `کد تخفیف ${input.coupon.code}` }
    lines.push(line("discount", label, 1, -discountCents))
  }
  const taxCents = Math.round((subtotalCents - discountCents) * TAX_RATE)
  lines.push(line("tax", LABELS.tax, 1, taxCents))
  return { lines, subtotalCents, discountCents, taxCents, totalCents: sumLines(lines) }
}

export const sumLines = (lines: readonly Pick<BookingLine, "amountCents">[]) => lines.reduce((sum, item) => sum + item.amountCents, 0)

/** Deposit today and the balance later, or all of it at once when the departure is too close to split. */
export function paymentSchedule(totalCents: number, bookedOn: ISODate, startDate: ISODate): ScheduleItem[] {
  if (diffDays(bookedOn, startDate) <= BALANCE_DUE_DAYS) return [{ kind: "full", dueDate: bookedOn, amountCents: totalCents }]
  const deposit = Math.round((totalCents * DEPOSIT_PCT) / 100)
  return [
    { kind: "deposit", dueDate: bookedOn, amountCents: deposit },
    { kind: "balance", dueDate: addDays(startDate, -BALANCE_DUE_DAYS), amountCents: totalCents - deposit },
  ]
}

/** The cancellation tiers of §8.3: what share comes back this many days before the departure. */
export function refundPct(daysBefore: number, freeCancellation: boolean) {
  if (freeCancellation && daysBefore >= 7) return 100
  if (daysBefore >= BALANCE_DUE_DAYS) return 90
  if (daysBefore >= 30) return 50
  return 0
}

// ---- A booking as the widget and the checkout see it (P4b, P5a): one function, so they can't disagree ------------------------------

export const CHILD_AGE_LIMIT = CHILD_MAX_AGE
export const INFANT_AGE_LIMIT = INFANT_MAX_AGE
/** Free cancellation runs until this many days before the departure. */
export const FREE_CANCELLATION_DAYS = 7

export type DraftDeparture = { startDate: ISODate; priceCents: number; salePriceCents: number | null }

export type BookingDraft = Omit<QuoteInput, "unitPriceCents"> & {
  departure: DraftDeparture
  /** The day it's priced on: it decides deposit or all at once. */
  today: ISODate
}

export type BookingPrice = Quote & {
  unitPriceCents: number
  /** What a seat costs without the departure's deal. */
  regularUnitCents: number
  /** What the departure's deal takes off this party, before tax. Already inside `lines`. */
  dealSavingCents: number
  schedule: ScheduleItem[]
  dueTodayCents: number
  balanceCents: number
  balanceDueDate: ISODate | null
}

export function priceBooking({ departure, today, ...party }: BookingDraft): BookingPrice {
  const unitPriceCents = departure.salePriceCents ?? departure.priceCents
  const priced = quote({ ...party, unitPriceCents })
  const regular = departure.salePriceCents === null ? priced : quote({ ...party, unitPriceCents: departure.priceCents, coupon: null })
  const schedule = paymentSchedule(priced.totalCents, today, departure.startDate)
  const balance = schedule.find((item) => item.kind === "balance")
  return {
    ...priced,
    unitPriceCents,
    regularUnitCents: departure.priceCents,
    dealSavingCents: regular.subtotalCents - priced.subtotalCents,
    schedule,
    dueTodayCents: (schedule[0] as ScheduleItem).amountCents,
    balanceCents: balance?.amountCents ?? 0,
    balanceDueDate: balance?.dueDate ?? null,
  }
}

export type CouponProblem = "expired" | "scheduled" | "exhausted" | "min_spend"

/** Why a known code can't be used on this subtotal today, or null. `exhausted` comes from the book's count of uses. */
export function couponProblem(coupon: QuoteCoupon & { startsAt: ISODate; endsAt: ISODate; status?: string }, subtotalCents: number, today: ISODate): CouponProblem | null {
  if (coupon.endsAt < today) return "expired"
  if (coupon.startsAt > today) return "scheduled"
  if (coupon.status === "exhausted") return "exhausted"
  if (subtotalCents < coupon.minSpendCents) return "min_spend"
  return null
}

/** Two adults share a room, so rooms run from half the adults up to one each. */
export const roomRange = (adults: number) => ({ min: Math.ceil(adults / 2), max: Math.max(1, adults) })
/** A room with one adult in it pays the supplement. Children share with an adult and change nothing. */
export const singleRoomsFor = (adults: number, rooms: number) => Math.max(0, 2 * Math.min(rooms, adults) - adults)

export type PartyProblem = "no_adult" | "too_many_infants" | "not_enough_seats" | "children_not_allowed" | "infants_not_allowed"

/** What the party itself breaks, in the order a person would fix it. `ageMin` is the tour's. */
export function partyProblem(party: { adults: number; children: number; infants: number }, seatsLeft: number, ageMin: number): PartyProblem | null {
  if (party.adults < 1) return "no_adult"
  if (party.infants > 0 && ageMin > INFANT_MAX_AGE) return "infants_not_allowed"
  if (party.children > 0 && ageMin > CHILD_MAX_AGE) return "children_not_allowed"
  if (party.infants > party.adults) return "too_many_infants"
  if (party.adults + party.children + party.infants > seatsLeft) return "not_enough_seats"
  return null
}

/** The last day free cancellation still applies, or null when it doesn't, or that day has passed. */
export function freeCancellationUntil(freeCancellation: boolean, startDate: ISODate, today: ISODate) {
  if (!freeCancellation) return null
  const last = addDays(startDate, -FREE_CANCELLATION_DAYS)
  return last >= today ? last : null
}

export type RefundTier = { fromDays: number; toDays: number | null; refundPct: number }

/** §8.3's timeline as data, nearest the departure last, read from `refundPct` so the picture and the rule can't drift. */
export function refundTiers(freeCancellation: boolean): RefundTier[] {
  const edges = freeCancellation ? [FREE_CANCELLATION_DAYS, 0] : [BALANCE_DUE_DAYS, 30, 0]
  return edges.map((fromDays, index) => ({ fromDays, toDays: index === 0 ? null : (edges[index - 1] as number) - 1, refundPct: refundPct(fromDays, freeCancellation) }))
}
