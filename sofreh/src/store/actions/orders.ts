/**
 * Order lifecycle: place, fire courses, cook and bump lines, serve, pay, void, refund, cancel.
 * Status follows the kitchen: sent lines not done → preparing; all done → ready; served/picked up → served;
 * fully paid and served → completed.
 */
import type { Draft } from "immer";
import { currencies } from "@/config/currency";
import { fromUsdCents } from "@/config/currency";
import type { AppliedDiscount, Channel, Course, Order, OrderEvent, OrderLine, OrderStatus, Payment, PaymentMethod } from "@/mock/types";
import { uid } from "@/store/persist";
import { deductStock } from "./stock";
import { audit, me, notify, nowIso, nowMs, orderLabel, reprice, type D } from "./util";

const ev = (o: Draft<Order>, kind: OrderEvent["kind"], at: string, by?: string, text?: OrderEvent["text"]) => o.timeline.push({ at, kind, by, text });

export type PlaceOrderInput = {
  id?: string;
  channel: Channel;
  source: Order["source"];
  tableIds?: string[];
  guests?: number;
  customerId?: string;
  guestName?: string;
  guestPhone?: string;
  serverId: string;
  registerId?: string;
  lines: OrderLine[];
  discounts?: AppliedDiscount[];
  couponCode?: string;
  notes?: string;
  delivery?: Order["delivery"];
  pickupAt?: string;
  tipAmount?: number;
  /** Send these courses to the kitchen now (default: all). Empty = hold. */
  fire?: Course[] | "all";
  /** QR and platform orders can wait for staff approval. */
  needsApproval?: boolean;
};

export function placeOrder(d: D, input: PlaceOrderInput): Draft<Order> {
  const at = nowIso(d);
  const id = input.id ?? uid("o");
  const number = d.demo.counters.order++;
  const customer = input.customerId ? d.customers[input.customerId] : undefined;
  const guests = input.guests ?? 1;
  const sc = d.settings.serviceCharge;
  const order: Order = {
    id,
    number,
    currency: d.settings.currency,
    branchId: "riverside",
    channel: input.channel,
    source: input.source,
    tableIds: input.tableIds?.length ? input.tableIds : undefined,
    guests,
    customerId: input.customerId,
    guestName: input.guestName,
    guestPhone: input.guestPhone,
    serverId: input.serverId,
    registerId: input.registerId,
    status: input.needsApproval ? "new" : "accepted",
    lines: input.lines.map((l) => ({ ...l, kdsState: "queued", sentAt: undefined })),
    firedCourses: [],
    discounts: input.discounts ?? [],
    couponCode: input.couponCode,
    serviceChargePct: input.channel === "dine_in" && sc.enabled && guests >= sc.minParty ? sc.pct : 0,
    tipAmount: input.tipAmount ?? 0,
    totals: { subtotal: 0, lineDiscounts: 0, orderDiscounts: 0, serviceCharge: 0, tax: 0, taxes: [], tip: 0, rounding: 0, total: 0, paid: 0, balance: 0 },
    paymentIds: [],
    notes: input.notes,
    flags: [],
    delivery: input.delivery,
    pickupAt: input.pickupAt,
    createdAt: at,
    acceptedAt: input.needsApproval ? undefined : at,
    timeline: [],
  };
  if (customer?.allergies.length) order.flags.push("allergy");
  if (customer && (customer.tier === "saffron" || customer.tags.includes("VIP"))) order.flags.push("vip");
  d.orders[id] = order;
  const o = d.orders[id];
  ev(o, "created", at, input.serverId);
  reprice(d, o);
  if (!input.needsApproval) {
    ev(o, "accepted", at);
    fireCourses(d, id, input.fire ?? "all");
  } else {
    notify(d, {
      kind: "qr_order",
      category: "orders",
      priority: "normal",
      title: { en: `New ${input.channel === "qr" ? "QR" : "online"} order ${orderLabel(o)}`, fa: `سفارش ${input.channel === "qr" ? "QR" : "آنلاین"} جدید ${orderLabel(o)}` },
      body: { en: `${o.lines.length} items waiting for approval`, fa: `${o.lines.length} آیتم در انتظار تأیید` },
      link: "/pos?inbox=qr",
      refId: id,
      actions: [
        { id: "accept", label: { en: "Accept", fa: "پذیرش" }, intent: "primary" },
        { id: "decline", label: { en: "Decline", fa: "رد" }, intent: "danger" },
      ],
    });
  }
  for (const tid of order.tableIds ?? []) {
    const t = d.tables[tid];
    if (!t) continue;
    t.currentOrderId = id;
    t.guests = guests;
    t.serverId = input.serverId;
    t.seatedAt = t.seatedAt ?? at;
    if (t.status === "available" || t.status === "seated" || t.status === "reserved") t.status = input.needsApproval ? "seated" : "ordered";
  }
  return o;
}

