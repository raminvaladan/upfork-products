import type { ISODate } from "@/lib/clock"
import type { BookingStatus } from "@/lib/schemas/commerce"

/**
 * Which way a booking may move between statuses in the console (P7b, DECISIONS P7b.3): the board's drops, the bulk "Change status" and the
 * detail page's menu all ask this, so a move refused in one is refused in all. A status that means money (deposit paid, fully paid) is reached
 * by recording the payment, never by changing a label; a cancellation is the cancel dialog, with its refund. No imports with weight.
 */

export type MoveVerdict =
  | { kind: "allowed" }
  /** Record this much first; the payment moves the status. */
  | { kind: "payment"; amountCents: number }
  | { kind: "cancel" }
  | { kind: "forbidden"; reason: MoveRefusal }

export type MoveRefusal = "same" | "final" | "backwards" | "money_back" | "not_ended" | "unpaid"

export type MoveFacts = {
  /** What the first part of the schedule asks: the deposit, the first of three, or everything when it's due at once. */
  firstPartCents: number
  paidCents: number
  dueCents: number
  endDate: ISODate
  today: ISODate
}

const PAID = new Set<BookingStatus>(["deposit_paid", "fully_paid"])

export function judgeMove(from: BookingStatus, to: BookingStatus, facts: MoveFacts): MoveVerdict {
  if (from === to) return { kind: "forbidden", reason: "same" }
  if (from === "completed" || from === "cancelled") return { kind: "forbidden", reason: "final" }
  if (to === "cancelled") return { kind: "cancel" }
  if (to === "pending") return { kind: "forbidden", reason: "backwards" }
  if (to === "confirmed") return PAID.has(from) ? { kind: "forbidden", reason: "money_back" } : { kind: "allowed" }
  if (to === "deposit_paid") {
    if (from === "fully_paid") return { kind: "forbidden", reason: "money_back" }
    const short = facts.firstPartCents - facts.paidCents
    return short > 0 ? { kind: "payment", amountCents: Math.min(short, facts.dueCents) } : { kind: "allowed" }
  }
  if (to === "fully_paid") return facts.dueCents > 0 ? { kind: "payment", amountCents: facts.dueCents } : { kind: "allowed" }
  // Completed: the trip is over and nothing is owed.
  if (facts.endDate >= facts.today) return { kind: "forbidden", reason: "not_ended" }
  if (facts.dueCents > 0) return { kind: "forbidden", reason: "unpaid" }
  return { kind: "allowed" }
}

/** The kanban's columns, in the pipeline's order (§10.3), and how many cards a column holds before it says it's too many (open question). */
export const BOARD_COLUMNS = ["pending", "confirmed", "deposit_paid", "fully_paid", "completed", "cancelled"] as const satisfies readonly BookingStatus[]
export const WIP_LIMITS: Partial<Record<BookingStatus, number>> = { pending: 12, confirmed: 15 }
