/**
 * Inventory read-side helpers: an ingredient's status, days of cover, value, what it goes into, and what to
 * reorder. Pure functions over store data.
 */
import { DAY } from "@/lib/time";
import type { Db, Ingredient, PurchaseOrder, StockMovement, Unit } from "@/mock/types";

export type StockState = "adequate" | "low" | "out" | "expiring";

export const expiringBatches = (ing: Ingredient, now: number, days = 3) => ing.batches.filter((b) => b.qty > 0 && new Date(b.expiresAt).getTime() - now <= days * DAY);

export function stockState(ing: Ingredient, now: number): StockState {
  if (ing.onHand <= 0) return "out";
  if (ing.onHand < ing.min) return "low";
  if (expiringBatches(ing, now).length) return "expiring";
  return "adequate";
}

/** Days the stock lasts at the cached 14-day average use (Infinity when it isn't used). */
export const coverDays = (ing: Ingredient) => (ing.dailyUsage > 0 ? ing.onHand / ing.dailyUsage : Infinity);

export const stockValue = (ing: Ingredient) => Math.round(ing.onHand * ing.costPerUnit);

/** Sensible ordering steps per unit, so suggestions read like real orders (2.5 kg, not 2.37). */
const STEP: Record<Unit, number> = { kg: 0.5, g: 100, l: 0.5, ml: 100, pc: 1 };
export const roundUp = (qty: number, unit: Unit) => Math.ceil(qty / STEP[unit] - 1e-9) * STEP[unit];

/** What to order to get back to par, counting what's already on its way (nothing when already there). */
export const suggestedQty = (ing: Ingredient, onOrder = 0) => Math.max(0, roundUp(ing.par - ing.onHand - onOrder, ing.unit));

/** Below the minimum and not already covered by an open order. */
export const needsOrder = (ing: Ingredient, onOrder = 0) => ing.onHand + onOrder < ing.min || ing.onHand + onOrder <= 0;

/** Quantity still to arrive per ingredient from drafts, sent and part-received orders. */
export function onOrderMap(pos: Db["purchaseOrders"]): Map<string, number> {
  const out = new Map<string, number>();
  for (const p of Object.values(pos)) {
    if (p.status !== "draft" && p.status !== "sent" && p.status !== "partial") continue;
    for (const l of p.lines) out.set(l.ingredientId, (out.get(l.ingredientId) ?? 0) + Math.max(0, l.qty - (l.receivedQty ?? 0)));
  }
  return out;
}

export const poTotal = (po: Pick<PurchaseOrder, "lines">) => Math.round(po.lines.reduce((s, l) => s + l.qty * l.unitCost, 0));
export const poReceivedTotal = (po: Pick<PurchaseOrder, "lines">) => Math.round(po.lines.reduce((s, l) => s + (l.receivedQty ?? 0) * l.unitCost, 0));
export const isOpenPo = (po: Pick<PurchaseOrder, "status">) => po.status === "draft" || po.status === "sent" || po.status === "partial";

/** Latest movement per ingredient. */
export function lastMovements(movements: Db["movements"]): Map<string, StockMovement> {
  const out = new Map<string, StockMovement>();
  for (const m of Object.values(movements)) {
    const cur = out.get(m.ingredientId);
    if (!cur || m.at > cur.at) out.set(m.ingredientId, m);
  }
  return out;
}

/** Dishes whose recipe uses an ingredient. */
export function dishesUsing(items: Db["items"], ingredientId: string) {
  return Object.values(items).filter((i) => i.recipe.some((r) => r.ingredientId === ingredientId));
}

/** Daily in/out and closing level for the last `days` days, newest last. Levels walk back from today's stock. */
export function dailyFlow(ing: Ingredient, movements: StockMovement[], now: number, days = 30) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const first = start.getTime() - (days - 1) * DAY;
  const buckets = Array.from({ length: days }, (_, i) => ({ at: first + i * DAY, inQty: 0, outQty: 0, level: 0 }));
  for (const m of movements) {
    const t = new Date(m.at).getTime();
    if (t < first) continue;
    const i = Math.min(days - 1, Math.floor((t - first) / DAY));
    if (m.delta >= 0) buckets[i].inQty += m.delta;
    else buckets[i].outQty += -m.delta;
  }
  let level = ing.onHand;
  for (let i = days - 1; i >= 0; i--) {
    buckets[i].level = Math.max(0, +level.toFixed(3));
    level -= buckets[i].inQty - buckets[i].outQty;
  }
  return buckets;
}
