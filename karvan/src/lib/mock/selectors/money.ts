import { dayOfInstant } from "@/lib/clock"
import type { Booking, Payment, Refund } from "@/lib/schemas/commerce"
import type { RewardEvent } from "@/lib/schemas/people"

/**
 * Where money and points are counted, and nothing else. The book's selectors (`core.ts`) re-export these, and My Karvan calls them on the
 * traveler's own rows without loading the book (DECISIONS P6a.1), so a balance, a paid share or a tier can't differ between the console
 * and the account. No imports with weight.
 */

type Rows = { payments: readonly Payment[]; refunds: readonly Refund[] }

function memoRows<K extends object, T>(build: (rows: K) => T) {
  const cache = new WeakMap<K, T>()
  return (rows: K) => {
    let value = cache.get(rows)
    if (value === undefined) {
      value = build(rows)
      cache.set(rows, value)
    }
    return value
  }
}

export type LedgerEntry = {
  id: string
  /** The operator's day it landed. */
  date: string
  kind: "payment" | "refund"
  bookingId: string
  customerId: string
  /** Positive in, negative out. */
  amountCents: number
  method: Payment["method"] | null
  source: Payment | Refund
}

/** Money that really moved: payments that succeeded and refunds that went out, oldest first. */
export const ledger = memoRows((db: Rows): LedgerEntry[] => {
  const entries: LedgerEntry[] = []
  for (const payment of db.payments) {
    if (payment.status !== "succeeded") continue
    entries.push({ id: payment.id, date: dayOfInstant(payment.createdAt), kind: "payment", bookingId: payment.bookingId, customerId: payment.customerId, amountCents: payment.amountCents, method: payment.method, source: payment })
  }
  for (const refund of db.refunds) {
    if (refund.status !== "completed" || !refund.processedAt) continue
    entries.push({ id: refund.id, date: dayOfInstant(refund.processedAt), kind: "refund", bookingId: refund.bookingId, customerId: refund.customerId, amountCents: -refund.amountCents, method: null, source: refund })
  }
  return entries.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
})

const ledgerByBooking = memoRows((db: Rows) => {
  const totals = new Map<string, { paid: number; refunded: number }>()
  for (const entry of ledger(db)) {
    const row = totals.get(entry.bookingId) ?? { paid: 0, refunded: 0 }
    if (entry.kind === "payment") row.paid += entry.amountCents
    else row.refunded -= entry.amountCents
    totals.set(entry.bookingId, row)
  }
  return totals
})

export type BookingMoney = {
  paidCents: number
  refundedCents: number
  /** What the booking still owes; a cancelled booking owes nothing. */
  dueCents: number
  /** What stayed with the company. */
  netCents: number
  paymentStatus: "unpaid" | "partial" | "paid" | "refunded" | "partly_refunded"
  /** 0 to 1, for the progress bars. */
  progress: number
}

export function bookingMoney(db: Rows, booking: Booking): BookingMoney {
  const { paid, refunded } = ledgerByBooking(db).get(booking.id) ?? { paid: 0, refunded: 0 }
  const dueCents = booking.status === "cancelled" ? 0 : Math.max(0, booking.totalCents - paid)
  let paymentStatus: BookingMoney["paymentStatus"]
  if (refunded > 0) paymentStatus = refunded >= paid ? "refunded" : "partly_refunded"
  else if (paid === 0) paymentStatus = "unpaid"
  else paymentStatus = paid >= booking.totalCents ? "paid" : "partial"
  return { paidCents: paid, refundedCents: refunded, dueCents, netCents: paid - refunded, paymentStatus, progress: booking.totalCents === 0 ? 1 : Math.min(1, paid / booking.totalCents) }
}

/** §9.6's tiers, by points ever earned. */
export const REWARD_TIERS = [
  { id: "explorer", name: { en: "Explorer", fa: "کاوشگر" }, min: 0 },
  { id: "voyager", name: { en: "Voyager", fa: "رهنورد" }, min: 5_000 },
  { id: "nomad_elite", name: { en: "Nomad Elite", fa: "کوچ‌نشین ویژه" }, min: 15_000 },
] as const

export type RewardTierId = (typeof REWARD_TIERS)[number]["id"]

/** A customer's points from their reward rows: what they can spend, what they ever earned, the tier that buys, and the next one. */
export function rewardStanding(events: readonly Pick<RewardEvent, "points">[]) {
  let balance = 0
  let lifetime = 0
  for (const event of events) {
    balance += event.points
    if (event.points > 0) lifetime += event.points
  }
  const tier = [...REWARD_TIERS].reverse().find((item) => lifetime >= item.min) ?? REWARD_TIERS[0]
  const next = REWARD_TIERS.find((item) => item.min > lifetime) ?? null
  return { balance, lifetime, tier, next, toNext: next ? next.min - lifetime : 0, progress: next ? (lifetime - tier.min) / (next.min - tier.min) : 1 }
}
