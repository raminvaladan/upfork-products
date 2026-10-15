"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { Ring } from "@/components/charts/sparkline";
import { KpiTile } from "@/components/domain/kpi-tile";
import { factsIn, type OrderFact } from "@/features/analytics/facts";
import { buckets, coverCount, hoursBefore, netSales, occupiedAt, orderCount } from "@/features/analytics/series";
import { change } from "@/features/analytics/summary";
import { useCompareLabel } from "@/features/analytics/use-compare-label";
import { useFigures } from "@/features/reports/ui/use-figures";
import type { Range } from "@/lib/ranges";
import { useDb } from "@/store/hooks";
import { useDashboard } from "../dashboard-data";

const OCCUPIED = new Set(["seated", "ordered", "served", "dessert", "bill_requested"]);

const ratioBuckets = (facts: readonly OrderFact[], r: Range, until: number | undefined, num: (f: OrderFact) => number, den: (f: OrderFact) => number) => {
  const a = buckets(facts, r, 24, num, until);
  const b = buckets(facts, r, 24, den, until);
  return a.map((x, i) => (b[i] ? x / b[i] : 0));
};

/** Row A: six KPI tiles with count-up values, deltas against the comparison and 24-bucket sparklines. */
export function KpiStrip() {
  const t = useTranslations("dashboard.kpi");
  const f = useFigures();
  const { rs, idx, facts, sum, cmpSum, rangeReady, compareReady } = useDashboard();
  const vs = useCompareLabel(rs, true);
  const tables = useDb((d) => d.tables);
  const until = rs.live ? rs.now : undefined;

  const spark = useMemo(
    () => ({
      net: buckets(facts, rs.range, 24, netSales, until),
      orders: buckets(facts, rs.range, 24, orderCount, until),
      ticket: ratioBuckets(facts, rs.range, until, netSales, (x) => (x.kind === "done" ? 1 : 0)),
      covers: buckets(facts, rs.range, 24, coverCount, until),
      prep: ratioBuckets(facts, rs.range, until, (x) => (x.kind !== "cancelled" ? (x.prep ?? 0) : 0), (x) => (x.kind !== "cancelled" && x.prep !== undefined ? 1 : 0)),
    }),
    [facts, rs.range, until],
  );

  // Occupancy is always "now": the live floor, against the same moment in the comparison period.
  const occ = useMemo(() => {
    const list = Object.values(tables);
    const usable = list.filter((x) => x.status !== "out_of_service").length || 1;
    const busy = list.filter((x) => OCCUPIED.has(x.status) || (x.mergedInto && OCCUPIED.has(tables[x.mergedInto]?.status ?? ""))).length;
    const today = factsIn(idx, { from: rs.today, to: rs.now + 1 });
    const hours = Math.max(1, Math.floor((rs.now - rs.today) / 3_600_000));
    const series = Array.from({ length: hours }, (_, h) => occupiedAt(today, rs.today + (h + 1) * 3_600_000) / usable);
    series[series.length - 1] = busy / usable;
    let previous: number | undefined;
    if (compareReady && rs.compare) {
      const at = rs.now - (rs.range.from - rs.compare.from);
      previous = occupiedAt(factsIn(idx, hoursBefore(at, 6)), at) / usable;
    }
    return { busy, usable, ratio: busy / usable, series, previous };
  }, [tables, idx, rs.today, rs.now, rs.range.from, rs.compare, compareReady]);

  const hint = !compareReady ? (
    <span className="inline-flex items-center gap-1">
      <Loader2 className="size-3 animate-spin" />
      {t("comparing")}
    </span>
  ) : (
    vs
  );
  const d = (now: number, prev: number | undefined) => (compareReady && cmpSum ? change(now, prev) : undefined);

  return (
    <div className="grid grid-cols-2 gap-3 @min-[40rem]:grid-cols-3 @min-[40rem]:gap-4 @min-[66rem]:grid-cols-6">
      <KpiTile label={t("net.label")} info={t("net.info")} value={sum.net} format={f.short} delta={d(sum.net, cmpSum?.net)} hint={hint} spark={spark.net} href="/reports/sales-summary" loading={!rangeReady} />
      <KpiTile label={t("orders.label")} info={t("orders.info")} value={sum.orders} format={f.count} delta={d(sum.orders, cmpSum?.orders)} hint={hint} spark={spark.orders} href="/reports/sales-by-time" loading={!rangeReady} color="var(--chart-2)" />
      <KpiTile label={t("ticket.label")} info={t("ticket.info")} value={sum.avgTicket} format={f.money} delta={d(sum.avgTicket, cmpSum?.avgTicket)} hint={hint} spark={spark.ticket} href="/reports/channels" loading={!rangeReady} color="var(--chart-6)" />
      <KpiTile label={t("covers.label")} info={t("covers.info")} value={sum.covers} format={f.count} delta={d(sum.covers, cmpSum?.covers)} hint={hint} spark={spark.covers} href="/reports/tables" loading={!rangeReady} color="var(--chart-5)" />
      <KpiTile
        label={t("occupancy.label")}
        info={t("occupancy.info")}
        value={occ.ratio}
        format={(v) => f.pct(v)}
        delta={compareReady && occ.previous !== undefined ? occ.ratio - occ.previous : undefined}
        hint={compareReady ? t("occupancy.hint", { busy: f.count(occ.busy), total: f.count(occ.usable) }) : hint}
        spark={occ.series}
        href="/floor"
        color="var(--chart-3)"
        extra={<Ring value={occ.ratio} size={26} stroke={4} color="var(--chart-3)" className="mb-0.5" />}
      />
      <KpiTile
        label={t("kitchen.label")}
        info={t("kitchen.info")}
        value={sum.avgPrep}
        format={f.minutes}
        delta={d(sum.avgPrep, cmpSum?.avgPrep)}
        invert
        hint={hint}
        spark={spark.prep}
        href="/reports/kitchen"
        loading={!rangeReady}
        color="var(--chart-4)"
      />
    </div>
  );
}
