"use client";

/**
 * The menu module's calls to the mock API. Each write is optimistic; when the demo injects a failure the
 * change rolls back everywhere and `run` shows the error toast.
 */
import { toast } from "sonner";
import { ApiError, mutate } from "@/mock/api";
import type { Category, Combo, MenuItem, ModifierGroup, Promotion } from "@/mock/types";
import * as menu from "@/store/actions/menu";

export const menuApi = {
  saveItem: (item: MenuItem) => mutate("menu.item.save", (d) => menu.saveItem(d, item)),
  deleteItems: (ids: string[]) => mutate("menu.item.delete", (d) => menu.deleteItems(d, ids)),
  restoreItems: (items: MenuItem[]) => mutate("menu.item.restore", (d) => menu.restoreItems(d, items)),
  setActive: (ids: string[], active: boolean) => mutate("menu.item.active", (d) => menu.setItemsActive(d, ids, active)),
  set86: (ids: string[], on: boolean, reason?: string) => mutate("menu.item.86", (d) => menu.setEightySix(d, ids, on, reason)),
  move: (ids: string[], categoryId: string) => mutate("menu.item.move", (d) => menu.moveItems(d, ids, categoryId)),
  setPrices: (prices: Record<string, number>) => mutate("menu.item.price", (d) => menu.setPrices(d, prices)),
  attachGroup: (ids: string[], groupId: string) => mutate("menu.item.attach", (d) => menu.attachModifierGroup(d, ids, groupId)),
  reorderItems: (ids: string[]) => mutate("menu.item.reorder", (d) => menu.reorderItems(d, ids)),

  saveCategory: (cat: Category) => mutate("menu.category.save", (d) => menu.saveCategory(d, cat)),
  deleteCategory: (id: string) => mutate("menu.category.delete", (d) => menu.deleteCategory(d, id)),
  reorderCategories: (ids: string[]) => mutate("menu.category.reorder", (d) => menu.reorderCategories(d, ids)),
  setCategoryActive: (id: string, active: boolean) => mutate("menu.category.active", (d) => menu.setCategoryActive(d, id, active)),

  saveGroup: (g: ModifierGroup) => mutate("menu.modifiers.save", (d) => menu.saveModifierGroup(d, g)),
  deleteGroup: (id: string) => mutate("menu.modifiers.delete", (d) => menu.deleteModifierGroup(d, id)),
  restoreGroup: (g: ModifierGroup, usedBy: string[]) => mutate("menu.modifiers.restore", (d) => menu.restoreModifierGroup(d, g, usedBy)),
  setGroupActive: (id: string, active: boolean) => mutate("menu.modifiers.active", (d) => menu.setModifierGroupActive(d, id, active)),

  saveCombo: (c: Combo) => mutate("menu.combo.save", (d) => menu.saveCombo(d, c)),
  deleteCombo: (id: string) => mutate("menu.combo.delete", (d) => menu.deleteCombo(d, id)),
  setComboActive: (id: string, active: boolean) => mutate("menu.combo.active", (d) => menu.setComboActive(d, id, active)),

  savePromotion: (p: Promotion) => mutate("menu.promotion.save", (d) => menu.savePromotion(d, p)),
  deletePromotion: (id: string) => mutate("menu.promotion.delete", (d) => menu.deletePromotion(d, id)),
  setPromotionActive: (id: string, active: boolean) => mutate("menu.promotion.active", (d) => menu.setPromotionActive(d, id, active)),

  restore: (kind: "categories" | "combos" | "promotions", entity: Category | Combo | Promotion) => mutate("menu.restore", (d) => menu.restoreEntity(d, kind, entity)),
};

/**
 * Runs a write and reports the outcome: a success toast (optionally with Undo), or the rolled-back error.
 * Resolves to true when the change stuck.
 */
export async function run(
  call: Promise<unknown>,
  messages: { success?: string; error: string; errorHint?: string; undo?: { label: string; onUndo: () => void } },
): Promise<boolean> {
  try {
    await call;
    if (messages.success)
      toast.success(messages.success, messages.undo ? { action: { label: messages.undo.label, onClick: messages.undo.onUndo } } : undefined);
    return true;
  } catch (err) {
    if (err instanceof ApiError) toast.error(messages.error, { description: messages.errorHint });
    else throw err;
    return false;
  }
}
