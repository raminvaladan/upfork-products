"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { SectionCard } from "@/components/domain/section-card";
import { DishImage } from "@/components/media/dish-image";
import { lateShare, prepHistogram, prepStats, type PrepStat } from "@/features/analytics/kitchen";
import { change } from "@/features/analytics/summary";
import { useL } from "@/hooks/use-format";
import { useDb } from "@/store/hooks";
import { slaFor } from "@/store/selectors";
import { useRegisterExport, useReport } from "../report-data";
import { ChartCard } from "../ui/chart-card";
import { ChartLegend, SeriesChart } from "../ui/charts";
import { SimpleTable, tableCsv, type Col } from "../ui/simple-table";
import { StatStrip } from "../ui/stat-strip";
import { useFigures } from "../ui/use-figures";

export function KitchenReport() {
  const t = useTranslations("reports");
  const f = useFigures();
  const l = useL();
  const { facts, cmpFacts, sum, cmpSum, vs } = useReport();
  const db = useDb((d) => d);
  const { items, stations } = db;
  const sla = useMemo(() => (id: string) => slaFor(db, id), [db.stations, db.settings.kitchenSla]); // eslint-disable-line react-hooks/exhaustive-deps
  const stats = useMemo(() => prepStats(facts, sla, (id) => items[id]?.stationId), [facts, sla, items]);
  const late = useMemo(() => lateShare(facts, sla), [facts, sla]);
  const lateBefore = useMemo(() => (cmpFacts ? lateShare(cmpFacts, sla) : null), [cmpFacts, sla]);
  const bins = useMemo(() => prepHistogram(facts, 2, 40), [facts]);
  const lateRate = late.total ? late.late / late.total : 0;
  const prevRate = lateBefore?.total ? lateBefore.late / lateBefore.total : undefined;
  const slowest = stats.stations[0];
  const st = (id: string) => l.t(stations[id]?.name) || id;

  const stationRows = stats.stations.map((s) => ({ ...s, label: st(s.key), latePct: s.lateShare * 100 }));
  const lateAt = sla("default").late;
  const binRows = bins.map((b) => ({ label: Number.isFinite(b.to) ? f.fmt.digits(`${b.from}–${b.to}`) : f.fmt.digits(`${b.from}+`), count: b.count, late: b.from >= lateAt ? b.count : 0, ok: b.from >= lateAt ? 0 : b.count }));

  const itemCols: Col<PrepStat>[] = [
    {
      key: "dish",
      label: t("col.dish"),
      render: (r) => (
        <span className="flex items-center gap-2">
          <DishImage itemId={r.key} size={26} />
          <span className="font-medium">{l.t(items[r.key]?.name)}</span>
        </span>
      ),
      value: (r) => l.t(items[r.key]?.name),
    },
    { key: "station", label: t("col.station"), render: (r) => <span className="text-muted-foreground">{st(items[r.key]?.stationId ?? "")}</span>, value: (r) => st(items[r.key]?.stationId ?? "") },
    { key: "lines", label: t("col.lines"), align: "end", render: (r) => f.count(r.lines), value: (r) => r.lines },
    { key: "avg", label: t("col.avgTime"), align: "end", render: (r) => f.one(r.avg), value: (r) => r.avg.toFixed(1) },
    { key: "p90", label: t("col.p90"), align: "end", render: (r) => f.one(r.p90), value: (r) => r.p90.toFixed(1) },
    { key: "target", label: t("col.target"), align: "end", render: (r) => f.count(sla(items[r.key]?.stationId ?? "default").late), value: (r) => sla(items[r.key]?.stationId ?? "default").late },
    { key: "late", label: t("col.latePct"), align: "end", render: (r) => <span className={r.lateShare > 0.1 ? "font-semibold text-destructive-ink" : undefined}>{f.pct(r.lateShare, 1)}</span>, value: (r) => (r.lateShare * 100).toFixed(1) },
  ];
  useRegisterExport(() => tableCsv(itemCols, stats.items));

  return (
    <div className="space-y-4">
      <StatStrip
        vs={vs}
        stats={[
          { key: "avg", label: t("kitchen.stats.avg"), value: f.minutes(sum.avgPrep), delta: cmpSum ? change(sum.avgPrep, cmpSum.avgPrep) : undefined, invert: true },
          { key: "late", label: t("kitchen.stats.late"), value: f.pct(lateRate, 1), delta: prevRate !== undefined ? lateRate - prevRate : undefined, invert: true, hint: t("kitchen.stats.lateHint", { count: f.count(late.late) }) },
          { key: "tickets", label: t("kitchen.stats.tickets"), value: f.count(sum.prepCount), delta: cmpSum ? change(sum.prepCount, cmpSum.prepCount) : undefined },
          { key: "slowest", label: t("kitchen.stats.slowest"), value: slowest ? st(slowest.key) : "—", hint: slowest ? t("kitchen.stats.slowestHint", { time: f.one(slowest.avg) }) : undefined },
        ]}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          id="stations"
          title={t("kitchen.byStation")}
          description={t("kitchen.byStationHint")}
          summary={t("kitchen.byStationSummary", { list: stationRows.map((s) => `${s.label} ${f.one(s.avg)}`).join(", ") })}
          height={300}
          chart={
            <div className="flex h-full flex-col gap-2">
              <ChartLegend items={[{ key: "a", label: t("col.avgTime"), color: "var(--chart-1)" }, { key: "l", label: t("col.latePct"), color: "var(--chart-4)" }]} />
              <div className="relative flex-1">
                <SeriesChart data={stationRows} x="label" tickEvery={0} format={(v) => f.one(v)} rightFormat={(v) => f.pct(v / 100)} series={[{ key: "avg", label: t("col.avgTime"), color: "var(--chart-1)" }, { key: "latePct", label: t("col.latePct"), color: "var(--chart-4)", kind: "line", axis: "right" }]} />
              </div>
            </div>
          }
          table={
            <SimpleTable
              cols={[
                { key: "s", label: t("col.station"), render: (r: (typeof stationRows)[number]) => r.label },
                { key: "n", label: t("col.lines"), align: "end", render: (r) => f.count(r.lines) },
                { key: "a", label: t("col.avgTime"), align: "end", render: (r) => f.one(r.avg) },
                { key: "p", label: t("col.p90"), align: "end", render: (r) => f.one(r.p90) },
                { key: "l", label: t("col.latePct"), align: "end", render: (r) => f.pct(r.lateShare, 1) },
              ]}
              rows={stationRows}
              rowKey={(r) => r.key}
            />
          }
        />
        <ChartCard
          id="histogram"
          title={t("kitchen.histogram")}
          description={t("kitchen.histogramHint", { late: f.count(lateAt) })}
          summary={t("kitchen.histogramSummary", { count: late.total, late: lateAt })}
          height={300}
          chart={<SeriesChart data={binRows} x="label" tickEvery={1} format={f.count} title={(r) => t("kitchen.binTitle", { range: r.label })} series={[{ key: "ok", label: t("kitchen.tickets"), color: "var(--chart-3)", stack: "h" }, { key: "late", label: t("kitchen.slowTickets"), color: "var(--chart-4)", stack: "h" }]} barSize={28} />}
          table={<SimpleTable cols={[{ key: "b", label: t("col.minutes"), render: (r: (typeof binRows)[number]) => r.label }, { key: "c", label: t("kitchen.tickets"), align: "end", render: (r) => f.count(r.count) }]} rows={binRows} rowKey={(r) => r.label} maxHeight={300} />}
        />
      </div>
      <SectionCard title={t("kitchen.dishes")} description={t("kitchen.dishesHint")} flush bodyClassName="px-5 pb-5">
        <SimpleTable cols={itemCols} rows={stats.items} rowKey={(r) => r.key} maxHeight={480} initialSort={{ key: "avg", desc: true }} />
      </SectionCard>
    </div>
  );
}
