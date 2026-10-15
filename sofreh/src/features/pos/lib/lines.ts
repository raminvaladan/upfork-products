/**
 * Building ticket lines: modifier selections (validation, defaults, prices), dish lines, combo lines and the
 * delivery-fee line. Pure functions; ids come from the caller.
 */
import type { Channel, Combo, Course, Ingredient, Localized, MenuItem, ModifierGroup, OrderLine, OrderLineModifier } from "@/mock/types";

/** groupId → optionId → quantity. */
export type Selection = Record<string, Record<string, number>>;

export const priceFor = (item: MenuItem, channel: Channel) => item.channelPrices?.[channel]?.amount ?? item.price.amount;

export const groupsOf = (item: MenuItem, groups: Record<string, ModifierGroup>) =>
  item.modifierGroupIds.map((id) => groups[id]).filter((g): g is ModifierGroup => !!g && g.active !== false);

export function defaultSelection(item: MenuItem, groups: Record<string, ModifierGroup>): Selection {
  const sel: Selection = {};
  for (const g of groupsOf(item, groups)) {
    sel[g.id] = {};
    if (g.selection === "single") {
      const def = g.options.find((o) => o.isDefault);
      if (def) sel[g.id][def.id] = 1;
    }
  }
  return sel;
}

export function selectionFromLine(line: OrderLine): Selection {
  const sel: Selection = {};
  for (const m of line.modifiers) (sel[m.groupId] ??= {})[m.optionId] = m.qty ?? 1;
  return sel;
}

export const pickedCount = (sel: Selection, groupId: string) => Object.keys(sel[groupId] ?? {}).length;

/** The smallest number of choices a group needs (a required group needs at least one). */
export const groupMin = (g: ModifierGroup) => Math.max(g.min, g.required ? 1 : 0);

export function groupValid(g: ModifierGroup, sel: Selection): boolean {
  const n = pickedCount(sel, g.id);
  return n >= groupMin(g) && n <= Math.max(g.max, groupMin(g));
}

export function firstInvalidGroup(item: MenuItem, groups: Record<string, ModifierGroup>, sel: Selection): ModifierGroup | undefined {
  return groupsOf(item, groups).find((g) => !groupValid(g, sel));
}

/** True when tapping the dish should open the modifier sheet (it has a required choice). */
export const needsSheet = (item: MenuItem, groups: Record<string, ModifierGroup>) => groupsOf(item, groups).some((g) => g.required || g.min > 0);

/** Quick add works when every required group has a default. */
export const canQuickAdd = (item: MenuItem, groups: Record<string, ModifierGroup>) => !firstInvalidGroup(item, groups, defaultSelection(item, groups));

/** Toggles an option: single groups swap, multi groups add up to `max`. Returns null when the group is full. */
export function toggleOption(g: ModifierGroup, sel: Selection, optionId: string): Selection | null {
  const cur = { ...(sel[g.id] ?? {}) };
  if (g.selection === "single") {
    if (cur[optionId] && groupMin(g) === 0) return { ...sel, [g.id]: {} };
    return { ...sel, [g.id]: { [optionId]: 1 } };
  }
  if (cur[optionId]) delete cur[optionId];
  else {
    if (Object.keys(cur).length >= g.max) return null;
    cur[optionId] = 1;
  }
  return { ...sel, [g.id]: cur };
}

export function setOptionQty(sel: Selection, groupId: string, optionId: string, qty: number): Selection {
  const cur = { ...(sel[groupId] ?? {}) };
  if (qty <= 0) delete cur[optionId];
  else cur[optionId] = qty;
  return { ...sel, [groupId]: cur };
}

export function toModifiers(item: MenuItem, groups: Record<string, ModifierGroup>, sel: Selection): OrderLineModifier[] {
  const out: OrderLineModifier[] = [];
  for (const g of groupsOf(item, groups)) {
    for (const o of g.options) {
      const qty = sel[g.id]?.[o.id];
      if (!qty) continue;
      out.push({ groupId: g.id, optionId: o.id, nameSnapshot: o.name, priceDelta: o.priceDelta.amount, qty: qty > 1 ? qty : undefined });
    }
  }
  return out;
}

export const unitWith = (base: number, mods: OrderLineModifier[]) => base + mods.reduce((s, m) => s + m.priceDelta * (m.qty ?? 1), 0);

export type LineOpts = { id: string; qty: number; note?: string; allergy?: boolean; seat?: number; course: Course; channel: Channel };

export function itemLine(item: MenuItem, groups: Record<string, ModifierGroup>, sel: Selection, o: LineOpts): OrderLine {
  return {
    id: o.id,
    itemId: item.id,
    nameSnapshot: item.name,
    qty: o.qty,
    unitPrice: priceFor(item, o.channel),
    modifiers: toModifiers(item, groups, sel),
    note: o.note?.trim() || undefined,
    allergy: o.allergy || undefined,
    seat: o.seat,
    course: o.course,
    stationId: item.stationId,
    kdsState: "queued",
  };
}

