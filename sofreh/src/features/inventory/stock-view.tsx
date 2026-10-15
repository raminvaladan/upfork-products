"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { AlertTriangle, Ban, Boxes, CalendarClock, Coins, Layers, Plus, RefreshCw, Truck, type LucideIcon } from "lucide-react";
import { parseAsArrayOf, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { toast } from "sonner";
import { DataTable } from "@/components/data-table/data-table";
import { ColumnsMenu, ExportButton, SearchInput } from "@/components/data-table/toolbar";
import { Guard, useCan } from "@/components/domain/can";
import { NoResults } from "@/components/domain/empty-state";
import { FilterPopover } from "@/components/domain/filter-popover";
import { Money } from "@/components/domain/money";
import { Ready } from "@/components/domain/ready";
import { StockStatusChip } from "@/components/domain/status-chip";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useFormat, useL } from "@/hooks/use-format";
import { dateKey } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { Ingredient } from "@/mock/types";
import { getDb } from "@/store/db";
import { useDb, useNow } from "@/store/hooks";
import { AdjustPopover } from "./adjust-popover";
import { IngredientForm } from "./ingredient-form";
import { IngredientSheet } from "./ingredient-sheet";
import { IngredientIcon, LevelBar, useQty } from "./inv-bits";
import { coverDays, expiringBatches, lastMovements, stockState, stockValue, type StockState } from "./lib";

const KPIS = ["all", "low", "out", "expiring"] as const;
const CATEGORIES = ["produce", "meat", "seafood", "dairy", "dry", "bakery", "beverage", "spice", "packaging"] as const;
const STORAGE = ["walk_in", "freezer", "dry", "bar"] as const;

export function StockView() {
  return (
    <Ready fallback={<PageSkeleton />}>
      <Guard resource="inventory">
        <Body />
      </Guard>
    </Ready>
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-5" aria-busy>
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-[28rem] w-full" />
    </div>
  );
}

