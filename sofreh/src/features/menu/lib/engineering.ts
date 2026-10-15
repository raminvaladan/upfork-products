/**
 * Menu engineering (Kasavana–Smith) and attach rates, from the order history. Pure functions.
 *
 * Popularity index = a dish's share of units sold ÷ an equal share (1 / N). A dish is popular at ≥ 0.7
 * (the 70 % rule). Contribution margin = average selling price − food cost; high when at or above the
 * menu's weighted average. Stars (popular, high margin) · Plowhorses (popular, low) · Puzzles (unpopular,
 * high) · Dogs (unpopular, low).
 */
import type { Ingredient, MenuItem, Order } from "@/mock/types";
import { effectiveCost } from "./costing";

export const POP_THRESHOLD = 0.7;

export type EngClass = "star" | "plowhorse" | "puzzle" | "dog";
export type EngAction = "promote" | "reprice" | "rework" | "remove";
export const actionFor: Record<EngClass, EngAction> = { star: "promote", plowhorse: "reprice", puzzle: "rework", dog: "remove" };

export type EngRow = {
  itemId: string;
  categoryId: string;
  sold: number;
  revenue: number;
  avgPrice: number;
  cost: number;
  cm: number;
  totalCm: number;
  mix: number;
  popIndex: number;
  cls: EngClass;
  action: EngAction;
};

export type Engineering = { rows: EngRow[]; avgCm: number; totalUnits: number; orders: number };

const counted = (o: Order) => o.status !== "cancelled" && o.status !== "draft" && o.status !== "held" && o.status !== "refunded";

export function ordersIn(orders: Record<string, Order>, from: number, to: number): Order[] {
  const a = new Date(from).toISOString();
  const b = new Date(to).toISOString();
  const out: Order[] = [];
  for (const o of Object.values(orders)) if (o.createdAt >= a && o.createdAt < b && counted(o)) out.push(o);
  return out;
}

export function engineer(orders: Order[], items: Record<string, MenuItem>, ingredients: Record<string, Ingredient>, categoryIds: string[]): Engineering {
  const menu = Object.values(items).filter((i) => i.active && (!categoryIds.length || categoryIds.includes(i.categoryId)));
  const sold = new Map<string, { units: number; revenue: number }>();
  for (const i of menu) sold.set(i.id, { units: 0, revenue: 0 });
  for (const o of orders)
    for (const l of o.lines) {
      if (!l.itemId || l.voided) continue;
      const s = sold.get(l.itemId);
      if (!s) continue;
      s.units += l.qty;
      s.revenue += l.unitPrice * l.qty;
    }
  const n = menu.length || 1;
  const totalUnits = [...sold.values()].reduce((a, s) => a + s.units, 0);
  const base = menu.map((i) => {
    const s = sold.get(i.id)!;
    const avgPrice = s.units ? s.revenue / s.units : i.price.amount;
    const cost = effectiveCost(i, ingredients);
    const cm = avgPrice - cost;
    const mix = totalUnits ? s.units / totalUnits : 0;
    return { itemId: i.id, categoryId: i.categoryId, sold: s.units, revenue: s.revenue, avgPrice: Math.round(avgPrice), cost, cm: Math.round(cm), totalCm: Math.round(cm * s.units), mix, popIndex: mix * n };
  });
  const avgCm = totalUnits ? base.reduce((a, r) => a + r.cm * r.sold, 0) / totalUnits : 0;
  const rows = base.map((r) => {
    const popular = r.popIndex >= POP_THRESHOLD;
    const high = r.cm >= avgCm;
    const cls: EngClass = popular ? (high ? "star" : "plowhorse") : high ? "puzzle" : "dog";
    return { ...r, cls, action: actionFor[cls] };
  });
  return { rows, avgCm: Math.round(avgCm), totalUnits, orders: orders.length };
}

export type AttachPair = { anchorCategoryId: string; itemId: string; rate: number; together: number; anchorOrders: number };

/**
 * "What sells with what": of the orders with a dish from category A, the share that also had dish B (from
 * another category). The best two companions per category, ranked by rate; small samples are left out.
 */
export function attachRates(orders: Order[], items: Record<string, MenuItem>, opts: { minAnchor?: number; minTogether?: number; perAnchor?: number; limit?: number } = {}): AttachPair[] {
  const { minAnchor = 20, minTogether = 8, perAnchor = 2, limit = 12 } = opts;
  const anchorCount = new Map<string, number>();
  const pairCount = new Map<string, number>();
  for (const o of orders) {
    const ids = new Set<string>();
    for (const l of o.lines) {
      if (l.voided) continue;
      if (l.itemId) ids.add(l.itemId);
      for (const c of l.comboChoices ?? []) ids.add(c.itemId);
    }
    const cats = new Set<string>();
    for (const id of ids) if (items[id]) cats.add(items[id].categoryId);
    for (const c of cats) {
      anchorCount.set(c, (anchorCount.get(c) ?? 0) + 1);
      for (const id of ids) if (items[id] && items[id].categoryId !== c) pairCount.set(`${c}|${id}`, (pairCount.get(`${c}|${id}`) ?? 0) + 1);
    }
  }
  const byAnchor = new Map<string, AttachPair[]>();
  for (const [key, together] of pairCount) {
    const [anchorCategoryId, itemId] = key.split("|");
    const anchorOrders = anchorCount.get(anchorCategoryId) ?? 0;
    if (anchorOrders < minAnchor || together < minTogether) continue;
    const list = byAnchor.get(anchorCategoryId) ?? [];
    list.push({ anchorCategoryId, itemId, rate: together / anchorOrders, together, anchorOrders });
    byAnchor.set(anchorCategoryId, list);
  }
  return [...byAnchor.values()]
    .flatMap((list) => list.sort((a, b) => b.rate - a.rate).slice(0, perAnchor))
    .sort((a, b) => b.rate - a.rate)
    .slice(0, limit);
}
