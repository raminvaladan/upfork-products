import { readOverlay } from "@/lib/api/overlay-store"
import { addDays, dayOfInstant, type ISODate } from "@/lib/clock"
import { BANK_HOLD_WORKING_DAYS, USDT_WINDOW_MINUTES } from "@/lib/pricing"
import { workingDays } from "@/lib/site/contact"
import type { BookingDocTour } from "@/lib/site/booking-docs"
import { BRIEFING_DAYS } from "@/lib/site/track"
import type { Booking, GiftCard, Invoice, Payment } from "@/lib/schemas/commerce"

/**
 * The success page's reading of a booking. A booking made in this browser is in the overlay, so it's read from there with no book at all: a reload of the page, or Back to it, costs a few KB. The tour's words come from a file. Another browser has none of it, and says so.
 */

export type SuccessData = { booking: Booking; payments: Payment[]; leadName: string; tour: BookingDocTour | null }
export type SeededSuccess = SuccessData

type Row = Record<string, unknown> & { id: string }

/** A created row with any later change on it: an admin recording a payment patches the same record. */
const rowOf = <T,>(name: string, id: string): T | null => {
  const collection = readOverlay().collections[name]
  const created = collection?.created[id]
  return created ? ({ ...created, ...collection?.patched[id] } as unknown as T) : null
}
const rowsOf = <T,>(name: string, keep: (row: T) => boolean) => Object.values(readOverlay().collections[name]?.created ?? {}).map((row: Row) => row as unknown as T).filter(keep)

export function readLocalBooking(ref: string): Omit<SuccessData, "tour"> | null {
  const booking = rowOf<Booking>("bookings", ref)
  if (!booking) return null
  // A saved traveler from the seed isn't in the overlay, but the invoice is made out to the lead.
  const invoice = rowsOf<Invoice>("invoices", (row) => row.bookingId === ref)[0]
  return { booking, payments: rowsOf<Payment>("payments", (payment) => payment.bookingId === ref), leadName: invoice?.billing?.name ?? "" }
}

export function readLocalGift(code: string): GiftCard | null {
  return rowsOf<GiftCard>("giftCards", (card) => card.code === code)[0] ?? null
}

/** A gift card's code, as the success page's address carries it. */
export const isGiftRef = (ref: string) => /^KARVAN-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(ref)
/** B17's alphabet: no 0, O, 1 or I. Anything else can't be a booking, and answers 404 before the page starts. */
export const isBookingRef = (ref: string) => /^TRV-[A-HJ-NP-Z2-9]{6}$/.test(ref)

/** The last day a bank transfer holds the seats: the third working day after the booking. */
export const bankHoldUntil = (bookedOn: ISODate) => workingDays(addDays(bookedOn, 1), BANK_HOLD_WORKING_DAYS).at(-1) as ISODate

/** When a USDT address stops standing: a real moment, from the payment row, so a reload doesn't start it again. */
export const usdtWindowEnd = (createdAt: string) => new Date(Date.parse(createdAt) + USDT_WINDOW_MINUTES * 60_000).toISOString()

export type NextStep = { id: "paid" | "waiting" | "coordinator" | "balance" | "pack"; state: "done" | "next" | "later"; on: ISODate | null; cents: number }

/**
 * The checklist, true of this booking and this method. Nothing is ticked that hasn't happened: a transfer not yet seen isn't "paid", and a date nobody has reached isn't done.
 */
export function nextSteps({ booking, payments }: Pick<SuccessData, "booking" | "payments">, today: ISODate): NextStep[] {
  const paid = payments.filter((payment) => payment.status === "succeeded").reduce((sum, payment) => sum + payment.amountCents, 0)
  const waiting = payments.find((payment) => payment.status === "pending")
  const later = booking.totalCents - paid - (waiting?.amountCents ?? 0)
  const lastDue = booking.schedule.at(-1)?.dueDate ?? null
  const pack = addDays(booking.startDate, -BRIEFING_DAYS)
  const steps: NextStep[] = []
  if (paid > 0) steps.push({ id: "paid", state: "done", on: dayOfInstant(booking.createdAt), cents: paid })
  if (waiting) steps.push({ id: "waiting", state: "next", on: waiting.method === "bank_transfer" ? bankHoldUntil(dayOfInstant(waiting.createdAt)) : null, cents: waiting.amountCents })
  steps.push({ id: "coordinator", state: waiting ? "later" : "next", on: null, cents: 0 })
  if (later > 0 && lastDue) steps.push({ id: "balance", state: "later", on: lastDue, cents: later })
  steps.push({ id: "pack", state: today >= pack ? "next" : "later", on: pack > today ? pack : null, cents: 0 })
  return steps
}
