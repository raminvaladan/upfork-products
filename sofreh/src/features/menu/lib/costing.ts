/**
 * Food cost and margins. Pure functions: a recipe's cost comes from the ingredients' current unit costs
 * (with waste), a dish's cost is that roll-up or a figure typed in, and margins follow from the price.
 */
import type { Ingredient, MenuItem, RecipeLine, Unit } from "@/mock/types";

/** Target food-cost band (share of the price), shown in basil on the meter. */
export const TARGET_BAND = [0.25, 0.32] as const;

/** How many of `to` make one `from` (kg → g = 1000). Null when the units don't convert. */
export function unitFactor(from: Unit, to: Unit): number | null {
  if (from === to) return 1;
  const pairs: Record<string, number> = { "kg>g": 1000, "g>kg": 0.001, "l>ml": 1000, "ml>l": 0.001 };
  return pairs[`${from}>${to}`] ?? null;
}

/** The units a line can be written in for an ingredient stocked in `unit`. */
export const unitsFor = (unit: Unit): Unit[] => (unit === "kg" || unit === "g" ? ["kg", "g"] : unit === "l" || unit === "ml" ? ["l", "ml"] : ["pc"]);

/** A recipe line's quantity in the ingredient's own stock unit (what stock and costs are kept in). */
export function stockQty(line: RecipeLine, ing: Pick<Ingredient, "unit"> | undefined): number {
  if (!ing) return line.qty;
  return line.qty * (unitFactor(line.unit, ing.unit) ?? 1);
}

/** Cost of one recipe line, waste included, in minor units (not rounded). */
export function lineCost(line: RecipeLine, ing: Pick<Ingredient, "unit" | "costPerUnit"> | undefined): number {
  if (!ing) return 0;
  return stockQty(line, ing) * ing.costPerUnit * (1 + (line.wastePct ?? 0) / 100);
}

export function recipeCost(recipe: RecipeLine[], ingredients: Record<string, Ingredient>): number {
  return Math.round(recipe.reduce((s, r) => s + lineCost(r, ingredients[r.ingredientId]), 0));
}

/** Recipe or manual: an explicit choice, or inferred from whether the stored cost matches the recipe. */
export function costMode(item: Pick<MenuItem, "costSource" | "cost" | "recipe">, ingredients: Record<string, Ingredient>): "recipe" | "manual" {
  if (item.costSource) return item.costSource;
  if (!item.recipe.length) return "manual";
  if (!item.cost) return "recipe";
  const fromRecipe = recipeCost(item.recipe, ingredients);
  return Math.abs(item.cost.amount - fromRecipe) <= Math.max(10, fromRecipe * 0.06) ? "recipe" : "manual";
}

/** What one portion costs to make. */
export function effectiveCost(item: Pick<MenuItem, "costSource" | "cost" | "recipe">, ingredients: Record<string, Ingredient>): number {
  return costMode(item, ingredients) === "recipe" ? recipeCost(item.recipe, ingredients) : (item.cost?.amount ?? 0);
}

export type Margin = { cost: number; margin: number; marginPct: number; foodCostPct: number };

export function marginOf(price: number, cost: number): Margin {
  const margin = price - cost;
  return { cost, margin, marginPct: price > 0 ? margin / price : 0, foodCostPct: price > 0 ? cost / price : 0 };
}

export type MarginBand = "high" | "target" | "thin";

/** High margin = food cost under the target band; thin = above it. */
export function marginBand(foodCostPct: number): MarginBand {
  if (foodCostPct < TARGET_BAND[0]) return "high";
  if (foodCostPct <= TARGET_BAND[1]) return "target";
  return "thin";
}

/** Portions the current stock can make for an arbitrary recipe (Infinity when nothing is tracked). */
export function portionsFor(recipe: RecipeLine[], ingredients: Record<string, Ingredient>): number {
  const lines = recipe.filter((r) => r.qty > 0);
  if (!lines.length) return Infinity;
  return Math.max(0, Math.floor(Math.min(...lines.map((r) => (ingredients[r.ingredientId]?.onHand ?? 0) / stockQty(r, ingredients[r.ingredientId])))));
}
