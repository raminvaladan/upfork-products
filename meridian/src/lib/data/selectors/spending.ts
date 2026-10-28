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
  startOfMonth,
  type DayRange,
  type ISODay,
} from "@/lib/data/dates"
import { counts, thisMonth } from "@/lib/data/selectors/cash"
import { share, sumBy, sumMoney } from "@/lib/data/seed"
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

/** Team spend per month, oldest first, the current month last (§12.5 spend trend). */
export function spendTrend(data: EntityData, months = 6) {
  return lastMonths(data.today, months).map((month) => ({
    key: monthKey(month),
    label: new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(new Date(`${month}T00:00:00Z`)),
    amount: teamSpendTotal(data, { from: month, to: endOfMonth(month) }),
    current: monthKey(month) === monthKey(data.today),
  }))
}

/** Daily team spend over the last `days` days, oldest first (§12.5 calendar heatmap). */
export function dailySpend(data: EntityData, days = 180) {
  const from = addDays(data.today, -(days - 1))
  const byDay = new Map<ISODay, { amount: number; count: number }>()
  for (const row of teamSpendRows(data, { from, to: data.today })) {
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

/** §12.5 spending streaks this month: no-spend runs and the busiest day. */
export function spendStreaks(data: EntityData) {
  const month = thisMonth(data)
  const days = dailySpend(data, diffDays(month.to, month.from) + 1)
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

/** The newest team-spend purchases (§12.5 "Recent expenses"). */
export function recentExpenses(data: EntityData, count = 5) {
  return data.transactions.filter(isTeamSpend).slice(-count).reverse()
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

/** This month's budget per category: spent, share used, today's pace, projected month-end spend and health. */
export function budgetStatus(data: EntityData) {
  const month = thisMonth(data)
  const { year, month: index, day } = parts(data.today)
  const length = daysInMonth(year, index)
  const spend = teamSpendByCategory(data, month)
  const rows = budgetCategoryIds.map((categoryId) => {
    const budget = data.budgets.find((candidate) => candidate.categoryId === categoryId)!
    const spent = spend.find((entry) => entry.categoryId === categoryId)?.amount ?? 0
    const usedShare = share(spent, budget.limit)
    const { name, icon } = categoryById(categoryId)
    return {
      categoryId,
      name,
      icon,
      limit: budget.limit,
      spent,
      remaining: budget.limit - spent,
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
    rows,
    limit,
    spent,
    remaining: sumMoney([limit, -spent]),
    usedShare: share(spent, limit),
    daysLeft: length - day,
    /** Daily spend that would use exactly the budget, and the actual daily average so far. */
    idealPace: limit / length,
    actualPace: spent / day,
    over: rows.filter((row) => row.health === "over"),
  }
}

/** Spend vs budget for the last `months` months, oldest first (§12.6 adherence history, fixes D15). */
export function budgetHistory(data: EntityData, months = 6) {
  return lastMonths(data.today, months).map((month) => {
    const key = monthKey(month)
    const current = key === monthKey(data.today)
    const budget = sumBy(data.budgets, (entry) => (current ? entry.limit : entry.history.find((item) => item.month === key)?.limit ?? entry.limit))
    const spent = teamSpendTotal(data, { from: month, to: endOfMonth(month) })
    return { key, month, budget, spent, over: spent > budget }
  })
}

// ---------------------------------------------------------------------------------------------------------------
// Subscriptions, bills, goals

export function subscriptionsSummary(data: EntityData) {
  const sorted = [...data.subscriptions].sort((a, b) => a.nextRenewal.localeCompare(b.nextRenewal))
  return { monthly: sumBy(sorted, (subscription) => subscription.amount), active: sorted.length, subscriptions: sorted }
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

