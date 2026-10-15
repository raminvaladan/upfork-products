"use client";

import { ChefHat, Link2, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { useCan } from "@/components/domain/can";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFormat, useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { RecipeLine, Unit } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { DecimalInput } from "../components/decimal-input";
import { Panel } from "../components/field";
import { IngredientPicker } from "../components/ingredient-picker";
import { lineCost, marginOf, portionsFor, recipeCost, stockQty, unitFactor, unitsFor } from "../lib/costing";
import type { ItemForm } from "./schema";

export function TabRecipe() {
  const t = useTranslations("menu.recipe");
  const tu = useTranslations("common.units");
  const fmt = useFormat();
  const l = useL();
  const { special } = useCan();
  const showCosts = special("view_costs");
  const { control, setValue, formState } = useFormContext<ItemForm>();
  const [recipe, price, groupIds] = useWatch({ control, name: ["recipe", "price", "modifierGroupIds"] });
  const ingredients = useDb((d) => d.ingredients);
  const groups = useDb((d) => d.modifierGroups);
  const set = (next: RecipeLine[]) => setValue("recipe", next, { shouldDirty: true, shouldValidate: formState.isSubmitted });
  const patch = (i: number, p: Partial<RecipeLine>) => set(recipe.map((r, k) => (k === i ? { ...r, ...p } : r)));

  const total = useMemo(() => recipeCost(recipe, ingredients), [recipe, ingredients]);
  const portions = useMemo(() => portionsFor(recipe, ingredients), [recipe, ingredients]);
  const limiting = useMemo(() => {
    let best: { name: string; n: number } | null = null;
    for (const r of recipe) {
      const ing = ingredients[r.ingredientId];
      if (!ing || !r.qty) continue;
      const n = Math.floor(ing.onHand / stockQty(r, ing));
      if (!best || n < best.n) best = { name: l.t(ing.name), n };
    }
    return best;
  }, [recipe, ingredients, l]);
  const optionLinks = groupIds.flatMap((gid) => (groups[gid]?.options ?? []).filter((o) => o.recipe?.length).map((o) => ({ group: groups[gid], option: o })));
  const errors = formState.errors.recipe;

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
      <Panel
        title={t("title")}
        description={t("body")}
        actions={
          <IngredientPicker
            exclude={recipe.map((r) => r.ingredientId)}
            onChange={(ing) => set([...recipe, { ingredientId: ing.id, qty: ing.unit === "pc" ? 1 : ing.unit === "kg" || ing.unit === "l" ? 0.1 : 100, unit: ing.unit }])}
            trigger={
              <Button type="button" variant="outline" size="sm">
                <Plus />
                {t("add")}
              </Button>
            }
          />
        }
      >
        {recipe.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b">
                  <th className="pb-2 text-start font-medium">{t("ingredient")}</th>
                  <th className="w-28 pb-2 text-start font-medium">{t("qty")}</th>
                  <th className="w-24 pb-2 text-start font-medium">{t("unit")}</th>
                  <th className="w-24 pb-2 text-start font-medium">{t("waste")}</th>
                  {showCosts ? <th className="w-24 pb-2 text-end font-medium">{t("cost")}</th> : null}
                  <th className="w-9" />
                </tr>
              </thead>
              <tbody>
                {recipe.map((r, i) => {
                  const ing = ingredients[r.ingredientId];
                  const e = Array.isArray(errors) ? errors[i] : undefined;
                  return (
                    <tr key={`${r.ingredientId}-${i}`} className="border-b last:border-0">
                      <td className="py-2 pe-2">
                        <IngredientPicker value={r.ingredientId} exclude={recipe.map((x) => x.ingredientId)} invalid={!!e?.ingredientId} onChange={(x) => patch(i, { ingredientId: x.id, unit: x.unit })} />
                        {ing ? (
                          <p className={cn("mt-1 text-[11px] tabular-nums", ing.onHand < ing.min ? "text-warning-ink" : "text-muted-foreground")}>
                            {t("onHand", { qty: fmt.number(ing.onHand), unit: tu(ing.unit) })}
                          </p>
                        ) : null}
                      </td>
                      <td className="py-2 pe-2 align-top">
                        <DecimalInput value={r.qty} onChange={(v) => patch(i, { qty: v ?? 0 })} aria-label={t("qty")} aria-invalid={!!e?.qty} />
                      </td>
                      <td className="py-2 pe-2 align-top">
                        <Select
                          value={r.unit}
                          onValueChange={(u) => {
                            const f = unitFactor(r.unit, u as Unit) ?? 1;
                            patch(i, { unit: u as Unit, qty: +(r.qty * f).toFixed(4) });
                          }}
                        >
                          <SelectTrigger size="sm" className="h-8 w-full" aria-label={t("unit")}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {unitsFor(ing?.unit ?? r.unit).map((u) => (
                              <SelectItem key={u} value={u}>
                                {tu(u)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="py-2 pe-2 align-top">
                        <DecimalInput value={r.wastePct ?? 0} onChange={(v) => patch(i, { wastePct: v ? Math.max(0, v) : undefined })} suffix="%" max={90} aria-label={t("waste")} />
                      </td>
                      {showCosts ? <td className="py-2 pt-3.5 text-end align-top tabular-nums">{fmt.money(Math.round(lineCost(r, ing)))}</td> : null}
                      <td className="py-2 ps-1 align-top">
                        <Button type="button" variant="ghost" size="icon-sm" aria-label={t("remove")} onClick={() => set(recipe.filter((_, k) => k !== i))}>
                          <Trash2 />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              {showCosts ? (
                <tfoot>
                  <tr className="border-t-2">
                    <td colSpan={4} className="pt-3 font-medium">
                      {t("rollup")}
                    </td>
                    <td className="pt-3 text-end font-semibold tabular-nums">{fmt.money(total)}</td>
                    <td />
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">{t("empty")}</div>
        )}
      </Panel>

      <div className="space-y-5">
        <Panel title={t("stock.title")}>
          <div className="flex items-center gap-4">
            <span className={cn("grid size-14 place-items-center rounded-xl", portions === Infinity ? "bg-muted text-muted-foreground" : portions === 0 ? "bg-chip-danger text-chip-danger-foreground" : portions <= 8 ? "bg-chip-warning text-chip-warning-foreground" : "bg-chip-success text-chip-success-foreground")}>
              <ChefHat className="size-6" />
            </span>
            <div>
              <p className="font-display text-3xl font-semibold tabular-nums" aria-live="polite">
                {portions === Infinity ? "—" : fmt.integer(portions)}
              </p>
              <p className="text-sm text-muted-foreground">{portions === Infinity ? t("stock.untracked") : t("stock.canMake")}</p>
            </div>
          </div>
          {limiting && portions !== Infinity ? <p className="mt-3 text-xs text-muted-foreground">{t("stock.limit", { name: limiting.name })}</p> : null}
        </Panel>
        {showCosts ? (
          <Panel title={t("summary.title")}>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{t("summary.cost")}</dt>
                <dd className="font-semibold tabular-nums">{fmt.money(total)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{t("summary.foodCost")}</dt>
                <dd className="tabular-nums">{fmt.percent(marginOf(price ?? 0, total).foodCostPct, 1)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{t("summary.margin")}</dt>
                <dd className="tabular-nums">{fmt.money(marginOf(price ?? 0, total).margin)}</dd>
              </div>
            </dl>
          </Panel>
        ) : null}
        <Panel title={t("options.title")} description={t("options.body")}>
          {optionLinks.length ? (
            <ul className="space-y-1.5 text-sm">
              {optionLinks.map(({ group, option }) => (
                <li key={`${group.id}-${option.id}`} className="flex items-center gap-2">
                  <Link2 className="size-3.5 text-muted-foreground" />
                  <span className="flex-1 truncate">
                    {l.t(group.name)} · {l.t(option.name)}
                  </span>
                  <span className="text-xs text-muted-foreground tabular-nums">{t("options.lines", { count: option.recipe!.length, n: fmt.integer(option.recipe!.length) })}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{t("options.none")}</p>
          )}
          <Button asChild variant="link" size="sm" className="mt-2">
            <Link href="/menu/modifiers">{t("options.manage")}</Link>
          </Button>
        </Panel>
      </div>
    </div>
  );
}
