/**
 * Stock: sales deduct recipes (one aggregated "sales" movement per ingredient per day), receiving and
 * adjusting stock, and auto-86 — a dish whose ingredient runs out is taken off the POS and the guest menu,
 * and comes back when stock arrives.
 */
import type { Draft } from "immer";
import { dateKey } from "@/lib/time";
import type { Ingredient, OrderLine, StockMovement } from "@/mock/types";
import { uid } from "@/store/persist";
import { audit, me, notify, nowIso, nowMs, type D } from "./util";

const round = (ing: Draft<Ingredient>, n: number) => +n.toFixed(ing.unit === "pc" || ing.unit === "g" ? 0 : 3);

/** Quantity of each ingredient a set of lines uses (combos expand into their chosen items). */
export function usageOf(d: D, lines: OrderLine[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const l of lines) {
    if (l.voided) continue;
    const itemIds = l.comboChoices ? l.comboChoices.map((c) => c.itemId) : l.itemId ? [l.itemId] : [];
    for (const itemId of itemIds) {
      const item = d.items[itemId];
      if (!item) continue;
      for (const r of item.recipe) out.set(r.ingredientId, (out.get(r.ingredientId) ?? 0) + r.qty * l.qty * (1 + (r.wastePct ?? 0) / 100));
    }
  }
  return out;
}

export function deductStock(d: D, lines: OrderLine[]) {
  const usage = usageOf(d, lines);
  if (!usage.size) return;
  const at = nowIso(d);
  const day = dateKey(nowMs(d));
  for (const [ingId, qty] of usage) {
    const ing = d.ingredients[ingId];
    if (!ing) continue;
    const before = ing.onHand;
    const take = Math.min(before, qty);
    ing.onHand = round(ing, before - take);
    // Batches go first in, first out.
    let left = take;
    for (const b of ing.batches) {
      if (left <= 0) break;
      const t = Math.min(b.qty, left);
      b.qty = round(ing, b.qty - t);
      left -= t;
    }
    ing.batches = ing.batches.filter((b) => b.qty > 0);
    const mvId = `mv_sale_${day}_${ingId}`;
    const mv = d.movements[mvId];
    if (mv) {
      mv.delta = round(ing, mv.delta - take);
      mv.at = at;
    } else d.movements[mvId] = { id: mvId, ingredientId: ingId, delta: -round(ing, take), reason: "sale", at, by: "system", note: "Live sales" } satisfies StockMovement;
    if (before >= ing.min && ing.onHand < ing.min && ing.onHand > 0) {
      notify(d, {
        kind: "low_stock",
        category: "inventory",
        priority: "normal",
        title: { en: `${ing.name.en} is running low`, fa: `${ing.name.fa} رو به اتمام است` },
        body: { en: "Below the minimum level", fa: "کمتر از حداقل موجودی" },
        link: `/inventory?ingredient=${ing.id}`,
        refId: ing.id,
        actions: [{ id: "create_po", label: { en: "Create PO", fa: "ثبت سفارش خرید" }, intent: "primary" }],
      });
    }
  }
  autoEightySix(d);
}

/** Takes dishes off when an ingredient can't cover one portion, and puts them back when it can. */
export function autoEightySix(d: D) {
  for (const item of Object.values(d.items)) {
    if (item.autoEightySix === false && item.availability.status === "available") continue;
    const short = item.recipe.find((r) => (d.ingredients[r.ingredientId]?.onHand ?? Infinity) < r.qty);
    if (short && item.availability.status === "available") {
      const ing = d.ingredients[short.ingredientId];
      item.availability = { status: "86", auto86: true, reason: `Out of stock: ${ing.name.en.toLowerCase()}` };
      notify(d, {
        kind: "item_86",
        category: "inventory",
        priority: "high",
        title: { en: `${item.name.en} is 86'd`, fa: `${item.name.fa} ناموجود شد` },
        body: { en: `Out of stock: ${ing.name.en}. Hidden from the POS and the guest menu.`, fa: `${ing.name.fa} تمام شد؛ از صندوق و منوی مهمان برداشته شد.` },
        link: `/menu/items/${item.id}`,
        refId: item.id,
      });
      audit(d, "system", "menu.auto86", { en: `86'd ${item.name.en} (out of ${ing.name.en.toLowerCase()})`, fa: `${item.name.fa} را ناموجود کرد (${ing.name.fa} تمام شد)` }, { type: "item", id: item.id, label: item.name.en });
    } else if (!short && item.availability.status === "86" && item.availability.auto86) {
      item.availability = { status: "available" };
    }
  }
}

export function receiveStock(d: D, ingredientId: string, qty: number, opts: { refId?: string; unitCost?: number; note?: string; by?: string } = {}) {
  const ing = d.ingredients[ingredientId];
  if (!ing || qty <= 0) return;
  const at = nowIso(d);
  ing.onHand = round(ing, ing.onHand + qty);
  if (opts.unitCost) ing.costPerUnit = opts.unitCost;
  ing.batches.push({ id: uid("b"), qty, receivedAt: at, expiresAt: new Date(nowMs(d) + 7 * 86_400_000).toISOString() });
  const id = uid("mv");
  d.movements[id] = { id, ingredientId, delta: qty, reason: "receive", refId: opts.refId, at, by: opts.by ?? me(), note: opts.note };
  autoEightySix(d);
}

export function adjustStock(d: D, ingredientId: string, delta: number, reason: StockMovement["reason"], note?: string, by = me()) {
  const ing = d.ingredients[ingredientId];
  if (!ing || !delta) return;
  ing.onHand = Math.max(0, round(ing, ing.onHand + delta));
  const id = uid("mv");
  d.movements[id] = { id, ingredientId, delta, reason, at: nowIso(d), by, note };
  autoEightySix(d);
}

/** How many portions of a dish the current stock can make. */
export function canMake(d: { items: D["items"]; ingredients: D["ingredients"] }, itemId: string): number {
  const item = d.items[itemId];
  if (!item || !item.recipe.length) return Infinity;
  return Math.floor(Math.min(...item.recipe.map((r) => (d.ingredients[r.ingredientId]?.onHand ?? 0) / r.qty)));
}
