import type { GiftDesignId } from "@/lib/content/types"
import { RATES } from "@/lib/currency"
import type { ISODate } from "@/lib/clock"
import { parseWhole } from "@/lib/digits"
import { safeSession } from "@/lib/safe-storage"
import type { DisplayCurrency } from "@/lib/schemas/common"

/**
 * A gift card as it's being composed, and the hand-over to checkout (P5a). The amount is what the person chose in their own currency: a round number stays round, and it's what the card prints. Its value in the book's USD cents is what a payment records.
 * The recipient's name, e-mail and message never go in the address: they wait in this tab's session (`karvan-gift-draft`), and `/checkout?gift=draft` says only that one is waiting.
 */

export const GIFT_DRAFT_KEY = "karvan-gift-draft"
export const MESSAGE_LIMIT = 200

/** Chips a person would really say, in each currency. A conversion would make "$100" into "11,500,000" tomans, which nobody gives. */
export const GIFT_AMOUNTS: Record<DisplayCurrency, readonly number[]> = {
  USD: [100, 250, 500, 1000],
  EUR: [100, 250, 500, 1000],
  GBP: [100, 200, 500, 1000],
  AED: [500, 1000, 2000, 5000],
  TRY: [5000, 10_000, 20_000, 50_000],
  IRT: [10_000_000, 25_000_000, 50_000_000, 100_000_000],
}

/** About $25 to about $5,000, in round numbers of each currency. */
export const GIFT_LIMITS: Record<DisplayCurrency, { min: number; max: number }> = {
  USD: { min: 25, max: 5000 },
  EUR: { min: 25, max: 5000 },
  GBP: { min: 20, max: 4000 },
  AED: { min: 100, max: 20_000 },
  TRY: { min: 1000, max: 200_000 },
  IRT: { min: 3_000_000, max: 600_000_000 },
}

export const amountInCents = (amount: number, currency: DisplayCurrency) => Math.round((amount / RATES[currency]) * 100)

export type AmountCheck = { ok: true; amount: number } | { ok: false; reason: "empty" | "invalid" | "low" | "high" }

/** Reads a typed amount: Persian digits, any thousands separator. Anything else says why. */
export function checkAmount(text: string, currency: DisplayCurrency): AmountCheck {
  if (!text.trim()) return { ok: false, reason: "empty" }
  const amount = parseWhole(text)
  if (amount === null) return { ok: false, reason: "invalid" }
  const { min, max } = GIFT_LIMITS[currency]
  if (amount < min) return { ok: false, reason: "low" }
  if (amount > max) return { ok: false, reason: "high" }
  return { ok: true, amount }
}

export type GiftDraft = {
  design: GiftDesignId
  /** In `currency`'s whole units, as chosen. */
  amount: number
  currency: DisplayCurrency
  /** The same in USD cents, for the payment. */
  cents: number
  to: string
  toEmail: string
  from: string
  message: string
  /** The day it's sent, on the operator's calendar. */
  deliverOn: ISODate
}

export const writeGiftDraft = (draft: GiftDraft) => safeSession.setItem(GIFT_DRAFT_KEY, JSON.stringify(draft))

/** For `/checkout?gift=draft` (P5a). Null when this tab has none: a shared link holds nothing, by design. */
export function readGiftDraft(): GiftDraft | null {
  try {
    const raw = safeSession.getItem(GIFT_DRAFT_KEY)
    return raw ? (JSON.parse(raw) as GiftDraft) : null
  } catch {
    return null
  }
}

export const clearGiftDraft = () => safeSession.removeItem(GIFT_DRAFT_KEY)
