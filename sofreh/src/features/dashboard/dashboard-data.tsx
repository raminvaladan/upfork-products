"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { factsIn, type OrderFact, type OrderIndex } from "@/features/analytics/facts";
import { rangeDays } from "@/lib/ranges";
import { summarize, type Summary } from "@/features/analytics/summary";
import { useOrderIndex, useRangeState, type RangeState } from "@/features/analytics/use-analytics";

export type DashboardData = {
  rs: RangeState;
  idx: OrderIndex;
  facts: OrderFact[];
  sum: Summary;
  /** Comparison up to the same moment; null when there is none or the history isn't here yet. */
  cmpFacts: OrderFact[] | null;
  cmpSum: Summary | null;
  /** The whole comparison period (charts). */
  cmpFullFacts: OrderFact[] | null;
  /** Everything for the range is loaded (today is always; earlier days need the history). */
  rangeReady: boolean;
  /** The comparison is loaded (or there is none). */
  compareReady: boolean;
  historyReady: boolean;
  days: number;
};

const Ctx = createContext<DashboardData | null>(null);

export function DashboardDataProvider({ children }: { children: ReactNode }) {
  const rs = useRangeState("today");
  const idx = useOrderIndex();
  const historyReady = rs.history === "ready";
  const value = useMemo<DashboardData>(() => {
    const facts = factsIn(idx, rs.range);
    const withCompare = historyReady && !!rs.compare;
    const cmpFacts = withCompare ? factsIn(idx, rs.compare!) : null;
    return {
      rs,
      idx,
      facts,
      sum: summarize(facts),
      cmpFacts,
      cmpSum: cmpFacts ? summarize(cmpFacts) : null,
      cmpFullFacts: withCompare && rs.compareFull ? factsIn(idx, rs.compareFull) : null,
      rangeReady: historyReady || rs.range.from >= rs.today,
      compareReady: historyReady || !rs.compare,
      historyReady,
      days: rangeDays(rs.range),
    };
  }, [idx, rs, historyReady]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDashboard(): DashboardData {
  const v = useContext(Ctx);
  if (!v) throw new Error("useDashboard must be used inside <DashboardDataProvider>");
  return v;
}
