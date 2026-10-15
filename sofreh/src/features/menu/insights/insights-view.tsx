"use client";

import { Lock } from "lucide-react";
import { parseAsArrayOf, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCan } from "@/components/domain/can";
import { DateRangePicker } from "@/components/domain/date-range";
import { EmptyState } from "@/components/domain/empty-state";
import { HistoryReady } from "@/components/domain/ready";
import { SectionCard } from "@/components/domain/section-card";
import { Icon } from "@/components/icons/icon";
import { PageHeader } from "@/components/shell/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { useFormat, useL } from "@/hooks/use-format";
import { presetRange, type RangePreset } from "@/lib/ranges";
import { cn } from "@/lib/utils";
import { useDb, useNow } from "@/store/hooks";
import { FilterPopover } from "@/components/domain/filter-popover";
import { HeaderSkeleton, MenuPage } from "../components/page-shell";
import { attachRates, engineer, ordersIn, type EngClass } from "../lib/engineering";
import { useSortedCategories } from "../selectors";
import { AttachRates } from "./attach-rates";
import { classTone, EngineeringChart } from "./engineering-chart";
import { EngineeringTable } from "./engineering-table";

const PRESETS = ["today", "yesterday", "last7", "last30", "thisMonth", "custom"] as const;

function InsightsSkeleton() {
  return (
    <div aria-hidden>
      <HeaderSkeleton actions={2} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Skeleton className="h-[34rem] rounded-lg" />
        <Skeleton className="h-[34rem] rounded-lg" />
      </div>
    </div>
  );
}

export function InsightsView() {
  return (
    <MenuPage resource="menu" skeleton={<InsightsSkeleton />}>
      <HistoryReady fallback={<InsightsSkeleton />}>
        <InsightsBody />
      </HistoryReady>
    </MenuPage>
  );
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

function InsightsBody() {
  const t = useTranslations("menu.insights");
  const fmt = useFormat();
  const l = useL();
  const { special } = useCan();
  const now = useNow(60_000);
  const orders = useDb((d) => d.orders);
  const items = useDb((d) => d.items);
  const ingredients = useDb((d) => d.ingredients);
  const categories = useSortedCategories();
  const [q, setQ] = useQueryStates({ cat: parseAsArrayOf(parseAsString).withDefault([]), range: parseAsStringLiteral(PRESETS).withDefault("last30"), from: parseAsString, to: parseAsString }, { history: "replace" });
  const [chartRef, chartW] = useWidth<HTMLDivElement>();

  const range = useMemo(() => presetRange(q.range as RangePreset, now, q.from && q.to ? { from: q.from, to: q.to } : undefined), [q.range, q.from, q.to, now]);
  const inRange = useMemo(() => ordersIn(orders, range.from, range.to), [orders, range]);
  const data = useMemo(() => engineer(inRange, items, ingredients, q.cat), [inRange, items, ingredients, q.cat]);
  const pairs = useMemo(() => attachRates(inRange, items, { minAnchor: Math.max(5, Math.round(inRange.length * 0.01)), minTogether: Math.max(3, Math.round(inRange.length * 0.003)) }), [inRange, items]);
  const counts = useMemo(() => {
    const c: Record<EngClass, number> = { star: 0, plowhorse: 0, puzzle: 0, dog: 0 };
    for (const r of data.rows) c[r.cls] += 1;
    return c;
  }, [data.rows]);

  if (!special("view_costs"))
    return (
      <>
        <PageHeader title={t("title")} description={t("description")} />
        <div className="rounded-lg border bg-card">
          <EmptyState illustration="padlock" title={t("costs.title")} description={t("costs.body")} action={<Lock className="size-4 text-muted-foreground" />} />
        </div>
      </>
    );

  return (
    <div>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <>
            <FilterPopover
              label={t("category")}
              value={q.cat}
              onChange={(cat) => void setQ({ cat })}
              options={categories.map((c) => ({ value: c.id, label: l.t(c.name), icon: <Icon name={c.icon} className="size-4 text-muted-foreground" /> }))}
            />
            <DateRangePicker showCompare={false} value={{ preset: q.range as RangePreset, custom: q.from && q.to ? { from: q.from, to: q.to } : undefined, compare: "none" }} onChange={(v) => void setQ({ range: v.preset, from: v.custom?.from ?? null, to: v.custom?.to ?? null })} />
          </>
        }
      />
      <dl className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {(["star", "plowhorse", "puzzle", "dog"] as EngClass[]).map((c) => (
          <div key={c} className="flex items-center gap-3 rounded-lg border bg-card px-4 py-3 shadow-xs">
            <span className={cn("grid size-9 place-items-center rounded-full text-sm font-bold tabular-nums", classTone[c].chip)}>{fmt.integer(counts[c])}</span>
            <div className="min-w-0">
              <dt className="text-sm font-semibold">{t(`class.${c}`)}</dt>
              <dd className="truncate text-xs text-muted-foreground">{t(`classHint.${c}`)}</dd>
            </div>
          </div>
        ))}
      </dl>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <SectionCard title={t("chart.title")} description={t("chart.body", { orders: fmt.integer(data.orders), units: fmt.integer(data.totalUnits), avg: fmt.money(data.avgCm) })}>
          <div ref={chartRef} className="w-full">
            {data.totalUnits ? chartW ? <EngineeringChart data={data} width={chartW} /> : <Skeleton className="h-[460px]" /> : <EmptyState size="sm" illustration="magnifier" title={t("noSales")} description={t("noSalesHint")} />}
          </div>
        </SectionCard>
        <SectionCard title={t("attach.title")} description={t("attach.body")}>
          <AttachRates pairs={pairs} />
        </SectionCard>
      </div>
      <div className="mt-5">
        <h2 className="mb-3 text-[0.9375rem] font-semibold">{t("tableTitle")}</h2>
        <EngineeringTable rows={data.rows} />
      </div>
    </div>
  );
}
