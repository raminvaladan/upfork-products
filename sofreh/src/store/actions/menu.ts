/**
 * Menu: dishes, categories, modifier groups, combos and promotions. The POS, the guest menu, the kitchen
 * screen and the reports all read `d.items` and friends, so a change here (an 86, a new price) shows up in
 * every open tab at once.
 */
import type { Category, Combo, MenuItem, ModifierGroup, Promotion } from "@/mock/types";
import { audit, me, notify, nowIso, type D } from "./util";

const label = (x: { name: { en: string } }) => x.name.en;

/* ───────────── Dishes ───────────── */

/** Creates or replaces a dish. Records a price change in the price history. */
export function saveItem(d: D, item: MenuItem) {
  const prev = d.items[item.id];
  const at = nowIso(d);
  const history = [...(prev?.priceHistory ?? item.priceHistory ?? [])];
  if (!prev || prev.price.amount !== item.price.amount) history.push({ at, amount: item.price.amount });
  d.items[item.id] = { ...item, priceHistory: history, updatedAt: at };
  const fa = item.name.fa || item.name.en;
  audit(
    d,
    me(),
    prev ? "menu.item.update" : "menu.item.create",
    prev ? { en: `Updated ${item.name.en}`, fa: `${fa} را ویرایش کرد` } : { en: `Added ${item.name.en} to the menu`, fa: `${fa} را به منو افزود` },
    { type: "item", id: item.id, label: label(item) },
    prev && prev.price.amount !== item.price.amount ? { price: [prev.price.amount, item.price.amount] } : undefined,
  );
}

export function deleteItems(d: D, ids: string[]) {
  for (const id of ids) {
    const item = d.items[id];
    if (!item) continue;
    delete d.items[id];
    audit(d, me(), "menu.item.delete", { en: `Deleted ${item.name.en}`, fa: `${item.name.fa} را حذف کرد` }, { type: "item", id, label: label(item) });
  }
}

/** Puts deleted dishes back (Undo). */
export function restoreItems(d: D, items: MenuItem[]) {
  for (const item of items) d.items[item.id] = item;
}

export function setItemsActive(d: D, ids: string[], active: boolean) {
  const at = nowIso(d);
  for (const id of ids) {
    const item = d.items[id];
    if (!item || item.active === active) continue;
    item.active = active;
    item.updatedAt = at;
  }
}

/** 86 (take off sale) or bring back. An 86 greys the dish on the POS and hides it on the guest menu. */
export function setEightySix(d: D, ids: string[], on: boolean, reason?: string) {
  const at = nowIso(d);
  for (const id of ids) {
    const item = d.items[id];
    if (!item) continue;
    if (on && item.availability.status !== "86") {
      item.availability = { status: "86", reason };
      notify(d, {
        kind: "item_86",
        category: "inventory",
        priority: "high",
        title: { en: `${item.name.en} is 86'd`, fa: `${item.name.fa} ناموجود شد` },
        body: { en: "Taken off the POS and the guest menu by hand.", fa: "به‌صورت دستی از صندوق و منوی مهمان برداشته شد." },
        link: `/menu/items/${item.id}`,
        refId: item.id,
      });
      audit(d, me(), "menu.item.86", { en: `86'd ${item.name.en}`, fa: `${item.name.fa} را ناموجود کرد` }, { type: "item", id, label: label(item) });
    } else if (!on && item.availability.status !== "available") {
      item.availability = { status: "available" };
      audit(d, me(), "menu.item.un86", { en: `Put ${item.name.en} back on sale`, fa: `${item.name.fa} را دوباره موجود کرد` }, { type: "item", id, label: label(item) });
    } else continue;
    item.updatedAt = at;
  }
}

