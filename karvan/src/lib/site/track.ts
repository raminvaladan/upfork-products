import { addDays, type ISODate } from "@/lib/clock"
import { normalizeName, toLatinDigits } from "@/lib/digits"
import type { LocalizedText } from "@/lib/schemas/common"

/**
 * Tracking a booking without an account (§8.9). What's typed is forgiven, because a reference gets read off a phone and retyped: any case, any spaces, Persian digits, with or without the hyphen. Nothing in this file touches the book, so the page's first load carries it and the book only comes with a real search.
 *
 * The status line is derived from what the book holds: a status, payments and dates. It has no field for "documents ready" or "briefing", so those are rules, written here and on the page (DECISIONS P4c).
 */

export const normalizeRef = (text: string) => {
  const plain = toLatinDigits(text)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
  return `TRV-${plain.replace(/^TRV/, "")}`
}

/** A last name in either script, a whole name, or an e-mail. */
export function whoMatches(typed: string, customer: { email: string; name: LocalizedText }) {
  const who = normalizeName(typed)
  if (!who) return false
  if (who === customer.email.trim().toLowerCase()) return true
  return [customer.name.en, customer.name.fa].some((name) => {
    const full = normalizeName(name)
    return who === full || who === full.split(" ").at(-1)
  })
}

export const TRACK_STEPS = ["requested", "confirmed", "deposit", "documents", "balance", "briefing", "ready", "completed"] as const
export type TrackStep = (typeof TRACK_STEPS)[number]

/** The trip pack arrives about two weeks before departure (P2a.11). */
export const BRIEFING_DAYS = 14
/** Everything is in hand the day before you leave. */
export const READY_DAYS = 1

export type TrackStepView = { id: TrackStep; state: "done" | "now" | "later"; on: ISODate | null; expected: boolean }

export type TimelineInput = {
  status: "pending" | "confirmed" | "deposit_paid" | "fully_paid" | "completed" | "cancelled"
  createdOn: ISODate
  startDate: ISODate
  endDate: ISODate
  /** Successful payments, oldest first. */
  paidOn: readonly ISODate[]
  balanceDue: ISODate | null
  today: ISODate
}

/** The eight steps, in order. Each is done only if the one before it is, so a date can't tick a step past money nobody has paid. A cancelled booking doesn't come through here: it gets its own panel. */
export function bookingTimeline({ status, createdOn, startDate, endDate, paidOn, balanceDue, today }: TimelineInput): TrackStepView[] {
  const firstPaid = paidOn[0] ?? null
  const lastPaid = paidOn.at(-1) ?? null
  const paidSomething = status === "deposit_paid" || status === "fully_paid" || status === "completed"
  const paidAll = status === "fully_paid" || status === "completed"
  const briefing = addDays(startDate, -BRIEFING_DAYS)
  const ready = addDays(startDate, -READY_DAYS)
  const rows: { id: TrackStep; done: boolean; on: ISODate | null; expected?: ISODate | null }[] = [
    { id: "requested", done: true, on: createdOn },
    { id: "confirmed", done: status !== "pending", on: firstPaid },
    { id: "deposit", done: paidSomething, on: firstPaid },
    { id: "documents", done: paidSomething, on: firstPaid },
    { id: "balance", done: paidAll, on: lastPaid, expected: balanceDue },
    { id: "briefing", done: status === "completed" || (paidAll && today >= briefing), on: briefing, expected: briefing },
    { id: "ready", done: status === "completed" || (paidAll && today >= ready), on: ready, expected: ready },
    { id: "completed", done: status === "completed" || (paidAll && today > endDate), on: endDate, expected: endDate },
  ]
  let blocked = false
  return rows.map((row) => {
    const done = !blocked && row.done
    const now = !blocked && !row.done
    if (!row.done) blocked = true
    const on = done ? row.on : (row.expected ?? null)
    return { id: row.id, state: done ? "done" : now ? "now" : "later", on: !done && on !== null && on < today ? null : on, expected: !done }
  })
}

export type TrackView = {
  ref: string
  status: TimelineInput["status"]
  firstName: LocalizedText
  tour: { slug: string; title: LocalizedText; photoId: string; startCity: LocalizedText; endCity: LocalizedText; days: number } | null
  place: LocalizedText | null
  startDate: ISODate
  endDate: ISODate
  adults: number
  children: number
  infants: number
  totalCents: number
  paidCents: number
  dueCents: number
  balanceDue: ISODate | null
  /** A transfer or USDT the operator is still waiting to see arrive. */
  pending: { method: "bank_transfer" | "usdt"; cents: number } | null
  createdOn: ISODate
  paidOn: ISODate[]
  cancelledOn: ISODate | null
  refund: { status: "pending" | "completed" | "rejected"; amountCents: number; on: ISODate | null } | null
  coordinator: { name: LocalizedText; title: LocalizedText; email: string; seed: string; languages: string[] } | null
}

/** One booking per state a traveler can see, for the page's sample list: every status, and the three ways a cancellation can end. Shown only behind a deliberate switch (DECISIONS P4c), and only ever from the seeded book. */
export type TrackSample = { id: string; ref: string; lastName: string; status: TimelineInput["status"]; refund: "pending" | "completed" | "rejected" | "none" | null; phase: "far" | "briefing" | "ready" | null }

/** What the switch reads. The word in the URL is the deliberate part; the mode check is what keeps it out of a real deployment, where there's no seeded book to show. */
export const sampleSwitch = (search: string | null, demoMode: boolean) => process.env.NEXT_PUBLIC_API_MODE !== "http" && process.env.NEXT_PUBLIC_TRACK_SAMPLES !== "off" && (demoMode || new URLSearchParams(search ?? "").get("samples") === "1")
