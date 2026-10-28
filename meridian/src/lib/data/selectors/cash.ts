import { categories, categoryById, revenueStreams, type Category } from "@/lib/data/categories"
import {
  addDays,
  addMonths,
  diffDays,
  endOfMonth,
  inRange,
  lastMonths,
  monthKey,
  parts,
  previousRange,
  startOfMonth,
  type DayRange,
  type ISODay,
} from "@/lib/data/dates"
import { change, sumBy, sumMoney } from "@/lib/data/seed"
import type { EntityData } from "@/lib/data/workspace"
import type { CategoryId, RevenueStream, Transaction, TransactionGroup } from "@/types/finance"

/**
 * Cash selectors (§12.1, §12.2, §12.4): totals, flows over time, categories and revenue streams — all sums over the
 * ledger. Failed transactions never moved money and are left out; transfers are internal and never count as income
 * or expense.
 */

export const counts = (row: Transaction) => row.status !== "failed"

export function transactionsIn(data: EntityData, range: DayRange): Transaction[] {
  return data.transactions.filter((row) => inRange(row.date, range))
}

export type CashTotals = { income: number; expense: number; net: number; count: number }

/** Money in, money out (positive) and net over a range. */
export function cashTotals(data: EntityData, range: DayRange): CashTotals {
  const rows = transactionsIn(data, range).filter(counts)
  const income = sumBy(rows.filter((row) => row.group === "income"), (row) => row.amount)
  const expense = -sumBy(rows.filter((row) => row.group === "expense"), (row) => row.amount)
  return { income, expense, net: sumMoney([income, -expense]), count: rows.length }
}

export type WithChange<T> = { current: T; previous: T; change: { [K in keyof T]?: number | null } }

/** Cash totals over a range and the same-length range before it, with percent changes. */
export function cashTotalsWithChange(data: EntityData, range: DayRange): WithChange<CashTotals> {
  const current = cashTotals(data, range)
  const previous = cashTotals(data, previousRange(range))
  return {
    current,
    previous,
    change: {
      income: change(current.income, previous.income),
      expense: change(current.expense, previous.expense),
      net: change(current.net, previous.net),
    },
  }
}

/** This calendar month so far (the brief's "this month" KPIs). */
export const thisMonth = (data: EntityData): DayRange => ({ from: startOfMonth(data.today), to: data.today })
export const lastMonth = (data: EntityData): DayRange => {
  const from = addMonths(startOfMonth(data.today), -1)
  return { from, to: endOfMonth(from) }
}

export type FlowBucket = "week" | "month" | "year"

export type FlowPoint = { key: string; label: string; from: ISODay; to: ISODay; inflow: number; outflow: number; net: number }

const monthLabel = (day: ISODay, withYear = false) =>
  new Intl.DateTimeFormat("en-US", { month: "short", ...(withYear ? { year: "2-digit" } : {}), timeZone: "UTC" }).format(
    new Date(`${day}T00:00:00Z`),
  )

/** Inflow vs outflow per bucket, oldest first (§12.2 cash flow chart: inflow chart-1, outflow chart-2, net line). */
export function cashFlowSeries(data: EntityData, bucket: FlowBucket, count?: number): FlowPoint[] {
  const ranges: { key: string; label: string; from: ISODay; to: ISODay }[] = []
  if (bucket === "month") {
    for (const month of lastMonths(data.today, count ?? 12)) {
      ranges.push({ key: monthKey(month), label: monthLabel(month), from: month, to: endOfMonth(month) })
    }
  } else if (bucket === "week") {
    // Weeks end today, so the last bucket is the last 7 days.
    const n = count ?? 12
    for (let i = n - 1; i >= 0; i--) {
      const to = addDays(data.today, -7 * i)
      const from = addDays(to, -6)
      ranges.push({ key: from, label: `W${n - i}`, from, to })
    }
  } else {
    const year = parts(data.today).year
    const n = count ?? 2
    for (let y = year - n + 1; y <= year; y++) {
      ranges.push({ key: String(y), label: String(y), from: `${y}-01-01`, to: `${y}-12-31` })
    }
  }
  return ranges.map((range) => {
    const totals = cashTotals(data, { from: range.from, to: range.to < data.today ? range.to : data.today })
    return { ...range, inflow: totals.income, outflow: totals.expense, net: totals.net }
  })
}

