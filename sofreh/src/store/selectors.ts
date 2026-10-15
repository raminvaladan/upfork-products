/**
 * Shared, pure reads over the db. Every number on screen comes from these (or from a page's own
 * selector built the same way), never from hard-coded figures.
 */
import { DEMO_USER_ID } from "@/mock/seed/people-data";
import type { Db, Order, OrderStatus, Role, StaffMember } from "@/mock/types";
import { dateKey, MIN } from "@/lib/time";

export const ACTIVE: OrderStatus[] = ["new", "accepted", "preparing", "ready", "served", "out_for_delivery"];
export const KITCHEN: OrderStatus[] = ["new", "accepted", "preparing"];

export const isActive = (o: Order) => ACTIVE.includes(o.status);

export function activeOrders(db: Db): Order[] {
  const out: Order[] = [];
  for (const o of Object.values(db.orders)) if (ACTIVE.includes(o.status)) out.push(o);
  return out.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** SLA thresholds (minutes) for a station, from the station or the settings. */
export function slaFor(db: Pick<Db, "stations" | "settings">, stationId: string) {
  const st = db.stations[stationId];
  const s = db.settings.kitchenSla[stationId] ?? db.settings.kitchenSla.default;
  return { warn: st?.slaWarnMin ?? s.warn, late: st?.slaLateMin ?? s.late };
}

/** Minutes a ticket has been in the kitchen. */
export const ticketAge = (o: Order, now: number) => (now - new Date(o.acceptedAt ?? o.createdAt).getTime()) / MIN;

export function isLate(db: Db, o: Order, now: number): boolean {
  if (!KITCHEN.includes(o.status)) return false;
  const stations = new Set(o.lines.filter((l) => l.kdsState !== "done" && l.sentAt).map((l) => l.stationId));
  if (!stations.size) return false;
  const age = ticketAge(o, now);
  return [...stations].some((s) => age > slaFor(db, s).late);
}

export function lateTickets(db: Db, now: number): Order[] {
  return Object.values(db.orders).filter((o) => isLate(db, o, now));
}

export function isToday(iso: string, now: number) {
  return dateKey(new Date(iso)) === dateKey(now);
}

export function reservationsToday(db: Db, now: number) {
  return Object.values(db.reservations).filter((r) => r.status !== "cancelled" && isToday(r.startAt, now));
}

export function lowStock(db: Db) {
  return Object.values(db.ingredients).filter((i) => i.onHand < i.min);
}

export function newReviews(db: Db, now: number) {
  return Object.values(db.reviews).filter((r) => !r.reply && now - new Date(r.at).getTime() < 24 * 60 * MIN);
}

export const unreadCount = (db: Db) => Object.values(db.notifications).filter((n) => !n.read).length;

export function currentStaff(db: Db): StaffMember | undefined {
  return db.staff[DEMO_USER_ID];
}

/** The role the UI acts with: the "view as" role in the demo, or the signed-in user's. */
export function effectiveRole(db: Db, viewAs: string | null): Role | undefined {
  if (viewAs && db.roles[viewAs]) return db.roles[viewAs];
  const me = currentStaff(db);
  return me ? db.roles[me.roleId] : undefined;
}

export function badgeCounts(db: Db, now: number) {
  return {
    activeOrders: activeOrders(db).length,
    lateTickets: lateTickets(db, now).length,
    reservationsToday: reservationsToday(db, now).length,
    lowStock: lowStock(db).length,
    newReviews: newReviews(db, now).length,
    unreadNotifications: unreadCount(db),
  };
}
