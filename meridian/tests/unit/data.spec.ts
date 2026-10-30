import { expect, test } from "@playwright/test"

import { buildAssistantAnswers } from "../../src/lib/data/assistant"
import { categoryById } from "../../src/lib/data/categories"
import { addDays, comparisonLabel, diffDays, endOfMonth, previousRange, startOfMonth } from "../../src/lib/data/dates"
import { isValidIban } from "../../src/lib/data/finance-math"
import { buildNotifications } from "../../src/lib/data/notifications"
import {
  accountsSummary,
  balanceHistory,
  bondSummary,
  budgetStatus,
  cardsDue,
  cashTotals,
  categoryTotals,
  creditUtilization,
  cryptoSummary,
  equitySummary,
  fundSummary,
  insights,
  insuranceSummary,
  invoicesSummary,
  invoiceView,
  recurringRun,
  lastMonth,
  loansSummary,
  netWorth,
  netWorthGrowth,
  netWorthRegister,
  netWorthSeries,
  netWorthWeeks,
  processingSummary,
  spendStreaks,
  spendTrend,
  teamSpendByCategory,
  thisMonth,
  topHoldings,
  upcomingBills,
} from "../../src/lib/data/selectors"
import { change, sumBy } from "../../src/lib/data/seed"
import { navBadgesFor, searchRecordsFor } from "../../src/lib/data/shell"
import { dataActions } from "../../src/lib/data/store"
import { buildEntityData, getEntityData } from "../../src/lib/data/workspace"
import { entityIds } from "../../src/types/entity"

// The data layer (§13): the brief's §12 targets for Holdings on the reference day, and the invariants that must hold
// for every entity on any day (totals reconcile, sorted lists are sorted, nothing "upcoming" is in the past).

const REFERENCE = new Date("2026-10-28T16:00:00Z")
const holdings = buildEntityData("holdings", REFERENCE)

