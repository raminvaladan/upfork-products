import { budgetCategoryIds, categoryById } from "@/lib/data/categories"
import {
  addDays,
  addMonths,
  daysInMonth,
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
import { cashTotals, categoryTotals, counts, thisMonth } from "@/lib/data/selectors/cash"
import { change, share, sumBy, sumMoney } from "@/lib/data/seed"
import type { EntityData } from "@/lib/data/workspace"
import type { Account, Card, Goal, Transaction } from "@/types/finance"

/**
 * Accounts, cards, team spend, budgets, subscriptions, bills and goals (§12.2, §12.5–§12.8).
 */

// ---------------------------------------------------------------------------------------------------------------
// Accounts & cards

export const isLiquid = (account: Account) => account.status === "active"

export function accountsSummary(data: EntityData) {
  const total = sumBy(data.accounts, (account) => account.balance)
  const liquid = sumBy(data.accounts.filter(isLiquid), (account) => account.balance)
  const ids = new Set(data.accounts.map((account) => account.id))
  const monthRows = data.transactions.filter((row) => ids.has(row.accountId) && counts(row) && inRange(row.date, thisMonth(data)))
  return {
    total,
    liquid,
    bankCount: data.accounts.filter((account) => account.group === "bank").length,
    walletCount: data.accounts.filter((account) => account.group === "wallet").length,
    /** Net change of all account balances this month (everything that moved through them). */
    monthChange: sumBy(monthRows, (row) => row.amount),
  }
}

/**
 * An account's end-of-day balance for each of the last `days` days, oldest first: today's balance minus everything
 * booked since (the history is derived from the ledger, so it always ends on the balance shown).
 */
export function balanceHistory(data: EntityData, accountId: string, days = 30): { date: ISODay; balance: number }[] {
  const account = data.accounts.find((candidate) => candidate.id === accountId)
  if (!account) return []
  const rows = data.transactions.filter((row) => row.accountId === accountId && counts(row))
  const points: { date: ISODay; balance: number }[] = []
  let balance = account.balance
  for (let offset = 0; offset < days; offset++) {
    const date = addDays(data.today, -offset)
    points.push({ date, balance })
    balance = sumMoney([balance, ...rows.filter((row) => row.date === date).map((row) => -row.amount)])
  }
  return points.reverse()
}

/** All account balances together, end of day, for the last `days` days (the Total balance sparkline). */
export function totalBalanceHistory(data: EntityData, days = 30) {
  const histories = data.accounts.map((account) => balanceHistory(data, account.id, days))
  return Array.from({ length: days }, (_, index) => ({
    date: histories[0]?.[index]?.date ?? addDays(data.today, index - days + 1),
    balance: sumMoney(histories.map((history) => history[index]?.balance ?? 0)),
  }))
}

/**
 * How much all account balances moved over a range (everything booked on them, transfers between them net out) and
 * over the same days before it (§12.7 KPI "This month", for the global period).
 */
export function accountsChange(data: EntityData, range: DayRange) {
  const ids = new Set(data.accounts.map((account) => account.id))
  const moved = (span: DayRange) => sumBy(data.transactions.filter((row) => ids.has(row.accountId) && counts(row) && inRange(row.date, span)), (row) => row.amount)
  const current = moved(range)
  const previous = moved(previousRange(range))
  return { current, previous, delta: sumMoney([current, -previous]) }
}

/** Balances grouped by institution, largest first (§12.7 "Balance by institution"). */
export function balanceByInstitution(data: EntityData) {
  const groups = new Map<string, number>()
  for (const account of data.accounts) groups.set(account.institution, sumMoney([groups.get(account.institution) ?? 0, account.balance]))
  return [...groups.entries()].map(([name, balance]) => ({ name, balance })).sort((a, b) => b.balance - a.balance)
}

export const isCredit = (card: Card) => card.type === "credit"

/** §12.8 credit utilisation: owed vs limits across credit cards (and each card's share). */
export function creditUtilization(data: EntityData) {
  const credit = data.cards.filter(isCredit)
  const used = sumBy(credit, (card) => card.balance ?? 0)
  const limit = sumBy(credit, (card) => card.limit ?? 0)
  return {
    used,
    limit,
    share: share(used, limit),
    cards: credit.map((card) => ({ id: card.id, label: `${card.nickname} •••• ${card.last4}`, used: card.balance ?? 0, limit: card.limit ?? 0 })),
  }
}

/** Credit cards whose statement is due within `days` (the sidebar's "2 due"). */
export function cardsDue(data: EntityData, days = 7) {
  return data.cards
    .filter((card) => isCredit(card) && card.status === "active" && card.statementDue && (card.statementBalance ?? 0) > 0)
    .filter((card) => diffDays(card.statementDue!, data.today) <= days)
    .sort((a, b) => a.statementDue!.localeCompare(b.statementDue!))
}

/** What each card spent in a range (this month by default), purchases only (§12.8 card details). */
export function cardSpend(data: EntityData, range: DayRange = thisMonth(data)) {
  const spend: Record<string, number> = {}
  for (const row of data.transactions) {
    if (!row.accountId.startsWith("card-") || !counts(row) || row.amount >= 0 || row.group === "transfer" || !inRange(row.date, range)) continue
    spend[row.accountId] = sumMoney([spend[row.accountId] ?? 0, -row.amount])
  }
  return spend
}

export function cardsSummary(data: EntityData) {
  return {
    total: data.cards.length,
    credit: data.cards.filter(isCredit).length,
    debit: data.cards.filter((card) => card.type === "debit").length,
    dueSoon: cardsDue(data).length,
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Team spend (the budgeted categories)

export const isTeamSpend = (row: Transaction) => counts(row) && row.group === "expense" && Boolean(categoryById(row.categoryId).budget)

export function teamSpendRows(data: EntityData, range: DayRange) {
  return data.transactions.filter((row) => isTeamSpend(row) && inRange(row.date, range))
}

export const teamSpendTotal = (data: EntityData, range: DayRange) => -sumBy(teamSpendRows(data, range), (row) => row.amount)

/** Team spend per category in a range, largest first, with each one's share of the total. */
export function teamSpendByCategory(data: EntityData, range: DayRange) {
  const rows = teamSpendRows(data, range)
  const total = -sumBy(rows, (row) => row.amount)
  return budgetCategoryIds
    .map((categoryId) => {
      const amount = -sumBy(rows.filter((row) => row.categoryId === categoryId), (row) => row.amount)
      const { name, icon } = categoryById(categoryId)
      return { categoryId, name, icon, amount, share: share(amount, total), count: rows.filter((row) => row.categoryId === categoryId).length }
    })
    .sort((a, b) => b.amount - a.amount)
}

/**
 * The month a page shows (§12.5–§12.6 month picker): its first day to its last, or to today while it is the current
 * month. Months after today's are clamped to today's.
 */
export function monthRange(data: EntityData, month: ISODay = data.today): DayRange {
  const from = startOfMonth(month > data.today ? data.today : month)
  const end = endOfMonth(from)
  return { from, to: end < data.today ? end : data.today }
}

/** Team spend per month, oldest first, ending with `end`'s month (§12.5 spend trend; `current` marks that month). */
export function spendTrend(data: EntityData, months = 6, end: ISODay = data.today) {
  return lastMonths(end, months).map((month) => ({
    key: monthKey(month),
    label: new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(new Date(`${month}T00:00:00Z`)),
    amount: teamSpendTotal(data, { from: month, to: endOfMonth(month) < data.today ? endOfMonth(month) : data.today }),
    current: monthKey(month) === monthKey(end),
  }))
}

/** Daily team spend over the `days` days up to `end` (today by default), oldest first (§12.5 calendar heatmap). */
export function dailySpend(data: EntityData, days = 180, end: ISODay = data.today) {
  const from = addDays(end, -(days - 1))
  const byDay = new Map<ISODay, { amount: number; count: number }>()
  for (const row of teamSpendRows(data, { from, to: end })) {
    const entry = byDay.get(row.date) ?? { amount: 0, count: 0 }
    entry.amount = sumMoney([entry.amount, -row.amount])
    entry.count += 1
    byDay.set(row.date, entry)
  }
  return Array.from({ length: days }, (_, index) => {
    const date = addDays(from, index)
    return { date, ...(byDay.get(date) ?? { amount: 0, count: 0 }) }
  })
}

/** §12.5 spending streaks in a month (this month by default): no-spend runs and the busiest day. */
export function spendStreaks(data: EntityData, month: DayRange = thisMonth(data)) {
  const days = dailySpend(data, diffDays(month.to, month.from) + 1, month.to)
  let longest = 0
  let run = 0
  for (const day of days) {
    run = day.amount === 0 ? run + 1 : 0
    longest = Math.max(longest, run)
  }
  let current = 0
  for (let index = days.length - 1; index >= 0 && days[index].amount === 0; index--) current += 1
  const highest = days.reduce((best, day) => (day.amount > best.amount ? day : best), days[0])
  return { current, longest, highest }
}

/** The newest team-spend purchases (§12.5 "Recent expenses"), within a range when given. */
export function recentExpenses(data: EntityData, count = 5, range?: DayRange) {
  return data.transactions.filter((row) => isTeamSpend(row) && (!range || inRange(row.date, range))).slice(-count).reverse()
}

/**
 * Monthly analytics for one month (§12.5): team spend with its change against the same days of the month before,
 * the average day, the top category, income vs expense and the savings rate (net ÷ income) of the whole entity, the
 * 6-month trend, 180 days of daily spend, streaks and the newest purchases — all ending with that month.
 */
export function monthlyAnalytics(data: EntityData, month: ISODay = data.today) {
  const range = monthRange(data, month)
  const previous = previousRange(range)
  const byCategory = teamSpendByCategory(data, range)
  const total = sumBy(byCategory, (entry) => entry.amount)
  const previousTotal = teamSpendTotal(data, previous)
  const days = diffDays(range.to, range.from) + 1
  const previousDays = diffDays(previous.to, previous.from) + 1
  const cash = cashTotals(data, range)
  const previousCash = cashTotals(data, previous)
  const savingsRate = cash.income > 0 ? share(cash.net, cash.income) : null
  // the entity's three biggest operating costs, then team spend as one line, then the rest
  const operating = categoryTotals(data, range, "expense").filter((entry) => !categoryById(entry.id).budget)
  const biggest = operating.slice(0, 3).map((entry) => ({ id: entry.id, name: entry.name, amount: entry.amount }))
  const previousRate = previousCash.income > 0 ? share(previousCash.net, previousCash.income) : null
  return {
    range,
    previous,
    current: monthKey(range.from) === monthKey(data.today),
    days,
    total,
    previousTotal,
    totalChange: change(total, previousTotal),
    avgDaily: total / days,
    avgDailyChange: change(total / days, previousTotal / previousDays),
    top: byCategory.find((entry) => entry.amount > 0) ?? null,
    byCategory,
    income: cash.income,
    expense: cash.expense,
    net: cash.net,
    expenseBreakdown: [
      ...biggest,
      { id: "team-spend", name: "Team spend", amount: total },
      { id: "rest", name: "Everything else", amount: sumMoney([cash.expense, -total, ...biggest.map((entry) => -entry.amount)]) },
    ],
    incomeChange: change(cash.income, previousCash.income),
    expenseChange: change(cash.expense, previousCash.expense),
    savingsRate,
    /** Percentage points against the month before. */
    savingsRateChange: savingsRate !== null && previousRate !== null ? savingsRate - previousRate : null,
    trend: spendTrend(data, 6, range.to),
    daily: dailySpend(data, 180, range.to),
    streaks: spendStreaks(data, range),
    recent: recentExpenses(data, 7, range),
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Budgets

export type BudgetHealth = "ok" | "watch" | "at-risk" | "over"

/** §12.6 thresholds: ≥ 90% at risk, ≥ 60% watch, > 100% over. */
export function budgetHealth(usedShare: number): BudgetHealth {
  if (usedShare > 100) return "over"
  if (usedShare >= 90) return "at-risk"
  if (usedShare >= 60) return "watch"
  return "ok"
}

/**
 * A month's budget per category (this month by default): spent, share used, the pace tick, projected month-end spend
 * and health. An earlier month uses that month's limits and is complete (pace 100%, nothing left to project).
 */
export function budgetStatus(data: EntityData, month: ISODay = data.today) {
  const range = monthRange(data, month)
  const key = monthKey(range.from)
  const current = key === monthKey(data.today)
  const { year, month: index } = parts(range.from)
  const length = daysInMonth(year, index)
  const day = diffDays(range.to, range.from) + 1
  const spend = teamSpendByCategory(data, range)
  const rows = budgetCategoryIds.map((categoryId) => {
    const budget = data.budgets.find((candidate) => candidate.categoryId === categoryId)!
    const limit = current ? budget.limit : (budget.history.find((item) => item.month === key)?.limit ?? budget.limit)
    const spent = spend.find((entry) => entry.categoryId === categoryId)?.amount ?? 0
    const usedShare = share(spent, limit)
    const { name, icon } = categoryById(categoryId)
    return {
      categoryId,
      name,
      icon,
      limit,
      spent,
      remaining: sumMoney([limit, -spent]),
      usedShare,
      /** Where spend "should" be today if the limit were spread evenly (the meter's pace tick). */
      paceShare: (day / length) * 100,
      projected: (spent / day) * length,
      health: budgetHealth(usedShare),
    }
  })
  const limit = sumBy(rows, (row) => row.limit)
  const spent = sumBy(rows, (row) => row.spent)
  return {
    range,
    current,
    rows,
    limit,
    spent,
    remaining: sumMoney([limit, -spent]),
    usedShare: share(spent, limit),
    /** Spend at today's pace by the month's end (equal to `spent` for a finished month). */
    projected: (spent / day) * length,
    daysLeft: length - day,
    /** Daily spend that would use exactly the budget, and the actual daily average so far. */
    idealPace: limit / length,
    actualPace: spent / day,
    over: rows.filter((row) => row.health === "over"),
  }
}

/** Spend vs budget for the `months` months up to `end`'s, oldest first (§12.6 adherence history, fixes D15). */
export function budgetHistory(data: EntityData, months = 6, end: ISODay = data.today) {
  return lastMonths(end, months).map((month) => {
    const key = monthKey(month)
    const current = key === monthKey(data.today)
    const budget = sumBy(data.budgets, (entry) => (current ? entry.limit : entry.history.find((item) => item.month === key)?.limit ?? entry.limit))
    const spent = teamSpendTotal(data, { from: month, to: endOfMonth(month) < data.today ? endOfMonth(month) : data.today })
    return { key, month, budget, spent, over: spent > budget }
  })
}

// ---------------------------------------------------------------------------------------------------------------
// Subscriptions, bills, goals

export function subscriptionsSummary(data: EntityData) {
  const sorted = [...data.subscriptions].sort((a, b) => a.nextRenewal.localeCompare(b.nextRenewal))
  return { monthly: sumBy(sorted, (subscription) => subscription.amount), active: sorted.length, subscriptions: sorted }
}

/**
 * What the budget will be charged before `month` ends (§12.6 "Upcoming bills", fixes D16): the team subscriptions that
 * renew by then, soonest first. They charge a budgeted category on the corporate card by themselves.
 */
export function budgetBills(data: EntityData, month: ISODay = data.today) {
  const range = monthRange(data, month)
  const until = endOfMonth(range.from)
  const items = data.subscriptions
    .filter((subscription) => subscription.nextRenewal > data.today && subscription.nextRenewal <= until)
    .sort((a, b) => a.nextRenewal.localeCompare(b.nextRenewal))
  return { items, total: sumBy(items, (item) => item.amount), until }
}

export type UpcomingPayment = {
  id: string
  kind: "bill" | "subscription" | "loan" | "premium" | "statement"
  name: string
  payee: string
  amount: number
  date: ISODay
  autopay: boolean
  href: string
}

/**
 * Everything scheduled to leave the entity's accounts in the next `days` days (§12.4 "Upcoming", next 7 days):
 * operating bills, team subscriptions, loan instalments, insurance premiums and credit-card statements, soonest first.
 * Overdue items aren't "upcoming" — they show on their own pages.
 */
export function upcomingPayments(data: EntityData, days = 7) {
  const until = addDays(data.today, days)
  const due = (date: ISODay | undefined) => Boolean(date && date >= data.today && date <= until)
  const items: UpcomingPayment[] = [
    ...data.bills.filter((bill) => due(bill.nextDue)).map((bill) => ({ id: bill.id, kind: "bill" as const, name: bill.name, payee: bill.payee, amount: bill.amount, date: bill.nextDue, autopay: bill.autopay, href: "/dashboard/cash-flow" })),
    ...data.subscriptions.filter((item) => due(item.nextRenewal)).map((item) => ({ id: item.id, kind: "subscription" as const, name: item.name, payee: "Subscription", amount: item.amount, date: item.nextRenewal, autopay: true, href: "/money-management/monthly-analytics" })),
    ...data.loans.filter((loan) => loan.paidMonths < loan.termMonths && due(loan.nextDue)).map((loan) => ({ id: loan.id, kind: "loan" as const, name: loan.type, payee: loan.lender, amount: loan.emi, date: loan.nextDue, autopay: loan.autopay, href: "/emis" })),
    ...data.policies.filter((policy) => !policy.lapsed && due(policy.nextDue)).map((policy) => ({ id: policy.id, kind: "premium" as const, name: `${policy.type} insurance`, payee: policy.insurer, amount: policy.premium, date: policy.nextDue, autopay: policy.autopay, href: "/insurance-premiums" })),
    ...data.cards
      .filter((card) => isCredit(card) && card.status === "active" && (card.statementBalance ?? 0) > 0 && due(card.statementDue))
      .map((card) => ({ id: card.id, kind: "statement" as const, name: `${card.nickname} statement`, payee: `•••• ${card.last4}`, amount: card.statementBalance ?? 0, date: card.statementDue!, autopay: false, href: "/cards" })),
  ].sort((a, b) => a.date.localeCompare(b.date) || b.amount - a.amount)
  return { items, total: sumBy(items, (item) => item.amount), count: items.length, until }
}

/** Operating bills due in the next `days` days, soonest first (fixes D8), and their total. */
export function upcomingBills(data: EntityData, days = 30) {
  const until = addDays(data.today, days)
  const bills = data.bills.filter((bill) => bill.nextDue <= until).sort((a, b) => a.nextDue.localeCompare(b.nextDue))
  return { bills, total: sumBy(bills, (bill) => bill.amount) }
}

/** A savings goal's progress (§12.2 compact goal card). */
export function goalProgress(data: EntityData, goal: Goal) {
  const saved = sumBy(goal.contributions, (item) => item.amount)
  const month = thisMonth(data)
  const thisMonthAmount = sumBy(goal.contributions.filter((item) => inRange(item.date, month)), (item) => item.amount)
  const since = addMonths(data.today, -6)
  const recent = sumBy(goal.contributions.filter((item) => item.date > since), (item) => item.amount)
  const monthlyRate = recent / 6
  const remaining = Math.max(0, goal.target - saved)
  const months = monthlyRate > 0 ? Math.ceil(remaining / monthlyRate) : null
  return {
    saved,
    target: goal.target,
    share: share(saved, goal.target),
    thisMonth: thisMonthAmount,
    projectedCompletion: months === null ? null : startOfMonth(addMonths(data.today, months)),
    milestones: [25, 50, 75, 100].map((milestone) => ({ milestone, reached: share(saved, goal.target) >= milestone })),
  }
}

