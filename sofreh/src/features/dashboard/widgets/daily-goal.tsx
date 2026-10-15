"use client";

import { Flag, TrendingDown, TrendingUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { Ring } from "@/components/charts/sparkline";
import { Skeleton } from "@/components/ui/skeleton";
import { factsIn, type OrderIndex } from "@/features/analytics/facts";
import { summarize } from "@/features/analytics/summary";
import { useFigures } from "@/features/reports/ui/use-figures";
import { DAY } from "@/lib/time";
import { cn } from "@/lib/utils";
import { useDb } from "@/store/hooks";
import { useDashboard } from "../dashboard-data";
import { WidgetCard } from "../widget-card";

/**
 * Of a usual day like today (the last four same weekdays), the share of net sales already closed by this
 * time of day. Drives the pace and the projected finish.
 */
export function usualShareBy(idx: OrderIndex, today: number, now: number, weeks = 4): { share: number; total: number } {
  let done = 0;
  let total = 0;
  for (let w = 1; w <= weeks; w++) {
    const from = today - w * 7 * DAY;
    const cut = from + (now - today);
    for (const f of factsIn(idx, { from, to: from + DAY })) {
      if (f.kind !== "done") continue;
      total += f.net;
      if (f.o.closedAt && new Date(f.o.closedAt).getTime() <= cut) done += f.net;
    }
  }
  return { share: total ? done / total : 0, total: total / weeks };
}

/** Row D: today's net sales against the daily goal, the projected finish and the pace. Always today. */
export function DailyGoal() {
  const t = useTranslations("dashboard.goal");
  const f = useFigures();
  const goal = useDb((d) => d.settings.dailyGoal);
  const { rs, idx, historyReady } = useDashboard();
  const net = useMemo(() => summarize(factsIn(idx, { from: rs.today, to: rs.today + DAY })).net, [idx, rs.today]);
  const usual = useMemo(() => (historyReady ? usualShareBy(idx, rs.today, rs.now) : null), [historyReady, idx, rs.today, rs.now]);
  const ratio = goal ? net / goal : 0;
  const projected = usual && usual.share > 0.05 ? net / usual.share : null;
  const expected = usual ? goal * usual.share : null;
  const diff = expected !== null ? net - expected : null;
  const reached = ratio >= 1;

  return (
    <WidgetCard title={t("title")} description={t("description", { goal: f.short(goal) })} report="sales-summary" footer={t("edit")} footerHref="/settings/store">
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <Ring value={ratio} size={128} stroke={11} color={reached ? "var(--success)" : "var(--chart-1)"}>
          <span>
            <span className="block font-display text-[1.625rem] leading-none font-semibold tabular-nums">{f.pct(Math.min(9.99, ratio))}</span>
            <span className="mt-1 block text-[11px] text-muted-foreground tabular-nums">{f.short(net)}</span>
          </span>
        </Ring>
        <div className="w-full space-y-1.5">
          {usual === null ? (
            <>
              <Skeleton className="mx-auto h-4 w-32" />
              <Skeleton className="mx-auto h-3.5 w-40" />
            </>
          ) : (
            <>
              <p className="inline-flex items-center gap-1.5 text-sm">
                <Flag className="size-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">{t("projected")}</span>
                <span className="font-semibold tabular-nums">{projected !== null ? f.short(projected) : "—"}</span>
              </p>
              {diff !== null ? (
                <p className={cn("flex items-center justify-center gap-1 text-[0.8125rem] font-medium", reached || diff >= 0 ? "text-success-ink dark:text-success" : "text-warning-ink")}>
                  {reached || diff >= 0 ? <TrendingUp className="size-3.5 rtl:-scale-x-100" /> : <TrendingDown className="size-3.5 rtl:-scale-x-100" />}
                  {reached ? t("reached") : diff >= 0 ? t("ahead", { amount: f.short(diff) }) : t("behind", { amount: f.short(-diff) })}
                </p>
              ) : null}
            </>
          )}
        </div>
      </div>
    </WidgetCard>
  );
}