export type CategoryTotal = Pick<Category, "id" | "name" | "kind" | "icon" | "group"> & { amount: number; count: number }

/** Totals per category in a range (amounts positive), largest first. */
export function categoryTotals(data: EntityData, range: DayRange, group?: TransactionGroup): CategoryTotal[] {
  const totals = new Map<CategoryId, { amount: number; count: number }>()
  for (const row of transactionsIn(data, range).filter(counts)) {
    if (row.group === "transfer" || (group && row.group !== group)) continue
    const entry = totals.get(row.categoryId) ?? { amount: 0, count: 0 }
    entry.amount = sumMoney([entry.amount, Math.abs(row.amount)])
    entry.count += 1
    totals.set(row.categoryId, entry)
  }
  return [...totals.entries()]
    .map(([id, entry]) => {
      const { name, kind, icon, group: categoryGroup } = categoryById(id)
      return { id, name, kind, icon, group: categoryGroup, ...entry }
    })
    .sort((a, b) => b.amount - a.amount)
}

/** §12.2 "Top cash flow sources": the biggest inflow and outflow categories, signed. */
export function topFlowSources(data: EntityData, range: DayRange, count = 5) {
  return categoryTotals(data, range)
    .map((entry) => ({ ...entry, signed: entry.group === "income" ? entry.amount : -entry.amount }))
    .slice(0, count)
    .sort((a, b) => b.signed - a.signed)
}

export type StreamPoint = { key: string; label: string } & Record<RevenueStream, number> & { total: number }

/** Income per revenue stream per month (§12.1 "Revenue by stream"), oldest first. */
export function revenueByStream(data: EntityData, months: ISODay[]): StreamPoint[] {
  return months.map((month) => {
    const rows = transactionsIn(data, { from: month, to: endOfMonth(month) }).filter(
      (row) => counts(row) && row.group === "income",
    )
    const byStream = Object.fromEntries(
      revenueStreams.map(({ id }) => [id, sumBy(rows.filter((row) => categoryById(row.categoryId).stream === id), (row) => row.amount)]),
    ) as Record<RevenueStream, number>
    return { key: monthKey(month), label: monthLabel(month), ...byStream, total: sumBy(rows, (row) => row.amount) }
  })
}

/**
 * Income this year vs the same days last year for the last `months` months (§12.1 "Revenue" mini bars). The month in
 * progress compares its days so far with the same days a year earlier.
 */
export function revenueYearOverYear(data: EntityData, months = 6) {
  return lastMonths(data.today, months).map((month) => {
    const range: DayRange = { from: month, to: endOfMonth(month) < data.today ? endOfMonth(month) : data.today }
    const before: DayRange = { from: addMonths(range.from, -12), to: addMonths(range.to, -12) }
    return { key: monthKey(month), label: monthLabel(month), current: cashTotals(data, range).income, previous: cashTotals(data, before).income }
  })
}

/** The months of the current year so far (Jan → this month). */
export const yearToDateMonths = (data: EntityData) => lastMonths(data.today, parts(data.today).month + 1)

/** §12.1 report summary: income, expense, profit (= income − expense, fixes D3) and the monthly average income. */
export function profitSummary(data: EntityData, range: DayRange) {
  const totals = cashTotalsWithChange(data, range)
  const months = Math.max(1, diffDays(range.to, range.from) / 30.44)
  return {
    income: totals.current.income,
    expense: totals.current.expense,
    profit: totals.current.net,
    monthlyAverage: totals.current.income / months,
    change: totals.change,
  }
}

/** Net profit over the last 12 months and the 12 before (§12.1 KPI). */
export function netProfit12m(data: EntityData) {
  const range: DayRange = { from: addMonths(addDays(data.today, 1), -12), to: data.today }
  const current = cashTotals(data, range).net
  const previous = cashTotals(data, previousRange(range)).net
  return { current, previous, change: change(current, previous) }
}

/** Average monthly expenses of the last six completed months (the "burn" behind runway). */
export function monthlyBurn(data: EntityData) {
  const months = lastMonths(data.today, 7).slice(0, 6)
  return sumBy(months, (month) => cashTotals(data, { from: month, to: endOfMonth(month) }).expense) / months.length
}

export const groupLabels: Record<TransactionGroup, string> = { income: "Income", expense: "Expense", transfer: "Transfer" }

export const allCategories = categories
