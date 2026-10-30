"use client"

import { useMutation } from "@tanstack/react-query"

import { useWorkspace } from "@/hooks/use-workspace"
import { inRange, lastMonths, type DayRange } from "@/lib/data/dates"
import {
  cashFlowSeries,
  cashTotalsWithChange,
  categoryTotals,
  insights,
  netProfit12m,
  processingSummary,
  profitSummary,
  revenueByStream,
  revenueYearOverYear,
  runway,
  topFlowSources,
  yearToDateMonths,
  type FlowBucket,
} from "@/lib/data/selectors"
import { dataActions, type NewTransaction } from "@/lib/data/store"
import { useEntityQuery, usePeriodRange } from "@/lib/queries/client"
import type { Insight, Transaction, TransactionGroup, TransactionStatus } from "@/types/finance"

/** Cash: the ledger, its totals and flows (§12.1, §12.2, §12.4). Ranges default to the global period. */

export type TransactionFilters = {
  range?: DayRange | "all"
  group?: TransactionGroup
  status?: TransactionStatus
  accountId?: string
  flagged?: boolean
}

/** Ledger rows, newest first (fixes D17). */
export function useTransactions(filters: TransactionFilters = {}) {
  const period = usePeriodRange()
  const range = filters.range ?? period
  return useEntityQuery("transactions", [range, filters.group, filters.status, filters.accountId, filters.flagged], (data) =>
    data.transactions
      .filter(
        (row: Transaction) =>
          (range === "all" || inRange(row.date, range)) &&
          (!filters.group || row.group === filters.group) &&
          (!filters.status || row.status === filters.status) &&
          (!filters.accountId || row.accountId === filters.accountId) &&
          (filters.flagged === undefined || Boolean(row.flagged) === filters.flagged),
      )
      .reverse(),
  )
}

/** One transaction by id, from any date (the palette opens a row's sheet with `?tx=`); null when there is none. */
export function useTransaction(id: string | null) {
  return useEntityQuery("transaction", [id], (data) => (id ? (data.transactions.find((row) => row.id === id) ?? null) : null), { enabled: Boolean(id) })
}

export function useCashTotals(range?: DayRange) {
  const period = usePeriodRange()
  const resolved = range ?? period
  return useEntityQuery("cash-totals", [resolved], (data) => cashTotalsWithChange(data, resolved))
}

export function useCashFlow(bucket: FlowBucket, count?: number) {
  return useEntityQuery("cash-flow", [bucket, count], (data) => cashFlowSeries(data, bucket, count))
}

export function useCategoryTotals(group?: TransactionGroup, range?: DayRange) {
  const period = usePeriodRange()
  const resolved = range ?? period
  return useEntityQuery("category-totals", [resolved, group], (data) => categoryTotals(data, resolved, group))
}

export function useTopFlowSources(range?: DayRange, count = 5) {
  const period = usePeriodRange()
  const resolved = range ?? period
  return useEntityQuery("flow-sources", [resolved, count], (data) => topFlowSources(data, resolved, count))
}

/** Revenue by stream per month: "ytd" (Jan → this month) or the last 12 months. */
export function useRevenueStreams(span: "ytd" | "12m" = "ytd") {
  return useEntityQuery("revenue-streams", [span], (data) =>
    revenueByStream(data, span === "ytd" ? yearToDateMonths(data) : lastMonths(data.today, 12)),
  )
}

export function useProfitSummary(range?: DayRange) {
  const period = usePeriodRange()
  const resolved = range ?? period
  return useEntityQuery("profit", [resolved], (data) => ({
    ...profitSummary(data, resolved),
    twelveMonths: netProfit12m(data),
    runway: runway(data),
  }))
}

export function useInsights(page: Insight["page"]) {
  return useEntityQuery("insights", [page], (data) => insights(data).filter((insight) => insight.page === page))
}

/** Revenue per month this year vs the same days last year (the Finance KPI's mini bars). */
export function useRevenueYearOverYear(months = 6) {
  return useEntityQuery("revenue-yoy", [months], (data) => revenueYearOverYear(data, months))
}

/** Payments processed (§12.1): channels and volume over the range (the global period by default). */
export function useProcessing(range?: DayRange) {
  const period = usePeriodRange()
  const resolved = range ?? period
  return useEntityQuery("processing", [resolved], (data) => processingSummary(data, resolved))
}

/** Counterparties of the last 180 days, most frequent first (the add sheet's counterparty combobox). */
export function useMerchants(count = 40) {
  return useEntityQuery("merchants", [count], (data) => {
    const since = data.transactions.at(-1)?.date ?? data.today
    const from = new Date(Date.parse(`${since}T00:00:00Z`) - 180 * 86_400_000).toISOString().slice(0, 10)
    const tally = new Map<string, number>()
    for (const row of data.transactions) if (row.date >= from && row.group !== "transfer") tally.set(row.merchant, (tally.get(row.merchant) ?? 0) + 1)
    return [...tally.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, count).map(([name]) => name)
  })
}

/** Books a transaction in the selected entity (the add-transaction sheet, §12.4). */
export function useAddTransaction() {
  const { entityId } = useWorkspace()
  return useMutation({ mutationFn: async (input: NewTransaction) => dataActions.addTransaction(entityId, input) })
}
