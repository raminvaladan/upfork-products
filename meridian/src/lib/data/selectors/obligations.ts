import { premiumMonths } from "@/lib/data/build/obligations"
import { addMonths, diffDays, type ISODay } from "@/lib/data/dates"
import { outstandingAfter, remainingInterest, totalInterest } from "@/lib/data/finance-math"
import { share, sumBy } from "@/lib/data/seed"
import type { EntityData } from "@/lib/data/workspace"
import type { Loan, Policy } from "@/types/finance"

/**
 * Loans & EMIs (§12.16) and insurance (§12.15). A loan's balance, payoff share and interest all come from its
 * amortisation schedule (fixes D23); a status is derived from dates, never stored.
 */

export type ObligationStatus = "overdue" | "due-soon" | "active" | "closed" | "lapsed"

/** Due within this many days reads "Due soon". */
const DUE_SOON_DAYS = 7

export function loanStatus(loan: Loan, today: ISODay) {
  const closed = loan.paidMonths >= loan.termMonths
  const outstanding = closed ? 0 : outstandingAfter(loan.principal, loan.rate, loan.emi, loan.paidMonths)
  const remainingMonths = Math.max(0, loan.termMonths - loan.paidMonths)
  const dueIn = diffDays(loan.nextDue, today)
  const status: ObligationStatus = closed ? "closed" : dueIn < 0 ? "overdue" : dueIn <= DUE_SOON_DAYS ? "due-soon" : "active"
  return {
    loan,
    outstanding,
    paidShare: closed ? 100 : share(loan.principal - outstanding, loan.principal),
    remainingMonths,
    totalInterest: totalInterest(loan.principal, loan.emi, loan.termMonths),
    remainingInterest: closed ? 0 : remainingInterest(outstanding, loan.emi, remainingMonths),
    /** Share of everything paid over the term that is interest (§12.16 "Interest cost"). */
    interestShare: share(totalInterest(loan.principal, loan.emi, loan.termMonths), loan.emi * loan.termMonths),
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
