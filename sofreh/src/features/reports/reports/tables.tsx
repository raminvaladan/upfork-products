"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { SectionCard } from "@/components/domain/section-card";
import { byTable, byZone, type TableStat, type ZoneStat } from "@/features/analytics/breakdowns";
import { daysOf } from "@/features/analytics/series";
import { change } from "@/features/analytics/summary";
import { useL } from "@/hooks/use-format";
import type { Range } from "@/lib/ranges";
import { hhmmToMinutes } from "@/lib/time";
import type { Settings } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { useRegisterExport, useReport } from "../report-data";
import { ChartCard } from "../ui/chart-card";
import { ChartLegend, SeriesChart } from "../ui/charts";
import { SimpleTable, tableCsv, type Col } from "../ui/simple-table";
import { StatStrip } from "../ui/stat-strip";
import { useFigures } from "../ui/use-figures";

/** Hours the room was open in a range (opening hours per weekday; today counts only up to now). */
export function openHoursIn(range: Range, hours: Settings["hours"], now: number): number {
  let total = 0;
  for (const d of daysOf(range)) {
    const day = hours.find((h) => h.day === new Date(d).getDay());
    for (const r of day?.ranges ?? []) {
      const from = hhmmToMinutes(r.from);
      let to = hhmmToMinutes(r.to);
      if (to <= from) to += 24 * 60;
      const start = d + from * 60_000;
      const end = Math.min(d + to * 60_000, Math.max(start, now));
      total += Math.max(0, end - start) / 3_600_000;
    }
  }
  return total;
}

type TRow = TableStat & { code: string; zone: string; seats: number };

