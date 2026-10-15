"use client";

/** The menu module's derived reads. Collections come from the store; everything else is memoised here. */
import { useMemo } from "react";
import type { Category, Ingredient, MenuItem } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { costMode, effectiveCost, marginBand, marginOf, portionsFor, type Margin, type MarginBand } from "./lib/costing";

export type ItemRow = {
  item: MenuItem;
  cost: number;
  costMode: "recipe" | "manual";
  margin: Margin;
  band: MarginBand;
  /** Portions the stock can make now (Infinity when the dish has no tracked recipe). */
  portions: number;
};

export function itemRow(item: MenuItem, ingredients: Record<string, Ingredient>): ItemRow {
  const cost = effectiveCost(item, ingredients);
  const margin = marginOf(item.price.amount, cost);
  return { item, cost, costMode: costMode(item, ingredients), margin, band: marginBand(margin.foodCostPct), portions: portionsFor(item.recipe, ingredients) };
}

/** Every dish with its cost, margin and stock, in menu order (category order, then the dish's own). */
export function useItemRows(): ItemRow[] {
  const items = useDb((d) => d.items);
  const ingredients = useDb((d) => d.ingredients);
  const categories = useDb((d) => d.categories);
  return useMemo(() => {
    const catOrder = (id: string) => categories[id]?.sortOrder ?? 999;
    return Object.values(items)
      .sort((a, b) => catOrder(a.categoryId) - catOrder(b.categoryId) || a.sortOrder - b.sortOrder || a.name.en.localeCompare(b.name.en))
      .map((i) => itemRow(i, ingredients));
  }, [items, ingredients, categories]);
}

export function useSortedCategories(): Category[] {
  const categories = useDb((d) => d.categories);
  return useMemo(() => Object.values(categories).sort((a, b) => a.sortOrder - b.sortOrder), [categories]);
}

/** How many dishes each modifier group is attached to. */
export function useGroupUsage(): Record<string, number> {
  const items = useDb((d) => d.items);
  return useMemo(() => {
    const out: Record<string, number> = {};
    for (const i of Object.values(items)) for (const g of i.modifierGroupIds) out[g] = (out[g] ?? 0) + 1;
    return out;
  }, [items]);
}