test.describe("Holdings on 28 Oct 2026 reproduces the brief's figures", () => {
  test("cash this month vs the same days last month (§12.2, D6)", () => {
    const month = thisMonth(holdings)
    const now = cashTotals(holdings, month)
    expect(now.income).toBe(34_600)
    expect(now.expense).toBe(26_180)
    expect(now.net).toBe(8_420)
    // the whole of September (the "Last month" period) …
    const september = cashTotals(holdings, lastMonth(holdings))
    expect([september.income, september.expense]).toEqual([30_838, 28_581])
    // … but "vs last month" compares Oct 1–28 with Sep 1–28, so it is fair from the 1st (the brief's −8.4% was vs
    // the whole month; the same days give −7.4%)
    expect(previousRange(month)).toEqual({ from: "2026-09-01", to: "2026-09-28" })
    expect(comparisonLabel(month)).toBe("vs Sep 1–28")
    const before = cashTotals(holdings, previousRange(month))
    expect([before.income, before.expense]).toEqual([30_838, 28_269.61])
    expect(change(now.income, before.income)!.toFixed(1)).toBe("12.2")
    expect(change(now.expense, before.expense)!.toFixed(1)).toBe("-7.4")
    expect(insights(holdings).find((insight) => insight.id === "expenses-change")!.spans.map((span) => ("text" in span ? span.text : "")).join("")).toContain("Expenses fell 7.4% vs Sep 1–28")
  })

  test("every comparison uses the same days of the period before", () => {
    const cases: [from: string, to: string, previous: [string, string], label: string][] = [
      ["2026-10-01", "2026-10-28", ["2026-09-01", "2026-09-28"], "vs Sep 1–28"],
      ["2026-03-01", "2026-03-30", ["2026-02-01", "2026-02-28"], "vs February"],
      ["2026-01-01", "2026-01-12", ["2025-12-01", "2025-12-12"], "vs Dec 1–12 2025"],
      ["2026-09-01", "2026-09-30", ["2026-08-01", "2026-08-31"], "vs August"],
      ["2026-07-01", "2026-09-30", ["2026-04-01", "2026-06-30"], "vs prior 3 months"],
      ["2026-10-01", "2026-11-15", ["2026-07-01", "2026-08-15"], "vs same days last quarter"],
      ["2026-01-01", "2026-10-28", ["2025-01-01", "2025-10-28"], "vs same days last year"],
      ["2025-11-01", "2026-10-28", ["2024-11-01", "2025-10-28"], "vs prior 12 months"],
      ["2026-10-05", "2026-10-18", ["2026-09-21", "2026-10-04"], "vs prior 14 days"],
    ]
    for (const [from, to, [previousFrom, previousTo], label] of cases) {
      expect(previousRange({ from, to }), `${from} → ${to}`).toEqual({ from: previousFrom, to: previousTo })
      expect(comparisonLabel({ from, to })).toBe(label)
    }
  })

  test("team spend, budgets and streaks (§12.5, §12.6)", () => {
    const month = thisMonth(holdings)
    const byCategory = Object.fromEntries(teamSpendByCategory(holdings, month).map((entry) => [entry.categoryId, entry.amount]))
    expect(byCategory).toEqual({ food: 260.6, shopping: 238.84, bills: 260.29, entertainment: 81.94, transport: 109.27, miscellaneous: 72.7 })
    const trend = spendTrend(holdings, 6)
    expect(trend.map((point) => point.amount)).toEqual([960.12, 1012.4, 1080.75, 941.3, 1016.53, 1023.64])
    expect(change(trend[5].amount, trend[4].amount)!.toFixed(1)).toBe("0.7")

    const budget = budgetStatus(holdings)
    expect(budget.limit).toBe(1990)
    expect(budget.spent).toBe(1023.64)
    expect(budget.remaining).toBe(966.36)
    expect(budget.daysLeft).toBe(3)
    expect(Math.round(budget.rows.find((row) => row.categoryId === "entertainment")!.usedShare)).toBe(68)
    expect(budget.over).toHaveLength(0)

    const streaks = spendStreaks(holdings)
    expect(streaks.highest).toEqual({ date: "2026-10-07", amount: 151.41, count: 6 })
    expect(streaks.longest).toBeLessThanOrEqual(2)
    expect(streaks.current).toBe(0)
  })

  test("accounts and cards (§12.7, §12.8)", () => {
    const accounts = accountsSummary(holdings)
    expect(accounts.total).toBe(286_986.85)
    expect(accounts.liquid).toBe(210_486.85)
    expect([accounts.bankCount, accounts.walletCount]).toEqual([4, 2])
    const credit = creditUtilization(holdings)
    expect([credit.used, credit.limit, credit.share.toFixed(1)]).toEqual([11_270, 48_000, "23.5"])
    expect(cardsDue(holdings).map((card) => card.last4)).toEqual(["4418", "8410"])
  })

  test("investment books (§12.10–§12.14, D18, D19)", () => {
    const equities = equitySummary(holdings)
    expect(Math.abs(equities.invested - 106_650)).toBeLessThan(5)
    expect(Math.abs(equities.value - 119_610)).toBeLessThan(5)
    expect(Math.abs(equities.dayPnl + 1_090)).toBeLessThan(5)
    expect(equities.gainers[0].name).toBe("Socialis")
    expect(equities.gainers.map((item) => item.pnlShare)).toEqual([...equities.gainers.map((item) => item.pnlShare)].sort((a, b) => b - a))

    const crypto = cryptoSummary(holdings)
    expect(Math.abs(crypto.invested - 72_590)).toBeLessThan(5)
    expect(Math.abs(crypto.value - 108_810)).toBeLessThan(5)
    expect(Math.abs(crypto.dayPnl - 1_950)).toBeLessThan(5)
    expect(holdings.crypto.find((coin) => coin.symbol === "PUPC")!.avgPrice).toBe(0.0000121)

    const funds = fundSummary(holdings)
    expect(Math.abs(funds.invested - 430_070)).toBeLessThan(5)
    expect(Math.abs(funds.value - 469_730)).toBeLessThan(5)
    expect(Math.abs(funds.dayPnl - 1_730)).toBeLessThan(5)

    const bonds = bondSummary(holdings)
    expect([bonds.count, bonds.invested]).toEqual([10, 207_492])
    expect(bonds.byRating.map((entry) => entry.rating)).toEqual(["AAA", "AA", "BBB", "BB"])
  })

  test("obligations (§12.15, §12.16, D23)", () => {
    const loans = loansSummary(holdings)
    expect(loans.monthlyEmi).toBe(4205)
    expect(loans.activeCount).toBe(5)
    expect(loans.overdue.map((entry) => [entry.loan.lender, -entry.dueIn])).toEqual([["Northgate Auto Finance", 4]])
    const education = loans.loans.find((entry) => entry.loan.type === "Education loan")!
    // principal repaid (the brief's 97% is the tenure share, 174 of 180 months)
    expect(Math.round(education.paidShare)).toBe(95)
    expect(Math.round(education.tenureShare)).toBe(97)
    expect(Math.round(education.outstanding / 100) * 100).toBe(2300)

    const insurance = insuranceSummary(holdings)
    expect(insurance.annualPremium).toBe(6315)
    expect(insurance.coverage).toBe(1_990_000)
    expect(insurance.activeCount).toBe(5)
    expect(insurance.overdue.map((entry) => -entry.dueIn)).toEqual([3])
    expect(insurance.autopay).toEqual({ covered: 3, total: 5 })
  })

  test("invoicing (§12.17, §12.18, D25, D26)", () => {
    const invoices = invoicesSummary(holdings)
    expect([invoices.count, invoices.clients, invoices.overdueCount]).toEqual([25, 25, 8])
    const kestrel = invoiceView(holdings.invoices.find((invoice) => invoice.number === 5099)!, holdings.today)
    expect([kestrel.subtotal, kestrel.taxAmount, kestrel.total, kestrel.dueIn, kestrel.state]).toEqual([3120, 468, 3588, 3, "sent"])
    expect(invoices.views.filter((view) => view.credit > 0).map((view) => view.credit)).toEqual([78])
  })

  test("bills, badges and notifications (§12.2, §10.1, §10.4)", () => {
    const bills = upcomingBills(holdings, 30)
    expect(bills.total).toBe(8692)
    expect(navBadgesFor(holdings)).toMatchObject({
      pendingTransactions: { count: 3 },
      budgetsOver: { count: 0 },
      cardsDue: { count: 2 },
      overdueLoans: { count: 1 },
      remindersToday: { count: 2 },
    })
    const notifications = buildNotifications(REFERENCE)
    expect(notifications).toHaveLength(8)
    expect(notifications.filter((item) => !item.read)).toHaveLength(5)
    expect(notifications.filter((item) => item.kind === "approval")).toHaveLength(2)
    expect(notifications.filter((item) => item.kind === "alert" || item.kind === "system")).toHaveLength(4)
    expect(notifications.find((item) => item.id === "ntf-loan-overdue")!.title).toContain("4 days overdue")
    expect(notifications.find((item) => item.id === "ntf-dividend")!.amount).toBe(164.9)
  })
})

