import type { Currency, EntityId } from "@/types/entity"

/** §10.4: what a notification is about. Approvals and alerts have their own tabs; updates and system notices show under All. */
export type NotificationKind = "approval" | "alert" | "update" | "system"

/** Colour of the 32px icon chip; follows the meaning (§7.2), never decoration. */
export type NotificationTone = "primary" | "positive" | "warning" | "negative" | "info" | "neutral"

export type NotificationCategory = "Approvals" | "Payments" | "Budgets" | "Invoices" | "Investments" | "Cards" | "Connections"

export type Notification = {
  id: string
  kind: NotificationKind
  tone: NotificationTone
  category: NotificationCategory
  /** The sentence. `{amount}` marks where `amount` is rendered (through <Money>, so privacy mode hides it). */
  title: string
  amount?: number
  currency?: Currency
  /** Show the amount's sign: inflows such as a dividend read "+$164.90". */
  amountSign?: boolean
  /** Second line: who asked, which entity. */
  detail?: string
  /** ISO date-time. Generated relative to the app clock, never a fixed past date. */
  createdAt: string
  read: boolean
  /** Where the row leads. */
  href?: string
  /** A one-click follow-up ("Pay now", "Reconnect"). */
  action?: { label: string; href: string }
  /** Approvals only: who requested it; the decision lives in the notification store. */
  approval?: { requestedBy: string }
  entityId?: EntityId
}

export type ApprovalDecision = "approved" | "declined"
