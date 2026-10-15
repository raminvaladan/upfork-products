/**
 * Inventory over a range, from the stock movements, the waste log and the ingredient costs:
 * usage (what sales consumed), variance (count corrections), waste, and food cost as a share of sales.
 */
import type { Range } from "@/lib/ranges";
import type { Ingredient, StockMovement, WasteEntry } from "@/mock/types";

const within = (iso: string, r: Range) => {
  const t = new Date(iso).getTime();
  return t >= r.from && t < r.to;
};

export type IngredientStat = {
  ingredientId: string;
  used: number;
  usedCost: number;
  received: number;
  receivedCost: number;
  variance: number;
  varianceCost: number;
  wasted: number;
  wasteCost: number;
};

export type InventoryReport = {
  rows: IngredientStat[];
  usedCost: number;
  receivedCost: number;
  /** Count corrections: negative = stock that went missing. */
  varianceCost: number;
  wasteCost: number;
  /** Waste by reason (cost), from the waste log. */
  wasteByReason: Record<WasteEntry["reason"], number>;
};

export function inventoryReport(movements: Record<string, StockMovement>, waste: Record<string, WasteEntry>, ingredients: Record<string, Ingredient>, range: Range): InventoryReport {
  const map = new Map<string, IngredientStat>();
  const get = (id: string) => {
    let s = map.get(id);
    if (!s) map.set(id, (s = { ingredientId: id, used: 0, usedCost: 0, received: 0, receivedCost: 0, variance: 0, varianceCost: 0, wasted: 0, wasteCost: 0 }));
    return s;
  };
  const rep: InventoryReport = { rows: [], usedCost: 0, receivedCost: 0, varianceCost: 0, wasteCost: 0, wasteByReason: { expired: 0, spoiled: 0, dropped: 0, overcooked: 0, returned: 0 } };
  for (const id in movements) {
    const m = movements[id];
    if (!within(m.at, range)) continue;
    const ing = ingredients[m.ingredientId];
    if (!ing) continue;
    const s = get(m.ingredientId);
    const cost = Math.round(Math.abs(m.delta) * ing.costPerUnit);
    if (m.reason === "sale") {
      s.used += -m.delta;
      s.usedCost += cost;
      rep.usedCost += cost;
    } else if (m.reason === "receive") {
      s.received += m.delta;
      s.receivedCost += cost;
      rep.receivedCost += cost;
    } else if (m.reason === "count" || m.reason === "correction") {
      s.variance += m.delta;
      const signed = m.delta < 0 ? -cost : cost;
      s.varianceCost += signed;
      rep.varianceCost += signed;
    } else if (m.reason === "waste") {
      s.wasted += -m.delta;
      s.wasteCost += cost;
    }
  }
  for (const id in waste) {
    const w = waste[id];
    if (!within(w.at, range)) continue;
    rep.wasteCost += w.cost;
    rep.wasteByReason[w.reason] += w.cost;
  }
  rep.rows = [...map.values()].sort((a, b) => b.usedCost - a.usedCost);
  return rep;
}
