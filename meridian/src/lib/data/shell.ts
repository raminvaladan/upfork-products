import { categoryById } from "@/lib/data/categories"
import {
  budgetStatus,
  cardsDue,
  invoiceView,
  loansSummary,
  remindersDueToday,
} from "@/lib/data/selectors"
import { getEntityData, type EntityData } from "@/lib/data/workspace"
import type { NavBadgeKey } from "@/lib/navigation"
import { siteConfig } from "@/lib/site-config"
import type { EntityId } from "@/types/entity"

/**
 * What the shell shows about the data: the signed-in member, the sidebar's badge counts and the records the command
 * palette can open — all derived from the selected entity's book (§13), so a badge always matches its page.
 */

export type CurrentUser = { name: string; role: string; email: string; initials: string }

export const currentUser: CurrentUser = {
  name: "Avery Lund",
  role: "Finance Admin",
  email: `avery.lund@${siteConfig.emailDomain}`,
  initials: "AL",
}

export type NavBadge = { count: number; label: string; tone: "warning" | "negative" | "primary" }

/** Sidebar badges (§10.1): the count and the word that says what it counts (a chip is never a bare colour). */
export function navBadgesFor(data: EntityData): Record<NavBadgeKey, NavBadge> {
  return {
    pendingTransactions: { count: data.transactions.filter((row) => row.status === "pending").length, label: "pending", tone: "warning" },
    budgetsOver: { count: budgetStatus(data).over.length, label: "over", tone: "negative" },
    cardsDue: { count: cardsDue(data).length, label: "due", tone: "warning" },
    overdueLoans: { count: loansSummary(data).overdue.length, label: "overdue", tone: "negative" },
    remindersToday: { count: remindersDueToday(data).length, label: "today", tone: "primary" },
  }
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

const stateLabel = { draft: "Draft", paid: "Paid", "partially-paid": "Partially paid", overdue: "Overdue", sent: "Unpaid", void: "Void" } as const

/** Records the palette searches by name or ID (§10.3 "Records"): every invoice, recent transactions, every holding. */
export function searchRecordsFor(entityId: EntityId, now?: Date): SearchRecord[] {
  const data = getEntityData(entityId, now)
  const clients = new Map(data.clients.map((client) => [client.id, client]))
  const accountName = new Map<string, string>([
    ...data.accounts.map((account) => [account.id, account.name] as const),
    ...data.cards.map((card) => [card.id, `${card.nickname} •••• ${card.last4}`] as const),
  ])

  const invoices: SearchRecord[] = [...data.invoices]
    .sort((a, b) => b.number - a.number)
    .map((invoice) => {
      const client = clients.get(invoice.clientId)
      return {
        id: invoice.id,
        type: "invoice",
        title: `Invoice #${invoice.number}`,
        subtitle: `${client?.name ?? "Client"} · ${stateLabel[invoiceView(invoice, data.today).state]}`,
        href: `/invoices/view/${invoice.number}`,
        keywords: [String(invoice.number), client?.name.toLowerCase() ?? "", client?.contact.toLowerCase() ?? ""],
      }
    })

  const transactions: SearchRecord[] = data.transactions
    .filter((row) => row.group !== "transfer")
    .slice(-40)
    .reverse()
    .map((row) => ({
      id: row.id,
      type: "transaction",
      title: row.description === categoryById(row.categoryId).name ? row.merchant : `${row.description} — ${row.merchant}`,
      subtitle: `${categoryById(row.categoryId).name} · ${accountName.get(row.accountId) ?? "Account"}`,
      href: `/transactions?tx=${row.id}`,
      keywords: [row.merchant.toLowerCase(), categoryById(row.categoryId).name.toLowerCase(), ...(row.invoiceId ? [row.description.replace(/\D/g, "")] : [])],
    }))

  const holdings: SearchRecord[] = [
    ...data.equities.map((holding) => ({ id: holding.id, title: holding.name, subtitle: `${holding.ticker} · Equities`, href: "/investments/equities", keywords: [holding.ticker.toLowerCase()] })),
    ...data.crypto.map((holding) => ({ id: holding.id, title: holding.name, subtitle: `${holding.symbol} · Crypto`, href: "/investments/crypto", keywords: [holding.symbol.toLowerCase()] })),
    ...data.funds.map((holding) => ({ id: holding.id, title: holding.name, subtitle: `${holding.amc} · Mutual funds`, href: "/investments/mutual-funds", keywords: [holding.amc.toLowerCase(), "fund"] })),
    ...data.bonds.map((holding) => ({ id: holding.id, title: holding.name, subtitle: `${holding.rating} · Bonds & T-Bills`, href: "/investments/bonds-and-treasury-bills", keywords: [holding.issuer.toLowerCase(), "bond"] })),
  ].map((record) => ({ ...record, type: "holding" as const }))

  return [...invoices, ...transactions, ...holdings]
}
