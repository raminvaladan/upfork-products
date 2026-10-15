"use client";

import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import { CHANNELS } from "@/features/analytics/breakdowns";
import { filteredFacts, type FactFilter, type OrderFact, type OrderIndex } from "@/features/analytics/facts";
import { summarize, type Summary } from "@/features/analytics/summary";
import { useCompareLabel } from "@/features/analytics/use-compare-label";
import { useOrderIndex, useRangeState, type RangeState } from "@/features/analytics/use-analytics";
import type { CsvRows } from "./ui/csv";
import type { ReportSlug } from "./catalog";

export type ReportData = {
  slug: ReportSlug;
  rs: RangeState;
  idx: OrderIndex;
  filter: FactFilter;
  setFilter: (f: FactFilter) => void;
  facts: OrderFact[];
  sum: Summary;
  cmpFacts: OrderFact[] | null;
  cmpSum: Summary | null;
  vs: string;
  ready: boolean;
  /** Each report registers the table its "Export CSV" downloads. */
  setExport: (fn: (() => CsvRows) | null) => void;
  getExport: () => CsvRows | null;
};

const Ctx = createContext<ReportData | null>(null);

export function ReportDataProvider({ slug, children }: { slug: ReportSlug; children: ReactNode }) {
  const rs = useRangeState("last7");
  const idx = useOrderIndex();
  const vs = useCompareLabel(rs);
  const [q, setQ] = useQueryStates({ channel: parseAsStringLiteral(CHANNELS), branch: parseAsString });
  const filter = useMemo<FactFilter>(() => ({ channel: q.channel, branch: q.branch }), [q.channel, q.branch]);
  const setFilter = useCallback((f: FactFilter) => void setQ({ channel: f.channel ?? null, branch: f.branch ?? null }), [setQ]);
  const exporter = useRef<(() => CsvRows) | null>(null);
  const setExport = useCallback((fn: (() => CsvRows) | null) => void (exporter.current = fn), []);
  const getExport = useCallback(() => exporter.current?.() ?? null, []);
  const ready = rs.history === "ready" || (rs.range.from >= rs.today && !rs.compare);
  const value = useMemo<ReportData>(() => {
    const facts = filteredFacts(idx, rs.range, filter);
    const cmpFacts = rs.history === "ready" && rs.compare ? filteredFacts(idx, rs.compare, filter) : null;
    return { slug, rs, idx, filter, setFilter, facts, sum: summarize(facts), cmpFacts, cmpSum: cmpFacts ? summarize(cmpFacts) : null, vs, ready, setExport, getExport };
  }, [slug, rs, idx, filter, setFilter, vs, ready, setExport, getExport]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useReport(): ReportData {
  const v = useContext(Ctx);
  if (!v) throw new Error("useReport must be used inside <ReportDataProvider>");
  return v;
}

/** Registers the rows the toolbar's "Export CSV" downloads (the report's main table). */
export function useRegisterExport(fn: () => CsvRows) {
  const { setExport } = useReport();
  useEffect(() => {
    setExport(fn);
  });
  useEffect(() => () => setExport(null), [setExport]);
}
