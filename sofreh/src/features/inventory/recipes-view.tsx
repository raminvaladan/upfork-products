"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { AlertTriangle, ChefHat } from "lucide-react";
import { parseAsBoolean, parseAsString, useQueryStates } from "nuqs";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { DataTable } from "@/components/data-table/data-table";
import { SearchInput } from "@/components/data-table/toolbar";
import { Guard, useCan } from "@/components/domain/can";
import { NoResults } from "@/components/domain/empty-state";
import { Money } from "@/components/domain/money";
import { Ready } from "@/components/domain/ready";
import { StatusChip } from "@/components/domain/status-chip";
import { DishImage } from "@/components/media/dish-image";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { effectiveCost, marginBand, marginOf, portionsFor, stockQty } from "@/features/menu/lib/costing";
import { useFormat, useL } from "@/hooks/use-format";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { MenuItem } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { PageSkeleton } from "./stock-view";

type Row = { item: MenuItem; cost: number; marginPct: number; band: ReturnType<typeof marginBand>; portions: number; issues: { kind: "noRecipe" | "out" | "low"; name?: string }[] };

export function RecipesView() {
  return (
    <Ready fallback={<PageSkeleton />}>
      <Guard resource="inventory">
        <Body />
      </Guard>
    </Ready>
  );
}

function Body() {
  const t = useTranslations("inventory.recipes");
  const fmt = useFormat();
  const l = useL();
  const router = useRouter();
  const { special } = useCan();
  const costs = special("view_costs");
  const [q, set] = useQueryStates({ q: parseAsString.withDefault(""), attention: parseAsBoolean.withDefault(false) }, { history: "replace", scroll: false });
  const items = useDb((d) => d.items);
  const ingredients = useDb((d) => d.ingredients);
  const categories = useDb((d) => d.categories);

  const all = useMemo<Row[]>(
    () =>
      Object.values(items).map((item) => {
        const cost = effectiveCost(item, ingredients);
        const m = marginOf(item.price.amount, cost);
        const issues: Row["issues"] = [];
        if (!item.recipe.length) issues.push({ kind: "noRecipe" });
        for (const r of item.recipe) {
          const ing = ingredients[r.ingredientId];
          if (!ing) continue;
          if (ing.onHand < stockQty(r, ing)) issues.push({ kind: "out", name: l.t(ing.name) });
          else if (ing.onHand < ing.min) issues.push({ kind: "low", name: l.t(ing.name) });
        }
        return { item, cost, marginPct: m.marginPct, band: marginBand(m.foodCostPct), portions: portionsFor(item.recipe, ingredients), issues };
      }),
    [items, ingredients, l],
  );
  const rows = useMemo(() => {
    const needle = q.q.trim().toLowerCase();
    return all.filter((r) => (!q.attention || r.issues.length > 0) && (!needle || `${r.item.name.en} ${r.item.name.fa}`.toLowerCase().includes(needle)));
  }, [all, q.q, q.attention]);
  const attention = all.filter((r) => r.issues.length).length;

  const columns = useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      {
        id: "dish",
        accessorFn: (r) => l.t(r.item.name),
        header: t("columns.dish"),
        meta: { label: t("columns.dish") },
        cell: ({ row: { original: r } }) => (
          <span className="flex min-w-0 items-center gap-3">
            <DishImage itemId={r.item.id} size={40} />
            <span className="min-w-0">
              <span className="block truncate font-medium">{l.t(r.item.name)}</span>
              <span className="block text-[11px] text-muted-foreground">
                {l.t(categories[r.item.categoryId]?.name)} · {fmt.integer(r.item.prepMinutes)}′
              </span>
            </span>
          </span>
        ),
      },
      {
        id: "ingredients",
        accessorFn: (r) => r.item.recipe.length,
        header: t("columns.ingredients"),
        meta: { label: t("columns.ingredients") },
        cell: ({ row: { original: r } }) => (
          <span className="line-clamp-2 max-w-64 text-xs text-muted-foreground">
            {r.item.recipe
              .map((x) => l.t(ingredients[x.ingredientId]?.name))
              .filter(Boolean)
              .join(" · ")}
          </span>
        ),
      },
      ...(costs
        ? ([
            { id: "cost", accessorFn: (r) => r.cost, header: t("columns.cost"), meta: { label: t("columns.cost"), align: "end", csv: (r) => fmt.moneyNumber(r.cost) }, cell: ({ row: { original: r } }) => <Money value={r.cost} className="text-[0.8125rem]" /> },
            { id: "price", accessorFn: (r) => r.item.price.amount, header: t("columns.price"), meta: { label: t("columns.price"), align: "end" }, cell: ({ row: { original: r } }) => <Money value={r.item.price.amount} className="text-[0.8125rem] font-medium" /> },
            {
              id: "margin",
              accessorFn: (r) => r.marginPct,
              header: t("columns.margin"),
              meta: { label: t("columns.margin"), align: "end", csv: (r) => fmt.percent(r.marginPct, 1) },
              cell: ({ row: { original: r } }) => (
                <StatusChip tone={r.band === "thin" ? "danger" : r.band === "target" ? "warning" : "success"} size="sm">
                  {fmt.percent(r.marginPct)}
                </StatusChip>
              ),
            },
          ] as ColumnDef<Row, unknown>[])
        : []),
      {
        id: "canMake",
        accessorFn: (r) => (Number.isFinite(r.portions) ? r.portions : 99999),
        header: t("columns.canMake"),
        meta: { label: t("columns.canMake"), align: "end" },
        cell: ({ row: { original: r } }) => (Number.isFinite(r.portions) ? <span className={cn("font-semibold whitespace-nowrap tabular-nums", r.portions === 0 ? "text-destructive" : r.portions < 10 ? "text-warning-ink" : "")}>{t("portions", { count: r.portions })}</span> : <span className="text-muted-foreground/50">{t("unlimited")}</span>),
      },
      {
        id: "issues",
        accessorFn: (r) => r.issues.length,
        header: t("columns.issues"),
        meta: { label: t("columns.issues") },
        cell: ({ row: { original: r } }) =>
          r.issues.length ? (
            <span className="flex flex-wrap gap-1">
              {r.issues.slice(0, 2).map((x, i) => (
                <StatusChip key={i} tone={x.kind === "out" ? "danger" : x.kind === "low" ? "warning" : "neutral"} size="sm" icon={AlertTriangle}>
                  {x.kind === "noRecipe" ? t("noRecipe") : t(x.kind, { name: x.name! })}
                </StatusChip>
              ))}
            </span>
          ) : (
            <span className="text-muted-foreground/50">—</span>
          ),
      },
    ],
    [t, fmt, l, costs, ingredients, categories],
  );

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <DataTable
        data={rows}
        columns={columns}
        getRowId={(r) => r.item.id}
        onRowClick={(r) => router.push(`/menu/items/${r.item.id}?tab=recipe`)}
        storageKey="recipes"
        initialSorting={[{ id: "issues", desc: true }]}
        pageSizes={null}
        empty={<NoResults onClear={() => void set({ q: "", attention: false })} />}
        toolbar={() => (
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput value={q.q} onChange={(v) => void set({ q: v })} placeholder={t("search")} className="w-full sm:w-64" />
            <Button size="sm" variant={q.attention ? "default" : "outline"} className="rounded-full" onClick={() => void set({ attention: !q.attention })} aria-pressed={q.attention}>
              <ChefHat />
              {t("attention")}
              <span className="rounded-full bg-background/20 px-1.5 text-xs tabular-nums">{fmt.integer(attention)}</span>
            </Button>
          </div>
        )}
      />
    </>
  );
}
