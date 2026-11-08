import type { LocalizedText } from "@/lib/schemas/common"
import type { BookingPricing } from "@/lib/schemas/commerce"
import type { QuoteAdjustment } from "@/lib/pricing"

/**
 * The console's pricing inputs as `quote` adjustments (P7b): one function, so the wizard's live summary and the booking it writes are the same
 * sum. A share off is "Discount 10%"; an amount is "Adjustment" with staff's reason in its label, so an invoice says why. No imports with weight.
 */
export const NO_PRICING: BookingPricing = { unitPriceCents: null, discountPct: null, adjustmentCents: null, reason: null }

const reasonOf = (reason: string | null) => (reason ?? "").trim().slice(0, 80)

export function consoleAdjustments(pricing: BookingPricing): QuoteAdjustment[] {
  const out: QuoteAdjustment[] = []
  const reason = reasonOf(pricing.reason)
  if (pricing.discountPct) {
    const label: LocalizedText = { en: `Discount ${pricing.discountPct}%`, fa: `تخفیف ${pricing.discountPct.toLocaleString("fa-IR")}٪` }
    out.push({ label, pct: pricing.discountPct })
  }
  if (pricing.adjustmentCents) {
    out.push({ label: { en: reason ? `Adjustment: ${reason}` : "Adjustment", fa: reason ? `تعدیل قیمت: ${reason}` : "تعدیل قیمت" }, amountCents: pricing.adjustmentCents })
  }
  return out
}

/** True when anything about the price was set by hand, which then needs its reason. */
export const pricingTouched = (pricing: BookingPricing) => pricing.unitPriceCents !== null || Boolean(pricing.discountPct) || Boolean(pricing.adjustmentCents)

export const samePricing = (a: BookingPricing | undefined, b: BookingPricing) =>
  (a?.unitPriceCents ?? null) === b.unitPriceCents && (a?.discountPct ?? null) === (b.discountPct || null) && (a?.adjustmentCents ?? null) === (b.adjustmentCents || null) && reasonOf(a?.reason ?? null) === reasonOf(b.reason)
