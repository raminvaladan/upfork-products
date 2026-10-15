"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { SectionCard } from "@/components/domain/section-card";
import { byStaff, type StaffStat } from "@/features/analytics/breakdowns";
import { change } from "@/features/analytics/summary";
import { useL } from "@/hooks/use-format";
import { useDb } from "@/store/hooks";
import { useRegisterExport, useReport } from "../report-data";
import { ChartCard } from "../ui/chart-card";
import { RankChart } from "../ui/charts";
import { SimpleTable, tableCsv, type Col } from "../ui/simple-table";
import { StatStrip } from "../ui/stat-strip";
import { useFigures } from "../ui/use-figures";

export function StaffReport() {
  const t = useTranslations("reports");
  const f = useFigures();
  const l = useL();
  const { facts, sum, cmpSum, vs } = useReport();
  const staff = useDb((d) => d.staff);
  const roles = useDb((d) => d.roles);
  const rows = useMemo(() => byStaff(facts), [facts]);
  const voids = rows.reduce((a, r) => a + r.voids, 0);
  const voidValue = rows.reduce((a, r) => a + r.voidValue, 0);
  const top = rows[0];
  const name = (id: string) => l.name(staff[id]) || id;
  const role = (id: string) => l.t(roles[staff[id]?.roleId ?? ""]?.name);

  const cols: Col<StaffStat>[] = [
    {
      key: "name",
      label: t("col.staff"),
      render: (r) => (
        <span className="flex items-center gap-2.5">
          <PersonAvatar name={name(r.staffId)} seed={r.staffId} size="sm" />
          <span className="font-medium">{name(r.staffId)}</span>
        </span>
      ),
      value: (r) => name(r.staffId),
    },
    { key: "role", label: t("col.role"), render: (r) => <span className="text-muted-foreground">{role(r.staffId)}</span>, value: (r) => role(r.staffId) },
    { key: "orders", label: t("col.orders"), align: "end", render: (r) => f.count(r.orders), value: (r) => r.orders },
    { key: "covers", label: t("col.covers"), align: "end", render: (r) => f.count(r.covers), value: (r) => r.covers },
    { key: "net", label: t("col.net"), align: "end", render: (r) => <span className="font-semibold">{f.money(r.net)}</span>, value: (r) => f.csvMoney(r.net) },
    { key: "ticket", label: t("col.avgTicket"), align: "end", render: (r) => f.money(r.avgTicket), value: (r) => f.csvMoney(r.avgTicket) },
    { key: "tips", label: t("col.tips"), align: "end", render: (r) => f.money(r.tips), value: (r) => f.csvMoney(r.tips) },
    { key: "tipRate", label: t("col.tipRate"), align: "end", render: (r) => (r.net ? f.pct(r.tips / r.net, 1) : "—"), value: (r) => (r.net ? ((r.tips / r.net) * 100).toFixed(1) : "") },
    { key: "voids", label: t("col.voids"), align: "end", render: (r) => (r.voids ? <span className="text-destructive-ink">{f.count(r.voids)}</span> : "—"), value: (r) => r.voids },
  ];
  useRegisterExport(() => tableCsv(cols, rows));

  return (
    <div className="space-y-4">
      <StatStrip
        vs={vs}
        stats={[
          { key: "top", label: t("staff.stats.top"), value: top ? name(top.staffId) : "—", hint: top ? f.money(top.net) : undefined },
          { key: "ticket", label: t("staff.stats.ticket"), value: f.money(sum.avgTicket), delta: cmpSum ? change(sum.avgTicket, cmpSum.avgTicket) : undefined },
          { key: "tips", label: t("staff.stats.tips"), value: f.short(sum.tips), delta: cmpSum ? change(sum.tips, cmpSum.tips) : undefined },
          { key: "voids", label: t("staff.stats.voids"), value: f.count(voids), hint: voids ? f.money(voidValue) : t("staff.stats.noVoids") },
        ]}
      />
      <ChartCard
        id="people"
        title={t("staff.chart")}
        summary={t("staff.chartSummary", { name: top ? name(top.staffId) : "—", amount: f.money(top?.net ?? 0) })}
        height={Math.max(240, rows.length * 34)}
        chart={<RankChart data={rows} label={(r) => name(r.staffId)} value={(r) => r.net} color={(r) => (staff[r.staffId]?.roleId === "role-waiter" ? "var(--chart-1)" : "var(--chart-2)")} format={f.axisMoney} nameWidth={130} />}
        table={<SimpleTable cols={[cols[0], cols[4]]} rows={rows} rowKey={(r) => r.staffId} />}
      />
      <SectionCard title={t("staff.table")} description={t("staff.tableHint")} flush bodyClassName="px-5 pb-5">
        <SimpleTable cols={cols} rows={rows} rowKey={(r) => r.staffId} initialSort={{ key: "net", desc: true }} total={{ name: t("col.total"), orders: f.count(sum.orders), covers: f.count(sum.covers), net: f.money(sum.net), tips: f.money(sum.tips), voids: f.count(voids) }} />
      </SectionCard>
    </div>
  );
}
