"use client";

import { ChartPie, Rows3 } from "lucide-react";
import { useTranslations } from "next-intl";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useMemo } from "react";
import { Cell, Pie, PieChart, Tooltip } from "recharts";
import { ChartContainer } from "@/components/ui/chart";
import { Segmented } from "@/components/ui/segmented";
import { byChannel } from "@/features/analytics/breakdowns";
import { ChartTip } from "@/features/reports/ui/chart-tip";
import { channelMeta } from "@/features/reports/ui/meta";
import { useFigures } from "@/features/reports/ui/use-figures";
import { useDashboard } from "../dashboard-data";
import { CardSkeleton, WidgetCard } from "../widget-card";

const VIEWS = ["bar", "donut"] as const;

/** Row C: where the sales come from — a segmented bar (or donut) and the average ticket per channel. */
export function ChannelMix() {
  const t = useTranslations("dashboard.channels");
  const tc = useTranslations("data.channel");
  const f = useFigures();
  const [view, setView] = useQueryState("mix", parseAsStringLiteral(VIEWS).withDefault("bar"));
  const { facts, sum, rangeReady } = useDashboard();
  const rows = useMemo(() => byChannel(facts), [facts]);
  const empty = !sum.net;

  return (
    <WidgetCard
      title={t("title")}
      description={t("description", { orders: f.count(sum.orders) })}
      report="channels"
      loading={!rangeReady}
      skeleton={<CardSkeleton rows={4} />}
      csv={() => [[t("csv.channel"), t("csv.orders"), t("csv.net"), t("csv.share"), t("avgTicket")], ...rows.map((r) => [tc(r.key), r.orders, f.csvMoney(r.net), (r.share * 100).toFixed(1), f.csvMoney(r.avgTicket)])]}
      csvName="channel-mix"
      actions={
        <Segmented
          size="sm"
          label={t("view")}
          value={view}
          onChange={(v) => void setView(v === "bar" ? null : v)}
          options={[
            { value: "bar", label: <Rows3 className="size-3.5" aria-label={t("bar")} /> },
            { value: "donut", label: <ChartPie className="size-3.5" aria-label={t("donut")} /> },
          ]}
        />
      }
    >
      {view === "bar" ? (
        <div className="mb-4 flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={rows.map((r) => `${tc(r.key)} ${f.pct(r.share)}`).join(", ")}>
          {rows
            .filter((r) => r.share > 0)
            .map((r) => (
              <span key={r.key} className="h-full transition-[flex-grow] duration-500 ease-[var(--ease-soft)] first:rounded-s-full last:rounded-e-full" style={{ flexGrow: r.share, background: channelMeta[r.key].color }} />
            ))}
        </div>
      ) : (
        <div className="relative mx-auto mb-3 size-36">
          <ChartContainer config={{}} className="aspect-square h-full w-full">
            <PieChart>
              <Tooltip content={(p) => <ChartTip {...p} rows={(pl) => pl.map((x) => ({ key: String(x.name), name: tc(String(x.name)), value: f.pct(Number(x.payload?.share ?? 0)), color: channelMeta[x.name as keyof typeof channelMeta]?.color }))} />} />
              <Pie data={empty ? [{ key: "none", net: 1 }] : rows.filter((r) => r.net > 0)} dataKey="net" nameKey="key" innerRadius="64%" outerRadius="100%" paddingAngle={empty ? 0 : 2} strokeWidth={0} isAnimationActive={false}>
                {(empty ? [{ key: "none" }] : rows.filter((r) => r.net > 0)).map((r) => (
                  <Cell key={r.key} fill={r.key === "none" ? "var(--muted)" : channelMeta[r.key as keyof typeof channelMeta].color} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
          <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
            <span>
              <span className="block text-[11px] text-muted-foreground">{t("net")}</span>
              <span className="block font-display text-base font-semibold tabular-nums">{f.short(sum.net)}</span>
            </span>
          </div>
        </div>
      )}
      <ul className="flex flex-col gap-2.5">
        {rows.map((r) => {
          const Icon = channelMeta[r.key].icon;
          return (
            <li key={r.key} className="flex items-center gap-2.5 text-sm">
              <span className="grid size-7 shrink-0 place-items-center rounded-md" style={{ background: `color-mix(in oklch, ${channelMeta[r.key].color} 16%, transparent)`, color: channelMeta[r.key].color }}>
                <Icon className="size-3.5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{tc(r.key)}</span>
                <span className="block text-[11px] text-muted-foreground tabular-nums">
                  {t("ordersShort", { count: r.orders })} · {t("avgTicketShort", { value: f.money(r.avgTicket) })}
                </span>
              </span>
              <span className="text-end">
                <span className="block font-semibold tabular-nums">{f.pct(r.share)}</span>
                <span className="block text-[11px] text-muted-foreground tabular-nums">{f.short(r.net)}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </WidgetCard>
  );
}
