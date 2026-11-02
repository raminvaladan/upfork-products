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
