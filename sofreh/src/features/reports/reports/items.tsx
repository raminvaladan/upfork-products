"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { useCan } from "@/components/domain/can";
import { SectionCard } from "@/components/domain/section-card";
import { DishImage } from "@/components/media/dish-image";
import { byCategory, byItem, pareto, type ItemStat } from "@/features/analytics/breakdowns";
import { change } from "@/features/analytics/summary";
import { useL } from "@/hooks/use-format";
import { useRouter } from "@/i18n/navigation";
import { useDb } from "@/store/hooks";
import { useRegisterExport, useReport } from "../report-data";
import { ChartCard } from "../ui/chart-card";
import { ChartLegend, RankChart, SeriesChart } from "../ui/charts";
import { seriesColors } from "../ui/meta";
import { SimpleTable, tableCsv, type Col } from "../ui/simple-table";
import { StatStrip } from "../ui/stat-strip";
import { useFigures } from "../ui/use-figures";

type Row = ItemStat & { share: number; cumulative: number };

export function ItemsReport() {
  const t = useTranslations("reports");
  const f = useFigures();
  const l = useL();
  const router = useRouter();
  const { special } = useCan();
  const costs = special("view_costs");
  const { facts, cmpFacts, vs } = useReport();
  const items = useDb((d) => d.items);
  const categories = useDb((d) => d.categories);

  const { rows, cats, totals, before } = useMemo(() => {
    const stats = byItem(facts, items);
    const p = pareto(stats, (s) => s.revenue).map((x) => ({ ...x.row, share: x.share, cumulative: x.cumulative }));
    const totals = stats.reduce((a, s) => ({ qty: a.qty + s.qty, revenue: a.revenue + s.revenue, margin: a.margin + s.margin }), { qty: 0, revenue: 0, margin: 0 });
    const prev = cmpFacts ? byItem(cmpFacts, items).reduce((a, s) => ({ qty: a.qty + s.qty, revenue: a.revenue + s.revenue, margin: a.margin + s.margin }), { qty: 0, revenue: 0, margin: 0 }) : null;
    return { rows: p, cats: byCategory(stats, items), totals, before: prev };
  }, [facts, cmpFacts, items]);

  const name = (id: string) => l.t(items[id]?.name);
  const cat = (id: string) => l.t(categories[items[id]?.categoryId]?.name);
  const head = rows.filter((r) => r.cumulative <= 0.8).length + 1;
  const chartRows = rows.slice(0, 20).map((r) => ({ label: name(r.itemId), revenue: r.revenue, cumulative: r.cumulative * 100 }));

  const cols: Col<Row>[] = [
    {
      key: "dish",
      label: t("col.dish"),
      render: (r) => (
        <span className="flex items-center gap-2">
          <DishImage itemId={r.itemId} size={28} />
          <span className="font-medium">{name(r.itemId)}</span>
        </span>
      ),
      value: (r) => name(r.itemId),
    },
    { key: "category", label: t("col.category"), render: (r) => <span className="text-muted-foreground">{cat(r.itemId)}</span>, value: (r) => cat(r.itemId) },
    { key: "qty", label: t("col.qty"), align: "end", render: (r) => f.count(r.qty), value: (r) => r.qty },
    { key: "revenue", label: t("col.revenue"), align: "end", render: (r) => f.money(r.revenue), value: (r) => f.csvMoney(r.revenue) },
    { key: "share", label: t("col.share"), align: "end", render: (r) => f.pct(r.share, 1), value: (r) => (r.share * 100).toFixed(1) },
    ...(costs
      ? ([
          { key: "cost", label: t("col.cost"), align: "end", render: (r) => f.money(r.cost), value: (r) => f.csvMoney(r.cost) },
          { key: "margin", label: t("col.margin"), align: "end", render: (r) => f.money(r.margin), value: (r) => f.csvMoney(r.margin) },
          { key: "marginPct", label: t("col.marginPct"), align: "end", render: (r) => f.pct(r.revenue ? r.margin / r.revenue : 0), value: (r) => (r.revenue ? ((r.margin / r.revenue) * 100).toFixed(1) : "") },
        ] as Col<Row>[])
      : []),
  ];
  useRegisterExport(() => tableCsv(cols, rows));

  return (
    <div className="space-y-4">
      <StatStrip
        vs={vs}
        stats={[
          { key: "qty", label: t("items.stats.qty"), value: f.count(totals.qty), delta: before ? change(totals.qty, before.qty) : undefined },
          { key: "revenue", label: t("items.stats.revenue"), value: f.short(totals.revenue), delta: before ? change(totals.revenue, before.revenue) : undefined },
          { key: "margin", label: t("items.stats.margin"), value: costs ? f.pct(totals.revenue ? totals.margin / totals.revenue : 0) : "—", hint: costs ? t("items.stats.marginHint") : t("items.stats.noCosts") },
          { key: "head", label: t("items.stats.pareto"), value: f.count(Math.min(head, rows.length)), hint: t("items.stats.paretoHint", { total: f.count(rows.length) }) },
        ]}
      />
      <ChartCard
        id="pareto"
        title={t("items.pareto")}
        description={t("items.paretoHint")}
        summary={t("items.paretoSummary", { count: head, total: rows.length })}
        height={340}
        chart={
          <div className="flex h-full flex-col gap-2">
            <ChartLegend items={[{ key: "r", label: t("col.revenue"), color: "var(--chart-1)" }, { key: "c", label: t("items.cumulative"), color: "var(--chart-2)" }]} />
            <div className="relative flex-1">
              <SeriesChart
                data={chartRows}
                x="label"
                tickEvery={0}
                format={f.axisMoney}
                rightFormat={(v) => f.pct(v / 100)}
                series={[
                  { key: "revenue", label: t("col.revenue"), color: "var(--chart-1)" },
                  { key: "cumulative", label: t("items.cumulative"), color: "var(--chart-2)", kind: "line", axis: "right" },
                ]}
                xFormat={(v) => (String(v).length > 12 ? `${String(v).slice(0, 11)}…` : String(v))}
                title={(r) => r.label}
              />
            </div>
          </div>
        }
        table={<SimpleTable cols={cols.slice(0, 5)} rows={rows.slice(0, 20)} rowKey={(r) => r.itemId} maxHeight={420} />}
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <ChartCard
          id="categories"
          title={t("items.categories")}
          summary={t("items.categoriesSummary", { top: cats[0] ? l.t(categories[cats[0].categoryId]?.name) : "—" })}
          height={300}
          chart={<RankChart data={cats} label={(c) => l.t(categories[c.categoryId]?.name)} value={(c) => c.revenue} color={(_, i) => seriesColors[i % seriesColors.length]} format={f.axisMoney} nameWidth={110} />}
          table={
            <SimpleTable
              cols={[
                { key: "cat", label: t("col.category"), render: (c) => l.t(categories[c.categoryId]?.name) },
                { key: "qty", label: t("col.qty"), align: "end", render: (c) => f.count(c.qty), value: (c) => c.qty },
                { key: "rev", label: t("col.revenue"), align: "end", render: (c) => f.money(c.revenue), value: (c) => c.revenue },
                ...(costs ? [{ key: "m", label: t("col.marginPct"), align: "end" as const, render: (c: (typeof cats)[number]) => f.pct(c.revenue ? c.margin / c.revenue : 0) }] : []),
              ]}
              rows={cats}
              rowKey={(c) => c.categoryId}
            />
          }
        />
        <SectionCard title={t("items.allDishes")} description={t("items.allDishesHint", { count: rows.length })} flush bodyClassName="px-5 pb-5">
          <SimpleTable cols={cols} rows={rows} rowKey={(r) => r.itemId} maxHeight={330} initialSort={{ key: "revenue", desc: true }} onRowClick={(r) => router.push(`/menu/items/${r.itemId}`)} />
        </SectionCard>
      </div>
    </div>
  );
}