export function TablesReport() {
  const t = useTranslations("reports");
  const f = useFigures();
  const l = useL();
  const { facts, cmpFacts, sum, cmpSum, rs, vs } = useReport();
  const tables = useDb((d) => d.tables);
  const zones = useDb((d) => d.zones);
  const hours = useDb((d) => d.settings.hours);
  const open = useMemo(() => openHoursIn(rs.range, hours, rs.now), [rs.range, hours, rs.now]);
  const tableStats = useMemo(() => byTable(facts), [facts]);
  const zoneRows = useMemo(() => byZone(tableStats, tables, zones, open).filter((z) => z.tables), [tableStats, tables, zones, open]);
  const prevTurn = useMemo(() => {
    if (!cmpFacts) return undefined;
    const list = cmpFacts.filter((x) => x.turn !== undefined);
    return list.length ? list.reduce((a, x) => a + x.turn!, 0) / list.length : undefined;
  }, [cmpFacts]);
  const turned = facts.filter((x) => x.turn !== undefined);
  const turn = turned.length ? turned.reduce((a, x) => a + x.turn!, 0) / turned.length : 0;
  const seats = zoneRows.reduce((a, z) => a + z.seats, 0);
  const dineNet = zoneRows.reduce((a, z) => a + z.net, 0);
  const perSeatHour = seats && open ? dineNet / (seats * open) : 0;
  const parties = facts.filter((x) => x.covers > 0 && x.kind !== "cancelled");
  const party = parties.length ? parties.reduce((a, x) => a + x.covers, 0) / parties.length : 0;
  const zoneName = (id: string) => l.t(zones[id]?.name);

  const rows: TRow[] = tableStats
    .map((s) => ({ ...s, code: tables[s.tableId]?.code ?? s.tableId, zone: zoneName(tables[s.tableId]?.zoneId ?? ""), seats: tables[s.tableId]?.seats ?? 0 }))
    .sort((a, b) => a.code.localeCompare(b.code));
  const cols: Col<TRow>[] = [
    { key: "code", label: t("col.table"), render: (r) => <span className="font-mono font-medium">{f.fmt.digits(r.code)}</span>, value: (r) => r.code },
    { key: "zone", label: t("col.zone"), render: (r) => <span className="text-muted-foreground">{r.zone}</span>, value: (r) => r.zone },
    { key: "seats", label: t("col.seats"), align: "end", render: (r) => f.count(r.seats), value: (r) => r.seats },
    { key: "orders", label: t("col.parties"), align: "end", render: (r) => f.count(r.orders), value: (r) => r.orders },
    { key: "covers", label: t("col.covers"), align: "end", render: (r) => f.count(r.covers), value: (r) => r.covers },
    { key: "turn", label: t("col.turn"), align: "end", render: (r) => f.minutes(r.turnAvg), value: (r) => Math.round(r.turnAvg) },
    { key: "net", label: t("col.net"), align: "end", render: (r) => f.money(r.net), value: (r) => f.csvMoney(r.net) },
    { key: "seat", label: t("col.perSeatHour"), align: "end", render: (r) => f.money(r.seats && open ? r.net / (r.seats * open) : 0), value: (r) => f.csvMoney(r.seats && open ? r.net / (r.seats * open) : 0) },
  ];
  useRegisterExport(() => tableCsv(cols, rows));
  const zoneCols: Col<ZoneStat>[] = [
    { key: "zone", label: t("col.zone"), render: (z) => <span className="font-medium">{zoneName(z.zoneId)}</span>, value: (z) => zoneName(z.zoneId) },
    { key: "tables", label: t("col.tables"), align: "end", render: (z) => f.count(z.tables), value: (z) => z.tables },
    { key: "seats", label: t("col.seats"), align: "end", render: (z) => f.count(z.seats), value: (z) => z.seats },
    { key: "covers", label: t("col.covers"), align: "end", render: (z) => f.count(z.covers), value: (z) => z.covers },
    { key: "turn", label: t("col.turn"), align: "end", render: (z) => f.minutes(z.turnAvg), value: (z) => z.turnAvg },
    { key: "net", label: t("col.net"), align: "end", render: (z) => f.money(z.net), value: (z) => z.net },
    { key: "psh", label: t("col.perSeatHour"), align: "end", render: (z) => <span className="font-semibold">{f.money(z.perSeatHour)}</span>, value: (z) => z.perSeatHour },
  ];
  const chartRows = zoneRows.map((z) => ({ label: zoneName(z.zoneId), turn: Math.round(z.turnAvg), psh: z.perSeatHour }));

  return (
    <div className="space-y-4">
      <StatStrip
        vs={vs}
        stats={[
          { key: "turn", label: t("tables.stats.turn"), value: f.minutes(turn), delta: prevTurn ? change(turn, prevTurn) : undefined, invert: true },
          { key: "psh", label: t("tables.stats.perSeatHour"), value: f.money(perSeatHour), hint: t("tables.stats.openHours", { hours: f.count(open) }) },
          { key: "covers", label: t("tables.stats.covers"), value: f.count(sum.covers), delta: cmpSum ? change(sum.covers, cmpSum.covers) : undefined },
          { key: "party", label: t("tables.stats.party"), value: f.one(party) },
        ]}
      />
      <ChartCard
        id="zones"
        title={t("tables.byZone")}
        description={t("tables.byZoneHint")}
        summary={t("tables.byZoneSummary", { list: zoneRows.map((z) => `${zoneName(z.zoneId)} ${f.minutes(z.turnAvg)}, ${f.money(z.perSeatHour)}`).join("; ") })}
        height={280}
        chart={
          <div className="flex h-full flex-col gap-2">
            <ChartLegend items={[{ key: "t", label: t("col.turn"), color: "var(--chart-2)" }, { key: "p", label: t("col.perSeatHour"), color: "var(--chart-1)" }]} />
            <div className="relative flex-1">
              <SeriesChart data={chartRows} x="label" tickEvery={0} barSize={56} format={(v) => f.minutes(v)} rightFormat={f.axisMoney} series={[{ key: "turn", label: t("col.turn"), color: "var(--chart-2)" }, { key: "psh", label: t("col.perSeatHour"), color: "var(--chart-1)", kind: "line", axis: "right" }]} />
            </div>
          </div>
        }
        table={<SimpleTable cols={zoneCols} rows={zoneRows} rowKey={(z) => z.zoneId} />}
      />
      <SectionCard title={t("tables.zones")} flush bodyClassName="px-5 pb-5">
        <SimpleTable cols={zoneCols} rows={zoneRows} rowKey={(z) => z.zoneId} />
      </SectionCard>
      <SectionCard title={t("tables.tables")} description={t("tables.tablesHint")} flush bodyClassName="px-5 pb-5">
        <SimpleTable cols={cols} rows={rows} rowKey={(r) => r.tableId} maxHeight={480} />
      </SectionCard>
    </div>
  );
}
