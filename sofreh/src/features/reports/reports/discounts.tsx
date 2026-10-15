"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { byDiscount, type DiscountStat } from "@/features/analytics/breakdowns";
import { daysOf } from "@/features/analytics/series";
import { change, dailySummaries } from "@/features/analytics/summary";
import { useL } from "@/hooks/use-format";
import { dateKey } from "@/lib/time";
import { Ltr } from "@/components/domain/money";
import { SectionCard } from "@/components/domain/section-card";
import { useDb } from "@/store/hooks";
import { useRegisterExport, useReport } from "../report-data";
import { ChartCard } from "../ui/chart-card";
import { RankChart, SeriesChart } from "../ui/charts";
import { seriesColors } from "../ui/meta";
import { SimpleTable, tableCsv, type Col } from "../ui/simple-table";
import { StatStrip } from "../ui/stat-strip";
import { useFigures } from "../ui/use-figures";

export function DiscountsReport() {
  const t = useTranslations("reports");
  const tk = useTranslations("data.promotionKind");
  const f = useFigures();
  const l = useL();
  const { facts, cmpFacts, sum, cmpSum, rs, vs } = useReport();
  const promotions = useDb((d) => d.promotions);
  const rows = useMemo(() => byDiscount(facts), [facts]);
  const discounted = (list: typeof facts) => list.filter((x) => (x.kind === "done" || x.kind === "refunded") && x.discounts > 0).length;
  const n = discounted(facts);
  const nb = cmpFacts ? discounted(cmpFacts) : undefined;
  const rate = sum.gross ? sum.discounts / sum.gross : 0;
  const prevRate = cmpSum?.gross ? cmpSum.discounts / cmpSum.gross : undefined;
  const daily = useMemo(() => dailySummaries(facts, daysOf(rs.range), dateKey).map((d) => ({ label: f.fmt.date(d.t, "monthDay"), amount: d.s.discounts, rate: d.s.gross ? (d.s.discounts / d.s.gross) * 100 : 0 })), [facts, rs.range, f.fmt]);

  const kindOf = (r: DiscountStat) => {
    const p = r.promotionId ? promotions[r.promotionId] : undefined;
    return p ? tk(p.kind) : t(`discounts.source.${r.source as "manual"}`);
  };
  const cols: Col<DiscountStat>[] = [
    { key: "name", label: t("col.promotion"), render: (r) => <span className="font-medium">{l.t(r.label)}</span>, value: (r) => l.t(r.label) },
    { key: "kind", label: t("col.kind"), render: (r) => <span className="text-muted-foreground">{kindOf(r)}</span>, value: kindOf },
    { key: "code", label: t("col.code"), render: (r) => (r.code ? <Ltr mono>{r.code}</Ltr> : "—"), value: (r) => r.code ?? "" },
    { key: "uses", label: t("col.uses"), align: "end", render: (r) => f.count(r.uses), value: (r) => r.uses },
    { key: "amount", label: t("col.amount"), align: "end", render: (r) => f.money(r.amount), value: (r) => f.csvMoney(r.amount) },
    { key: "avg", label: t("col.avgDiscount"), align: "end", render: (r) => f.money(r.uses ? r.amount / r.uses : 0), value: (r) => f.csvMoney(r.uses ? r.amount / r.uses : 0) },
    { key: "value", label: t("col.orderValue"), align: "end", render: (r) => f.money(r.uses ? r.orderValue / r.uses : 0), value: (r) => f.csvMoney(r.uses ? r.orderValue / r.uses : 0) },
  ];
  useRegisterExport(() => tableCsv(cols, rows));

  return (
    <div className="space-y-4">
      <StatStrip
        vs={vs}
        stats={[
          { key: "total", label: t("discounts.stats.total"), value: f.short(sum.discounts), delta: cmpSum ? change(sum.discounts, cmpSum.discounts) : undefined, invert: true },
          { key: "rate", label: t("discounts.stats.rate"), value: f.pct(rate, 1), delta: prevRate !== undefined ? rate - prevRate : undefined, invert: true, hint: prevRate !== undefined ? t("discounts.stats.rateHint", { prev: f.pct(prevRate, 1) }) : undefined },
          { key: "orders", label: t("discounts.stats.orders"), value: f.count(n), delta: nb !== undefined ? change(n, nb) : undefined, hint: t("discounts.stats.ordersHint", { share: f.pct(sum.completed ? n / (sum.completed + sum.refundedCount) : 0) }) },
          { key: "avg", label: t("discounts.stats.avg"), value: f.money(n ? sum.discounts / n : 0) },
        ]}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          id="promos"
          title={t("discounts.byPromotion")}
          summary={t("discounts.byPromotionSummary", { top: rows[0] ? l.t(rows[0].label) : "—", amount: f.money(rows[0]?.amount ?? 0) })}
          height={Math.max(220, Math.min(8, rows.length) * 40)}
          chart={<RankChart data={rows.slice(0, 8)} label={(r) => l.t(r.label)} value={(r) => r.amount} color={(_, i) => seriesColors[i % seriesColors.length]} format={f.axisMoney} nameWidth={130} />}
          table={<SimpleTable cols={[cols[0], cols[3], cols[4]]} rows={rows} rowKey={(r) => r.key} />}
        />
        <ChartCard
          id="discountdays"
          title={t("discounts.byDay")}
          summary={t("discounts.byDaySummary", { rate: f.pct(rate, 1) })}
          height={Math.max(220, Math.min(8, rows.length) * 40)}
          chart={<SeriesChart data={daily} x="label" format={f.axisMoney} rightFormat={(v) => f.pct(v / 100, 1)} series={[{ key: "amount", label: t("col.amount"), color: "var(--chart-4)" }, { key: "rate", label: t("discounts.stats.rate"), color: "var(--chart-2)", kind: "line", axis: "right" }]} />}
          table={<SimpleTable cols={[{ key: "d", label: t("col.date"), render: (r: (typeof daily)[number]) => r.label }, { key: "a", label: t("col.amount"), align: "end", render: (r) => f.money(r.amount) }, { key: "r", label: t("discounts.stats.rate"), align: "end", render: (r) => f.pct(r.rate / 100, 1) }]} rows={daily} rowKey={(r) => r.label} maxHeight={300} />}
        />
      </div>
      <SectionCard title={t("discounts.table")} description={t("discounts.tableSummary", { count: rows.length })} flush bodyClassName="px-5 pb-5">
        <SimpleTable cols={cols} rows={rows} rowKey={(r) => r.key} total={{ name: t("col.total"), uses: f.count(rows.reduce((a, r) => a + r.uses, 0)), amount: f.money(sum.discounts) }} initialSort={{ key: "amount", desc: true }} />
      </SectionCard>
    </div>
  );
}
