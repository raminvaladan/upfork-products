import { today } from "@/lib/data/clock"
import { diffDays } from "@/lib/data/dates"
import { budgetStatus, cardsDue, loansSummary } from "@/lib/data/selectors"
import { getEntityData } from "@/lib/data/workspace"
import { formatPercent } from "@/lib/format"
import type { Notification } from "@/types/notification"

/**
 * The notification center's items (§10.4, fixes D29), derived from the records they talk about: the pending approvals,
 * the overdue instalment, the busiest budget, the invoice a client just opened, yesterday's dividend, the connection
 * that needs signing in again and the card statement coming up. Finance only. Holdings is the parent entity; Europe's
 * vendor approval comes from its own book. Times are relative to the app clock.
 */
export function buildNotifications(now: Date = today()): Notification[] {
  const holdings = getEntityData("holdings", now)
  const europe = getEntityData("europe", now)
  const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString()
  const items: Notification[] = []
  const days = (count: number) => `${count} ${count === 1 ? "day" : "days"}`

  const payroll = holdings.approvals[0]
  if (payroll) {
    items.push({
      id: "ntf-payroll-approval",
      kind: "approval",
      tone: "primary",
      category: "Approvals",
      title: `${payroll.title} · {amount} needs your approval`,
      amount: payroll.amount,
      currency: payroll.currency,
      detail: `Requested by ${payroll.requestedBy}`,
      createdAt: ago(payroll.requestedMinutesAgo),
      read: false,
      href: "/transactions",
      approval: { requestedBy: payroll.requestedBy },
      entityId: "holdings",
    })
  }

  const vendor = europe.approvals.find((request) => request.payee === "Orbisoft Systems")
  if (vendor) {
    items.push({
      id: "ntf-vendor-approval",
      kind: "approval",
      tone: "primary",
      category: "Approvals",
      title: `${vendor.title} to ${vendor.payee} · {amount}`,
      amount: vendor.amount,
      currency: vendor.currency,
      detail: `Requested by ${vendor.requestedBy} · Europe entity`,
      createdAt: ago(vendor.requestedMinutesAgo),
      read: false,
      href: "/transactions",
      approval: { requestedBy: vendor.requestedBy },
      entityId: "europe",
    })
  }

  const overdue = loansSummary(holdings).overdue[0]
  if (overdue) {
    items.push({
      id: "ntf-loan-overdue",
      kind: "alert",
      tone: "negative",
      category: "Payments",
      title: `${overdue.loan.lender} EMI is ${days(-overdue.dueIn)} overdue — {amount}`,
      amount: overdue.loan.emi,
      currency: holdings.currency,
      createdAt: ago(64),
      read: false,
      href: "/emis",
      action: { label: "Pay now", href: "/emis" },
    })
  }

  // The budget closest to its limit (always one, so the Alerts tab keeps its shape through the month).
  const budgets = budgetStatus(holdings)
  const busiest = [...budgets.rows].sort((a, b) => b.usedShare - a.usedShare)[0]
  if (busiest) {
    items.push({
      id: "ntf-budget-entertainment",
      kind: "alert",
      tone: busiest.usedShare >= 90 ? "negative" : busiest.usedShare >= 60 ? "warning" : "info",
      category: "Budgets",
      title: `${busiest.name} budget at ${formatPercent(busiest.usedShare, { decimals: 0 })} with ${days(budgets.daysLeft)} left`,
      createdAt: ago(185),
      read: false,
      href: "/money-management/budget",
    })
  }

  const viewed = holdings.invoices
    .flatMap((invoice) => invoice.events.filter((event) => event.type === "viewed" && event.date === holdings.today).map(() => invoice))
    .at(0)
  if (viewed) {
    const client = holdings.clients.find((candidate) => candidate.id === viewed.clientId)
    items.push({
      id: "ntf-invoice-viewed",
      kind: "update",
      tone: "info",
      category: "Invoices",
      title: `Invoice #${viewed.number} was viewed by ${client?.name ?? "the client"}`,
      createdAt: ago(290),
      read: true,
      href: `/invoices/view/${viewed.number}`,
    })
  }

  const dividend = holdings.transactions.filter((row) => row.categoryId === "dividends" && row.status === "completed").at(-1)
  if (dividend) {
    items.push({
      id: "ntf-dividend",
      kind: "update",
      tone: "positive",
      category: "Investments",
      title: `Dividend received — ${dividend.merchant} {amount}`,
      amount: dividend.amount,
      currency: holdings.currency,
      amountSign: true,
      createdAt: ago(60 * 24 * Math.max(1, -diffDays(dividend.date, holdings.today)) + 120),
      read: true,
      href: "/investments/equities",
    })
  }

  const reauth = holdings.institutions.find((institution) => institution.status === "needs-reauth")
  if (reauth) {
    const account = holdings.accounts.find((candidate) => candidate.institutionId === reauth.id)
    const stale = Math.round((now.getTime() - Date.parse(reauth.lastSyncedAt)) / 86_400_000)
    items.push({
      id: "ntf-connection-reauth",
      kind: "system",
      tone: "negative",
      category: "Connections",
      title: `${reauth.name} connection needs re-authentication`,
      detail: `${account?.name ?? "An account"} stopped syncing ${days(stale)} ago`,
      createdAt: ago(60 * 50),
      read: false,
      href: "/settings/connected-accounts",
      action: { label: "Reconnect", href: "/settings/connected-accounts" },
    })
  }

  const statement = cardsDue(holdings)[0]
  if (statement) {
    const dueIn = diffDays(statement.statementDue!, holdings.today)
    items.push({
      id: "ntf-card-statement",
      kind: "alert",
      tone: "warning",
      category: "Cards",
      title: `Card statement due ${dueIn === 0 ? "today" : dueIn === 1 ? "tomorrow" : `in ${days(dueIn)}`} — {amount}`,
      amount: statement.statementBalance,
      currency: holdings.currency,
      detail: `${statement.nickname} •••• ${statement.last4}`,
      createdAt: ago(60 * 74),
      read: true,
      href: "/cards",
    })
  }

  return items
}