/** Sends the unsent lines of the given courses to the kitchen and deducts their stock. */
export function fireCourses(d: D, orderId: string, courses: Course[] | "all") {
  const o = d.orders[orderId];
  if (!o) return;
  const at = nowIso(d);
  const fired: Draft<OrderLine>[] = [];
  for (const l of o.lines) {
    if (l.sentAt || l.voided) continue;
    if (courses !== "all" && !courses.includes(l.course)) continue;
    l.sentAt = at;
    l.kdsState = "queued";
    fired.push(l);
  }
  if (!fired.length) return;
  const set = new Set(o.firedCourses);
  fired.forEach((l) => set.add(l.course));
  o.firedCourses = [...set];
  ev(o, courses === "all" ? "sent" : "fired", at, me(), courses === "all" ? undefined : { en: `Fired ${courses.join(", ")}`, fa: `ارسال ${courses.join("، ")}` });
  if (o.status === "served" || o.status === "ready" || o.status === "held") o.status = "accepted";
  deductStock(d, fired as OrderLine[]);
}

export function acceptOrder(d: D, orderId: string) {
  const o = d.orders[orderId];
  if (!o || o.status !== "new") return;
  const at = nowIso(d);
  o.status = "accepted";
  o.acceptedAt = at;
  ev(o, "accepted", at, me());
  fireCourses(d, orderId, "all");
  for (const tid of o.tableIds ?? []) if (d.tables[tid] && d.tables[tid].status === "seated") d.tables[tid].status = "ordered";
  resolveNotificationsFor(d, orderId, "accept");
}

export function startLine(d: D, orderId: string, lineId?: string) {
  const o = d.orders[orderId];
  if (!o) return;
  for (const l of o.lines) if ((!lineId || l.id === lineId) && l.sentAt && l.kdsState === "queued") l.kdsState = "cooking";
  if (o.status === "accepted" || o.status === "new") {
    o.status = "preparing";
    ev(o, "preparing", nowIso(d));
  }
}

/** Marks lines done (one line, one station's lines, or all); the order turns ready when nothing sent is left. */
export function bumpLines(d: D, orderId: string, opts: { lineId?: string; stationId?: string } = {}) {
  const o = d.orders[orderId];
  if (!o) return;
  const at = nowIso(d);
  for (const l of o.lines) {
    if (!l.sentAt || l.voided || l.kdsState === "done") continue;
    if (opts.lineId && l.id !== opts.lineId) continue;
    if (opts.stationId && l.stationId !== opts.stationId) continue;
    l.kdsState = "done";
    l.doneAt = at;
  }
  if (o.status === "accepted" || o.status === "new") o.status = "preparing";
  const pending = o.lines.some((l) => l.sentAt && !l.voided && l.kdsState !== "done");
  const status = o.status as OrderStatus;
  if (!pending && (status === "preparing" || status === "accepted")) {
    o.status = "ready";
    o.readyAt = at;
    ev(o, "ready", at);
  } else if (opts.lineId) ev(o, "line_done", at);
}

/** Brings the last bumped lines back to the screen. */
export function recallOrder(d: D, orderId: string) {
  const o = d.orders[orderId];
  if (!o) return;
  const done = o.lines.filter((l) => l.sentAt && l.kdsState === "done" && l.doneAt).sort((a, b) => (b.doneAt ?? "").localeCompare(a.doneAt ?? ""));
  if (!done.length) return;
  const last = done[0].doneAt;
  for (const l of o.lines) if (l.doneAt === last) l.kdsState = "cooking";
  o.status = "preparing";
  o.readyAt = undefined;
  ev(o, "recalled", nowIso(d), me());
}

export function markServed(d: D, orderId: string) {
  const o = d.orders[orderId];
  if (!o) return;
  const at = nowIso(d);
  if (o.channel === "delivery") {
    o.status = "out_for_delivery";
    o.servedAt = at;
    ev(o, "out_for_delivery", at);
    return;
  }
  o.status = "served";
  o.servedAt = at;
  ev(o, "served", at, o.serverId);
  for (const tid of o.tableIds ?? []) {
    const t = d.tables[tid];
    if (t && t.currentOrderId === orderId && t.status === "ordered") t.status = o.firedCourses.includes("dessert") ? "dessert" : "served";
  }
  maybeComplete(d, orderId);
}

