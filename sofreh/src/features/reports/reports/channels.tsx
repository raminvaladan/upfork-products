"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { SectionCard } from "@/components/domain/section-card";
import { byChannel, byPlatform, bySource, CHANNELS, type GroupStat } from "@/features/analytics/breakdowns";
import { daysOf } from "@/features/analytics/series";
import { change } from "@/features/analytics/summary";
import { dateKey } from "@/lib/time";
import type { Channel } from "@/mock/types";
import { useRegisterExport, useReport } from "../report-data";
import { ChartCard } from "../ui/chart-card";
import { ChartLegend, SeriesChart } from "../ui/charts";
import { channelMeta, sourceMeta } from "../ui/meta";
import { SimpleTable, tableCsv, type Col } from "../ui/simple-table";
import { StatStrip } from "../ui/stat-strip";
import { useFigures } from "../ui/use-figures";

export function ChannelsReport() {
  const t = useTranslations("reports");
  const tc = useTranslations("data.channel");
  const ts = useTranslations("data.orderSource");
  const f = useFigures();
  const { facts, cmpFacts, rs, vs } = useReport();
  const rows = useMemo(() => byChannel(facts), [facts]);
  const before = useMemo(() => (cmpFacts ? new Map(byChannel(cmpFacts).map((g) => [g.key, g])) : null), [cmpFacts]);
  const sources = useMemo(() => bySource(facts).filter((s) => s.orders), [facts]);
  const platforms = useMemo(() => byPlatform(facts).filter((s) => s.orders), [facts]);
  const daily = useMemo(() => {
    const days = daysOf(rs.range).map((t0) => ({ key: dateKey(t0), t: t0, label: f.fmt.date(t0, "monthDay"), dine_in: 0, takeaway: 0, delivery: 0, qr: 0 }));
    const at = new Map(days.map((d) => [d.key, d]));
    for (const x of facts) if (x.kind === "done") at.get(x.day)![x.channel] += x.net;
    return days;
  }, [facts, rs.range, f.fmt]);

  const cols: Col<GroupStat<Channel>>[] = [
    {
      key: "channel",
      label: t("col.channel"),
      render: (r) => {
        const M = channelMeta[r.key];
        return (
          <span className="inline-flex items-center gap-2 font-medium">
            <M.icon className="size-4" style={{ color: M.color }} />
            {tc(r.key)}
          </span>
        );
      },
      value: (r) => tc(r.key),
    },
    { key: "orders", label: t("col.orders"), align: "end", render: (r) => f.count(r.orders), value: (r) => r.orders },
    { key: "covers", label: t("col.covers"), align: "end", render: (r) => f.count(r.covers), value: (r) => r.covers },
    { key: "net", label: t("col.net"), align: "end", render: (r) => f.money(r.net), value: (r) => f.csvMoney(r.net) },
    { key: "ticket", label: t("col.avgTicket"), align: "end", render: (r) => f.money(r.avgTicket), value: (r) => f.csvMoney(r.avgTicket) },
    { key: "share", label: t("col.share"), align: "end", render: (r) => f.pct(r.share, 1), value: (r) => (r.share * 100).toFixed(1) },
  ];
  useRegisterExport(() => tableCsv(cols, rows));
  const groupCols = (label: string, name: (k: string) => string): Col<GroupStat<string>>[] => [
    { key: "k", label, render: (r) => name(r.key), value: (r) => name(r.key) },
    { key: "orders", label: t("col.orders"), align: "end", render: (r) => f.count(r.orders), value: (r) => r.orders },
    { key: "net", label: t("col.net"), align: "end", render: (r) => f.money(r.net), value: (r) => r.net },
    { key: "ticket", label: t("col.avgTicket"), align: "end", render: (r) => f.money(r.avgTicket), value: (r) => r.avgTicket },
    { key: "share", label: t("col.share"), align: "end", render: (r) => f.pct(r.share, 1), value: (r) => r.share },
  ];

  return (
    <div className="space-y-4">
      <StatStrip
        vs={vs}
        stats={rows.map((r) => ({ key: r.key, label: tc(r.key), value: f.short(r.net), delta: before ? change(r.net, before.get(r.key)?.net) : undefined, hint: before ? undefined : t("channels.share", { share: f.pct(r.share) }) }))}
      />
      <ChartCard
        id="byday"
        title={t("channels.byDay")}
        description={t("channels.byDayHint")}
        summary={t("channels.summary", { channels: rows.map((r) => `${tc(r.key)} ${f.pct(r.share)}`).join(", ") })}
        height={300}
        chart={
          <div className="flex h-full flex-col gap-2">
            <ChartLegend items={CHANNELS.map((c) => ({ key: c, label: tc(c), color: channelMeta[c].color }))} />
            <div className="relative flex-1">
              <SeriesChart data={daily} x="label" format={f.axisMoney} series={CHANNELS.map((c) => ({ key: c, label: tc(c), color: channelMeta[c].color, stack: "c" }))} />
            </div>
          </div>
        }
        table={<SimpleTable cols={cols} rows={rows} rowKey={(r) => r.key} />}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title={t("channels.sources")} description={t("channels.sourcesHint")} flush bodyClassName="px-5 pb-5">
          <div className="mb-3 flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-muted">
            {sources.map((s) => (
              <span key={s.key} className="h-full first:rounded-s-full last:rounded-e-full" style={{ flexGrow: s.share, background: sourceMeta[s.key].color }} />
            ))}
          </div>
          <SimpleTable cols={groupCols(t("col.source"), (k) => ts(k as "pos"))} rows={sources} rowKey={(r) => r.key} />
        </SectionCard>
        <SectionCard title={t("channels.platforms")} description={t("channels.platformsHint")} flush bodyClassName="px-5 pb-5">
          {platforms.length ? <SimpleTable cols={groupCols(t("col.platform"), (k) => (k.startsWith("Delivery platform ") ? t("channels.platformName", { letter: k.slice(-1) }) : k))} rows={platforms} rowKey={(r) => r.key} /> : <p className="py-8 text-center text-sm text-muted-foreground">{t("channels.noPlatforms")}</p>}
        </SectionCard>
      </div>
    </div>
  );
}
