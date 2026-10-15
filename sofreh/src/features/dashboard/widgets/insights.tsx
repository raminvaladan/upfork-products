"use client";

import { Armchair, ArrowRight, Bike, CalendarDays, ChefHat, Lightbulb, Sandwich, TicketPercent, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { toneClasses } from "@/components/domain/status-chip";
import { useFigures } from "@/features/reports/ui/use-figures";
import { useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useDb } from "@/store/hooks";
import { slaFor } from "@/store/selectors";
import { useDashboard } from "../dashboard-data";
import { computeInsights, type Insight, type InsightParam } from "../insights";
import { CardSkeleton, WidgetCard } from "../widget-card";

const icons: Record<Insight["id"], LucideIcon> = {
  zoneTurn: Armchair,
  friesAttach: Sandwich,
  riser: TrendingUp,
  faller: TrendingDown,
  slowStation: ChefHat,
  discounts: TicketPercent,
  channelShift: Bike,
  weekendTicket: CalendarDays,
};
const tone = { good: "success", bad: "danger", neutral: "info" } as const;

/** Row F: three to five rule-based insights about the last 7 days, each with a "Show me" link. */
export function Insights() {
  const t = useTranslations("dashboard.insights");
  const tc = useTranslations("data.channel");
  const f = useFigures();
  const l = useL();
  const { rs, idx, historyReady } = useDashboard();
  const db = useDb((d) => d);
  const { items, categories, tables, zones, combos, stations } = db;
  // Insights move with the hour, not with every order: recompute on the hour or when the history lands.
  const hour = Math.floor(rs.now / 3_600_000);
  const list = useMemo(
    () => (historyReady ? computeInsights(idx, hour * 3_600_000, { items, categories, tables, zones, combos, sla: (id) => slaFor(db, id) }) : []),
    [historyReady, hour, items, categories, tables, zones, combos, stations], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const fmtParam = (p: InsightParam): string => {
    switch (p.t) {
      case "min":
        return f.minutes(p.v);
      case "pct":
        return f.pct(p.v, p.v < 0.1 ? 1 : 0);
      case "points":
        return f.fmt.number(Math.abs(p.v) * 100, { maximumFractionDigits: 1 });
      case "money":
        return f.money(p.v);
      case "n":
        return String(p.v);
      case "item":
        return l.t(items[p.id]?.name);
      case "zone":
        return l.t(zones[p.id]?.name);
      case "station":
        return l.t(stations[p.id]?.name);
      case "channel":
        return tc(p.id as "delivery");
    }
  };

  return (
    <WidgetCard
      title={t("title")}
      description={t("description")}
      loading={!historyReady}
      skeleton={<CardSkeleton rows={3} />}
      csv={() => [[t("csv.insight")], ...list.map((x) => [t.markup(x.id, { ...Object.fromEntries(Object.entries(x.params).map(([k, v]) => [k, fmtParam(v)])), b: (c) => c })])]}
      csvName="insights"
    >
      {list.length === 0 ? (
        <div className="grid flex-1 place-items-center py-8 text-center text-sm text-muted-foreground">
          <span>
            <Lightbulb className="mx-auto mb-2 size-6" />
            {t("empty")}
          </span>
        </div>
      ) : (
        <ul className="grid gap-3 @min-[40rem]:grid-cols-2">
          {list.map((x) => {
            const Icon = icons[x.id];
            const values = Object.fromEntries(Object.entries(x.params).map(([k, v]) => [k, fmtParam(v)]));
            return (
              <li key={x.id} className="flex gap-3 rounded-lg border bg-muted/25 p-3.5 @min-[40rem]:last:odd:col-span-2">
                <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", toneClasses[tone[x.tone]])}>
                  <Icon className={cn("size-4", (x.id === "riser" || x.id === "faller") && "rtl:-scale-x-100")} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[0.8125rem] leading-relaxed text-pretty">{t.rich(x.id, { ...values, b: (c) => <strong className="font-semibold text-foreground">{c}</strong> })}</p>
                  <Link href={x.href} className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-primary-ink hover:underline">
                    {t("showMe")}
                    <ArrowRight className="size-3 rtl:-scale-x-100" />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </WidgetCard>
  );
}
