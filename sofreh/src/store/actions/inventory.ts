/**
 * Purchasing, waste and counts on top of ./stock: purchase orders (draft → sent → partly/fully received, or
 * cancelled), the waste log (an ingredient, or a whole dish whose recipe comes off the shelf) and stock counts
 * that turn variances into "count" movements. New ingredients start empty.
 */
import type { Draft } from "immer";
import type { Ingredient, Localized, WasteEntry } from "@/mock/types";
import { uid } from "@/store/persist";
import { adjustStock, autoEightySix, receiveStock, usageOf } from "./stock";
import { audit, me, nowIso, nowMs, type D } from "./util";

export type IngredientInput = Pick<Ingredient, "name" | "category" | "unit" | "par" | "min" | "max" | "costPerUnit" | "supplierId" | "storage"> & { onHand?: number };

export function addIngredient(d: D, input: IngredientInput): string {
  const base = input.name.en.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "ingredient";
  let id = base;
  for (let i = 2; d.ingredients[id]; i++) id = `${base}-${i}`;
  d.ingredients[id] = { id, ...input, onHand: 0, batches: [], dailyUsage: 0 };
  if (input.onHand) receiveStock(d, id, input.onHand, { note: "Opening stock" });
  audit(d, me(), "inventory.add", { en: `added ingredient ${input.name.en}`, fa: `مادهٔ اولیهٔ ${input.name.fa} را افزود` }, { type: "ingredient", id, label: input.name.en });
  return id;
}

export function updateIngredient(d: D, id: string, patch: Partial<IngredientInput>) {
  const ing = d.ingredients[id];
  if (!ing) return;
  const rest: Partial<IngredientInput> = { ...patch };
  delete rest.onHand;
  Object.assign(ing, rest);
  autoEightySix(d);
}

function nextPoCode(d: D): string {
  let max = 0;
  for (const p of Object.values(d.purchaseOrders)) max = Math.max(max, Number(p.code.replace(/\D/g, "")) || 0);
  return `PO-${String(max + 1).padStart(4, "0")}`;
}

export type PoInput = { supplierId: string; lines: { ingredientId: string; qty: number; unitCost: number }[]; expectedAt: string; notes?: string };

export function createPurchaseOrder(d: D, input: PoInput): string {
  const id = uid("po");
  const code = nextPoCode(d);
  d.purchaseOrders[id] = { id, code, supplierId: input.supplierId, lines: input.lines.filter((l) => l.qty > 0), status: "draft", expectedAt: input.expectedAt, createdAt: nowIso(d), createdBy: me(), notes: input.notes };
  audit(d, me(), "po.create", { en: `drafted ${code} for ${d.suppliers[input.supplierId]?.name.en ?? "a supplier"}`, fa: `پیش‌نویس ${code} برای ${d.suppliers[input.supplierId]?.name.fa ?? "تأمین‌کننده"}` }, { type: "purchase_order", id, label: code });
  return id;
}

export function updatePurchaseOrder(d: D, id: string, patch: Partial<PoInput>) {
  const po = d.purchaseOrders[id];
  if (!po || po.status !== "draft") return;
  if (patch.lines) po.lines = patch.lines.filter((l) => l.qty > 0);
  if (patch.expectedAt) po.expectedAt = patch.expectedAt;
  if (patch.notes !== undefined) po.notes = patch.notes;
}

export function sendPurchaseOrder(d: D, id: string, channel: "email" | "whatsapp") {
  const po = d.purchaseOrders[id];
  if (!po || po.status !== "draft") return;
  po.status = "sent";
  po.sentAt = nowIso(d);
  po.notes = [po.notes, `Sent by ${channel === "email" ? "email" : "WhatsApp"} (simulated)`].filter(Boolean).join(" · ");
  audit(d, me(), "po.send", { en: `sent ${po.code} by ${channel}`, fa: `${po.code} را با ${channel === "email" ? "ایمیل" : "واتس‌اپ"} فرستاد` }, { type: "purchase_order", id, label: po.code });
}

