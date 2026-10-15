"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { SectionCard } from "@/components/domain/section-card";
import { byMethod, indexPayments, PAYMENT_METHODS, type MethodStat } from "@/features/analytics/payments";
import { daysOf } from "@/features/analytics/series";
import { change } from "@/features/analytics/summary";
import { dateKey } from "@/lib/time";
import { useDb } from "@/store/hooks";
import { useRegisterExport, useReport } from "../report-data";
import { ChartCard } from "../ui/chart-card";
import { ChartLegend, DonutChart, SeriesChart } from "../ui/charts";
import { methodMeta } from "../ui/meta";
import { SimpleTable, tableCsv, type Col } from "../ui/simple-table";
import { StatStrip } from "../ui/stat-strip";
import { useFigures } from "../ui/use-figures";

export function PaymentsReport() {
  const t = useTranslations("reports");
  const tm = useTranslations("data.paymentMethod");
  const f = useFigures();
  const { rs, filter, vs } = useReport();
  const payments = useDb((d) => d.payments);
  const orders = useDb((d) => d.orders);
  const inBranch = useMemo(() => (filter.branch ? (id: string | undefined) => !!id && orders[id]?.branchId === filter.branch : undefined), [filter.branch, orders]);
  const rows = useMemo(() => byMethod(payments, rs.range, inBranch, filter.branch ?? "*"), [payments, rs.range, inBranch, filter.branch]);
  const before = useMemo(() => (rs.compare && rs.history === "ready" ? byMethod(payments, rs.compare, inBranch, filter.branch ?? "*") : null), [payments, rs.compare, rs.history, inBranch, filter.branch]);
  const used = rows.filter((r) => r.count || r.failed);
  const tot = (list: MethodStat[]) => list.reduce((a, r) => ({ net: a.net + r.net, count: a.count + r.count, tips: a.tips + r.tips, refunds: a.refunds + r.refunds }), { net: 0, count: 0, tips: 0, refunds: 0 });
  const now = tot(rows);
  const prev = before ? tot(before) : null;

  const daily = useMemo(() => {
    const days = daysOf(rs.range).map((d) => ({ key: dateKey(d), label: f.fmt.date(d, "monthDay"), ...Object.fromEntries(PAYMENT_METHODS.map((m) => [m, 0])) }) as Record<string, number | string>);
    const at = new Map(days.map((d) => [d.key as string, d]));
    for (const x of indexPayments(payments).list) {
      if (x.t < rs.range.from || x.t >= rs.range.to || x.p.status === "failed" || x.p.status === "pending") continue;
      if (inBranch && !inBranch(x.p.orderId)) continue;
      const row = at.get(dateKey(x.t));
      if (row) row[x.p.method] = (row[x.p.method] as number) + x.p.amount - x.refunded;
    }
    return days;
  }, [payments, rs.range, inBranch, f.fmt]);
  const shown = PAYMENT_METHODS.filter((m) => rows.find((r) => r.method === m)?.count);

  const cols: Col<MethodStat>[] = [
    {
      key: "method",
      label: t("col.method"),
      render: (r) => {
        const M = methodMeta[r.method];
        return (
          <span className="inline-flex items-center gap-2 font-medium">
            <M.icon className="size-4" style={{ color: M.color }} />
            {tm(r.method)}
          </span>
        );
      },
      value: (r) => tm(r.method),
    },
    { key: "count", label: t("col.payments"), align: "end", render: (r) => f.count(r.count), value: (r) => r.count },
    { key: "amount", label: t("col.amount"), align: "end", render: (r) => f.money(r.amount), value: (r) => f.csvMoney(r.amount) },
    { key: "tips", label: t("col.tips"), align: "end", render: (r) => f.money(r.tips), value: (r) => f.csvMoney(r.tips) },
    { key: "refunds", label: t("col.refunds"), align: "end", render: (r) => (r.refunds ? f.money(-r.refunds) : "—"), value: (r) => f.csvMoney(-r.refunds) },
    { key: "net", label: t("col.netTaken"), align: "end", render: (r) => <span className="font-semibold">{f.money(r.net)}</span>, value: (r) => f.csvMoney(r.net) },
    { key: "share", label: t("col.share"), align: "end", render: (r) => f.pct(r.share, 1), value: (r) => (r.share * 100).toFixed(1) },
    { key: "failed", label: t("col.failed"), align: "end", render: (r) => (r.failed ? f.count(r.failed) : "—"), value: (r) => r.failed },
  ];
  useRegisterExport(() => tableCsv(cols, used));

  return (
    <div className="space-y-4">
      <StatStrip
        vs={vs}
        stats={[
          { key: "net", label: t("payments.stats.taken"), value: f.short(now.net), delta: prev ? change(now.net, prev.net) : undefined },
          { key: "count", label: t("payments.stats.count"), value: f.count(now.count), delta: prev ? change(now.count, prev.count) : undefined },
          { key: "tips", label: t("payments.stats.tips"), value: f.short(now.tips), delta: prev ? change(now.tips, prev.tips) : undefined },
          { key: "refunds", label: t("payments.stats.refunds"), value: f.short(now.refunds), delta: prev ? change(now.refunds, prev.refunds) : undefined, invert: true },
        ]}
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <ChartCard
          id="mix"
          title={t("payments.mix")}
          summary={t("payments.mixSummary", { list: used.map((r) => `${tm(r.method)} ${f.pct(r.share)}`).join(", ") })}
          height={300}
          chart={
            <div className="flex h-full flex-col items-center gap-4">
              <div className="relative min-h-0 w-full flex-1">
                <DonutChart
                  data={used.map((r) => ({ key: r.method, label: tm(r.method), value: r.net, color: methodMeta[r.method].color }))}
                  format={f.money}
                  center={
                    <span>
                      <span className="block text-[11px] text-muted-foreground">{t("payments.stats.taken")}</span>
                      <span className="block font-display text-lg font-semibold tabular-nums">{f.short(now.net)}</span>
                    </span>
                  }
                />
              </div>
              <ChartLegend items={used.slice(0, 5).map((r) => ({ key: r.method, label: tm(r.method), color: methodMeta[r.method].color, value: f.pct(r.share) }))} />
            </div>
          }
          table={<SimpleTable cols={[cols[0], cols[5], cols[6]]} rows={used} rowKey={(r) => r.method} />}
        />
        <ChartCard
          id="daily"
          title={t("payments.byDay")}
          summary={t("payments.byDaySummary", { days: daily.length })}
          height={300}
          chart={
            <div className="flex h-full flex-col gap-2">
              <ChartLegend items={shown.map((m) => ({ key: m, label: tm(m), color: methodMeta[m].color }))} />
              <div className="relative flex-1">
                <SeriesChart data={daily} x="label" format={f.axisMoney} series={shown.map((m) => ({ key: m, label: tm(m), color: methodMeta[m].color, stack: "p" }))} />
              </div>
            </div>
          }
          table={<SimpleTable cols={[{ key: "d", label: t("col.date"), render: (r: Record<string, number | string>) => String(r.label) }, ...shown.map((m) => ({ key: m, label: tm(m), align: "end" as const, render: (r: Record<string, number | string>) => f.money(Number(r[m])) }))]} rows={daily} rowKey={(r) => String(r.key)} maxHeight={300} />}
        />
      </div>
      <SectionCard title={t("payments.methods")} flush bodyClassName="px-5 pb-5">
        <SimpleTable cols={cols} rows={used} rowKey={(r) => r.method} total={{ method: t("col.total"), count: f.count(now.count), tips: f.money(now.tips), refunds: f.money(-now.refunds), net: f.money(now.net) }} />
      </SectionCard>
    </div>
  );
}