for (const entityId of entityIds) {
  for (const day of [REFERENCE, new Date("2026-11-03T15:00:00Z"), new Date("2027-02-14T15:00:00Z")]) {
    test(`${entityId} on ${day.toISOString().slice(0, 10)}: totals reconcile, lists are sorted, nothing upcoming is past`, () => {
      const data = buildEntityData(entityId, day)

      // deterministic
      expect(JSON.stringify(buildEntityData(entityId, day).transactions)).toBe(JSON.stringify(data.transactions))

      // ledger: sorted oldest → newest, never in the future, every group matches its category
      const keys = data.transactions.map((row) => row.date + row.time)
      expect(keys).toEqual([...keys].sort())
      expect(data.transactions.every((row) => row.date <= data.today)).toBe(true)
      expect(data.transactions.every((row) => row.group === categoryById(row.categoryId).group)).toBe(true)
      // income rows are inflows, expense rows outflows (the balancing rows never flip sign)
      expect(data.transactions.filter((row) => row.group === "income").every((row) => row.amount > 0)).toBe(true)
      expect(data.transactions.filter((row) => row.group === "expense").every((row) => row.amount < 0)).toBe(true)

      // totals = sum of parts
      const month = thisMonth(data)
      const totals = cashTotals(data, month)
      expect(sumBy(categoryTotals(data, month, "income"), (entry) => entry.amount)).toBe(totals.income)
      expect(sumBy(categoryTotals(data, month, "expense"), (entry) => entry.amount)).toBe(totals.expense)
      const previous = previousRange({ from: startOfMonth(data.today), to: endOfMonth(data.today) })
      expect(previous.from).toBe(startOfMonth(addDays(startOfMonth(data.today), -1)))

      // an account's history ends on its balance
      for (const account of data.accounts) {
        const history = balanceHistory(data, account.id, 30)
        expect(history.at(-1)!.balance).toBe(account.balance)
        expect(history).toHaveLength(30)
      }

      // part-to-whole shares sum to 100 ± 0.1
      const worth = netWorth(data)
      expect(Math.abs(sumBy(worth.assets, (slice) => slice.share) - 100)).toBeLessThan(0.1)
      expect(worth.value).toBeCloseTo(worth.totalAssets - worth.totalLiabilities, 2)
      const spend = teamSpendByCategory(data, month)
      if (spend.some((entry) => entry.amount > 0)) expect(Math.abs(sumBy(spend, (entry) => entry.share) - 100)).toBeLessThan(0.1)
      for (const book of [equitySummary(data), cryptoSummary(data), fundSummary(data)]) {
        expect(Math.abs(book.positions.reduce((sum, item) => sum + item.weight, 0) - 100)).toBeLessThan(0.1)
      }

      // upcoming lists are sorted ascending and in the future unless overdue
      const bills = upcomingBills(data, 30).bills
      expect(bills.map((bill) => bill.nextDue)).toEqual(bills.map((bill) => bill.nextDue).sort())
      expect(bills.every((bill) => bill.nextDue > data.today)).toBe(true)
      for (const entry of loansSummary(data).upcoming) {
        if (entry.dueIn < 0) expect(entry.status).toBe("overdue")
      }
      for (const entry of insuranceSummary(data).upcoming) {
        if (entry.dueIn < 0) expect(entry.status).toBe("overdue")
      }
      expect(data.subscriptions.every((subscription) => subscription.nextRenewal > data.today)).toBe(true)
      // next runs are in the future, except an active schedule waiting for "Run now" (auto-send off): an overdue run (D27)
      for (const schedule of data.recurring) {
        if (schedule.nextRun && schedule.nextRun <= data.today) expect([schedule.status, schedule.autoSend, recurringRun(schedule, data.today).state]).toEqual(["active", false, "overdue"])
      }

      // invoices: line totals are hours × rate; balance = total − payments
      for (const invoice of data.invoices) {
        const view = invoiceView(invoice, data.today)
        for (const line of view.lines) expect(line.total).toBeCloseTo(line.hours * line.rate, 2)
        expect(view.balance).toBeCloseTo(view.total - view.paid, 2)
      }

      // identifiers validate; 12 complete weeks of net worth; every insight's "Why?" has an answer
      expect(data.accounts.filter((account) => account.iban).every((account) => isValidIban(account.iban!))).toBe(true)
      expect(netWorthWeeks(data).map((point) => point.label)).toEqual(Array.from({ length: 12 }, (_, i) => `W${i + 1}`))
      expect(diffDays(data.today, netWorthWeeks(data).at(-1)!.date)).toBe(0)
      // every span of the net-worth chart ends on today's figure and is cut from the same path; the register adds up
      const worthToday = netWorth(data)
      for (const span of ["12w", "6m", "1y", "all"] as const) expect(netWorthSeries(data, span).at(-1)!.value).toBe(worthToday.value)
      expect(netWorthSeries(data, "6m").slice(-12).map((point) => point.value)).toEqual(netWorthWeeks(data).map((point) => point.value))
      expect(netWorthGrowth(data)).toHaveLength(12)
      const register = netWorthRegister(data)
      expect(sumBy(register.filter((row) => row.type === "asset"), (row) => row.amount)).toBeCloseTo(worthToday.totalAssets, 2)
      expect(sumBy(register.filter((row) => row.type === "liability"), (row) => row.amount)).toBeCloseTo(worthToday.totalLiabilities, 2)
      const holdingsList = topHoldings(data).map((row) => row.amount)
      expect(holdingsList).toEqual([...holdingsList].sort((a, b) => b - a))
      const prompts = new Set(buildAssistantAnswers(entityId, day).answers.map((answer) => answer.prompt))
      for (const insight of insights(data)) expect(prompts.has(insight.prompt)).toBe(true)
      expect(searchRecordsFor(entityId, day).some((record) => record.type === "invoice")).toBe(true)
    })
  }
}