/** Takeaway picked up / delivery handed over. */
export function completeHandover(d: D, orderId: string) {
  const o = d.orders[orderId];
  if (!o) return;
  o.servedAt = o.servedAt ?? nowIso(d);
  o.status = o.totals.balance <= 0 ? "completed" : "served";
  if (o.status === "completed") {
    o.closedAt = nowIso(d);
    ev(o, "completed", o.closedAt);
  }
}

function maybeComplete(d: D, orderId: string) {
  const o = d.orders[orderId];
  if (!o || o.totals.balance > 0 || o.lines.some((l) => l.sentAt && !l.voided && l.kdsState !== "done")) return;
  if (o.channel === "dine_in" || o.channel === "qr") return; // tables close when paid
  o.status = "completed";
  o.closedAt = nowIso(d);
  ev(o, "completed", o.closedAt);
}

export type TenderInput = { method: PaymentMethod; amount: number; tip?: number; tendered?: number; reference?: string };

/** Records payments; a fully paid table goes to "needs cleaning" and the check closes. */
export function payOrder(d: D, orderId: string, tenders: TenderInput[], by = me()): string[] {
  const o = d.orders[orderId];
  if (!o) return [];
  const at = nowIso(d);
  const shift = Object.values(d.shifts).find((s) => s.registerId === (o.registerId ?? "reg-1") && !s.closedAt);
  const ids: string[] = [];
  for (const t of tenders) {
    const id = uid("pay");
    const pay: Payment = {
      id,
      code: `PAY-${d.demo.counters.payment++}`,
      orderId,
      currency: o.currency,
      method: t.method,
      amount: t.amount + (t.tip ?? 0),
      tip: t.tip ?? 0,
      status: "completed",
      at,
      shiftId: shift?.id,
      reference: t.reference,
      by,
      refunds: [],
      tendered: t.tendered,
    };
    d.payments[id] = pay;
    o.paymentIds.push(id);
    o.tipAmount += t.tip ?? 0;
    ids.push(id);
    if (t.method === "points" && o.customerId) {
      const c = d.customers[o.customerId];
      const value = Math.max(1, d.settings.loyalty.pointValue);
      const pts = Math.ceil(t.amount / value);
      c.points = Math.max(0, c.points - pts);
      c.pointsLedger.unshift({ at, delta: -pts, reason: { en: `Paid ${orderLabel(o)} with points`, fa: `پرداخت ${orderLabel(o)} با امتیاز` }, orderId });
    }
  }
  reprice(d, o);
  ev(o, "paid", at, by);
  if (o.totals.balance <= 0) {
    // Loyalty: points for the whole bill.
    if (o.customerId && d.customers[o.customerId]) {
      const c = d.customers[o.customerId];
      const unit = fromUsdCents(100, o.currency);
      const pts = Math.floor(o.totals.total / Math.max(1, unit));
      if (pts > 0) {
        c.points += pts;
        c.pointsLedger.unshift({ at, delta: pts, reason: { en: `Order ${orderLabel(o)}`, fa: `سفارش ${orderLabel(o)}` }, orderId });
      }
    }
    const kitchenDone = !o.lines.some((l) => l.sentAt && !l.voided && l.kdsState !== "done");
    if (o.channel === "dine_in" || o.channel === "qr") {
      o.status = "completed";
      o.closedAt = at;
      ev(o, "completed", at);
      for (const tid of o.tableIds ?? []) {
        const t = d.tables[tid];
        if (t && t.currentOrderId === orderId) {
          t.status = "cleaning";
          t.currentOrderId = undefined;
        }
      }
    } else if (kitchenDone && (o.status === "ready" || o.status === "served" || o.status === "out_for_delivery")) {
      o.status = "completed";
      o.closedAt = at;
      ev(o, "completed", at);
    }
  }
  return ids;
}

