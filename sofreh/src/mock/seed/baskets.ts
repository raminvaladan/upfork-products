/**
 * Realistic baskets and line building, shared by the seed, the live simulation and the guest menu.
 */
import type { Rng } from "@/lib/rng";
import type { Channel, Combo, Course, MenuItem, ModifierGroup, OrderLine, OrderLineModifier } from "@/mock/types";

type Pick = [itemIds: string[], weight: number];

/** Basket recipes: each slot picks one item from its list. Weights sum per pattern. */
const patterns: { weight: number; channels: Channel[]; slots: Pick[][]; minGuests?: number }[] = [
  // Burger + fries + drink
  { weight: 18, channels: ["dine_in", "takeaway", "delivery", "qr"], slots: [[[["double-smash-burger", "smoked-brisket-burger", "crispy-chicken-burger", "mushroom-swiss-burger", "jalapeno-fire-burger", "halloumi-garden-burger"], 1]], [[["truffle-fries", "onion-rings", "loaded-fries"], 0.8]], [[["cola", "fresh-lemonade", "mint-doogh", "sparkling-water"], 0.7]]] },
  // Kebab + doogh + Shirazi
  { weight: 22, channels: ["dine_in", "takeaway", "delivery", "qr"], slots: [[[["koobideh", "saffron-joojeh", "barg", "lamb-shishlik", "grilled-salmon"], 1]], [[["mint-doogh"], 0.75]], [[["shirazi-salad"], 0.6]], [[["mirza-ghasemi", "kashk-bademjan"], 0.25]]] },
  // Pizza sharing
  { weight: 15, channels: ["dine_in", "takeaway", "delivery"], slots: [[[["margherita", "pepperoni-hot-honey", "truffle-funghi", "bbq-chicken-pizza", "garden-veggie-pizza", "quattro-formaggi"], 1]], [[["margherita", "pepperoni-hot-honey", "bbq-chicken-pizza", "quattro-formaggi"], 0.55]], [[["chicken-wings", "loaded-fries", "caesar-salad"], 0.45]], [[["cola", "fresh-lemonade", "sparkling-water"], 0.8]]] },
  // Bowl lunch
  { weight: 10, channels: ["dine_in", "takeaway", "delivery", "qr"], slots: [[[["quinoa-power-bowl", "teriyaki-chicken-bowl", "falafel-bowl", "caesar-salad", "greek-salad"], 1]], [[["fresh-lemonade", "sparkling-water", "iced-latte"], 0.75]]] },
  // Pasta dinner
  { weight: 9, channels: ["dine_in", "takeaway", "delivery", "qr"], slots: [[[["chicken-alfredo", "spaghetti-carbonara", "pesto-gnocchi", "penne-arrabbiata"], 1]], [[["caesar-salad", "greek-salad"], 0.35]], [[["tiramisu", "ny-cheesecake", "chocolate-lava-cake"], 0.4]], [[["sparkling-water", "fresh-lemonade", "iced-latte"], 0.6]]] },
  // Family grill
  { weight: 8, channels: ["dine_in", "takeaway"], minGuests: 3, slots: [[[["mixed-grill-platter"], 1]], [[["koobideh", "saffron-joojeh"], 0.6]], [[["shirazi-salad"], 0.9]], [[["mint-doogh"], 0.9]], [[["saffron-pistachio-ice-cream", "faloodeh-shirazi"], 0.5]]] },
  // Coffee & dessert
  { weight: 7, channels: ["dine_in", "takeaway", "qr"], slots: [[[["chocolate-lava-cake", "tiramisu", "ny-cheesecake", "saffron-pistachio-ice-cream", "faloodeh-shirazi"], 1]], [[["iced-latte", "saffron-rose-tea", "mango-lassi"], 0.9]]] },
  // Bar snack
  { weight: 6, channels: ["dine_in", "qr"], slots: [[[["chicken-wings", "truffle-fries", "onion-rings", "loaded-fries"], 1]], [[["mango-lassi", "fresh-lemonade", "iced-latte", "cola"], 1]]] },
];

const comboChance: Record<string, number> = { "burger-meal": 0.06, "pizza-night": 0.03, "kebab-feast": 0.02, "lunch-bowl": 0.05 };

let lineSeq = 0;
export const resetLineSeq = () => (lineSeq = 0);
export const nextLineId = (prefix: string) => `${prefix}-l${(lineSeq++).toString(36)}`;

/** Picks modifier options for an item: required groups get their default (or a random option), optional ones sometimes. */
export function pickModifiers(item: MenuItem, groups: Record<string, ModifierGroup>, rng: Rng): OrderLineModifier[] {
  const out: OrderLineModifier[] = [];
  for (const gid of item.modifierGroupIds) {
    const g = groups[gid];
    if (!g) continue;
    if (g.selection === "single") {
      if (!g.required && !rng.chance(0.3)) continue;
      const def = g.options.find((o) => o.isDefault);
      const o = def && rng.chance(0.62) ? def : rng.pick(g.options);
      out.push({ groupId: g.id, optionId: o.id, nameSnapshot: o.name, priceDelta: o.priceDelta.amount });
    } else if (rng.chance(0.32)) {
      const n = Math.min(g.max, rng.weighted([1, 2, 3], [0.7, 0.24, 0.06]));
      for (const o of rng.sample(g.options, n)) {
        const qty = o.allowQty && rng.chance(0.3) ? 2 : undefined;
        out.push({ groupId: g.id, optionId: o.id, nameSnapshot: o.name, priceDelta: o.priceDelta.amount, qty });
      }
    }
  }
  return out;
}