export function moveItems(d: D, ids: string[], categoryId: string) {
  const cat = d.categories[categoryId];
  if (!cat) return;
  let next = Math.max(-1, ...Object.values(d.items).filter((i) => i.categoryId === categoryId).map((i) => i.sortOrder)) + 1;
  const at = nowIso(d);
  for (const id of ids) {
    const item = d.items[id];
    if (!item || item.categoryId === categoryId) continue;
    item.categoryId = categoryId;
    item.sortOrder = next++;
    item.updatedAt = at;
  }
}

/** New prices, one per dish (bulk adjust and inline editing). */
export function setPrices(d: D, prices: Record<string, number>) {
  const at = nowIso(d);
  for (const [id, amount] of Object.entries(prices)) {
    const item = d.items[id];
    if (!item || item.price.amount === amount || amount < 0) continue;
    audit(d, me(), "menu.item.price", { en: `Repriced ${item.name.en}`, fa: `قیمت ${item.name.fa} را تغییر داد` }, { type: "item", id, label: label(item) }, { price: [item.price.amount, amount] });
    item.price = { ...item.price, amount };
    item.priceHistory = [...(item.priceHistory ?? []), { at, amount }];
    item.updatedAt = at;
  }
}

export function attachModifierGroup(d: D, ids: string[], groupId: string) {
  if (!d.modifierGroups[groupId]) return;
  const at = nowIso(d);
  for (const id of ids) {
    const item = d.items[id];
    if (!item || item.modifierGroupIds.includes(groupId)) continue;
    item.modifierGroupIds.push(groupId);
    item.updatedAt = at;
  }
}

/** The order of dishes inside a category, after a drag. */
export function reorderItems(d: D, orderedIds: string[]) {
  orderedIds.forEach((id, i) => {
    if (d.items[id]) d.items[id].sortOrder = i;
  });
}

/* ───────────── Categories ───────────── */

export function saveCategory(d: D, cat: Category) {
  const prev = d.categories[cat.id];
  d.categories[cat.id] = cat;
  audit(d, me(), prev ? "menu.category.update" : "menu.category.create", prev ? { en: `Updated the ${cat.name.en} category`, fa: `دستهٔ ${cat.name.fa} را ویرایش کرد` } : { en: `Added the ${cat.name.en} category`, fa: `دستهٔ ${cat.name.fa} را افزود` }, { type: "category", id: cat.id, label: label(cat) });
}

export function deleteCategory(d: D, id: string) {
  const cat = d.categories[id];
  if (!cat || Object.values(d.items).some((i) => i.categoryId === id)) return;
  delete d.categories[id];
  audit(d, me(), "menu.category.delete", { en: `Deleted the ${cat.name.en} category`, fa: `دستهٔ ${cat.name.fa} را حذف کرد` }, { type: "category", id, label: label(cat) });
}

export function reorderCategories(d: D, orderedIds: string[]) {
  orderedIds.forEach((id, i) => {
    if (d.categories[id]) d.categories[id].sortOrder = i;
  });
}

export function setCategoryActive(d: D, id: string, active: boolean) {
  if (d.categories[id]) d.categories[id].active = active;
}

/* ───────────── Modifier groups ───────────── */

export function saveModifierGroup(d: D, group: ModifierGroup) {
  const prev = d.modifierGroups[group.id];
  d.modifierGroups[group.id] = group;
  audit(d, me(), prev ? "menu.modifiers.update" : "menu.modifiers.create", prev ? { en: `Updated the ${group.name.en} options`, fa: `گزینه‌های ${group.name.fa} را ویرایش کرد` } : { en: `Added the ${group.name.en} options`, fa: `گزینه‌های ${group.name.fa} را افزود` }, { type: "modifierGroup", id: group.id, label: label(group) });
}

