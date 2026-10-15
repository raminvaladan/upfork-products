"use client";

import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Tooltip, XAxis, YAxis } from "recharts";
import { ChartContainer } from "@/components/ui/chart";
import { SectionCard } from "@/components/domain/section-card";
import { daysOf } from "@/features/analytics/series";
import { change, dailySummaries } from "@/features/analytics/summary";
import { dateKey } from "@/lib/time";
import { useRegisterExport, useReport } from "../report-data";
import { axisTick, ChartTip, rtlAxis } from "../ui/chart-tip";
import { ChartCard } from "../ui/chart-card";
import { SimpleTable, tableCsv, type Col } from "../ui/simple-table";
import { StatStrip } from "../ui/stat-strip";
import { useFigures } from "../ui/use-figures";

type Step = { key: string; base: number; value: number; tone: "total" | "minus" | "plus" };

/** Gross → discounts → refunds → net → tax → service → tips → collected, and the same per day. */
export function SalesSummaryReport() {
  const t = useTranslations("reports");
  const f = useFigures();
  const rtl = useLocale() === "fa";
  const { facts, sum, cmpSum, vs, rs } = useReport();
  const days = useMemo(() => dailySummaries(facts, daysOf(rs.range), dateKey), [facts, rs.range]);
  const d = (a: number, b: number | undefined) => (cmpSum ? change(a, b) : undefined);

  const steps: Step[] = useMemo(() => {
    const out: Step[] = [{ key: "gross", base: 0, value: sum.gross, tone: "total" }];
    let run = sum.gross;
    const minus = (key: string, v: number) => {
      run -= v;
      out.push({ key, base: run, value: v, tone: "minus" });
    };
    const plus = (key: string, v: number) => {
      out.push({ key, base: run, value: v, tone: "plus" });
      run += v;
    };
    minus("discounts", sum.discounts);
    minus("refunds", sum.refunds);
    out.push({ key: "net", base: 0, value: sum.net, tone: "total" });
    plus("tax", sum.tax);
    plus("service", sum.service);
    plus("tips", sum.tips);
    if (sum.rounding) (sum.rounding > 0 ? plus : minus)("rounding", Math.abs(sum.rounding));
    out.push({ key: "collected", base: 0, value: sum.collected, tone: "total" });
    return out;
  }, [sum]);
  const color = { total: "var(--chart-1)", minus: "var(--chart-4)", plus: "var(--chart-3)" };
  const ax = rtlAxis(rtl);

  const cols: Col<(typeof days)[number]>[] = [
    { key: "date", label: t("col.date"), render: (r) => f.fmt.date(r.t, "medium"), value: (r) => r.key },
    { key: "orders", label: t("col.orders"), align: "end", render: (r) => f.count(r.s.orders), value: (r) => r.s.orders },
    { key: "gross", label: t("col.gross"), align: "end", render: (r) => f.money(r.s.gross), value: (r) => f.csvMoney(r.s.gross) },
    { key: "discounts", label: t("col.discounts"), align: "end", render: (r) => f.money(-r.s.discounts), value: (r) => f.csvMoney(-r.s.discounts) },
    { key: "refunds", label: t("col.refunds"), align: "end", render: (r) => f.money(-r.s.refunds), value: (r) => f.csvMoney(-r.s.refunds) },
    { key: "net", label: t("col.net"), align: "end", render: (r) => <span className="font-semibold">{f.money(r.s.net)}</span>, value: (r) => f.csvMoney(r.s.net) },
    { key: "tax", label: t("col.tax"), align: "end", render: (r) => f.money(r.s.tax), value: (r) => f.csvMoney(r.s.tax) },
    { key: "service", label: t("col.service"), align: "end", render: (r) => f.money(r.s.service), value: (r) => f.csvMoney(r.s.service) },
    { key: "tips", label: t("col.tips"), align: "end", render: (r) => f.money(r.s.tips), value: (r) => f.csvMoney(r.s.tips) },
    { key: "total", label: t("col.collected"), align: "end", render: (r) => f.money(r.s.collected), value: (r) => f.csvMoney(r.s.collected) },
  ];
  const total = { date: t("col.total"), orders: f.count(sum.orders), gross: f.money(sum.gross), discounts: f.money(-sum.discounts), refunds: f.money(-sum.refunds), net: f.money(sum.net), tax: f.money(sum.tax), service: f.money(sum.service), tips: f.money(sum.tips), total: f.money(sum.collected) };
  useRegisterExport(() => tableCsv(cols, days, { date: t("col.total"), orders: sum.orders, gross: f.csvMoney(sum.gross), discounts: f.csvMoney(-sum.discounts), refunds: f.csvMoney(-sum.refunds), net: f.csvMoney(sum.net), tax: f.csvMoney(sum.tax), service: f.csvMoney(sum.service), tips: f.csvMoney(sum.tips), total: f.csvMoney(sum.collected) }));

  const stepRows: Col<Step>[] = [
    { key: "line", label: t("col.line"), render: (s) => t(`salesSummary.steps.${s.key}`) },
    { key: "amount", label: t("col.amount"), align: "end", render: (s) => <span className={s.tone === "total" ? "font-semibold" : undefined}>{f.money(s.tone === "minus" ? -s.value : s.value)}</span> },
    { key: "share", label: t("col.shareOfGross"), align: "end", render: (s) => (sum.gross ? f.pct(s.value / sum.gross, 1) : "—") },
  ];

  return (
    <div className="space-y-4">
      <StatStrip
        vs={vs}
        stats={[
          { key: "net", label: t("salesSummary.stats.net"), value: f.short(sum.net), delta: d(sum.net, cmpSum?.net) },
          { key: "orders", label: t("salesSummary.stats.orders"), value: f.count(sum.orders), delta: d(sum.orders, cmpSum?.orders) },
          { key: "ticket", label: t("salesSummary.stats.ticket"), value: f.money(sum.avgTicket), delta: d(sum.avgTicket, cmpSum?.avgTicket) },
          { key: "collected", label: t("salesSummary.stats.collected"), value: f.short(sum.collected), delta: d(sum.collected, cmpSum?.collected) },
        ]}
      />
      <ChartCard
        id="waterfall"
        title={t("salesSummary.waterfall")}
        description={t("salesSummary.waterfallHint")}
        summary={t("salesSummary.waterfallSummary", { gross: f.money(sum.gross), net: f.money(sum.net), collected: f.money(sum.collected) })}
        height={300}
        chart={
          <ChartContainer config={{}} className="absolute inset-0 aspect-auto h-full w-full">
            <BarChart data={steps.map((s) => ({ ...s, name: t(`salesSummary.steps.${s.key}`) }))} margin={{ top: 8, right: 4, left: 4, bottom: 0 }} barCategoryGap="18%">
              <CartesianGrid vertical={false} strokeDasharray="3 4" stroke="var(--border)" />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tick={axisTick} interval={0} {...ax.x} />
              <YAxis tickLine={false} axisLine={false} tick={axisTick} tickFormatter={(v: number) => f.axisMoney(v)} width={56} {...ax.y} />
              <Tooltip cursor={{ fill: "var(--muted)", opacity: 0.5 }} content={(p) => <ChartTip {...p} rows={(pl) => pl.filter((x) => x.dataKey === "value").map((x) => ({ key: "v", name: String(x.payload?.name), value: f.money((x.payload as Step).tone === "minus" ? -Number(x.value) : Number(x.value)), color: color[(x.payload as Step).tone] }))} />} />
              <Bar dataKey="base" stackId="w" fill="transparent" isAnimationActive={false} />
              <Bar dataKey="value" stackId="w" radius={[4, 4, 0, 0]} maxBarSize={64} isAnimationActive={false}>
                {steps.map((s) => (
                  <Cell key={s.key} fill={color[s.tone]} fillOpacity={s.tone === "total" ? 1 : 0.85} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        }
        table={<SimpleTable cols={stepRows} rows={steps} rowKey={(s) => s.key} caption={t("salesSummary.waterfall")} />}
      />
      <SectionCard title={t("salesSummary.daily")} description={t("salesSummary.dailyHint")} flush bodyClassName="px-5 pb-5">
        <SimpleTable cols={cols} rows={days} rowKey={(r) => r.key} total={total} maxHeight={520} caption={t("salesSummary.daily")} />
      </SectionCard>
    </div>
  );
}
