import { expect, test } from "@playwright/test"

import { addDays, addMonths, diffDays } from "../../src/lib/data/dates"
import { balancePath, emiFor, payoffSchedule, principalFor } from "../../src/lib/data/finance-math"
import {
  advanceRun,
  insuranceSummary,
  intervalOf,
  invoiceView,
  invoicesSummary,
  loanStatus,
  loansSummary,
  monthlyAmount,
  pastRuns,
  recurringRun,
  recurringSummary,
  runDates,
  simulatePrepayment,
} from "../../src/lib/data/selectors"
import { sumBy } from "../../src/lib/data/seed"
import { dataActions } from "../../src/lib/data/store"
import { buildEntityData, getEntityData } from "../../src/lib/data/workspace"
import type { Invoice, RecurringInvoice } from "../../src/types/finance"

// Phase 7 (§12.15–§12.21): the prepayment simulator's maths, invoice totals and tax (D26, D25), recurring next-run dates
// relative to today (D27), and paying anything moving cash through the ledger.

const REFERENCE = new Date("2026-10-28T16:00:00Z")
const holdings = buildEntityData("holdings", REFERENCE)

test("EMI maths: the instalment and the principal are each other's inverse; an unchanged loan pays off on its own schedule", () => {
  for (const [principal, apr, months] of [
    [250_000, 6.75, 240],
    [18_000, 11.5, 36],
    [5_000, 0, 10],
  ] as const) {
    const emi = emiFor(principal, apr, months)
    expect(Math.abs(principalFor(emi, apr, months) - principal)).toBeLessThan(months * 0.01)
  }
  for (const view of loansSummary(holdings).open) {
    // the schedule from today's balance at the same EMI ends when the loan's own term does (±1 for cents)
    const schedule = payoffSchedule(view.outstanding, view.loan.rate, view.loan.emi)
    expect(Math.abs(schedule.months - view.remainingMonths)).toBeLessThanOrEqual(1)
    const path = balancePath(view.outstanding, view.loan.rate, view.loan.emi)
    expect(path[0]).toBe(view.outstanding)
    expect(path.at(-1)).toBe(0)
  }
})

test("the simulator: nothing extra changes nothing; more extra saves more; a one-time payment of the balance clears it", () => {
  const home = loansSummary(holdings).open.find((view) => view.loan.type === "Home loan")!
  const same = simulatePrepayment(home, { extraMonthly: 0, oneTime: 0 })
  expect([same.interestSaved, same.monthsSaved, same.after.payoffDate]).toEqual([0, 0, home.payoffDate])

  const small = simulatePrepayment(home, { extraMonthly: 200, oneTime: 0 })
  const large = simulatePrepayment(home, { extraMonthly: 1000, oneTime: 0 })
  expect(small.interestSaved).toBeGreaterThan(0)
  expect(large.interestSaved).toBeGreaterThan(small.interestSaved)
  expect(large.monthsSaved).toBeGreaterThan(small.monthsSaved)
  expect(small.after.payoffDate! < home.payoffDate!).toBe(true)
  // the new payoff date is the instalment that clears the balance
  expect(small.after.payoffDate).toBe(addMonths(home.loan.nextDue, small.after.months - 1))
  // before / after paths on one axis: same start, the prepaid one ends sooner
  expect(small.beforePath[0]).toBe(small.afterPath[0])
  expect(small.afterPath.length).toBeLessThan(small.beforePath.length)

  const education = loansSummary(holdings).open.find((view) => view.loan.type === "Education loan")!
  const cleared = simulatePrepayment(education, { extraMonthly: 0, oneTime: education.outstanding })
  expect([cleared.after.months, cleared.after.payoffDate, cleared.interestSaved]).toEqual([0, null, education.remainingInterest])
})

test("D23 and prepayments: a prepayment lowers the balance by its amount and brings the payoff forward; Undo restores it", () => {
  const data = getEntityData("capital")
  const loan = data.loans.find((candidate) => candidate.type === "Personal loan")!
  const before = loanStatus(loan, data.today)
  const account = data.accounts.find((candidate) => candidate.id === loan.accountId)!
  const cash = account.balance
  const undo = dataActions.prepayLoan("capital", loan.id, 2_000, account.id)
  const after = loanStatus(loan, data.today)
  expect(after.outstanding).toBeCloseTo(before.outstanding - 2_000, 1)
  expect(after.remainingMonths).toBeLessThan(before.remainingMonths)
  expect(after.monthsSaved).toBe(before.remainingMonths - after.remainingMonths)
  expect(after.payoffDate! < before.payoffDate!).toBe(true)
  expect(account.balance).toBeCloseTo(cash - 2_000, 2)
  // the simulator promised the same: one payment of 2,000 now
  expect(simulatePrepayment(before, { extraMonthly: 0, oneTime: 2_000 }).after.months).toBe(after.remainingMonths)
  undo()
  expect(loanStatus(loan, data.today).outstanding).toBe(before.outstanding)
  expect(account.balance).toBeCloseTo(cash, 2)
})