/** Books what arrived: stock goes up at the actual cost, and the order is partly or fully received. */
export function receivePurchaseOrder(d: D, id: string, got: { ingredientId: string; qty: number; unitCost: number }[]) {
  const po = d.purchaseOrders[id];
  if (!po || (po.status !== "sent" && po.status !== "partial")) return;
  for (const g of got) {
    if (g.qty <= 0) continue;
    const line = po.lines.find((l) => l.ingredientId === g.ingredientId);
    if (line) {
      line.receivedQty = +((line.receivedQty ?? 0) + g.qty).toFixed(3);
      line.unitCost = g.unitCost;
    }
    receiveStock(d, g.ingredientId, g.qty, { refId: po.id, unitCost: g.unitCost, note: po.code });
  }
  const complete = po.lines.every((l) => (l.receivedQty ?? 0) >= l.qty * 0.98);
  po.status = complete ? "received" : "partial";
  po.receivedAt = nowIso(d);
  audit(d, me(), "po.receive", { en: `received ${po.code}${complete ? "" : " (part)"}`, fa: `${po.code} را ${complete ? "" : "به‌طور ناقص "}تحویل گرفت` }, { type: "purchase_order", id, label: po.code });
}

export function cancelPurchaseOrder(d: D, id: string) {
  const po = d.purchaseOrders[id];
  if (!po || po.status === "received") return;
  po.status = "cancelled";
}

export type WasteInput = { ingredientId?: string; itemId?: string; qty: number; reason: WasteEntry["reason"]; note?: string; photo?: string };

/** Logs waste and takes it off the shelf: an ingredient directly, a dish through its recipe. Returns its cost. */
export function logWaste(d: D, input: WasteInput): string {
  const id = uid("ws");
  let cost = 0;
  if (input.itemId) {
    const usage = usageOf(d, [{ id: "w", itemId: input.itemId, nameSnapshot: { en: "", fa: "" }, qty: input.qty, unitPrice: 0, modifiers: [], course: "main", stationId: "", kdsState: "done" }]);
    for (const [ingId, qty] of usage) {
      const ing = d.ingredients[ingId];
      if (!ing) continue;
      cost += qty * ing.costPerUnit;
      adjustStock(d, ingId, -qty, "waste", `${d.items[input.itemId]?.name.en ?? "Dish"} × ${input.qty}`);
    }
  } else if (input.ingredientId) {
    const ing = d.ingredients[input.ingredientId];
    if (ing) {
      cost = input.qty * ing.costPerUnit;
      adjustStock(d, input.ingredientId, -input.qty, "waste", input.note);
    }
  }
  d.waste[id] = { id, ingredientId: input.ingredientId, itemId: input.itemId, qty: input.qty, reason: input.reason, cost: Math.round(cost), at: nowIso(d), by: me(), note: input.note, photo: input.photo };
  return id;
}

/** Commits a count: every counted ingredient whose number differs gets a "count" movement for the difference. */
export function commitCount(d: D, counts: Record<string, number>, area: string): number {
  let changed = 0;
  for (const [ingId, counted] of Object.entries(counts)) {
    const ing = d.ingredients[ingId] as Draft<Ingredient> | undefined;
    if (!ing || !Number.isFinite(counted)) continue;
    const delta = +(counted - ing.onHand).toFixed(3);
    if (Math.abs(delta) < 1e-6) continue;
    adjustStock(d, ingId, delta, "count", `Stock count · ${area}`);
    changed++;
  }
  const text: Localized = { en: `counted ${area} (${changed} corrections)`, fa: `شمارش ${area} (${changed} اصلاح)` };
  audit(d, me(), "inventory.count", text, { type: "count", id: String(nowMs(d)), label: area });
  return changed;
}