/** Two unsent lines that would print the same on a kitchen ticket can be merged into one. */
export function sameLine(a: OrderLine, b: OrderLine): boolean {
  if (a.sentAt || b.sentAt || a.voided || b.voided || a.discount || b.discount) return false;
  if (a.itemId !== b.itemId || a.comboId !== b.comboId || a.note !== b.note || a.seat !== b.seat || a.course !== b.course || !!a.allergy !== !!b.allergy) return false;
  const key = (l: OrderLine) => l.modifiers.map((m) => `${m.groupId}:${m.optionId}:${m.qty ?? 1}`).sort().join("|") + (l.comboChoices ?? []).map((c) => c.itemId).join(",");
  return key(a) === key(b);
}

/* ───────────── Combos ───────────── */

export type ComboChoice = { slotId: string; itemId: string };

export function slotOptions(combo: Combo, slotId: string, items: Record<string, MenuItem>): MenuItem[] {
  const slot = combo.slots.find((s) => s.id === slotId);
  if (!slot) return [];
  const ids = slot.itemIds?.length ? slot.itemIds : Object.values(items).filter((i) => slot.categoryIds.includes(i.categoryId)).sort((a, b) => a.sortOrder - b.sortOrder).map((i) => i.id);
  return ids.map((id) => items[id]).filter((i): i is MenuItem => !!i && i.active && i.availability.status !== "hidden");
}

/** Combo price (as the seed prices combos), the price of the dishes bought separately and the saving. */
export function comboPrice(combo: Combo, items: Record<string, MenuItem>, choices: ComboChoice[]) {
  const full = choices.reduce((s, c) => s + (items[c.itemId]?.price.amount ?? 0), 0);
  const up = combo.slots.reduce((s, slot) => s + (slot.upcharges?.[choices.find((c) => c.slotId === slot.id)?.itemId ?? ""] ?? 0), 0);
  const price = combo.pricing.type === "fixed" ? combo.pricing.value + up : Math.round(full * (1 - combo.pricing.value / 100)) + up;
  return { price, full, savings: Math.max(0, full - price) };
}

export function comboLine(combo: Combo, items: Record<string, MenuItem>, choices: ComboChoice[], o: Omit<LineOpts, "course" | "channel"> & { course?: Course }): OrderLine {
  const first = items[choices[0]?.itemId];
  return {
    id: o.id,
    comboId: combo.id,
    comboChoices: choices.map((c) => ({ slotId: c.slotId, itemId: c.itemId, nameSnapshot: items[c.itemId].name })),
    nameSnapshot: combo.name,
    qty: o.qty,
    unitPrice: comboPrice(combo, items, choices).price,
    modifiers: [],
    note: o.note?.trim() || undefined,
    allergy: o.allergy || undefined,
    seat: o.seat,
    course: o.course ?? "main",
    stationId: first?.stationId ?? "grill",
    kdsState: "queued",
  };
}

/* ───────────── Charges and costs ───────────── */

export function feeLine(id: string, zoneName: Localized, fee: number): OrderLine {
  return {
    id,
    nameSnapshot: { en: `Delivery fee · ${zoneName.en}`, fa: `هزینهٔ ارسال · ${zoneName.fa}` },
    qty: 1,
    unitPrice: fee,
    modifiers: [],
    course: "main",
    stationId: "expo",
    kdsState: "queued",
  };
}

/** Food cost of one portion from the recipe and today's ingredient prices (managers' quick look). */
export function itemCost(item: MenuItem, ingredients: Record<string, Ingredient>): number {
  if (item.cost) return item.cost.amount;
  return Math.round(item.recipe.reduce((s, r) => s + r.qty * (1 + (r.wastePct ?? 0) / 100) * (ingredients[r.ingredientId]?.costPerUnit ?? 0), 0));
}

/** The stored label of a manual discount (kept in both languages, like every label on an order). */
export function discountLabel(kind: "percent" | "amount", value: number, reason?: Localized): Localized {
  const faNum = (n: number) => new Intl.NumberFormat("fa-IR").format(n);
  const pre = (x: "en" | "fa") => (reason ? `${reason[x]} · ` : "");
  if (kind === "percent" && value >= 100) return { en: `${pre("en")}On the house`, fa: `${pre("fa")}مهمان رستوران` };
  if (kind === "percent") return { en: `${pre("en")}${value}% off`, fa: `${pre("fa")}${faNum(value)}٪ تخفیف` };
  return reason ?? { en: "Discount", fa: "تخفیف" };
}