test("paying an EMI and a premium moves cash and the due dates; the overdue badge clears; Undo puts it back", () => {
  const data = getEntityData("capital")
  const loans = loansSummary(data)
  const overdue = loans.overdue[0]
  const account = data.accounts.find((candidate) => candidate.id === overdue.loan.accountId)!
  const cash = account.balance
  const rows = data.transactions.length
  const undoEmi = dataActions.payEmi("capital", overdue.loan.id, account.id)
  expect(account.balance).toBeCloseTo(cash - overdue.loan.emi, 2)
  expect(data.transactions.length).toBe(rows + 1)
  expect(data.transactions.find((row) => row.loanId === overdue.loan.id && row.date === data.today)?.categoryId).toBe("loan-repayments")
  expect(loansSummary(data).overdue).toHaveLength(0)
  expect(overdue.loan.nextDue).toBe(addMonths(addDays(data.today, overdue.dueIn), 1))
  undoEmi()
  expect(loansSummary(data).overdue).toHaveLength(1)
  expect(account.balance).toBeCloseTo(cash, 2)

  const policy = insuranceSummary(data).overdue[0]
  const due = policy.policy.nextDue
  const undoPremium = dataActions.payPremium("capital", policy.policy.id, account.id)
  expect(account.balance).toBeCloseTo(cash - policy.policy.premium, 2)
  expect(policy.policy.nextDue).toBe(addMonths(due, 1))
  expect(insuranceSummary(data).overdue).toHaveLength(0)
  undoPremium()
  expect(policy.policy.nextDue).toBe(due)
  expect(account.balance).toBeCloseTo(cash, 2)
})

test("invoice totals: lines = hours × rate, then discount, then 'Tax (15%)' as an amount (D26); overpaid = credit (D25)", () => {
  const invoice: Invoice = {
    ...holdings.invoices[0],
    items: [
      { name: "Design", description: "", hours: 12.5, rate: 140 },
      { name: "Build", description: "", hours: 3, rate: 99.99 },
    ],
    discount: 10,
    tax: 15,
    payments: [],
  }
  const view = invoiceView(invoice, holdings.today)
  expect(view.lines.map((line) => line.total)).toEqual([1750, 299.97])
  expect(view.subtotal).toBe(2049.97)
  expect(view.discountAmount).toBe(205)
  expect(view.taxAmount).toBe(276.75)
  expect(view.total).toBe(2121.72)
  expect(view.total).toBeCloseTo(view.subtotal - view.discountAmount + view.taxAmount, 2)

  const kestrel = invoiceView(holdings.invoices.find((candidate) => candidate.number === 5099)!, holdings.today)
  expect([kestrel.subtotal, kestrel.invoice.tax, kestrel.taxAmount, kestrel.total]).toEqual([3120, 15, 468, 3588])

  const over = invoiceView({ ...invoice, payments: [{ date: holdings.today, amount: view.total + 78, method: "Bank transfer" }] }, holdings.today)
  expect([over.state, over.balance, over.credit]).toEqual(["paid", -78, 78])
  expect(invoiceView({ ...invoice, voided: true }, holdings.today).state).toBe("void")
})

test("mark as paid books income into the account and settles the invoice; the summary and the ledger agree", () => {
  const data = getEntityData("capital")
  const open = invoicesSummary(data).views.find((view) => view.state === "overdue")!
  const account = data.accounts.find((candidate) => candidate.primary)!
  const cash = account.balance
  const unpaid = invoicesSummary(data).unpaid
  const undo = dataActions.recordInvoicePayment("capital", open.invoice.id, { amount: open.balance, date: data.today, method: "Bank transfer", accountId: account.id })
  const after = invoiceView(open.invoice, data.today)
  expect([after.state, after.balance]).toEqual(["paid", 0])
  expect(account.balance).toBeCloseTo(cash + open.balance, 2)
  expect(invoicesSummary(data).unpaid).toBeCloseTo(unpaid - open.balance, 2)
  const row = data.transactions.find((candidate) => candidate.invoiceId === open.invoice.id && candidate.date === data.today)!
  expect([row.group, row.categoryId, row.amount]).toEqual(["income", open.invoice.categoryId, open.balance])
  undo()
  expect(invoiceView(open.invoice, data.today).balance).toBe(open.balance)
  expect(account.balance).toBeCloseTo(cash, 2)
})

