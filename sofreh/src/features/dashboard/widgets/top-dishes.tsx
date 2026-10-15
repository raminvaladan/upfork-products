"use client";

import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { useTranslations } from "next-intl";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useMemo } from "react";
import { useCan } from "@/components/domain/can";
import { EmptyState } from "@/components/domain/empty-state";
import { DishImage } from "@/components/media/dish-image";
import { Segmented } from "@/components/ui/segmented";
import { byItem, type ItemStat } from "@/features/analytics/breakdowns";
import { useFigures } from "@/features/reports/ui/use-figures";
import { useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useDb } from "@/store/hooks";
import { useDashboard } from "../dashboard-data";
import { CardSkeleton, WidgetCard } from "../widget-card";

const TABS = ["qty", "revenue", "margin"] as const;
type Tab = (typeof TABS)[number];
const valueOf = (s: ItemStat | undefined, tab: Tab) => (s ? (tab === "qty" ? s.qty : tab === "revenue" ? s.revenue : s.margin) : 0);

/** Row C: the five best dishes by quantity, revenue or margin, with a bar and the trend against the comparison. */
export function TopDishes() {
  const t = useTranslations("dashboard.top");
  const f = useFigures();
  const l = useL();
  const { special } = useCan();
  const [tab, setTab] = useQueryState("top", parseAsStringLiteral(TABS).withDefault("qty"));
  const { facts, cmpFacts, rangeReady } = useDashboard();
  const items = useDb((d) => d.items);
  const tabs: readonly Tab[] = special("view_costs") ? TABS : TABS.filter((x) => x !== "margin");
  const active: Tab = tabs.includes(tab) ? tab : "qty";

  const rows = useMemo(() => {
    const now = byItem(facts, items);
    const before = cmpFacts ? new Map(byItem(cmpFacts, items).map((s) => [s.itemId, s])) : null;
    const top = [...now].sort((a, b) => valueOf(b, active) - valueOf(a, active)).slice(0, 5);
    const max = valueOf(top[0], active) || 1;
    return top.map((s) => {
      const prev = before ? valueOf(before.get(s.itemId), active) : undefined;
      const v = valueOf(s, active);
      return { s, v, share: v / max, trend: prev === undefined ? undefined : prev ? (v - prev) / Math.abs(prev) : 1 };
    });
  }, [facts, cmpFacts, items, active]);
  const fmtValue = (v: number) => (active === "qty" ? f.count(v) : f.short(v));

  return (
    <WidgetCard
      title={t("title")}
      report="items"
      loading={!rangeReady}
      skeleton={<CardSkeleton rows={5} />}
      csv={() => [[t("csv.rank"), t("csv.dish"), t(`tabs.${active}`), t("csv.trend")], ...rows.map((r, i) => [i + 1, l.t(items[r.s.itemId]?.name), active === "qty" ? r.v : f.csvMoney(r.v), r.trend === undefined ? "" : (r.trend * 100).toFixed(1)])]}
      csvName="top-dishes"
    >
      <Segmented size="sm" fill className="mb-3" label={t("by")} value={active} onChange={(v) => void setTab(v === "qty" ? null : v)} options={tabs.map((x) => ({ value: x, label: t(`tabs.${x}`) }))} />
      {rows.length === 0 ? (
        <EmptyState size="sm" illustration="empty-plate" title={t("empty")} className="flex-1" />
      ) : (
        <ol className="-mx-2 flex flex-col">
          {rows.map((r, i) => {
            const item = items[r.s.itemId];
            return (
              <li key={r.s.itemId}>
                <Link href={`/menu/items/${r.s.itemId}`} className="flex items-center gap-3 rounded-md px-2 py-1.5 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-primary/40">
                  <span className="w-4 shrink-0 text-center text-xs font-semibold text-muted-foreground tabular-nums">{f.count(i + 1)}</span>
                  <DishImage itemId={r.s.itemId} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-medium">{l.t(item?.name)}</span>
                      <span className="shrink-0 text-sm font-semibold tabular-nums">{fmtValue(r.v)}</span>
                    </span>
                    <span className="mt-1.5 flex items-center gap-2">
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                        <span className="block h-full rounded-full bg-chart-1 transition-[width] duration-500 ease-[var(--ease-soft)]" style={{ width: `${Math.max(4, r.share * 100)}%` }} />
                      </span>
                      <Trend value={r.trend} label={(v) => f.pct(Math.min(9.99, Math.abs(v)))} />
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </WidgetCard>
  );
}

export function Trend({ value, label }: { value: number | undefined; label: (v: number) => string }) {
  if (value === undefined) return <span className="w-12" />;
  const flat = Math.abs(value) < 0.02;
  const Icon = flat ? Minus : value > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn("inline-flex w-12 shrink-0 items-center justify-end gap-0.5 text-[11px] font-semibold tabular-nums", flat ? "text-muted-foreground" : value > 0 ? "text-success-ink dark:text-success" : "text-destructive-ink")} title={label(value)}>
      <Icon className="size-3" />
      {flat ? "" : label(value)}
    </span>
  );
}