export function voidLine(d: D, orderId: string, lineId: string, reason: string, by = me(), approvedBy?: string) {
  const o = d.orders[orderId];
  const l = o?.lines.find((x) => x.id === lineId);
  if (!o || !l || l.voided) return;
  l.voided = { reason, by: approvedBy ?? by, at: nowIso(d) };
  reprice(d, o);
  o.timeline.push({ at: nowIso(d), kind: "voided", by, text: { en: `Voided ${l.qty} × ${l.nameSnapshot.en} (${reason})`, fa: `ابطال ${l.qty} × ${l.nameSnapshot.fa} (${reason})` } });
  audit(d, by, "order.void", { en: `voided ${l.qty} × ${l.nameSnapshot.en} on ${orderLabel(o)} (${reason})`, fa: `${l.qty} × ${l.nameSnapshot.fa} را در ${orderLabel(o)} باطل کرد (${reason})` }, { type: "order", id: o.id, label: orderLabel(o) });
  const pending = o.lines.some((x) => x.sentAt && !x.voided && x.kdsState !== "done");
  if (!pending && (o.status === "preparing" || o.status === "accepted")) o.status = "ready";
  resolveNotificationsFor(d, orderId, "approve");
}

export function cancelOrder(d: D, orderId: string, reason: string, by = me()) {
  const o = d.orders[orderId];
  if (!o) return;
  const at = nowIso(d);
  o.status = "cancelled";
  o.closedAt = at;
  ev(o, "cancelled", at, by, { en: reason, fa: reason });
  for (const tid of o.tableIds ?? []) {
    const t = d.tables[tid];
    if (t && t.currentOrderId === orderId) {
      t.currentOrderId = undefined;
      t.status = "available";
      t.guests = undefined;
      t.seatedAt = undefined;
    }
  }
  audit(d, by, "order.cancel", { en: `cancelled ${orderLabel(o)} (${reason})`, fa: `${orderLabel(o)} را لغو کرد (${reason})` }, { type: "order", id: o.id, label: orderLabel(o) });
  resolveNotificationsFor(d, orderId, "decline");
}

/** Refunds part or all of a paid order to its payments, newest first. */
export function refundOrder(
  d: D,
  orderId: string,
  input: { amount: number; reason: string; method: "original" | "cash" | "store_credit"; lines?: { lineId: string; qty: number }[]; restock?: boolean; approvedBy?: string },
  by = me(),
) {
  const o = d.orders[orderId];
  if (!o) return;
  const at = nowIso(d);
  let left = input.amount;
  for (const pid of [...o.paymentIds].reverse()) {
    const p = d.payments[pid];
    if (!p || left <= 0) continue;
    const already = p.refunds.reduce((s, r) => s + r.amount, 0);
    const take = Math.min(left, p.amount - already);
    if (take <= 0) continue;
    p.refunds.push({ id: uid("rf"), amount: take, reason: input.reason, method: input.method, at, by, approvedBy: input.approvedBy, lines: input.lines, restock: input.restock });
    p.status = already + take >= p.amount ? "refunded" : "partially_refunded";
    left -= take;
  }
  const refunded = o.paymentIds.reduce((s, pid) => s + (d.payments[pid]?.refunds.reduce((r, x) => r + x.amount, 0) ?? 0), 0);
  if (refunded >= o.totals.total) o.status = "refunded";
  ev(o, "refunded", at, by, { en: `Refunded ${input.amount} (${input.reason})`, fa: `بازپرداخت ${input.amount} (${input.reason})` });
  if (o.invoiceId && d.invoices[o.invoiceId]) d.invoices[o.invoiceId].status = refunded >= o.totals.total ? "refunded" : d.invoices[o.invoiceId].status;
  audit(d, by, "refund.issue", { en: `refunded ${orderLabel(o)} (${input.reason})`, fa: `بازپرداخت ${orderLabel(o)} (${input.reason})` }, { type: "order", id: o.id, label: orderLabel(o) });
}

export function setOrderStatus(d: D, orderId: string, status: OrderStatus) {
  const o = d.orders[orderId];
  if (!o) return;
  if (status === "accepted") return acceptOrder(d, orderId);
  if (status === "preparing") return startLine(d, orderId);
  if (status === "ready") return bumpLines(d, orderId);
  if (status === "served") return markServed(d, orderId);
  if (status === "out_for_delivery") return markServed(d, orderId);
  if (status === "completed") return completeHandover(d, orderId);
  o.status = status;
}

export function resolveNotificationsFor(d: D, refId: string, action: string) {
  for (const n of Object.values(d.notifications)) {
    if (n.refId === refId && !n.resolved && n.actions?.length) {
      n.resolved = { action, at: nowIso(d), by: me() };
      n.read = true;
    }
  }
}

export const cashStep = (currency: Order["currency"]) => currencies[currency].cashRoundTo;
export { nowMs };