test("a new invoice is numbered after the newest and sums like every other; deleting it can be undone", () => {
  const data = getEntityData("capital")
  const next = Math.max(...data.invoices.map((invoice) => invoice.number)) + 1
  const created = dataActions.addInvoice("capital", { clientId: data.clients[0].id, categoryId: "advisory-services", issuedOn: data.today, dueOn: addDays(data.today, 30), items: [{ name: "Review", description: "", hours: 10, rate: 150 }], discount: 0, tax: 15, sent: false, salesperson: "", note: "" })
  expect(created.number).toBe(next)
  expect(invoiceView(created, data.today)).toMatchObject({ state: "draft", total: 1725 })
  const undo = dataActions.deleteInvoices("capital", [created.id])
  expect(data.invoices.some((invoice) => invoice.id === created.id)).toBe(false)
  undo()
  expect(data.invoices.some((invoice) => invoice.id === created.id)).toBe(true)
})

test("D27: next runs are relative to today; a passed run waiting for 'Run now' is an overdue run; run dates step correctly", () => {
  const today = holdings.today
  const states = holdings.recurring.map((schedule) => [schedule.id, recurringRun(schedule, today).state])
  expect(states).toEqual([
    ["RINV-1001", "scheduled"],
    ["RINV-1002", "scheduled"],
    ["RINV-1003", "overdue"],
    ["RINV-1004", "paused"],
    ["RINV-1005", "none"],
    ["RINV-1006", "scheduled"],
  ])
  const summary = recurringSummary(holdings)
  expect(summary.overdue.map((schedule) => schedule.id)).toEqual(["RINV-1003"])
  expect(diffDays(summary.next!.nextRun!, today)).toBeGreaterThanOrEqual(0)
  expect(summary.activeCount).toBe(4)
  expect(summary.mrr).toBeCloseTo(sumBy(holdings.recurring.filter((schedule) => schedule.status === "active"), monthlyAmount), 2)

  // monthly from Jan 31 clamps to the month's last day; weekly and custom step in days
  expect(runDates("2027-01-31", { count: 1, unit: "month" }, 3)).toEqual(["2027-01-31", "2027-02-28", "2027-03-31"])
  expect(runDates("2026-11-01", intervalOf({ frequency: "Weekly" }), 3)).toEqual(["2026-11-01", "2026-11-08", "2026-11-15"])
  expect(runDates("2026-11-01", intervalOf({ frequency: "Custom", interval: { count: 45, unit: "day" } }), 3)).toEqual(["2026-11-01", "2026-12-16", "2027-01-30"])
  // the end: after N runs, or on a date
  expect(runDates("2026-11-01", { count: 3, unit: "month" }, 3, { after: 2 })).toEqual(["2026-11-01", "2027-02-01"])
  expect(runDates("2026-11-01", { count: 1, unit: "month" }, 3, { on: "2026-12-15" })).toEqual(["2026-11-01", "2026-12-01"])
  expect(advanceRun("2026-10-31", intervalOf({ frequency: "Quarterly" }))).toBe("2027-01-31")
  expect(monthlyAmount({ amount: 1200, frequency: "Yearly" })).toBe(100)
  expect(monthlyAmount({ amount: 100, frequency: "Custom", interval: { count: 2, unit: "week" } })).toBeCloseTo(216.67, 2)

  // past runs step back from the next run and stay after the start
  const weekly = holdings.recurring.find((schedule) => schedule.frequency === "Weekly")!
  const past = pastRuns(weekly, today)
  expect(past.every((day) => day < today && day >= weekly.startedOn)).toBe(true)
  expect(diffDays(weekly.nextRun!, past[0])).toBe(7)
})

test("Run now issues the invoice and moves the overdue run past today; an ended schedule stops", () => {
  const data = getEntityData("capital")
  const schedule = data.recurring.find((candidate) => recurringRun(candidate, data.today).state === "overdue")!
  const count = data.invoices.length
  const result = dataActions.runRecurring("capital", schedule.id, (current: RecurringInvoice) => ({ clientId: current.clientId, categoryId: "enterprise-subscriptions", issuedOn: data.today, dueOn: addDays(data.today, 30), items: [{ name: "Recurring billing", description: current.id, hours: 1, rate: current.amount }], discount: 0, tax: 0, sent: true, salesperson: "", note: "" }))!
  expect(data.invoices.length).toBe(count + 1)
  expect(invoiceView(result.invoice, data.today)).toMatchObject({ state: "sent", total: schedule.amount })
  expect(schedule.nextRun! > data.today).toBe(true)
  expect(recurringRun(schedule, data.today).state).toBe("scheduled")
  result.undo()
  expect(recurringRun(schedule, data.today).state).toBe("overdue")
  expect(data.invoices.length).toBe(count)

  const last = { ...schedule, id: "RINV-test", end: { after: 1 }, runs: 0 }
  data.recurring.push(last)
  dataActions.runRecurring("capital", last.id, () => ({ clientId: last.clientId, categoryId: "enterprise-subscriptions", issuedOn: data.today, dueOn: data.today, items: [{ name: "x", description: "", hours: 1, rate: 1 }], discount: 0, tax: 0, sent: true, salesperson: "", note: "" }))
  expect([last.status, last.nextRun]).toEqual(["stopped", null])
})
