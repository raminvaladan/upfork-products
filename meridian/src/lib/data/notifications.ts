import { today } from "@/lib/data/clock"
import type { Notification } from "@/types/notification"

/**
 * The notification center's items (§10.4, fixes D29): approvals, payments, budgets, invoices, investments and
 * connections — finance only. A small typed fixture until phase 3's data layer (§13 `notifications`) derives them
 * from the records they talk about (the overdue loan, the budget, invoice #5099 …). Times are relative to the app
 * clock, so "12m ago" stays true on any day.
 */
export function buildNotifications(now: Date = today()): Notification[] {
  const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString()
  return [
    {
      id: "ntf-payroll-approval",
      kind: "approval",
      tone: "primary",
      category: "Approvals",
      title: "Payroll batch · {amount} needs your approval",
      amount: 6400,
      detail: "Requested by Ines Calloway",
      createdAt: ago(12),
      read: false,
      href: "/transactions",
      approval: { requestedBy: "Ines Calloway" },
      entityId: "holdings",
    },
    {
      id: "ntf-vendor-approval",
      kind: "approval",
      tone: "primary",
      category: "Approvals",
      title: "Vendor payment to Orbisoft Systems · {amount}",
      amount: 2480,
      currency: "EUR",
      detail: "Requested by Mateo Brandt · Europe entity",
      createdAt: ago(38),
      read: false,
      href: "/transactions",
      approval: { requestedBy: "Mateo Brandt" },
      entityId: "europe",
    },
    {
      id: "ntf-loan-overdue",
      kind: "alert",
      tone: "negative",
      category: "Payments",
      title: "Northgate Auto Finance EMI is 4 days overdue — {amount}",
      amount: 610,
      createdAt: ago(64),
      read: false,
      href: "/emis",
      action: { label: "Pay now", href: "/emis" },
    },
    {
      id: "ntf-budget-entertainment",
      kind: "alert",
      tone: "warning",
      category: "Budgets",
      title: "Entertainment budget at 68% with 3 days left",
      createdAt: ago(185),
      read: false,
      href: "/money-management/budget",
    },
    {
      id: "ntf-invoice-viewed",
      kind: "update",
      tone: "info",
      category: "Invoices",
      title: "Invoice #5099 was viewed by Kestrel Robotics",
      createdAt: ago(290),
      read: true,
      href: "/invoices/view/5099",
    },
    {
      id: "ntf-dividend",
      kind: "update",
      tone: "positive",
      category: "Investments",
      title: "Dividend received — Halcyon Total Market ETF {amount}",
      amount: 164.9,
      amountSign: true,
      createdAt: ago(60 * 26),
      read: true,
      href: "/investments/equities",
    },
    {
      id: "ntf-connection-reauth",
      kind: "system",
      tone: "negative",
      category: "Connections",
      title: "Northgate Bank connection needs re-authentication",
      detail: "Reserve Fund stopped syncing 6 days ago",
      createdAt: ago(60 * 50),
      read: false,
      href: "/settings/connected-accounts",
      action: { label: "Reconnect", href: "/settings/connected-accounts" },
    },
    {
      id: "ntf-card-statement",
      kind: "alert",
      tone: "warning",
      category: "Cards",
      title: "Card statement due in 5 days — {amount}",
      amount: 2318.4,
      detail: "Corporate card •••• 4418",
      createdAt: ago(60 * 74),
      read: true,
      href: "/cards",
    },
  ]
}
