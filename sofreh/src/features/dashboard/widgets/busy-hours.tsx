"use client";

import { Users } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { factsIn } from "@/features/analytics/facts";
import { weekdayHourGrid } from "@/features/analytics/series";
import { Heatmap, HeatLegend } from "@/features/reports/ui/heatmap";
import { useFigures } from "@/features/reports/ui/use-figures";
import { DAY } from "@/lib/time";
import type { Db } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { useDashboard } from "../dashboard-data";
import { WidgetCard } from "../widget-card";

export const BUSY_HOURS = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];

/** Waiters scheduled during hour `h` on weekday `w`, averaged over the published weeks. */
export function serversOn(schedule: Db["schedule"], w: number, h: number): number {
  const byDate = new Map<string, number>();
  for (const s of Object.values(schedule)) {
    if (s.roleId !== "role-waiter") continue;
    const start = new Date(s.start);
    if (start.getDay() !== w) continue;
    const key = start.toDateString();
    const from = start.getHours() + start.getMinutes() / 60;
    const end = new Date(s.end);
    const to = end.getHours() + end.getMinutes() / 60 + (end.getDate() !== start.getDate() ? 24 : 0);
    byDate.set(key, (byDate.get(key) ?? 0) + (from <= h && to >= h + 1 ? 1 : 0));
  }
  return byDate.size ? [...byDate.values()].reduce((a, b) => a + b, 0) / byDate.size : 0;
}

/** Row D: weekday × hour heatmap of orders on the saffron scale, with a staffing hint for the peak. */
export function BusyHours() {
  const t = useTranslations("dashboard.busy");
  const f = useFigures();
  const locale = useLocale() as "en" | "fa";
  const { rs, idx, historyReady } = useDashboard();
  const weekStart = useDb((d) => d.settings.weekStart[locale]);
  const schedule = useDb((d) => d.schedule);
  const long = rs.range.to - rs.range.from >= 7 * DAY - 3_600_000;
  const range = useMemo(() => (long ? rs.range : { from: rs.range.to - 28 * DAY, to: rs.range.to }), [long, rs.range]);
  const grid = useMemo(() => weekdayHourGrid(factsIn(idx, range), range, BUSY_HOURS), [idx, range]);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => (weekStart + i) % 7), [weekStart]);
  const dayName = (w: number, style: "weekday" | "weekdayShort") => f.fmt.date(new Date(2026, 0, 4 + w), style); // 4 Jan 2026 is a Sunday
  const cell = (r: number, c: number) => grid.cells[days[r] * BUSY_HOURS.length + c];

  const hint = useMemo(() => {
    let peak = grid.cells[0];
    for (const c of grid.cells) if (c.orders > (peak?.orders ?? 0)) peak = c;
    if (!peak?.orders) return null;
    const servers = serversOn(schedule, peak.weekday, peak.hour);
    const loads = grid.cells.filter((c) => c.orders >= 1).map((c) => ({ c, s: serversOn(schedule, c.weekday, c.hour) })).filter((x) => x.s > 0);
    const avg = loads.length ? loads.reduce((a, x) => a + x.c.orders / x.s, 0) / loads.length : 0;
    const perServer = servers ? peak.orders / servers : peak.orders;
    return { peak, servers, perServer, stretched: !servers || perServer > avg * 1.4 };
  }, [grid, schedule]);

  const time = (h: number) => f.fmt.digits(`${String(h).padStart(2, "0")}:00`);
  return (
    <WidgetCard
      title={t("title")}
      description={long ? t("descriptionRange") : t("description")}
      report="sales-by-time"
      loading={!historyReady}
      skeleton={<Skeleton className="min-h-56 flex-1" />}
      csv={() => [[t("csv.day"), ...BUSY_HOURS.map((h) => `${h}:00`)], ...days.map((w, r) => [dayName(w, "weekday"), ...BUSY_HOURS.map((_, c) => cell(r, c).orders.toFixed(1))])]}
      csvName="busy-hours"
      footer={
        hint ? (
          <p className="flex items-start gap-2 text-[0.8125rem] text-muted-foreground">
            <Users className="mt-0.5 size-4 shrink-0 text-primary-ink" />
            <span>
              {t("peak", { day: dayName(hint.peak.weekday, "weekday"), time: time(hint.peak.hour), orders: f.count(hint.peak.orders) })}{" "}
              {hint.servers ? t("servers", { count: Math.round(hint.servers), load: f.count(hint.perServer) }) : t("noServers")}{" "}
              <span className="font-medium text-foreground">{hint.stretched ? t("addOne", { day: dayName(hint.peak.weekday, "weekday"), time: time(hint.peak.hour) }) : t("enough")}</span>
            </span>
          </p>
        ) : undefined
      }
    >
      <Heatmap
        rows={days.map((w) => ({ key: w, label: dayName(w, "weekday"), short: dayName(w, "weekdayShort") }))}
        cols={BUSY_HOURS.map((h) => ({ key: h, label: time(h), short: f.fmt.digits(String(h)) }))}
        labelEvery={2}
        value={(r, c) => cell(r, c).orders}
        max={grid.max}
        caption={t("caption")}
        srValue={(r, c) => t("cellSr", { orders: f.one(cell(r, c).orders) })}
        tip={(r, c) => (
          <span className="grid gap-0.5">
            <span className="font-medium">
              {dayName(days[r], "weekday")} · {time(BUSY_HOURS[c])}–{time((BUSY_HOURS[c] + 1) % 24)}
            </span>
            <span className="text-muted-foreground tabular-nums">{t("tip", { orders: f.one(cell(r, c).orders), sales: f.money(cell(r, c).net) })}</span>
          </span>
        )}
        cellClassName="h-6 @min-[60rem]:h-7"
      />
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="text-[11px] text-muted-foreground">{t("unit")}</span>
        <HeatLegend low={t("quiet")} high={t("busy")} />
      </div>
    </WidgetCard>
  );
}
