"use client";

import { Info } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { SectionCard } from "@/components/domain/section-card";
import { byTax, type TaxStat } from "@/features/analytics/breakdowns";
import { daysOf } from "@/features/analytics/series";
import { change } from "@/features/analytics/summary";
import { useL } from "@/hooks/use-format";
import { dateKey } from "@/lib/time";
import { useDb } from "@/store/hooks";
import { useRegisterExport, useReport } from "../report-data";
import { ChartCard } from "../ui/chart-card";
import { RankChart } from "../ui/charts";
import { seriesColors } from "../ui/meta";
import { SimpleTable, tableCsv, type Col } from "../ui/simple-table";
import { StatStrip } from "../ui/stat-strip";
import { useFigures } from "../ui/use-figures";

/** Tax by rate for the period, printable as is, and the same per day. */
export function TaxesReport() {
  const t = useTranslations("reports");
  const f = useFigures();
  const l = useL();
  const { facts, cmpFacts, sum, cmpSum, rs, vs } = useReport();
  const inclusive = useDb((d) => d.settings.taxInclusive);
  const taxId = useDb((d) => d.settings.taxId);
  const rows = useMemo(() => byTax(facts), [facts]);
  const before = useMemo(() => (cmpFacts ? byTax(cmpFacts) : null), [cmpFacts]);
  const base = rows.reduce((a, r) => a + r.base, 0);
  const prevBase = before?.reduce((a, r) => a + r.base, 0);
  const daily = useMemo(() => {
    const days = daysOf(rs.range).map((d) => ({ key: dateKey(d), t: d, base: 0, tax: 0, by: {} as Record<string, number> }));
    const at = new Map(days.map((d) => [d.key, d]));
    for (const x of facts) {
      if (x.kind !== "done") continue;
      const d = at.get(x.day);
      if (!d) continue;
      for (const tl of x.o.totals.taxes) {
        d.base += tl.base;
        d.tax += tl.amount;
        d.by[tl.taxClassId] = (d.by[tl.taxClassId] ?? 0) + tl.amount;
      }
    }
    return days;
  }, [facts, rs.range]);

  const cols: Col<TaxStat>[] = [
    { key: "class", label: t("col.taxClass"), render: (r) => <span className="font-medium">{l.t(r.name)}</span>, value: (r) => l.t(r.name) },
    { key: "rate", label: t("col.rate"), align: "end", render: (r) => f.pct(r.rate / 100, 1), value: (r) => r.rate },
    { key: "orders", label: t("col.orders"), align: "end", render: (r) => f.count(r.orders), value: (r) => r.orders },
    { key: "base", label: inclusive ? t("col.taxableInclusive") : t("col.taxable"), align: "end", render: (r) => f.money(r.base), value: (r) => f.csvMoney(r.base) },
    { key: "tax", label: t("col.tax"), align: "end", render: (r) => <span className="font-semibold">{f.money(r.amount)}</span>, value: (r) => f.csvMoney(r.amount) },
  ];
  useRegisterExport(() => tableCsv(cols, rows, { class: t("col.total"), base: f.csvMoney(base), tax: f.csvMoney(sum.tax) }));

  return (
    <div className="space-y-4">
      <StatStrip
        vs={vs}
        stats={[
          { key: "tax", label: t("taxes.stats.tax"), value: f.short(sum.tax), delta: cmpSum ? change(sum.tax, cmpSum.tax) : undefined },
          { key: "base", label: t("taxes.stats.base"), value: f.short(base), delta: prevBase !== undefined ? change(base, prevBase) : undefined },
          { key: "rate", label: t("taxes.stats.effective"), value: f.pct(base ? sum.tax / (inclusive ? base - sum.tax : base) : 0, 2) },
          { key: "orders", label: t("taxes.stats.orders"), value: f.count(sum.completed) },
        ]}
      />
      <p className="flex items-center gap-2 rounded-lg border bg-muted/30 px-4 py-2.5 text-[0.8125rem] text-muted-foreground">
        <Info className="size-4 shrink-0" />
        {inclusive ? t("taxes.inclusive") : t("taxes.exclusive")} {taxId ? t("taxes.taxId", { id: taxId }) : null}
      </p>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <ChartCard
          id="rates"
          title={t("taxes.byRate")}
          summary={t("taxes.byRateSummary", { list: rows.map((r) => `${l.t(r.name)} ${f.money(r.amount)}`).join(", ") })}
          height={220}
          chart={<RankChart data={rows} label={(r) => `${l.t(r.name)} · ${f.pct(r.rate / 100)}`} value={(r) => r.amount} color={(_, i) => seriesColors[i]} format={f.axisMoney} nameWidth={120} />}
          table={<SimpleTable cols={cols} rows={rows} rowKey={(r) => `${r.taxClassId}:${r.rate}`} />}
        />
        <SectionCard title={t("taxes.summaryTable")} description={t("taxes.summaryHint")} flush bodyClassName="px-5 pb-5">
          <SimpleTable cols={cols} rows={rows} rowKey={(r) => `${r.taxClassId}:${r.rate}`} total={{ class: t("col.total"), base: f.money(base), tax: f.money(sum.tax), orders: f.count(sum.completed) }} />
        </SectionCard>
      </div>
      <SectionCard title={t("taxes.daily")} flush bodyClassName="px-5 pb-5">
        <SimpleTable
          cols={[
            { key: "d", label: t("col.date"), render: (r: (typeof daily)[number]) => f.fmt.date(r.t, "medium"), value: (r) => r.key },
            { key: "base", label: inclusive ? t("col.taxableInclusive") : t("col.taxable"), align: "end", render: (r) => f.money(r.base), value: (r) => r.base },
            ...rows.map((x) => ({ key: x.taxClassId, label: `${l.t(x.name)} ${f.pct(x.rate / 100)}`, align: "end" as const, render: (r: (typeof daily)[number]) => f.money(r.by[x.taxClassId] ?? 0) })),
            { key: "tax", label: t("col.tax"), align: "end", render: (r) => <span className="font-semibold">{f.money(r.tax)}</span>, value: (r) => r.tax },
          ]}
          rows={daily}
          rowKey={(r) => r.key}
          total={{ d: t("col.total"), base: f.money(base), tax: f.money(sum.tax) }}
          maxHeight={460}
        />
      </SectionCard>
    </div>
  );
}
