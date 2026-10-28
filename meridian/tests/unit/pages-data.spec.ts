import { expect, test } from "@playwright/test"

import { addDays, endOfMonth, previousRange } from "../../src/lib/data/dates"
import {
  accountsChange,
  accountsSummary,
  budgetBills,
  budgetHistory,
  budgetStatus,
  cardsDue,
  cardsSummary,
  cashTotals,
  monthlyAnalytics,
  thisMonth,
  totalBalanceHistory,
  upcomingPayments,
} from "../../src/lib/data/selectors"
import { sumBy, sumMoney } from "../../src/lib/data/seed"
import { navBadgesFor } from "../../src/lib/data/shell"
import { dataActions } from "../../src/lib/data/store"
import { buildEntityData, getEntityData } from "../../src/lib/data/workspace"
import { entityIds } from "../../src/types/entity"

// Phase 5's data (§12.4–§12.8): the month pages' figures reconcile with each other and with Cash flow, the badges agree
// with the pages, "upcoming" lists stay in their window, and the mutations keep balances true to the ledger.

const REFERENCE = new Date("2026-10-28T16:00:00Z")
const holdings = buildEntityData("holdings", REFERENCE)

test("monthly analytics: team spend, categories and the entity's income vs expense reconcile (§12.5)", () => {
  const month = monthlyAnalytics(holdings)
  expect(month.range).toEqual({ from: "2026-10-01", to: "2026-10-28" })
  expect(month.total).toBe(1023.64)
  expect(sumMoney(month.byCategory.map((entry) => entry.amount))).toBe(month.total)
  expect(month.top?.categoryId).toBe("food")
  // income vs expense is Cash flow's "this month", and the breakdown adds up to the expense
  const cash = cashTotals(holdings, thisMonth(holdings))
  expect([month.income, month.expense, month.net]).toEqual([cash.income, cash.expense, cash.net])
  expect(sumMoney(month.expenseBreakdown.map((entry) => entry.amount))).toBe(month.expense)
  expect(month.savingsRate!.toFixed(1)).toBe("24.3")
  expect(month.avgDaily).toBeCloseTo(1023.64 / 28, 6)
  // the trend ends with this month, the heatmap with today, recent purchases are this month's, newest first
  expect(month.trend.at(-1)).toMatchObject({ amount: 1023.64, current: true })
  expect(month.daily).toHaveLength(180)
  expect(month.daily.at(-1)!.date).toBe("2026-10-28")
  expect(month.recent.every((row) => row.date >= "2026-10-01")).toBe(true)
  expect(month.recent.map((row) => row.date + row.time)).toEqual([...month.recent.map((row) => row.date + row.time)].sort().reverse())
})

test("monthly analytics and budget for an earlier month use the whole month and its own limits", () => {
  const september = monthlyAnalytics(holdings, "2026-09-01")
  expect(september.range).toEqual({ from: "2026-09-01", to: "2026-09-30" })
  expect(september.current).toBe(false)
  expect(september.previous).toEqual({ from: "2026-08-01", to: "2026-08-31" })
  expect(september.total).toBe(1016.53)
  expect(september.trend.at(-1)).toMatchObject({ key: "2026-09", current: true })

  const budget = budgetStatus(holdings, "2026-09-15")
  const history = budgetHistory(holdings)
  expect(budget.current).toBe(false)
  expect(budget.daysLeft).toBe(0)
  expect(budget.limit).toBe(history.find((entry) => entry.key === "2026-09")!.budget)
  expect(budget.spent).toBe(1016.53)
  expect(budget.projected).toBeCloseTo(budget.spent, 6)
  expect(budget.rows.every((row) => Math.round(row.paceShare) === 100)).toBe(true)
  // a month after today's is today's
  expect(budgetStatus(holdings, "2027-01-01").range).toEqual(budgetStatus(holdings).range)
})

test("budget bills: what still charges the budget before the month ends (§12.6, D16)", () => {
  const bills = budgetBills(holdings)
  expect(bills.items.map((item) => [item.name, item.amount, item.nextRenewal])).toEqual([["Vaultbox Storage", 2.99, "2026-10-30"]])
  expect(bills.total).toBe(2.99)
  expect(bills.until).toBe("2026-10-31")
})

test("upcoming payments stay in their window, soonest first, and add up (§12.4 Upcoming)", () => {
  for (const entityId of entityIds) {
    const data = buildEntityData(entityId, REFERENCE)
    const upcoming = upcomingPayments(data, 7)
    expect(upcoming.count).toBeGreaterThan(0)
    expect(upcoming.items.every((item) => item.date >= data.today && item.date <= addDays(data.today, 7))).toBe(true)
    expect(upcoming.items.map((item) => item.date)).toEqual(upcoming.items.map((item) => item.date).sort())
    expect(upcoming.total).toBe(sumBy(upcoming.items, (item) => item.amount))
  }
})

