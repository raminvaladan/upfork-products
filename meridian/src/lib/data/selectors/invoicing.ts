import { addDays, addMonths, diffDays, type ISODay } from "@/lib/data/dates"
import { money, share, sumBy } from "@/lib/data/seed"
import type { EntityData } from "@/lib/data/workspace"
import type { Invoice, RecurringInvoice } from "@/types/finance"

/**
 * Invoicing (§12.17–§12.21). An invoice's totals come from its lines (hours × rate), then discount, then tax (a
 * labelled percentage, D26); balance = total − payments, and a negative balance is a credit (D25).
 */

export type InvoiceState = "draft" | "paid" | "partially-paid" | "overdue" | "sent" | "void"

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
  const state: InvoiceState = invoice.voided
    ? "void"
    : !invoice.sent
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
  const live = views.filter((view) => view.state !== "draft" && view.state !== "void")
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

/** How far apart a schedule's runs are: days or calendar months (§12.20 frequencies and "every N days/weeks/months"). */
export function intervalOf(schedule: Pick<RecurringInvoice, "frequency" | "interval">): { count: number; unit: "day" | "week" | "month" } {
  switch (schedule.frequency) {
    case "Weekly":
      return { count: 1, unit: "week" }
    case "Every 10 days":
      return { count: 10, unit: "day" }
    case "Monthly":
      return { count: 1, unit: "month" }
    case "Quarterly":
      return { count: 3, unit: "month" }
    case "Yearly":
      return { count: 12, unit: "month" }
    default:
      return schedule.interval ?? { count: 1, unit: "month" }
  }
}

/** "Every 2 weeks", "Every 45 days" — the label of a custom interval. */
export function frequencyLabel(schedule: Pick<RecurringInvoice, "frequency" | "interval">) {
  if (schedule.frequency !== "Custom") return schedule.frequency
  const { count, unit } = intervalOf(schedule)
  return count === 1 ? `Every ${unit}` : `Every ${count} ${unit}s`
}

export const advanceRun = (day: ISODay, interval: ReturnType<typeof intervalOf>, times = 1): ISODay =>
  interval.unit === "month" ? addMonths(day, interval.count * times) : addDays(day, interval.count * times * (interval.unit === "week" ? 7 : 1))

/** The next `count` run dates from `first` (the new-schedule sheet's preview), stopping at the schedule's end. */
export function runDates(first: ISODay, interval: ReturnType<typeof intervalOf>, count: number, end?: RecurringInvoice["end"]) {
  const dates: ISODay[] = []
  for (let index = 0; dates.length < count; index++) {
    const day = advanceRun(first, interval, index)
    if (end?.on && day > end.on) break
    if (end?.after && index >= end.after) break
    dates.push(day)
  }
  return dates
}

/**
 * A schedule's next run, relative to today (fixes D27): a date and its distance, or — for an active schedule whose run
 * date has passed without running (auto-send off) — an overdue run. Paused and stopped schedules have no next run.
 */
export function recurringRun(schedule: RecurringInvoice, today: ISODay) {
  if (!schedule.nextRun || schedule.status === "stopped") return { state: "none" as const, nextRun: null, dueIn: null }
  const dueIn = diffDays(schedule.nextRun, today)
  if (schedule.status === "paused") return { state: "paused" as const, nextRun: schedule.nextRun, dueIn }
  return { state: dueIn < 0 ? ("overdue" as const) : ("scheduled" as const), nextRun: schedule.nextRun, dueIn }
}

/** A schedule's amount as a monthly figure (MRR, §12.20). */
export function monthlyAmount(schedule: Pick<RecurringInvoice, "amount" | "frequency" | "interval">) {
  const { count, unit } = intervalOf(schedule)
  const perMonth = unit === "month" ? 1 / count : unit === "week" ? 52 / 12 / count : 365 / 12 / count
  return money(schedule.amount * perMonth)
}

export function recurringSummary(data: EntityData) {
  const active = data.recurring.filter((schedule) => schedule.status === "active")
  const runs = active.map((schedule) => ({ schedule, run: recurringRun(schedule, data.today) }))
  const next = runs.filter((entry) => entry.run.state === "scheduled").sort((a, b) => a.run.nextRun!.localeCompare(b.run.nextRun!))[0]?.schedule ?? null
  return {
    activeCount: active.length,
    mrr: sumBy(active, monthlyAmount),
    next,
    /** Active schedules whose run date passed without running (they wait for "Run now"). */
    overdue: runs.filter((entry) => entry.run.state === "overdue").map((entry) => entry.schedule),
    inactiveCount: data.recurring.length - active.length,
  }
}

/**
 * Runs a schedule already made: from its next run back by its interval to its start (a stopped schedule's history
 * isn't kept). The period's "billed by schedules" figure adds these up.
 */
export function pastRuns(schedule: RecurringInvoice, today: ISODay): ISODay[] {
  if (!schedule.nextRun) return []
  const interval = intervalOf(schedule)
  const runs: ISODay[] = []
  for (let back = 1; back < 2000; back++) {
    const day = advanceRun(schedule.nextRun, interval, -back)
    if (day < schedule.startedOn) break
    if (day < today) runs.push(day)
  }
  return runs
}

/** What the schedules billed between two days (both included). */
export function recurringBilled(data: EntityData, range: { from: ISODay; to: ISODay }) {
  return sumBy(data.recurring, (schedule) => pastRuns(schedule, data.today).filter((day) => day >= range.from && day <= range.to).length * schedule.amount)
}

export function remindersDueToday(data: EntityData) {
  return data.reminders.filter((reminder) => reminder.status === "scheduled" && reminder.remindOn === data.today)
}

export const collectedShare = (view: InvoiceView) => share(view.paid, view.total)