const notes = [
  { en: "No onion", w: 4 },
  { en: "Sauce on the side", w: 3 },
  { en: "Extra crispy", w: 2 },
  { en: "Well done please", w: 1 },
  { en: "Cut in half", w: 1 },
];

export function makeLine(
  item: MenuItem,
  opts: { groups: Record<string, ModifierGroup>; rng: Rng; prefix: string; qty?: number; seat?: number; course?: Course; withMods?: boolean },
): OrderLine {
  const { rng } = opts;
  const note = rng.chance(0.07) ? rng.weighted(notes, notes.map((n) => n.w)).en : undefined;
  return {
    id: nextLineId(opts.prefix),
    itemId: item.id,
    nameSnapshot: item.name,
    qty: opts.qty ?? 1,
    unitPrice: item.price.amount,
    modifiers: opts.withMods === false ? [] : pickModifiers(item, opts.groups, rng),
    note,
    seat: opts.seat,
    course: opts.course ?? item.defaultCourse,
    stationId: item.stationId,
    kdsState: "done",
  };
}

export function comboLine(combo: Combo, items: Record<string, MenuItem>, rng: Rng, prefix: string): OrderLine {
  const choices = combo.slots.map((s) => {
    const pool = s.itemIds?.length ? s.itemIds : Object.values(items).filter((i) => s.categoryIds.includes(i.categoryId) && i.active).map((i) => i.id);
    const itemId = rng.chance(0.5) ? s.defaultItemId : rng.pick(pool);
    return { slotId: s.id, itemId, nameSnapshot: items[itemId].name };
  });
  const full = choices.reduce((sum, c) => sum + items[c.itemId].price.amount, 0);
  const up = combo.slots.reduce((sum, s, i) => sum + (s.upcharges?.[choices[i].itemId] ?? 0), 0);
  const price = combo.pricing.type === "fixed" ? combo.pricing.value + up : Math.round(full * (1 - combo.pricing.value / 100)) + up;
  const first = items[choices[0].itemId];
  return {
    id: nextLineId(prefix),
    comboId: combo.id,
    comboChoices: choices,
    nameSnapshot: combo.name,
    qty: 1,
    unitPrice: price,
    modifiers: [],
    course: "main",
    stationId: first.stationId,
    kdsState: "done",
  };
}

/** A full basket for one order. Unavailable items are skipped. */
export function makeBasket(args: {
  rng: Rng;
  channel: Channel;
  guests: number;
  items: Record<string, MenuItem>;
  groups: Record<string, ModifierGroup>;
  combos: Record<string, Combo>;
  prefix: string;
  minutesOfDay: number;
  weekday: number;
  /** Item ids sellable on this channel right now (precomputed by callers that build many baskets). */
  available?: Set<string>;
}): OrderLine[] {
  const { rng, channel, guests, items, groups, combos, prefix, available } = args;
  const ok = available
    ? (id: string) => available.has(id)
    : (id: string) => !!items[id] && items[id].active && items[id].availability.status === "available" && items[id].visibility.includes(channel);
  const lines: OrderLine[] = [];

  // Combos first (lunch bowl only at lunch on weekdays).
  for (const [comboId, p] of Object.entries(comboChance)) {
    const combo = combos[comboId];
    if (!combo || !combo.active) continue;
    if (comboId === "lunch-bowl" && (args.minutesOfDay < 690 || args.minutesOfDay > 900 || args.weekday === 5)) continue;
    if (rng.chance(p)) lines.push(comboLine(combo, items, rng, prefix));
  }

  const people = channel === "dine_in" ? guests : Math.max(1, Math.round(guests * 0.8));
  // Pizza Tuesday pushes pizza patterns up.
  const weights = patterns.map((p) => {
    if (!p.channels.includes(channel)) return 0;
    if (p.minGuests && people < p.minGuests) return 0;
    let w = p.weight;
    if (args.weekday === 2 && p.slots[0][0][0].includes("margherita")) w *= 2.2;
    if (args.minutesOfDay < 900 && p.slots[0][0][0].includes("quinoa-power-bowl")) w *= 2;
    if (args.minutesOfDay >= 900 && args.minutesOfDay < 1050 && p.slots[0][0][0].includes("chocolate-lava-cake")) w *= 2.5;
    return w;
  });
  const sharers = Math.max(1, Math.ceil(people / (rng.chance(0.5) ? 1 : 2)));
  for (let s = 0; s < sharers; s++) {
    const p = rng.weighted(patterns, weights);
    for (const slot of p.slots) {
      const [ids, chance] = slot[0];
      if (!rng.chance(chance)) continue;
      const candidates = ids.filter(ok);
      if (candidates.length === 0) continue;
      const id = rng.pick(candidates);
      const existing = lines.find((l) => l.itemId === id && l.modifiers.length === 0);
      const line = makeLine(items[id], { groups, rng, prefix, seat: channel === "dine_in" ? (s % Math.max(1, guests)) + 1 : undefined });
      if (existing && line.modifiers.length === 0 && !line.note) existing.qty += 1;
      else lines.push(line);
    }
  }
  if (lines.length === 0) {
    const id = Object.keys(items).find(ok)!;
    lines.push(makeLine(items[id], { groups, rng, prefix }));
  }
  return lines;
}
