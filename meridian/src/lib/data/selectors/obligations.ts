import { premiumMonths } from "@/lib/data/build/obligations"
import { addMonths, diffDays, type ISODay } from "@/lib/data/dates"
import { balancePath, outstandingAfter, payoffSchedule, remainingInterest, totalInterest } from "@/lib/data/finance-math"
import { money, share, sumBy } from "@/lib/data/seed"
import type { EntityData } from "@/lib/data/workspace"
import type { Loan, Policy } from "@/types/finance"

/**
 * Loans & EMIs (§12.16) and insurance (§12.15). A loan's balance, payoff share and interest all come from its
 * amortisation schedule (fixes D23); a status is derived from dates, never stored.
 */

export type ObligationStatus = "overdue" | "due-soon" | "active" | "closed" | "lapsed"

/** Due within this many days reads "Due soon". */
const DUE_SOON_DAYS = 7

/**
 * Balance after the instalments paid so far, with the prepayments applied when they were made (a prepayment after
 * instalment n lowers the balance the (n+1)th instalment works on).
 */
function balanceWithPrepayments(loan: Loan) {
  const r = loan.rate / 100 / 12
  const prepaid = loan.prepayments ?? []
  const extraAfter = (month: number) => sumBy(prepaid.filter((entry) => entry.afterMonth === month), (entry) => entry.amount)
  let balance = loan.principal - extraAfter(0)
  for (let month = 1; month <= loan.paidMonths && balance > 0; month++) {
    balance = balance * (1 + r) - loan.emi - extraAfter(month)
  }
  return Math.max(0, money(balance))
}

export function loanStatus(loan: Loan, today: ISODay) {
  const prepaid = sumBy(loan.prepayments ?? [], (entry) => entry.amount)
  // Without prepayments the closed-form schedule (unchanged since phase 3); with them, the month-by-month one.
  const outstanding = loan.paidMonths >= loan.termMonths ? 0 : prepaid ? balanceWithPrepayments(loan) : outstandingAfter(loan.principal, loan.rate, loan.emi, loan.paidMonths)
  const closed = loan.paidMonths >= loan.termMonths || outstanding <= 0
  const plan = prepaid && !closed ? payoffSchedule(outstanding, loan.rate, loan.emi) : null
  const remainingMonths = closed ? 0 : plan ? plan.months : Math.max(0, loan.termMonths - loan.paidMonths)
  const remaining = closed ? 0 : plan ? plan.interest : remainingInterest(outstanding, loan.emi, remainingMonths)
  // interest over the life of the loan: what was paid in interest so far plus what is still to come
  const interestPaid = Math.max(0, money(loan.emi * loan.paidMonths + prepaid - (loan.principal - outstanding)))
  const lifetimeInterest = prepaid ? money(interestPaid + remaining) : totalInterest(loan.principal, loan.emi, loan.termMonths)
  const dueIn = diffDays(loan.nextDue, today)
  const status: ObligationStatus = closed ? "closed" : dueIn < 0 ? "overdue" : dueIn <= DUE_SOON_DAYS ? "due-soon" : "active"
  return {
    loan,
    outstanding,
    paidShare: closed ? 100 : share(loan.principal - outstanding, loan.principal),
    remainingMonths,
    /** Instalments a prepayment took off the original term. */
    monthsSaved: closed ? 0 : Math.max(0, loan.termMonths - loan.paidMonths - remainingMonths),
    prepaid,
    totalInterest: lifetimeInterest,
    remainingInterest: remaining,
    /** Share of everything paid over the term that is interest (§12.16 "Interest cost"). */
    interestShare: share(lifetimeInterest, lifetimeInterest + loan.principal),
    tenureShare: share(loan.paidMonths, loan.termMonths),
    dueIn,
    status,
    payoffDate: closed ? null : addMonths(loan.nextDue, remainingMonths - 1),
  }
}

export type LoanView = ReturnType<typeof loanStatus>

