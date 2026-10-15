"use client";

import { useLocale, useTranslations } from "next-intl";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useMemo } from "react";
import { Segmented } from "@/components/ui/segmented";
import { useMonthKey } from "@/features/analytics/use-analytics";
import { byPeriod, weekdayHourGrid, type PeriodRow } from "@/features/analytics/series";
import { change } from "@/features/analytics/summary";
import { BUSY_HOURS } from "@/features/dashboard/widgets/busy-hours";
import { rangeDays } from "@/lib/ranges";
import { useDb } from "@/store/hooks";
import { useRegisterExport, useReport } from "../report-data";
import { ChartCard } from "../ui/chart-card";
import { ChartLegend, SeriesChart } from "../ui/charts";
import { Heatmap, HeatLegend } from "../ui/heatmap";
import { SimpleTable, tableCsv, type Col } from "../ui/simple-table";
import { StatStrip } from "../ui/stat-strip";
import { useFigures } from "../ui/use-figures";

const PERIODS = ["hour", "day", "week", "month"] as const;
type Row = PeriodRow & { cmpNet?: number; label: string };

export function SalesByTimeReport() {
  const t = useTranslations("reports");
  const f = useFigures();
  const locale = useLocale() as "en" | "fa";
  const { facts, cmpFacts, rs, sum, cmpSum, vs } = useReport();
  const { monthKey } = useMonthKey();
  const weekStart = useDb((d) => d.settings.weekStart[locale]);
  const [period, setPeriod] = useQueryState("period", parseAsStringLiteral(PERIODS).withDefault("day"));

  const rows: Row[] = useMemo(() => {
    const opts = { weekStart, monthKey };
    const now = byPeriod(facts, rs.range, period, opts);
    const before = cmpFacts && rs.compare ? byPeriod(cmpFacts, rs.compare, period, opts) : null;
    const label = (r: PeriodRow) =>
      period === "hour" ? f.fmt.digits(`${String(r.t).padStart(2, "0")}:00`) : period === "day" ? f.fmt.date(r.t, "monthDay") : period === "week" ? t("salesByTime.weekOf", { date: f.fmt.date(r.t, "monthDay") }) : f.fmt.date(r.t, "monthYear");
    const list = now.map((r, i) => ({ ...r, cmpNet: before?.[i]?.net, label: label(r) }));
    return period === "hour" ? list.filter((r) => r.orders > 0 || (r.t >= 11 && r.t <= 23)) : list;
  }, [facts, cmpFacts, rs.range, rs.compare, period, weekStart, monthKey, f.fmt, t]);

  const peak = rows.reduce<Row | undefined>((m, r) => (!m || r.net > m.net ? r : m), undefined);
  const grid = useMemo(() => weekdayHourGrid(facts, rs.range, BUSY_HOURS), [facts, rs.range]);
  const days = Array.from({ length: 7 }, (_, i) => (weekStart + i) % 7);
  const dayName = (w: number, s: "weekday" | "weekdayShort") => f.fmt.date(new Date(2026, 0, 4 + w), s);
  const cell = (r: number, c: number) => grid.cells[days[r] * BUSY_HOURS.length + c];

  const cols: Col<Row>[] = [
    { key: "period", label: t(`salesByTime.periods.${period}`), render: (r) => r.label, value: (r) => r.t },
    { key: "orders", label: t("col.orders"), align: "end", render: (r) => f.count(r.orders), value: (r) => r.orders },
    { key: "covers", label: t("col.covers"), align: "end", render: (r) => f.count(r.covers), value: (r) => r.covers },
    { key: "net", label: t("col.net"), align: "end", render: (r) => f.money(r.net), value: (r) => f.csvMoney(r.net) },
    { key: "ticket", label: t("col.avgTicket"), align: "end", render: (r) => f.money(r.avgTicket), value: (r) => f.csvMoney(r.avgTicket) },
    ...(cmpFacts ? [{ key: "cmp", label: vs, align: "end" as const, render: (r: Row) => (r.cmpNet === undefined ? "—" : f.money(r.cmpNet)), value: (r: Row) => (r.cmpNet === undefined ? "" : f.csvMoney(r.cmpNet)) }] : []),
  ];
  useRegisterExport(() => tableCsv(cols, rows));

  return (
    <div className="space-y-4">
      <StatStrip
        vs={vs}
        stats={[
          { key: "net", label: t("salesSummary.stats.net"), value: f.short(sum.net), delta: change(sum.net, cmpSum?.net) },
          { key: "orders", label: t("salesSummary.stats.orders"), value: f.count(sum.orders), delta: change(sum.orders, cmpSum?.orders) },
          { key: "perDay", label: t("salesByTime.perDay"), value: f.short(sum.net / rangeDays(rs.range)), delta: cmpSum && rs.compare ? change(sum.net / rangeDays(rs.range), cmpSum.net / rangeDays(rs.compare)) : undefined },
          { key: "peak", label: t(`salesByTime.peak.${period}`), value: peak?.label ?? "—", hint: peak ? f.money(peak.net) : undefined },
        ]}
      />
      <ChartCard
        id="time"
        title={t("salesByTime.chart")}
        description={<Segmented size="sm" className="mt-2" label={t("salesByTime.period")} value={period} onChange={(v) => void setPeriod(v === "day" ? null : v)} options={PERIODS.map((p) => ({ value: p, label: t(`salesByTime.periods.${p}`) }))} />}
        summary={t("salesByTime.summary", { count: rows.length, peak: peak?.label ?? "—", value: f.money(peak?.net ?? 0) })}
        height={300}
        chart={
          <div className="flex h-full flex-col gap-2">
            <ChartLegend
              items={[
                { key: "net", label: t("col.net"), color: "var(--chart-1)" },
                { key: "orders", label: t("col.orders"), color: "var(--chart-2)" },
                ...(cmpFacts ? [{ key: "cmp", label: vs, color: "var(--muted-foreground)", dashed: true }] : []),
              ]}
            />
            <div className="relative flex-1">
              <SeriesChart
                data={rows}
                x="label"
                format={f.axisMoney}
                rightFormat={f.count}
                series={[
                  { key: "net", label: t("col.net"), color: "var(--chart-1)" },
                  ...(cmpFacts ? [{ key: "cmpNet", label: vs, color: "var(--muted-foreground)", kind: "line" as const, dashed: true }] : []),
                  { key: "orders", label: t("col.orders"), color: "var(--chart-2)", kind: "line" as const, axis: "right" as const },
                ]}
              />
            </div>
          </div>
        }
        table={<SimpleTable cols={cols} rows={rows} rowKey={(r) => r.key} maxHeight={420} />}
      />
      <ChartCard
        id="heat"
        title={t("salesByTime.heatmap")}
        description={t("salesByTime.heatmapHint")}
        summary={t("salesByTime.heatmapSummary")}
        height={290}
        chart={
          <div className="flex h-full flex-col justify-between">
            <Heatmap
              rows={days.map((w) => ({ key: w, label: dayName(w, "weekday"), short: dayName(w, "weekdayShort") }))}
              cols={BUSY_HOURS.map((h) => ({ key: h, label: f.fmt.digits(`${h}:00`), short: f.fmt.digits(String(h)) }))}
              value={(r, c) => cell(r, c).orders}
              max={grid.max}
              srValue={(r, c) => t("salesByTime.cell", { orders: f.one(cell(r, c).orders), sales: f.money(cell(r, c).net) })}
              tip={(r, c) => (
                <span className="grid gap-0.5">
                  <span className="font-medium">
                    {dayName(days[r], "weekday")} · {f.fmt.digits(`${BUSY_HOURS[c]}:00`)}
                  </span>
                  <span className="text-muted-foreground tabular-nums">{t("salesByTime.cell", { orders: f.one(cell(r, c).orders), sales: f.money(cell(r, c).net) })}</span>
                </span>
              )}
              cellClassName="h-7"
            />
            <div className="flex justify-end">
              <HeatLegend low={t("salesByTime.quiet")} high={t("salesByTime.busy")} />
            </div>
          </div>
        }
        table={
          <SimpleTable
            cols={[{ key: "day", label: t("col.day"), render: (w: number) => dayName(w, "weekday") }, ...BUSY_HOURS.map((h, c) => ({ key: String(h), label: f.fmt.digits(String(h)), align: "end" as const, render: (w: number) => f.one(grid.cells[w * BUSY_HOURS.length + c].orders) }))]}
            rows={days}
            rowKey={(w) => String(w)}
          />
        }
      />
    </div>
  );
}
