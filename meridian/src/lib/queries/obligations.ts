"use client"

import { insuranceSummary, loansSummary, netWorth, netWorthGrowth, netWorthWeeks } from "@/lib/data/selectors"
import { useEntityQuery } from "@/lib/queries/client"

/** Loans, insurance (§12.15, §12.16) and the net-worth roll-up that takes them in (§12.3). */

export const useLoans = () => useEntityQuery("loans", [], loansSummary)
export const usePolicies = () => useEntityQuery("policies", [], insuranceSummary)

export function useNetWorth() {
  return useEntityQuery("net-worth", [], (data) => ({ ...netWorth(data), weeks: netWorthWeeks(data), growth: netWorthGrowth(data) }))
}