export function loansSummary(data: EntityData) {
  const loans = data.loans.map((loan) => loanStatus(loan, data.today))
  const open = loans.filter((entry) => entry.status !== "closed")
  const upcoming = [...open].sort((a, b) => a.loan.nextDue.localeCompare(b.loan.nextDue))
  const outstanding = sumBy(open, (entry) => entry.outstanding)
  const principal = sumBy(open, (entry) => entry.loan.principal)
  const debtFree = open.reduce<ISODay | null>((latest, entry) => (entry.payoffDate && (!latest || entry.payoffDate > latest) ? entry.payoffDate : latest), null)
  return {
    loans,
    open,
    upcoming,
    monthlyEmi: sumBy(open, (entry) => entry.loan.emi),
    outstanding,
    activeCount: open.length,
    overdue: open.filter((entry) => entry.status === "overdue"),
    next: upcoming[0] ?? null,
    totalInterest: sumBy(open, (entry) => entry.remainingInterest),
    /** Share of the open loans' original principal already repaid. */
    paidShare: share(principal - outstanding, principal),
    debtFree,
  }
}

export type PrepaymentPlan = { extraMonthly: number; oneTime: number }

/**
 * The prepayment simulator (§12.16): the loan as it stands against the same loan with an extra amount every month
 * and / or one payment now. Before is the loan's own schedule (so the page and the sheet agree); after pays the
 * balance less the one-time amount at EMI + extra. The paths are the balance at the end of each month, both on one
 * axis.
 */
export function simulatePrepayment(view: LoanView, plan: PrepaymentPlan) {
  const { loan } = view
  const before = { months: view.remainingMonths, interest: view.remainingInterest, payoffDate: view.payoffDate }
  const changed = plan.extraMonthly > 0 || plan.oneTime > 0
  const start = Math.max(0, money(view.outstanding - plan.oneTime))
  const schedule = changed ? (start <= 0 ? { months: 0, interest: 0 } : payoffSchedule(start, loan.rate, loan.emi + plan.extraMonthly)) : null
  const afterMonths = schedule ? Math.min(schedule.months, before.months) : before.months
  const after = {
    months: afterMonths,
    interest: schedule ? Math.min(schedule.interest, before.interest) : before.interest,
    payoffDate: afterMonths === 0 ? null : addMonths(loan.nextDue, afterMonths - 1),
  }
  const beforePath = balancePath(view.outstanding, loan.rate, loan.emi)
  const afterPath = changed ? balancePath(start, loan.rate, loan.emi + plan.extraMonthly) : beforePath
  return {
    before,
    after,
    interestSaved: money(Math.max(0, before.interest - after.interest)),
    monthsSaved: Math.max(0, before.months - after.months),
    /** Balance month by month: index 0 is today, then one point per instalment. */
    beforePath,
    afterPath,
  }
}

export type PrepaymentResult = ReturnType<typeof simulatePrepayment>

export function policyStatus(policy: Policy, today: ISODay) {
  const dueIn = diffDays(policy.nextDue, today)
  const status: ObligationStatus = policy.lapsed ? "lapsed" : dueIn < 0 ? "overdue" : dueIn <= DUE_SOON_DAYS ? "due-soon" : "active"
  return { policy, dueIn, status, annualPremium: (policy.premium * 12) / premiumMonths[policy.frequency] }
}

export type PolicyView = ReturnType<typeof policyStatus>

export function insuranceSummary(data: EntityData) {
  const policies = data.policies.map((policy) => policyStatus(policy, data.today))
  const live = policies.filter((entry) => entry.status !== "lapsed")
  const annualPremium = sumBy(live, (entry) => entry.annualPremium)
  const byType = new Map<string, number>()
  for (const entry of live) byType.set(entry.policy.type, (byType.get(entry.policy.type) ?? 0) + entry.annualPremium)
  const upcoming = [...live].sort((a, b) => a.policy.nextDue.localeCompare(b.policy.nextDue))
  return {
    policies,
    live,
    annualPremium,
    coverage: sumBy(live, (entry) => entry.policy.coverage),
    activeCount: live.length,
    overdue: live.filter((entry) => entry.status === "overdue"),
    next: upcoming[0] ?? null,
    upcoming,
    byType: [...byType.entries()]
      .map(([type, amount]) => ({ type, amount, share: share(amount, annualPremium) }))
      .sort((a, b) => b.amount - a.amount),
    autopay: { covered: live.filter((entry) => entry.policy.autopay).length, total: live.length },
    manual: live.filter((entry) => !entry.policy.autopay),
  }
}

/** Premiums paid on a policy (the detail sheet's payment history), newest first. */
export function premiumPayments(data: EntityData, policyId: string) {
  return data.transactions.filter((row) => row.policyId === policyId && row.status !== "failed").sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
}

/** Instalments and prepayments booked on a loan, newest first. */
export function loanPayments(data: EntityData, loanId: string) {
  return data.transactions.filter((row) => row.loanId === loanId && row.status !== "failed").sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
}
