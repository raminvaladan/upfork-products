/** Pure order-list logic: tabs, payment state, filtering and search. */
import { normalize } from "@/lib/search";
import type { Channel, Customer, Db, DiningTable, MenuItem, Order, OrderStatus } from "@/mock/types";

export type OrderTab = "all" | "active" | "ready" | "completed" | "cancelled";
export const ORDER_TABS: OrderTab[] = ["all", "active", "ready", "completed", "cancelled"];
export type PaidState = "paid" | "unpaid" | "partial" | "refunded";
export const PAID_STATES: PaidState[] = ["paid", "unpaid", "partial", "refunded"];

const ACTIVE: OrderStatus[] = ["new", "accepted", "preparing", "ready", "served", "out_for_delivery", "held", "draft"];

export function tabOf(o: Order): Exclude<OrderTab, "all"> {
  if (o.status === "cancelled" || o.status === "refunded") return "cancelled";
  if (o.status === "completed") return "completed";
  if (o.status === "ready") return "ready";
  return "active";
}

export const isOpen = (o: Order) => ACTIVE.includes(o.status);

export function paidState(o: Order, payments: Db["payments"]): PaidState {
  const refunded = o.paymentIds.reduce((s, id) => s + (payments[id]?.refunds.reduce((r, x) => r + x.amount, 0) ?? 0), 0);
  if (o.status === "refunded" || (refunded > 0 && refunded >= o.totals.total)) return "refunded";
  const paid = o.paymentIds.reduce((s, id) => s + (payments[id] && payments[id].status !== "failed" ? payments[id].amount : 0), 0);
  if (paid <= 0) return "unpaid";
  return paid >= o.totals.total ? "paid" : "partial";
}

export type OrderFilters = {
  tab: OrderTab;
  q: string;
  channel: Channel[];
  status: OrderStatus[];
  server: string[];
  /** Zone ids ("zone:main") or table ids ("t-04"). */
  place: string[];
  payment: PaidState[];
  min: number | null;
  max: number | null;
};

export type FilterCtx = {
  customers: Record<string, Customer>;
  items: Record<string, MenuItem>;
  tables: Record<string, DiningTable>;
  payments: Db["payments"];
  minorPerMajor: number;
};

/** Text an order can be found by, in both languages. */
export function searchText(o: Order, ctx: FilterCtx): string {
  const c = o.customerId ? ctx.customers[o.customerId] : undefined;
  return [
    `#${o.number}`,
    String(o.number),
    o.guestName,
    o.guestPhone,
    c?.name,
    c?.nameFa,
    c?.phone,
    ...(o.tableIds ?? []).map((t) => ctx.tables[t]?.code),
    ...o.lines.flatMap((l) => [l.nameSnapshot.en, l.nameSnapshot.fa]),
  ]
    .filter(Boolean)
    .join(" ");
}

export function matchesExcept(o: Order, f: OrderFilters, ctx: FilterCtx, except?: keyof OrderFilters): boolean {
  if (except !== "tab" && f.tab !== "all" && tabOf(o) !== f.tab) return false;
  if (except !== "channel" && f.channel.length && !f.channel.includes(o.channel)) return false;
  if (except !== "status" && f.status.length && !f.status.includes(o.status)) return false;
  if (except !== "server" && f.server.length && !f.server.includes(o.serverId)) return false;
  if (except !== "place" && f.place.length) {
    const ids = o.tableIds ?? [];
    const ok = f.place.some((p) => (p.startsWith("zone:") ? ids.some((t) => ctx.tables[t]?.zoneId === p.slice(5)) : ids.includes(p)));
    if (!ok) return false;
  }
  if (except !== "payment" && f.payment.length && !f.payment.includes(paidState(o, ctx.payments))) return false;
  if (except !== "min" && f.min !== null && o.totals.total < f.min * ctx.minorPerMajor) return false;
  if (except !== "max" && f.max !== null && o.totals.total > f.max * ctx.minorPerMajor) return false;
  if (except !== "q" && f.q.trim()) {
    const q = normalize(f.q.replace(/^#/, ""));
    if (/^\d+$/.test(q)) {
      if (!String(o.number).startsWith(q) && !normalize(searchText(o, ctx)).includes(q)) return false;
    } else if (!normalize(searchText(o, ctx)).includes(q)) return false;
  }
  return true;
}

export function filterOrders(list: Order[], f: OrderFilters, ctx: FilterCtx): Order[] {
  return list.filter((o) => matchesExcept(o, f, ctx));
}

export function tabCounts(list: Order[], f: OrderFilters, ctx: FilterCtx): Record<OrderTab, number> {
  const out: Record<OrderTab, number> = { all: 0, active: 0, ready: 0, completed: 0, cancelled: 0 };
  for (const o of list) {
    if (!matchesExcept(o, f, ctx, "tab")) continue;
    out.all++;
    out[tabOf(o)]++;
  }
  return out;
}

/** Orders created inside [from, to), newest first. ISO strings compare correctly as text. */
export function ordersInRange(orders: Db["orders"], from: number, to: number): Order[] {
  const a = new Date(from).toISOString();
  const b = new Date(to).toISOString();
  const out: Order[] = [];
  for (const o of Object.values(orders)) if (o.createdAt >= a && o.createdAt < b && o.status !== "draft") out.push(o);
  return out.sort((x, y) => y.createdAt.localeCompare(x.createdAt));
}

/** Valid next statuses for the board (drag only along these). */
export function nextStatuses(o: Order): OrderStatus[] {
  switch (o.status) {
    case "new":
      return ["accepted"];
    case "accepted":
      return ["preparing", "ready"];
    case "preparing":
      return ["ready"];
    case "ready":
      return o.channel === "delivery" ? ["out_for_delivery"] : o.channel === "takeaway" ? ["completed"] : ["served"];
    case "out_for_delivery":
      return ["completed"];
    default:
      return [];
  }
}
