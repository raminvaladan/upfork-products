"use client"

import {
  insuranceSummary,
  loansSummary,
  netWorth,
  netWorthChange,
  netWorthGrowth,
  netWorthRegister,
  netWorthSeries,
  netWorthVsLastMonth,
  netWorthWeeks,
  topHoldings,
  type NetWorthSpan,
} from "@/lib/data/selectors"
import { useEntityQuery } from "@/lib/queries/client"

/** Loans, insurance (§12.15, §12.16) and the net-worth roll-up that takes them in (§12.3). */

export const useLoans = () => useEntityQuery("loans", [], loansSummary)
export const usePolicies = () => useEntityQuery("policies", [], insuranceSummary)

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