test("hand-added assets and liabilities count from today and undo cleanly (§12.3)", () => {
  const data = getEntityData("capital")
  const before = netWorth(data).value
  const history = netWorthSeries(data, "12w").map((point) => point.value)
  const asset = dataActions.addManualItem("capital", { kind: "asset", name: "Office building", institution: "Self-held", category: "other", amount: 250_000 })
  const loan = dataActions.addManualItem("capital", { kind: "liability", name: "Building mortgage", institution: "Cedarview", category: "loan", amount: 180_000, monthly: 1_450 })
  const after = netWorth(data)
  expect(after.value).toBeCloseTo(before + 70_000, 2)
  expect(after.assets.at(-1)).toMatchObject({ key: "other", value: 250_000 })
  // the past stays as it was: only today's point moves
  const moved = netWorthSeries(data, "12w").map((point) => point.value)
  expect(moved.slice(0, -1)).toEqual(history.slice(0, -1))
  expect(moved.at(-1)).toBeCloseTo(before + 70_000, 2)
  loan.undo()
  asset.undo()
  expect(netWorth(data).value).toBe(before)
})

test("the counterparties split exactly the payments processed (§13, phase 8)", () => {
  for (const entityId of entityIds) {
    const data = buildEntityData(entityId, REFERENCE)
    for (const range of [thisMonth(data), lastMonth(data)]) {
      const summary = processingSummary(data, range)
      expect(sumBy(summary.counterparties, (item) => item.count), `${entityId} ${range.from}`).toBe(summary.total)
      expect(summary.counterparties.map((item) => item.count)).toEqual([...summary.counterparties.map((item) => item.count)].sort((a, b) => b - a))
      expect(summary.paymentDays.reduce((sum, day) => sum + day.value, 0)).toBe(summary.total)
    }
  }
})
