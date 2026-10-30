"use client"

import { oiChanges, watchlists } from "@/lib/data/build/investments"
import {
  bondIncome,
  bondSummary,
  cryptoPath,
  cryptoSummary,
  equityPath,
  equitySummary,
  fnoSummary,
  fundPath,
  fundSummary,
  valuePath,
} from "@/lib/data/selectors"
import { useEntityQuery, usePeriodRange } from "@/lib/queries/client"

/**
 * The investment books (§12.9–§12.14). These are the snapshot figures; the pages reprice them with live quotes
 * (features/investments/live.tsx) so KPIs, charts and tables move together.
 */

export const useEquities = () => useEntityQuery("equities", [], equitySummary)
export const useCrypto = () => useEntityQuery("crypto", [], cryptoSummary)
export const useFunds = () => useEntityQuery("funds", [], fundSummary)
export const useBonds = () => useEntityQuery("bonds", [], bondSummary)
export const useFno = () => useEntityQuery("fno", [], (data) => ({ ...fnoSummary(data), oi: oiChanges }))

export type PathBook = "equities" | "crypto" | "funds"
const paths = { equities: equityPath, crypto: cryptoPath, funds: fundPath }

/** A book's daily value and invested paths, and each holding's closes (performance charts, detail sheets). */
export const useBookPath = (book: PathBook) => useEntityQuery(`${book}-path`, [], paths[book])

/** Coupons received within the global period (Bonds). */
export function useBondIncome() {
  const range = usePeriodRange()
  return useEntityQuery("bond-income", [range.from, range.to], (data) => bondIncome(data, range))
}

/** The ledger rows of one holding: dividends, and the cash legs of its buys and sells. */
export const useHoldingActivity = (holdingId: string) =>
  useEntityQuery("holding-activity", [holdingId], (data) => data.transactions.filter((row) => row.holdingId === holdingId).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)))

/** A watchlist with a seeded 24-point intraday path per symbol (ends at its price). */
export function useWatchlist(kind: keyof typeof watchlists) {
  return useEntityQuery("watchlist", [kind], () =>
    watchlists[kind].map((item) => ({
      ...item,
      prevClose: item.price / (1 + item.day / 100),
      intraday: valuePath(`watch-${item.symbol}`, item.price, 24, { drift: item.day / 100 / 24, volatility: 0.004 }),
    })),
  )
}
