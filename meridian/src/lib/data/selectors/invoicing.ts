import { diffDays, type ISODay } from "@/lib/data/dates"
import { money, share, sumBy } from "@/lib/data/seed"
import type { EntityData } from "@/lib/data/workspace"
import type { Invoice, RecurringFrequency, RecurringInvoice } from "@/types/finance"

/**
 * Invoicing (§12.17–§12.21). An invoice's totals come from its lines (hours × rate), then discount, then tax (a
 * labelled percentage, D26); balance = total − payments, and a negative balance is a credit (D25).
 */

export type InvoiceState = "draft" | "paid" | "partially-paid" | "overdue" | "sent"

export function invoiceView(invoice: Invoice, today: ISODay) {
  const lines = invoice.items.map((item) => ({ ...item, total: money(item.hours * item.rate) }))
  const subtotal = sumBy(lines, (line) => line.total)
  const discountAmount = money((subtotal * invoice.discount) / 100)
  const taxable = money(subtotal - discountAmount)
  const taxAmount = money((taxable * invoice.tax) / 100)
  const total = money(taxable + taxAmount)
  const paid = sumBy(invoice.payments, (payment) => payment.amount)
  const balance = money(total - paid)
  const dueIn = diffDays(invoice.dueOn, today)
  const state: InvoiceState = !invoice.sent
    ? "draft"
    : balance <= 0
      ? "paid"
      : dueIn < 0
        ? "overdue"
        : paid > 0
          ? "partially-paid"
          : "sent"
  return { invoice, lines, subtotal, discountAmount, taxAmount, total, paid, balance, credit: balance < 0 ? -balance : 0, dueIn, state }
}

export type InvoiceView = ReturnType<typeof invoiceView>

export function invoicesSummary(data: EntityData) {
  const views = data.invoices.map((invoice) => invoiceView(invoice, data.today))
  const live = views.filter((view) => view.state !== "draft")
  const open = live.filter((view) => view.balance > 0)
  const overdue = open.filter((view) => view.state === "overdue")
  const bucket = (view: InvoiceView) => (view.dueIn >= 0 ? "Current" : view.dueIn >= -30 ? "1–30 days" : view.dueIn >= -60 ? "31–60 days" : "60+ days")
  const aging = ["Current", "1–30 days", "31–60 days", "60+ days"].map((name) => {
    const group = open.filter((view) => bucket(view) === name)
    return { name, count: group.length, amount: sumBy(group, (view) => view.balance) }
  })
  return {
    views: [...views].sort((a, b) => b.invoice.number - a.invoice.number),
    clients: new Set(data.invoices.map((invoice) => invoice.clientId)).size,
    count: data.invoices.length,
    /** Collected on fully paid invoices. */
    paid: sumBy(live.filter((view) => view.state === "paid"), (view) => view.total),
    /** Still owed across sent invoices. */
    unpaid: sumBy(open, (view) => view.balance),
    overdueCount: overdue.length,
    aging,
    /** Overdue first (most days), then the ones due within a week (the assistant's "at risk"). */
    atRisk: [...overdue.sort((a, b) => a.dueIn - b.dueIn), ...open.filter((view) => view.state !== "overdue" && view.dueIn <= 7).sort((a, b) => a.dueIn - b.dueIn)],
    nextNumber: Math.max(...data.invoices.map((invoice) => invoice.number)) + 1,
  }
}

/** A schedule's amount as a monthly figure (MRR, §12.20). */
const perMonth: Record<RecurringFrequency, number> = { Weekly: 52 / 12, "Every 10 days": 365 / 12 / 10, Monthly: 1, Quarterly: 1 / 3, Yearly: 1 / 12 }

export const monthlyAmount = (schedule: RecurringInvoice) => money(schedule.amount * perMonth[schedule.frequency])

export function recurringSummary(data: EntityData) {
  const active = data.recurring.filter((schedule) => schedule.status === "active")
  const next = [...active].filter((schedule) => schedule.nextRun).sort((a, b) => a.nextRun!.localeCompare(b.nextRun!))[0] ?? null
  return {
    activeCount: active.length,
    mrr: sumBy(active, monthlyAmount),
    next,
    inactiveCount: data.recurring.length - active.length,
  }
}

export function remindersDueToday(data: EntityData) {
  return data.reminders.filter((reminder) => reminder.status === "scheduled" && reminder.remindOn === data.today)
}

export const collectedShare = (view: InvoiceView) => share(view.paid, view.total)
