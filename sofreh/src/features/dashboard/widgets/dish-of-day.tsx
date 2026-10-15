"use client";

import { ArrowDownRight, ArrowUpRight, Check, Minus, Pin, Store } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useCan } from "@/components/domain/can";
import { EmptyState } from "@/components/domain/empty-state";
import { DishImage } from "@/components/media/dish-image";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { byItem, pairsWith } from "@/features/analytics/breakdowns";
import { change } from "@/features/analytics/summary";
import { useCompareLabel } from "@/features/analytics/use-compare-label";
import { useFigures } from "@/features/reports/ui/use-figures";
import { useL } from "@/hooks/use-format";
import { ApiError, mutate } from "@/mock/api";
import { toggleFeatured, type FeatureSpot } from "@/store/actions/dashboard";
import { useDb } from "@/store/hooks";
import { cn } from "@/lib/utils";
import { useDashboard } from "../dashboard-data";
import { WidgetCard } from "../widget-card";

/** Row C: the dish carrying the day — the best seller by revenue (drinks aside), with one-click promotion. */
export function DishOfDay() {
  const t = useTranslations("dashboard.dish");
  const f = useFigures();
  const l = useL();
  const { can, special } = useCan();
  const { rs, facts, cmpFacts, rangeReady, compareReady } = useDashboard();
  const vs = useCompareLabel(rs);
  const items = useDb((d) => d.items);
  const categories = useDb((d) => d.categories);
  const featured = useDb((d) => d.settings.featured);
  const [busy, setBusy] = useState<FeatureSpot | null>(null);

  const pick = useMemo(() => {
    const stats = byItem(facts, items).filter((s) => categories[items[s.itemId]?.categoryId]?.key !== "drinks");
    const best = stats.sort((a, b) => b.revenue - a.revenue)[0];
    if (!best) return null;
    const before = cmpFacts ? byItem(cmpFacts, items).find((s) => s.itemId === best.itemId) : undefined;
    return { ...best, trend: cmpFacts ? change(best.qty, before?.qty ?? 0) : undefined, marginPct: best.revenue ? best.margin / best.revenue : 0, pairs: pairsWith(facts, best.itemId) };
  }, [facts, cmpFacts, items, categories]);

  const toggle = async (spot: FeatureSpot) => {
    if (!pick) return;
    setBusy(spot);
    try {
      const on = await mutate("dashboard.feature", (d) => toggleFeatured(d, spot, pick.itemId));
      const name = l.t(items[pick.itemId].name);
      toast.success(t(on ? `toast.${spot}On` : `toast.${spot}Off`, { name }));
    } catch (e) {
      if (e instanceof ApiError) toast.error(t("toast.failed"));
    } finally {
      setBusy(null);
    }
  };

  const item = pick ? items[pick.itemId] : undefined;
  const cat = item ? categories[item.categoryId] : undefined;
  return (
    <WidgetCard
      title={t("title")}
      description={rs.live && rs.range.to - rs.range.from <= 26 * 3_600_000 ? t("descriptionToday") : t("descriptionRange")}
      report="items"
      loading={!rangeReady}
      skeleton={<DishSkeleton />}
      csv={() => (pick && item ? [[t("csv.dish"), t("sold"), t("revenue"), t("margin")], [l.t(item.name), pick.qty, f.csvMoney(pick.revenue), (pick.marginPct * 100).toFixed(1)]] : [])}
      csvName="dish-of-the-day"
    >
      {!pick || !item ? (
        <EmptyState size="sm" illustration="empty-plate" title={t("empty")} description={t("emptyHint")} className="flex-1" />
      ) : (
        <div className="flex flex-1 flex-col">
          <div className="flex items-center gap-4">
            <DishImage itemId={item.id} size={124} className="-my-2 -ms-2" title={l.t(item.name)} />
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">{l.t(cat?.name)}</p>
              <h3 className="font-display text-xl leading-tight font-semibold text-balance">{l.t(item.name)}</h3>
              {pick.trend !== undefined && compareReady ? (
                <p className={cn("mt-1 inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums", Math.abs(pick.trend) < 0.005 ? "text-muted-foreground" : pick.trend > 0 ? "text-success-ink dark:text-success" : "text-destructive-ink")}>
                  {Math.abs(pick.trend) < 0.005 ? <Minus className="size-3.5" /> : pick.trend > 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                  {f.fmt.signedPercent(pick.trend)}
                  <span className="ms-1 font-normal text-muted-foreground">{vs}</span>
                </p>
              ) : null}
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-3 divide-x rounded-lg border bg-muted/30 py-2.5 text-center rtl:divide-x-reverse">
            <Fig label={t("sold")} value={f.count(pick.qty)} />
            <Fig label={t("revenue")} value={f.short(pick.revenue)} />
            <Fig label={t("margin")} value={special("view_costs") ? f.pct(pick.marginPct) : "—"} />
          </dl>
          {pick.pairs.length ? (
            <div className="mt-3">
              <p className="text-[11px] font-medium text-muted-foreground">{t("pairs")}</p>
              <ul className="mt-1.5 flex flex-col gap-1.5">
                {pick.pairs.map((p) => (
                  <li key={p.itemId} className="flex items-center gap-2 text-[0.8125rem]">
                    <DishImage itemId={p.itemId} size={24} />
                    <span className="min-w-0 flex-1 truncate">{l.t(items[p.itemId]?.name)}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">{t("pairShare", { share: f.pct(p.share) })}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
            <FeatureButton on={featured?.pos === item.id} busy={busy === "pos"} onClick={() => toggle("pos")} icon={<Store />} label={t("featurePos")} onLabel={t("featuredPos")} disabled={!can("menu", "edit")} />
            <FeatureButton on={featured?.guestMenu === item.id} busy={busy === "guestMenu"} onClick={() => toggle("guestMenu")} icon={<Pin />} label={t("pinMenu")} onLabel={t("pinnedMenu")} disabled={!can("menu", "edit")} />
          </div>
        </div>
      )}
    </WidgetCard>
  );
}

function Fig({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 px-2">
      <dt className="truncate text-[11px] text-muted-foreground">{label}</dt>
      <dd className="truncate text-[0.9375rem] font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

function FeatureButton({ on, busy, onClick, icon, label, onLabel, disabled }: { on: boolean; busy: boolean; onClick: () => void; icon: React.ReactNode; label: string; onLabel: string; disabled?: boolean }) {
  return (
    <Button variant={on ? "soft-success" : "outline"} size="sm" onClick={onClick} disabled={busy || disabled} aria-pressed={on} className="min-w-0">
      {on ? <Check /> : icon}
      <span className="truncate">{on ? onLabel : label}</span>
    </Button>
  );
}

function DishSkeleton() {
  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex items-center gap-4">
        <Skeleton className="size-28 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-5 w-32" />
        </div>
      </div>
      <Skeleton className="h-14 w-full" />
      <div className="mt-auto grid grid-cols-2 gap-2">
        <Skeleton className="h-8" />
        <Skeleton className="h-8" />
      </div>
    </div>
  );
}