test("accounts: the period's change and the 30-day total history agree with the balances (§12.7)", () => {
  const month = thisMonth(holdings)
  const change = accountsChange(holdings, month)
  expect(change.current).toBe(accountsSummary(holdings).monthChange)
  expect(change.delta).toBe(sumMoney([change.current, -accountsChange(holdings, previousRange(month)).current]))
  const history = totalBalanceHistory(holdings, 30)
  expect(history).toHaveLength(30)
  expect(history.at(-1)).toEqual({ date: "2026-10-28", balance: accountsSummary(holdings).total })
})

test("sidebar badges count what the pages show (3 pending · budgets over · 2 due)", () => {
  const badges = navBadgesFor(holdings)
  expect(badges.pendingTransactions.count).toBe(holdings.transactions.filter((row) => row.status === "pending").length)
  expect(badges.pendingTransactions.count).toBe(3)
  expect(badges.budgetsOver.count).toBe(budgetStatus(holdings).rows.filter((row) => row.health === "over").length)
  expect(badges.cardsDue.count).toBe(cardsSummary(holdings).dueSoon)
  expect(badges.cardsDue.count).toBe(2)
  expect(cardsDue(holdings).every((card) => card.statementDue! <= endOfMonth(addDays(holdings.today, 7)))).toBe(true)
})

test("mutations keep balances true to the ledger: add, remove, split, transfer, budget limits", () => {
  const data = getEntityData("capital")
  const checking = data.accounts.find((account) => account.kind === "checking")!
  const savings = data.accounts.find((account) => account.kind === "savings")!
  const card = data.cards.find((candidate) => candidate.type === "credit" && candidate.status === "active")!
  const [checkingBefore, savingsBefore, owedBefore, rowsBefore] = [checking.balance, savings.balance, card.balance!, data.transactions.length]

  // a payment from an account lowers it; taking it back restores it
  const row = dataActions.addTransaction("capital", { date: data.today, merchant: "Halvorsen Supply", categoryId: "vendor-purchases", amount: -125.4, accountId: checking.id, method: "Bank transfer" })
  expect(checking.balance).toBe(sumMoney([checkingBefore, -125.4]))
  const undo = dataActions.removeTransactions("capital", [row.id])
  expect(checking.balance).toBe(checkingBefore)
  undo()
  expect(checking.balance).toBe(sumMoney([checkingBefore, -125.4]))
  // a split replaces the row with parts that add up to it, and moves no money
  const undoSplit = dataActions.splitTransaction("capital", row.id, [
    { categoryId: "vendor-purchases", amount: 100 },
    { categoryId: "software", amount: 25.4 },
  ])
  const parts = data.transactions.filter((candidate) => candidate.id.startsWith(`${row.id}-split`))
  expect(sumMoney(parts.map((part) => part.amount))).toBe(-125.4)
  expect(checking.balance).toBe(sumMoney([checkingBefore, -125.4]))
  undoSplit()
  dataActions.removeTransactions("capital", [row.id])
  expect(checking.balance).toBe(checkingBefore)

  // a card purchase raises what the card owes
  const purchase = dataActions.addTransaction("capital", { date: data.today, merchant: "Saffron Kitchen", categoryId: "food", amount: -42, accountId: card.id, method: "Card" })
  expect(card.balance).toBe(sumMoney([owedBefore, 42]))
  dataActions.removeTransactions("capital", [purchase.id])
  expect(card.balance).toBe(owedBefore)

  // a transfer moves money between accounts and nets to zero across them
  const undoTransfer = dataActions.transfer("capital", { fromId: checking.id, toId: savings.id, amount: 500, date: data.today })
  expect(checking.balance).toBe(sumMoney([checkingBefore, -500]))
  expect(savings.balance).toBe(sumMoney([savingsBefore, 500]))
  undoTransfer()
  expect([checking.balance, savings.balance, data.transactions.length]).toEqual([checkingBefore, savingsBefore, rowsBefore])

  // limits for several categories at once, with an undo
  const limits = data.budgets.map((budget) => budget.limit)
  const undoLimits = dataActions.setBudgetLimits("capital", { food: 1, shopping: 2 })
  expect(data.budgets.find((budget) => budget.categoryId === "food")!.limit).toBe(1)
  undoLimits()
  expect(data.budgets.map((budget) => budget.limit)).toEqual(limits)
})
