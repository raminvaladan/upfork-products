"use client";

import { useLocale, useTranslations } from "next-intl";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useMemo } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ReferenceArea, ReferenceLine, Tooltip, XAxis, YAxis } from "recharts";
import { ChartContainer } from "@/components/ui/chart";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { useCompareLabel } from "@/features/analytics/use-compare-label";
import { rangeDays } from "@/lib/ranges";
import { minutesOfDay } from "@/lib/time";
import { axisTick, ChartTip, rtlAxis } from "@/features/reports/ui/chart-tip";
import { useFigures } from "@/features/reports/ui/use-figures";
import { useDashboard } from "../dashboard-data";
import { WidgetCard } from "../widget-card";
import { buildPulse, slotStart, slotTime, type PulseMetric } from "./pulse-data";

const METRICS = ["sales", "orders", "covers"] as const;
const config = { today: { color: "var(--chart-1)" }, compare: { color: "var(--muted-foreground)" }, projection: { color: "var(--chart-1)" } };

/** Row B: the day's rhythm in half hours, against the comparison, with the rushes and a projection to close. */
export function SalesPulse() {
  const t = useTranslations("dashboard.pulse");
  const f = useFigures();
  const rtl = useLocale() === "fa";
  const [metric, setMetric] = useQueryState("pulse", parseAsStringLiteral(METRICS).withDefault("sales"));
  const { rs, facts, cmpFullFacts, rangeReady } = useDashboard();
  const vs = useCompareLabel(rs);
  const days = rangeDays(rs.range);
  const pulse = useMemo(
    () =>
      buildPulse({
        facts,
        compare: cmpFullFacts,
        metric,
        days,
        compareDays: rs.compareFull ? rangeDays(rs.compareFull) : 1,
        liveMinute: rs.live && days === 1 ? minutesOfDay(rs.now) : undefined,
      }),
    [facts, cmpFullFacts, metric, days, rs.compareFull, rs.live, rs.now],
  );
  const val = (v: number) => (metric === "sales" ? f.money(v) : days > 1 ? f.one(v) : f.count(v));
  const time = (i: number) => f.fmt.digits(slotTime(slotStart(i)));
  const ticks = pulse.points.filter((p) => p.i % 4 === 0).map((p) => p.i);
  const axis = rtlAxis(rtl);
  const todayLabel = days > 1 ? t("averageDay") : rs.live ? t("today") : f.fmt.date(rs.range.from, "monthDay");

  return (
    <WidgetCard
      title={t("title")}
      description={days > 1 ? t("descriptionRange") : t("description")}
      report="sales-by-time"
      loading={!rangeReady}
      skeleton={<Skeleton className="min-h-64 flex-1" />}
      csv={() => [[t("csv.time"), todayLabel, vs || "", t("projected")], ...pulse.points.map((p) => [slotTime(slotStart(p.i)), p.today ?? "", p.compare ?? "", p.projection ?? ""])]}
      csvName="sales-pulse"
      actions={
        <Segmented
          size="sm"
          label={t("metric")}
          value={metric}
          onChange={(v) => void setMetric(v === "sales" ? null : v)}
          options={METRICS.map((m) => ({ value: m as PulseMetric, label: t(`metrics.${m}`) }))}
        />
      }
    >
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <Legend color="var(--chart-1)">{todayLabel}</Legend>
        {pulse.hasCompare ? (
          <Legend color="var(--muted-foreground)" dashed>
            {vs}
          </Legend>
        ) : null}
        {pulse.projectedTotal !== undefined ? (
          <Legend color="var(--chart-1)" dotted>
            {t("projected")}
          </Legend>
        ) : null}
        {pulse.projectedTotal !== undefined ? (
          <span className="ms-auto font-medium text-foreground tabular-nums">{t("projectedClose", { value: val(pulse.projectedTotal) })}</span>
        ) : null}
      </div>
      <figure className="relative min-h-60 flex-1" aria-label={t("aria", { total: val(pulse.total) })}>
        <ChartContainer config={config} className="absolute inset-0 aspect-auto h-full w-full">
          <ComposedChart data={pulse.points} margin={{ top: 22, right: 6, left: 6, bottom: 0 }}>
            <defs>
              <linearGradient id="pulse-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.32} />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 4" stroke="var(--border)" />
            {pulse.peaks.map((p) => (
              <ReferenceArea
                key={p.meal}
                x1={(p.from - slotStart(0)) / 30}
                x2={Math.min(pulse.points.length - 1, (p.to - slotStart(0)) / 30)}
                fill="var(--chart-1)"
                fillOpacity={0.07}
                strokeOpacity={0}
                label={{ value: t(`rush.${p.meal}`, { from: f.fmt.digits(slotTime(p.from)), to: f.fmt.digits(slotTime(p.to)) }), position: "insideTop", fill: "var(--primary-ink)", fontSize: 11, fontWeight: 500, dy: -18 }}
              />
            ))}
            <XAxis dataKey="i" type="number" domain={[0, pulse.points.length - 1]} ticks={ticks} tickFormatter={time} tickLine={false} axisLine={false} tick={axisTick} {...axis.x} />
            <YAxis tickFormatter={(v: number) => (metric === "sales" ? f.axisMoney(v) : f.count(v))} tickLine={false} axisLine={false} tick={axisTick} width={metric === "sales" ? 52 : 32} {...axis.y} />
            <Tooltip
              cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
              content={(p) => (
                <ChartTip
                  {...p}
                  title={(label) => `${time(Number(label))}–${time(Number(label) + 1)}`}
                  rows={(payload) =>
                    payload
                      .filter((x) => x.value !== undefined && x.value !== null && !(x.dataKey === "projection" && payload.some((y) => y.dataKey === "today" && y.value !== undefined)))
                      .map((x) => ({
                        key: String(x.dataKey),
                        name: x.dataKey === "today" ? todayLabel : x.dataKey === "compare" ? vs : t("projected"),
                        value: val(Number(x.value)),
                        color: x.dataKey === "compare" ? "var(--muted-foreground)" : "var(--chart-1)",
                        dashed: x.dataKey !== "today",
                      }))
                  }
                />
              )}
            />
            {pulse.hasCompare ? <Line dataKey="compare" type="monotone" stroke="var(--muted-foreground)" strokeOpacity={0.7} strokeWidth={1.5} strokeDasharray="5 4" dot={false} isAnimationActive={false} /> : null}
            <Area dataKey="today" type="monotone" stroke="var(--chart-1)" strokeWidth={2.25} fill="url(#pulse-fill)" dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }} isAnimationActive={false} connectNulls={false} />
            <Line dataKey="projection" type="monotone" stroke="var(--chart-1)" strokeWidth={2} strokeDasharray="1 5" strokeLinecap="round" dot={false} isAnimationActive={false} />
            {pulse.nowSlot !== undefined ? (
              <ReferenceLine x={pulse.nowSlot} stroke="var(--foreground)" strokeOpacity={0.55} strokeDasharray="2 3" label={{ value: t("now"), position: "insideTopLeft", fill: "var(--foreground)", fontSize: 11, fontWeight: 600 }} />
            ) : null}
          </ComposedChart>
        </ChartContainer>
      </figure>
    </WidgetCard>
  );
}

function Legend({ color, dashed, dotted, children }: { color: string; dashed?: boolean; dotted?: boolean; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg width="16" height="8" aria-hidden className="shrink-0">
        <line x1="1" y1="4" x2="15" y2="4" stroke={color} strokeWidth={dotted ? 2.5 : 2} strokeDasharray={dashed ? "4 3" : dotted ? "0.5 4" : undefined} strokeLinecap="round" />
      </svg>
      {children}
    </span>
  );
}
