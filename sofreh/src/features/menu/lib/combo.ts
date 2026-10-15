/** Combo pricing: what a set of choices costs as a combo, à la carte, and what the guest saves. */
import type { Combo, ComboSlot, MenuItem } from "@/mock/types";

/** The dishes a slot allows: listed dishes plus every dish in the listed categories (active ones). */
export function slotChoices(slot: Pick<ComboSlot, "categoryIds" | "itemIds">, items: Record<string, MenuItem>): MenuItem[] {
  const ids = new Set(slot.itemIds ?? []);
  return Object.values(items)
    .filter((i) => ids.has(i.id) || slot.categoryIds.includes(i.categoryId))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export type ComboQuote = { aLaCarte: number; upcharges: number; price: number; savings: number; savingsPct: number; lines: { slotId: string; itemId: string; price: number; upcharge: number }[] };

/** Prices a combo for given choices (slot id → item id; missing slots use their default). */
export function quoteCombo(combo: Pick<Combo, "slots" | "pricing">, items: Record<string, MenuItem>, choices: Record<string, string> = {}): ComboQuote {
  const lines = combo.slots
    .map((s) => {
      const itemId = choices[s.id] ?? s.defaultItemId;
      const item = items[itemId];
      if (!item) return null;
      return { slotId: s.id, itemId, price: item.price.amount, upcharge: s.upcharges?.[itemId] ?? 0 };
    })
    .filter((x): x is NonNullable<typeof x> => !!x);
  const aLaCarte = lines.reduce((a, l) => a + l.price, 0);
  const upcharges = lines.reduce((a, l) => a + l.upcharge, 0);
  const base = combo.pricing.type === "fixed" ? combo.pricing.value : Math.round(aLaCarte * (1 - combo.pricing.value / 100));
  const price = base + upcharges;
  const savings = aLaCarte + upcharges - price;
  return { aLaCarte, upcharges, price, savings, savingsPct: aLaCarte ? savings / (aLaCarte + upcharges) : 0, lines };
}