/** Deletes a group and detaches it from every dish. Returns the dishes it was on (for Undo). */
export function deleteModifierGroup(d: D, id: string): string[] {
  const group = d.modifierGroups[id];
  if (!group) return [];
  const usedBy: string[] = [];
  for (const item of Object.values(d.items)) {
    if (!item.modifierGroupIds.includes(id)) continue;
    item.modifierGroupIds = item.modifierGroupIds.filter((g) => g !== id);
    usedBy.push(item.id);
  }
  delete d.modifierGroups[id];
  audit(d, me(), "menu.modifiers.delete", { en: `Deleted the ${group.name.en} options`, fa: `گزینه‌های ${group.name.fa} را حذف کرد` }, { type: "modifierGroup", id, label: label(group) });
  return usedBy;
}

export function restoreModifierGroup(d: D, group: ModifierGroup, usedBy: string[]) {
  d.modifierGroups[group.id] = group;
  for (const id of usedBy) {
    const item = d.items[id];
    if (item && !item.modifierGroupIds.includes(group.id)) item.modifierGroupIds.push(group.id);
  }
}

export function setModifierGroupActive(d: D, id: string, active: boolean) {
  if (d.modifierGroups[id]) d.modifierGroups[id].active = active;
}

/* ───────────── Combos ───────────── */

export function saveCombo(d: D, combo: Combo) {
  const prev = d.combos[combo.id];
  d.combos[combo.id] = combo;
  audit(d, me(), prev ? "menu.combo.update" : "menu.combo.create", prev ? { en: `Updated the ${combo.name.en} combo`, fa: `منوی ترکیبی ${combo.name.fa} را ویرایش کرد` } : { en: `Created the ${combo.name.en} combo`, fa: `منوی ترکیبی ${combo.name.fa} را ساخت` }, { type: "combo", id: combo.id, label: label(combo) });
}

export function deleteCombo(d: D, id: string) {
  const combo = d.combos[id];
  if (!combo) return;
  delete d.combos[id];
  audit(d, me(), "menu.combo.delete", { en: `Deleted the ${combo.name.en} combo`, fa: `منوی ترکیبی ${combo.name.fa} را حذف کرد` }, { type: "combo", id, label: label(combo) });
}

export function setComboActive(d: D, id: string, active: boolean) {
  if (d.combos[id]) d.combos[id].active = active;
}

/* ───────────── Promotions ───────────── */

export function savePromotion(d: D, promo: Promotion) {
  const prev = d.promotions[promo.id];
  d.promotions[promo.id] = { ...promo, used: prev?.used ?? promo.used ?? 0 };
  audit(d, me(), prev ? "menu.promotion.update" : "menu.promotion.create", prev ? { en: `Updated the ${promo.name.en} promotion`, fa: `پیشنهاد ${promo.name.fa} را ویرایش کرد` } : { en: `Created the ${promo.name.en} promotion`, fa: `پیشنهاد ${promo.name.fa} را ساخت` }, { type: "promotion", id: promo.id, label: promo.code ?? label(promo) });
}

export function deletePromotion(d: D, id: string) {
  const promo = d.promotions[id];
  if (!promo) return;
  delete d.promotions[id];
  audit(d, me(), "menu.promotion.delete", { en: `Deleted the ${promo.name.en} promotion`, fa: `پیشنهاد ${promo.name.fa} را حذف کرد` }, { type: "promotion", id, label: promo.code ?? label(promo) });
}

export function setPromotionActive(d: D, id: string, active: boolean) {
  const promo = d.promotions[id];
  if (!promo) return;
  promo.active = active;
  audit(d, me(), active ? "menu.promotion.resume" : "menu.promotion.pause", active ? { en: `Resumed ${promo.name.en}`, fa: `${promo.name.fa} را از سر گرفت` } : { en: `Paused ${promo.name.en}`, fa: `${promo.name.fa} را متوقف کرد` }, { type: "promotion", id, label: promo.code ?? label(promo) });
}

/** Puts back a deleted category, combo or promotion (Undo). */
export function restoreEntity(d: D, kind: "categories" | "combos" | "promotions", entity: Category | Combo | Promotion) {
  (d[kind] as Record<string, Category | Combo | Promotion>)[entity.id] = entity;
}
