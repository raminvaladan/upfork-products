"use client"

import {
  insuranceSummary,
  loanPayments,
  loansSummary,
  netWorth,
  netWorthChange,
  netWorthGrowth,
  netWorthRegister,
  netWorthSeries,
  netWorthVsLastMonth,
  netWorthWeeks,
  premiumPayments,
  topHoldings,
  type NetWorthSpan,
} from "@/lib/data/selectors"
import { inRange, previousRange, type DayRange } from "@/lib/data/dates"
import { sumBy } from "@/lib/data/seed"
import type { EntityData } from "@/lib/data/workspace"
import { useEntityQuery, usePeriodRange } from "@/lib/queries/client"

/** Money paid out on rows matching `match` over the period and over the same days before (a positive figure). */
function paidOver(data: EntityData, range: DayRange, match: (row: EntityData["transactions"][number]) => boolean) {
  const rows = data.transactions.filter((row) => row.status !== "failed" && match(row))
  const sum = (span: DayRange) => -sumBy(rows.filter((row) => inRange(row.date, span)), (row) => row.amount)
  return { current: sum(range), previous: sum(previousRange(range)) }
}

/** The Loans & EMIs page (§12.16): the loans, and what was repaid over the global period vs the same days before. */
export function useLoansPage() {
  const range = usePeriodRange()
  return useEntityQuery("loans-page", [range.from, range.to], (data) => ({ ...loansSummary(data), repaid: paidOver(data, range, (row) => Boolean(row.loanId)) }))
}

/** The Insurance page (§12.15): the policies, and the premiums paid over the global period vs the same days before. */
export function useInsurancePage() {
  const range = usePeriodRange()
  return useEntityQuery("insurance-page", [range.from, range.to], (data) => ({ ...insuranceSummary(data), paid: paidOver(data, range, (row) => Boolean(row.policyId)) }))
}

/** Loans, insurance (§12.15, §12.16) and the net-worth roll-up that takes them in (§12.3). */

export const useLoans = () => useEntityQuery("loans", [], loansSummary)
export const usePolicies = () => useEntityQuery("policies", [], insuranceSummary)

/** Premiums booked on one policy (its detail sheet's payment history). */
export const usePremiumPayments = (policyId: string) => useEntityQuery("premium-payments", [policyId], (data) => premiumPayments(data, policyId))

/** Instalments and prepayments booked on one loan. */
export const useLoanPayments = (loanId: string) => useEntityQuery("loan-payments", [loanId], (data) => loanPayments(data, loanId))

export function useNetWorth() {
  return useEntityQuery("net-worth", [], (data) => ({
    ...netWorth(data),
    weeks: netWorthWeeks(data),
    growth: netWorthGrowth(data),
    vsLastMonth: netWorthVsLastMonth(data),
    topHoldings: topHoldings(data),
  }))
}

/** The hero chart over a span (12W · 6M · 1Y · All), with its change first → last. */
export function useNetWorthSeries(span: NetWorthSpan) {
  return useEntityQuery("net-worth-series", [span], (data) => {
    const points = netWorthSeries(data, span)
    return { points, change: netWorthChange(points) }
  })
}

/** §12.3 register: every account, book, loan, card and hand-added item. */
export const useNetWorthRegister = () => useEntityQuery("net-worth-register", [], netWorthRegister)