function Body() {
  const t = useTranslations("inventory.stock");
  const td = useTranslations("data");
  const fmt = useFormat();
  const l = useL();
  const qty = useQty();
  const { can, special } = useCan();
  const now = useNow(60_000);
  const [q, set] = useQueryStates(
    {
      q: parseAsString.withDefault(""),
      kpi: parseAsStringLiteral(KPIS).withDefault("all"),
      category: parseAsArrayOf(parseAsStringLiteral(CATEGORIES)).withDefault([]),
      storage: parseAsArrayOf(parseAsStringLiteral(STORAGE)).withDefault([]),
      supplier: parseAsArrayOf(parseAsString).withDefault([]),
      ingredient: parseAsString,
      edit: parseAsString,
    },
    { history: "replace", scroll: false },
  );
  const ingredients = useDb((d) => d.ingredients);
  const movements = useDb((d) => d.movements);
  const suppliers = useDb((d) => d.suppliers);
  const last = useMemo(() => lastMovements(movements), [movements]);
  const all = useMemo(() => Object.values(ingredients).sort((a, b) => l.t(a.name).localeCompare(l.t(b.name), l.locale)), [ingredients, l]);
  const states = useMemo(() => new Map(all.map((i) => [i.id, stockState(i, now)])), [all, now]);

  const counts = {
    all: all.length,
    low: all.filter((i) => states.get(i.id) === "low").length,
    out: all.filter((i) => states.get(i.id) === "out").length,
    expiring: all.filter((i) => expiringBatches(i, now).length).length,
    value: all.reduce((s, i) => s + stockValue(i), 0),
  };

  const rows = useMemo(() => {
    const needle = q.q.trim().toLowerCase();
    return all.filter(
      (i) =>
        (q.kpi === "all" || (q.kpi === "expiring" ? expiringBatches(i, now).length > 0 : states.get(i.id) === q.kpi)) &&
        (!q.category.length || q.category.includes(i.category)) &&
        (!q.storage.length || q.storage.includes(i.storage)) &&
        (!q.supplier.length || q.supplier.includes(i.supplierId)) &&
        (!needle || `${i.name.en} ${i.name.fa}`.toLowerCase().includes(needle)),
    );
  }, [all, q.q, q.kpi, q.category, q.storage, q.supplier, states, now]);

  const columns = useMemo<ColumnDef<Ingredient, unknown>[]>(
    () => [
      {
        id: "ingredient",
        accessorFn: (i) => l.t(i.name),
        header: t("columns.ingredient"),
        meta: { label: t("columns.ingredient") },
        cell: ({ row: { original: i } }) => (
          <span className="flex min-w-0 items-center gap-2.5">
            <IngredientIcon category={i.category} />
            <span className="min-w-0">
              <span className="block truncate font-medium">{l.t(i.name)}</span>
              <span className="block text-[11px] text-muted-foreground">{td(`storage.${i.storage}`)}</span>
            </span>
          </span>
        ),
      },
      { id: "category", accessorFn: (i) => i.category, header: t("columns.category"), meta: { label: t("columns.category"), csv: (i) => td(`ingredientCategory.${i.category}`) }, cell: ({ row: { original: i } }) => <span className="text-[0.8125rem] whitespace-nowrap text-muted-foreground">{td(`ingredientCategory.${i.category}`)}</span> },
      {
        id: "onHand",
        accessorFn: (i) => i.onHand / Math.max(i.par, 1e-9),
        header: t("columns.onHand"),
        meta: { label: t("columns.onHand"), align: "end", csv: (i) => `${i.onHand} ${i.unit}` },
        cell: ({ row: { original: i } }) => (
          <span className="flex flex-col items-end leading-tight">
            <span className="text-[0.9375rem] font-semibold whitespace-nowrap tabular-nums">{qty(i.onHand, i.unit)}</span>
            <span className="text-[11px] whitespace-nowrap text-muted-foreground">{t("par", { qty: qty(i.par, i.unit) })}</span>
          </span>
        ),
      },
      { id: "level", enableSorting: false, header: t("columns.level"), meta: { label: t("columns.level") }, cell: ({ row: { original: i } }) => <LevelBar ing={i} /> },
      {
        id: "cover",
        accessorFn: (i) => (Number.isFinite(coverDays(i)) ? coverDays(i) : 9999),
        header: () => <span title={t("coverHint")}>{t("columns.cover")}</span>,
        meta: { label: t("columns.cover"), align: "end" },
        cell: ({ row: { original: i } }) => {
          const c = coverDays(i);
          return Number.isFinite(c) ? <span className={cn("font-medium tabular-nums", c < 1.5 ? "text-destructive" : c < 3 ? "text-warning-ink" : "text-muted-foreground")}>{t("cover", { days: fmt.number(c, { maximumFractionDigits: 1 }) })}</span> : <span className="text-muted-foreground/50">—</span>;
        },
      },
      { id: "status", accessorFn: (i) => states.get(i.id), header: t("columns.status"), meta: { label: t("columns.status"), csv: (i) => td(`stockStatus.${states.get(i.id) as StockState}`) }, cell: ({ row: { original: i } }) => <StockStatusChip status={states.get(i.id) ?? "adequate"} size="sm" /> },
      ...(special("view_costs")
        ? ([{ id: "value", accessorFn: (i) => stockValue(i), header: t("columns.value"), meta: { label: t("columns.value"), align: "end", csv: (i) => fmt.moneyNumber(stockValue(i)) }, cell: ({ row: { original: i } }) => <Money value={stockValue(i)} className="text-[0.8125rem]" /> }] as ColumnDef<Ingredient, unknown>[])
        : []),
      {
        id: "last",
        accessorFn: (i) => last.get(i.id)?.at ?? "",
        header: t("columns.last"),
        meta: { label: t("columns.last") },
        cell: ({ row: { original: i } }) => {
          const m = last.get(i.id);
          if (!m) return <span className="text-xs text-muted-foreground/60">{t("never")}</span>;
          return (
            <span className="flex flex-col leading-tight whitespace-nowrap">
              <span className={cn("text-[0.8125rem] font-medium tabular-nums", m.delta >= 0 ? "text-success-ink" : "text-foreground")}>{qty(m.delta, i.unit, { sign: true })}</span>
              <span className="text-[11px] text-muted-foreground">
                {td(`movementReason.${m.reason}`)} · {now ? fmt.relative(m.at, now) : fmt.time(m.at)}
              </span>
            </span>
          );
        },
      },
      ...(can("inventory", "edit") ? ([{ id: "adjust", enableSorting: false, enableHiding: false, header: () => <span className="sr-only">{t("columns.adjust")}</span>, meta: { align: "end" }, cell: ({ row: { original: i } }) => <AdjustPopover ing={i} /> }] as ColumnDef<Ingredient, unknown>[]) : []),
    ],
    [t, td, fmt, l, qty, states, last, now, can, special],
  );

  const sync = () => {
    const today = dateKey(now);
    const db = getDb();
    const orders = Object.values(db.orders).filter((o) => o.createdAt.startsWith(today.slice(0, 7)) && dateKey(new Date(o.createdAt)) === today && o.status !== "cancelled").length;
    const lines = Object.values(db.movements).filter((m) => m.reason === "sale" && dateKey(new Date(m.at)) === today).length;
    toast.promise(new Promise((r) => setTimeout(r, 1100)), { loading: t("syncing"), success: t("synced", { orders, lines }) });
  };

  const kpis: { key: (typeof KPIS)[number] | "value"; icon: LucideIcon; value: string; tone?: string }[] = [
    { key: "all", icon: Boxes, value: fmt.integer(counts.all) },
    { key: "low", icon: AlertTriangle, value: fmt.integer(counts.low), tone: counts.low ? "text-warning-ink" : undefined },
    { key: "out", icon: Ban, value: fmt.integer(counts.out), tone: counts.out ? "text-destructive-ink" : undefined },
    { key: "expiring", icon: CalendarClock, value: fmt.integer(counts.expiring), tone: counts.expiring ? "text-warning-ink" : undefined },
    ...(special("view_costs") ? [{ key: "value" as const, icon: Coins, value: fmt.money(counts.value, { compact: true }) }] : []),
  ];
  const kpiLabel = { all: t("kpi.tracked"), low: t("kpi.low"), out: t("kpi.out"), expiring: t("kpi.expiring"), value: t("kpi.value") };

  const selected = q.ingredient ? ingredients[q.ingredient] : undefined;
  const editing = q.edit && q.edit !== "new" ? ingredients[q.edit] : undefined;
  const formOpen = q.edit === "new" || !!editing;

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <>
            <Button variant="outline" onClick={sync}>
              <RefreshCw />
              {t("sync")}
            </Button>
            {can("inventory", "create") ? (
              <Button onClick={() => void set({ edit: "new" })}>
                <Plus />
                {t("add")}
              </Button>
            ) : null}
          </>
        }
      />
      <div className={cn("mb-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border shadow-xs", kpis.length === 5 ? "md:grid-cols-5 [&>*:last-child]:col-span-2 md:[&>*:last-child]:col-span-1" : "md:grid-cols-4")}>
        {kpis.map((k) => {
          const on = k.key !== "value" && q.kpi === k.key && k.key !== "all";
          const Icon = k.icon;
          return (
            <button
              key={k.key}
              type="button"
              disabled={k.key === "value"}
              aria-pressed={k.key === "value" ? undefined : q.kpi === k.key}
              onClick={() => k.key !== "value" && void set({ kpi: q.kpi === k.key ? "all" : k.key })}
              className={cn("flex items-center gap-3 bg-card px-3.5 py-2.5 text-start transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:cursor-default sm:px-4 sm:py-3", k.key !== "value" && "hover:bg-muted/50", on && "bg-accent hover:bg-accent")}
            >
              <span className={cn("hidden size-8 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground sm:grid", on && "bg-primary text-primary-foreground")}>
                <Icon className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-xs text-muted-foreground">{kpiLabel[k.key]}</span>
                <span className={cn("block text-lg leading-tight font-semibold tabular-nums", k.tone)}>{k.value}</span>
              </span>
            </button>
          );
        })}
      </div>

      <DataTable
        data={rows}
        columns={columns}
        getRowId={(i) => i.id}
        onRowClick={(i) => void set({ ingredient: i.id })}
        storageKey="stock"
        initialSorting={[{ id: "onHand", desc: false }]}
        pageSizes={null}
        empty={<NoResults onClear={() => void set({ q: "", kpi: "all", category: [], storage: [], supplier: [] })} />}
        rowClassName={(i) => (states.get(i.id) === "out" ? "bg-chip-danger/25" : undefined)}
        toolbar={(table) => (
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <SearchInput value={q.q} onChange={(v) => void set({ q: v })} placeholder={t("search")} className="w-full sm:w-64" />
              <FilterPopover label={t("filters.category")} icon={<Layers className="size-3.5" />} value={q.category} onChange={(v) => void set({ category: v as (typeof CATEGORIES)[number][] })} options={CATEGORIES.filter((c) => all.some((i) => i.category === c)).map((c) => ({ value: c, label: td(`ingredientCategory.${c}`), icon: <IngredientIcon category={c} size="sm" className="size-5 rounded" />, count: all.filter((i) => i.category === c).length }))} />
              <FilterPopover label={t("filters.storage")} value={q.storage} onChange={(v) => void set({ storage: v as (typeof STORAGE)[number][] })} options={STORAGE.map((s) => ({ value: s, label: td(`storage.${s}`), count: all.filter((i) => i.storage === s).length }))} />
              <FilterPopover label={t("filters.supplier")} icon={<Truck className="size-3.5" />} value={q.supplier} onChange={(v) => void set({ supplier: v })} options={Object.values(suppliers).map((s) => ({ value: s.id, label: l.t(s.name), count: all.filter((i) => i.supplierId === s.id).length }))} />
            </div>
            <div className="flex items-center gap-2">
              <ColumnsMenu table={table} />
              <ExportButton table={table} name="stock" />
            </div>
          </div>
        )}
      />

      <Sheet open={!!selected} onOpenChange={(o) => !o && void set({ ingredient: null })}>
        <SheetContent className="w-full gap-0 p-0 sm:max-w-lg">{selected ? <IngredientSheet ing={selected} onEdit={() => void set({ edit: selected.id, ingredient: null })} /> : null}</SheetContent>
      </Sheet>
      <Sheet open={formOpen} onOpenChange={(o) => !o && void set({ edit: null })}>
        <SheetContent className="w-full gap-0 p-0 sm:max-w-xl">{formOpen ? <IngredientForm key={editing?.id ?? "new"} existing={editing} onDone={(id) => void set({ edit: null, ingredient: id ?? null })} /> : null}</SheetContent>
      </Sheet>
    </>
  );
}
