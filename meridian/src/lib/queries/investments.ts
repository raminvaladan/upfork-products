"use client"

import { oiChanges, watchlists } from "@/lib/data/build/investments"
import { bondSummary, cryptoSummary, equitySummary, fnoSummary, fundSummary, valuePath } from "@/lib/data/selectors"
import { useEntityQuery } from "@/lib/queries/client"

/** The investment books (§12.9–§12.14). Live ticking (useLiveQuotes) arrives with the investment pages in phase 6. */

export const useEquities = () => useEntityQuery("equities", [], equitySummary)
export const useCrypto = () => useEntityQuery("crypto", [], cryptoSummary)
export const useFunds = () => useEntityQuery("funds", [], fundSummary)
export const useBonds = () => useEntityQuery("bonds", [], bondSummary)
export const useFno = () => useEntityQuery("fno", [], (data) => ({ ...fnoSummary(data), oi: oiChanges }))

/** A watchlist with a seeded 24-point intraday path per symbol (ends at its price). */
export function useWatchlist(kind: keyof typeof watchlists) {
  return useEntityQuery("watchlist", [kind], () =>
    watchlists[kind].map((item) => ({
      ...item,
      intraday: valuePath(`watch-${item.symbol}`, item.price, 24, { drift: item.day / 100 / 24, volatility: 0.004 }),
    })),
  )
}
