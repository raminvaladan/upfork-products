/** The POS's own reads over the db. Pure: components read collections with useDb, then derive with useMemo. */
import { inSchedule } from "@/lib/pricing";
import { dateKey, hhmm } from "@/lib/time";
import type { Category, Channel, Combo, Db, MenuItem, Order, PosDraft, StaffMember } from "@/mock/types";
import type { Filter, Sort } from "./state";

/** Dishes the register can sell on this channel (hidden or off-channel dishes are left out; 86'd stay, greyed). */
export function sellable(items: Db["items"], channel: Channel): MenuItem[] {
  const ch = channel === "qr" ? "dine_in" : channel;
  return Object.values(items).filter((i) => i.active && i.availability.status !== "hidden" && i.visibility.includes(ch));
}

export const sortedCategories = (categories: Db["categories"]): Category[] => Object.values(categories).filter((c) => c.active).sort((a, b) => a.sortOrder - b.sortOrder);

/** Units of every dish sold today (combos count their dishes): drives "Popular" and Favourites. */
export function soldToday(orders: Db["orders"], now: number): Map<string, number> {
  const today = dateKey(now);
  const out = new Map<string, number>();
  for (const o of Object.values(orders)) {
    if (o.status === "cancelled" || dateKey(new Date(o.createdAt)) !== today) continue;
    for (const l of o.lines) {
      if (l.voided) continue;
      const ids = l.comboChoices ? l.comboChoices.map((c) => c.itemId) : l.itemId ? [l.itemId] : [];
      for (const id of ids) out.set(id, (out.get(id) ?? 0) + l.qty);
    }
  }
  return out;
}

const matchesFilters = (i: MenuItem, filters: Filter[]) =>
  filters.every((f) => {
    if (f === "vegetarian") return i.diet.includes("vegetarian") || i.diet.includes("vegan");
    if (f === "vegan") return i.diet.includes("vegan");
    if (f === "spicy") return i.spice > 0;
    if (f === "gluten_free") return i.diet.includes("gluten_free") || !i.allergens.includes("gluten");
    return i.availability.status === "available";
  });

export function filterAndSort(list: MenuItem[], opts: { filters: Filter[]; sort: Sort; sold: Map<string, number>; price: (i: MenuItem) => number; name: (i: MenuItem) => string; locale: string }) {
  const out = list.filter((i) => matchesFilters(i, opts.filters));
  const byName = (a: MenuItem, b: MenuItem) => opts.name(a).localeCompare(opts.name(b), opts.locale);
  if (opts.sort === "name") out.sort(byName);
  else if (opts.sort === "price") out.sort((a, b) => opts.price(a) - opts.price(b) || byName(a, b));
  else {
    const score = (i: MenuItem) => (opts.sold.get(i.id) ?? 0) * 10 + (i.badges.includes("bestseller") ? 25 : 0) + (i.badges.includes("chef") ? 8 : 0);
    out.sort((a, b) => score(b) - score(a) || a.sortOrder - b.sortOrder);
  }
  return out;
}

/** Favourites: today's twelve best sellers on this channel (best-seller badges first before service starts). */
export function favourites(list: MenuItem[], sold: Map<string, number>): MenuItem[] {
  return [...list]
    .filter((i) => i.availability.status === "available")
    .sort((a, b) => (sold.get(b.id) ?? 0) - (sold.get(a.id) ?? 0) || Number(b.badges.includes("bestseller")) - Number(a.badges.includes("bestseller")) || a.sortOrder - b.sortOrder)
    .slice(0, 12);
}

export function comboOpen(combo: Combo, channel: Channel, now: number): boolean {
  const ch = channel === "qr" ? "dine_in" : channel;
  return combo.active && combo.channels.includes(ch) && inSchedule(combo.schedule, new Date(now).getDay(), hhmm(now));
}

export const activeCombos = (combos: Db["combos"]) => Object.values(combos).filter((c) => c.active);

/** QR orders waiting for staff approval, oldest first. */
export const qrPending = (orders: Db["orders"]): Order[] =>
  Object.values(orders)
    .filter((o) => o.channel === "qr" && o.status === "new")
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

export const heldTickets = (drafts: Db["drafts"]): PosDraft[] =>
  Object.values(drafts)
    .filter((d) => !!d.heldAt)
    .sort((a, b) => (b.heldAt ?? "").localeCompare(a.heldAt ?? ""));

/** Today's orders rung up on this register, newest first. */
export function registerOrders(orders: Db["orders"], registerId: string, now: number, limit = 40): Order[] {
  const today = dateKey(now);
  return Object.values(orders)
    .filter((o) => o.registerId === registerId && o.source === "pos" && dateKey(new Date(o.createdAt)) === today)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}

/** Staff who may use the register and are clocked in now (everyone who may, when nobody is). */
export function registerStaff(db: Pick<Db, "staff" | "roles" | "timeclock">): { staff: StaffMember; onShift: boolean }[] {
  const clockedIn = new Set(Object.values(db.timeclock).filter((t) => !t.clockOut).map((t) => t.staffId));
  return Object.values(db.staff)
    .filter((s) => s.status === "active" && db.roles[s.roleId]?.permissions.pos?.includes("view"))
    .map((staff) => ({ staff, onShift: clockedIn.has(staff.id) }))
    .sort((a, b) => Number(b.onShift) - Number(a.onShift) || a.staff.name.localeCompare(b.staff.name));
}
