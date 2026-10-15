"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { SectionCard } from "@/components/domain/section-card";
import { cohorts, firstVisits, guestMix, topGuests, type GuestStat } from "@/features/analytics/customers";
import { change } from "@/features/analytics/summary";
import { useMonthKey } from "@/features/analytics/use-analytics";
import { useL } from "@/hooks/use-format";
import { useRouter } from "@/i18n/navigation";
import { useDb } from "@/store/hooks";
import { useRegisterExport, useReport } from "../report-data";
import { ChartCard } from "../ui/chart-card";
import { ChartLegend, DonutChart } from "../ui/charts";
import { SimpleTable, tableCsv, type Col } from "../ui/simple-table";
import { StatStrip } from "../ui/stat-strip";
import { useFigures } from "../ui/use-figures";

export function CustomersReport() {
  const t = useTranslations("reports");
  const tt = useTranslations("data.tier");
  const f = useFigures();
  const l = useL();
  const router = useRouter();
  const { facts, cmpFacts, idx, rs, vs } = useReport();
  const customers = useDb((d) => d.customers);
  const { monthKey, calendar } = useMonthKey();
  const first = useMemo(() => firstVisits(idx), [idx]);
  const mix = useMemo(() => guestMix(facts, first, rs.range), [facts, first, rs.range]);
  const before = useMemo(() => (cmpFacts && rs.compare ? guestMix(cmpFacts, first, rs.compare) : null), [cmpFacts, first, rs.compare]);
  const top = useMemo(() => topGuests(facts, 12), [facts]);
  const groups = useMemo(() => cohorts(idx, monthKey, calendar).slice(-6), [idx, monthKey, calendar]);
  const width = groups.length ? groups[0].retention.length : 0;
  const known = mix.newGuests + mix.returning;
  const known0 = before ? before.newGuests + before.returning : undefined;

  const cols: Col<GuestStat>[] = [
    {
      key: "name",
      label: t("col.guest"),
      render: (g) => (
        <span className="flex items-center gap-2.5">
          <PersonAvatar name={l.name(customers[g.customerId])} seed={g.customerId} size="sm" />
          <span className="font-medium">{l.name(customers[g.customerId])}</span>
        </span>
      ),
      value: (g) => customers[g.customerId]?.name ?? g.customerId,
    },
    { key: "tier", label: t("col.tier"), render: (g) => <span className="text-muted-foreground">{customers[g.customerId] ? tt(customers[g.customerId].tier) : "—"}</span>, value: (g) => customers[g.customerId]?.tier ?? "" },
    { key: "orders", label: t("col.visits"), align: "end", render: (g) => f.count(g.orders), value: (g) => g.orders },
    { key: "net", label: t("col.spent"), align: "end", render: (g) => <span className="font-semibold">{f.money(g.net)}</span>, value: (g) => f.csvMoney(g.net) },
    { key: "ticket", label: t("col.avgTicket"), align: "end", render: (g) => f.money(g.avgTicket), value: (g) => f.csvMoney(g.avgTicket) },
    { key: "last", label: t("col.lastVisit"), align: "end", render: (g) => f.fmt.date(g.lastT, "monthDay"), value: (g) => g.lastT },
  ];
  useRegisterExport(() => tableCsv(cols, top));
  const mixRows = [
    { key: "new", label: t("customers.new"), value: mix.newOrders, net: mix.newNet, color: "var(--chart-1)" },
    { key: "returning", label: t("customers.returning"), value: mix.returningOrders, net: mix.returningNet, color: "var(--chart-2)" },
    { key: "anon", label: t("customers.anonymous"), value: mix.anonymousOrders, net: mix.anonymousNet, color: "var(--muted-foreground)" },
  ];
  const allOrders = mixRows.reduce((a, r) => a + r.value, 0) || 1;

  return (
    <div className="space-y-4">
      <StatStrip
        vs={vs}
        stats={[
          { key: "known", label: t("customers.stats.known"), value: f.count(known), delta: known0 !== undefined ? change(known, known0) : undefined },
          { key: "new", label: t("customers.stats.new"), value: f.count(mix.newGuests), delta: before ? change(mix.newGuests, before.newGuests) : undefined },
          { key: "returning", label: t("customers.stats.returning"), value: f.pct(known ? mix.returning / known : 0), hint: t("customers.stats.returningHint", { count: f.count(mix.returning) }) },
          { key: "identified", label: t("customers.stats.identified"), value: f.pct((mix.newOrders + mix.returningOrders) / allOrders), hint: t("customers.stats.identifiedHint") },
        ]}
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <ChartCard
          id="mix"
          title={t("customers.mix")}
          description={t("customers.mixHint")}
          summary={t("customers.mixSummary", { list: mixRows.map((r) => `${r.label} ${f.pct(r.value / allOrders)}`).join(", ") })}
          height={300}
          chart={
            <div className="flex h-full flex-col items-center gap-3">
              <div className="relative min-h-0 w-full flex-1">
                <DonutChart data={mixRows} format={f.count} center={<span className="font-display text-lg font-semibold tabular-nums">{f.count(allOrders)}</span>} />
              </div>
              <ChartLegend items={mixRows.map((r) => ({ key: r.key, label: r.label, color: r.color, value: f.pct(r.value / allOrders) }))} />
            </div>
          }
          table={<SimpleTable cols={[{ key: "l", label: t("col.guests"), render: (r: (typeof mixRows)[number]) => r.label }, { key: "o", label: t("col.orders"), align: "end", render: (r) => f.count(r.value) }, { key: "n", label: t("col.net"), align: "end", render: (r) => f.money(r.net) }]} rows={mixRows} rowKey={(r) => r.key} />}
        />
        <SectionCard title={t("customers.cohorts")} description={t("customers.cohortsHint")} className="min-w-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-max border-separate border-spacing-1 text-xs tabular-nums">
              <caption className="sr-only">{t("customers.cohorts")}</caption>
              <thead>
                <tr className="text-muted-foreground">
                  <th scope="col" className="pe-2 text-start font-medium">{t("col.cohort")}</th>
                  <th scope="col" className="pe-2 text-end font-medium">{t("col.size")}</th>
                  {Array.from({ length: width }, (_, k) => (
                    <th key={k} scope="col" className="min-w-14 text-center font-medium">
                      {t("customers.month", { n: f.count(k) })}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {groups.map((g) => (
                  <tr key={g.key}>
                    <th scope="row" className="pe-2 text-start font-medium whitespace-nowrap">{f.fmt.date(g.t, "monthYear")}</th>
                    <td className="pe-2 text-end text-muted-foreground">{f.count(g.size)}</td>
                    {Array.from({ length: width }, (_, k) => {
                      const v = g.retention[k];
                      return v === undefined ? (
                        <td key={k} />
                      ) : (
                        <td key={k} className="h-9 rounded-md text-center font-medium" style={{ background: `color-mix(in oklch, var(--chart-1) ${Math.round(8 + v * 80)}%, var(--muted))`, color: v > 0.5 ? "var(--primary-foreground)" : undefined }}>
                          {f.pct(v)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">{t("customers.cohortsNote")}</p>
        </SectionCard>
      </div>
      <SectionCard title={t("customers.top")} description={t("customers.topHint")} flush bodyClassName="px-5 pb-5">
        <SimpleTable cols={cols} rows={top} rowKey={(g) => g.customerId} onRowClick={(g) => router.push(`/customers/${g.customerId}`)} />
      </SectionCard>
    </div>
  );
}
