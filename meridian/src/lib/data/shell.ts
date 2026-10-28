import type { NavBadgeKey } from "@/lib/navigation"
import { siteConfig } from "@/lib/site-config"

/**
 * What the shell shows before the data layer exists: the signed-in member, the sidebar's badge counts and the records
 * the command palette can open. Phase 3 (§13) replaces each with selectors over the real fixtures; the names below
 * are the ones those fixtures should use, so the palette keeps finding them.
 */

export type CurrentUser = { name: string; role: string; email: string; initials: string }

export const currentUser: CurrentUser = {
  name: "Avery Lund",
  role: "Finance Admin",
  email: `avery.lund@${siteConfig.emailDomain}`,
  initials: "AL",
}

/** Sidebar badges (§10.1): the count and the word that says what it counts (a chip is never a bare colour). */
export const navBadges: Record<NavBadgeKey, { count: number; label: string; tone: "warning" | "negative" | "primary" }> =
  {
    pendingTransactions: { count: 3, label: "pending", tone: "warning" },
    budgetsOver: { count: 1, label: "over", tone: "negative" },
    cardsDue: { count: 2, label: "due", tone: "warning" },
    overdueLoans: { count: 1, label: "overdue", tone: "negative" },
    remindersToday: { count: 2, label: "today", tone: "primary" },
  }

export type SearchRecordType = "invoice" | "transaction" | "holding"

export type SearchRecord = {
  id: string
  type: SearchRecordType
  title: string
  subtitle: string
  href: string
  /** Extra words cmdk matches on (IDs, tickers, counterparties). */
  keywords: string[]
}

/** Records the palette searches by name or ID (§10.3 "Records"). */
export const searchRecords: SearchRecord[] = [
  {
    id: "inv-5099",
    type: "invoice",
    title: "Invoice #5099",
    subtitle: "Kestrel Robotics · Unpaid",
    href: "/invoices/view/5099",
    keywords: ["5099", "kestrel"],
  },
  {
    id: "inv-5098",
    type: "invoice",
    title: "Invoice #5098",
    subtitle: "Lumen Atelier · Paid",
    href: "/invoices/view/5098",
    keywords: ["5098", "lumen"],
  },
  {
    id: "inv-5097",
    type: "invoice",
    title: "Invoice #5097",
    subtitle: "Brightwater Clinics · Overdue",
    href: "/invoices/view/5097",
    keywords: ["5097", "brightwater"],
  },
  {
    id: "txn-office-rent",
    type: "transaction",
    title: "Office rent",
    subtitle: "Fixed cost · Business Checking",
    href: "/transactions",
    keywords: ["rent", "harborline properties"],
  },
  {
    id: "txn-client-5099",
    type: "transaction",
    title: "Client invoice #5099",
    subtitle: "Income · Business Checking",
    href: "/transactions",
    keywords: ["5099", "kestrel", "income"],
  },
  {
    id: "txn-orbisoft",
    type: "transaction",
    title: "Vendor purchases — Orbisoft Systems",
    subtitle: "Variable cost · Corporate card",
    href: "/transactions",
    keywords: ["orbisoft", "vendor"],
  },
  {
    id: "hld-halcyon",
    type: "holding",
    title: "Halcyon Total Market ETF",
    subtitle: "HLTM · Equities",
    href: "/investments/equities",
    keywords: ["hltm", "etf", "halcyon"],
  },
  {
    id: "hld-quantara",
    type: "holding",
    title: "Quantara Health",
    subtitle: "QTRH · Equities",
    href: "/investments/equities",
    keywords: ["qtrh", "quantara"],
  },
  {
    id: "hld-treasury-2031",
    type: "holding",
    title: "Treasury Note 2031",
    subtitle: "4.25% · Bonds & T-Bills",
    href: "/investments/bonds-and-treasury-bills",
    keywords: ["treasury", "bond", "note"],
  },
]
