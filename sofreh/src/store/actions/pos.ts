/**
 * POS: the ticket being built at a register (`db.drafts["draft-<registerId>"]`, mirrored live to the customer
 * display), holding and resuming tickets, sending a ticket to the kitchen (a new order, or more lines on the
 * table's open order) and the small register chores (new guest, cash drawer).
 *
 * Draft edits are instant commits (`commit(…, { label: "pos.draft" })`); anything that touches orders goes
 * through the mock API (`mutate`), so it can fail and roll back like a real request.
 */
import { current, isDraft, type Draft } from "immer";
import { effectiveDiscounts, isChargeLine } from "@/features/pos/lib/draft-math";
import type { Channel, Course, Customer, Order, OrderLine, PosDraft } from "@/mock/types";
import { uid } from "@/store/persist";
import { fireCourses, placeOrder, voidLine } from "./orders";
import { mergeTables } from "./tables";
import { audit, me, nowIso, nowMs, orderLabel, reprice, type D } from "./util";

export const draftIdFor = (registerId: string) => `draft-${registerId}`;

const plain = <T>(x: T): T => JSON.parse(JSON.stringify(isDraft(x) ? current(x as Draft<T>) : x)) as T;

export function blankDraft(registerId: string, at: string, channel: Channel = "dine_in"): PosDraft {
  return { id: draftIdFor(registerId), registerId, channel, tableIds: [], guests: 2, lines: [], discounts: [], tipAmount: 0, stage: "idle", updatedAt: at };
}

export function ensureDraft(d: D, registerId: string): Draft<PosDraft> {
  const id = draftIdFor(registerId);
  if (!d.drafts[id]) d.drafts[id] = blankDraft(registerId, nowIso(d));
  return d.drafts[id];
}

/** Keeps `stage` honest: idle when empty, ordering when there is something on it (payment/done are set explicitly). */
function settle(dr: Draft<PosDraft>, at: string) {
  dr.updatedAt = at;
  if (dr.stage === "idle" || dr.stage === "ordering") dr.stage = dr.lines.length || dr.orderId ? "ordering" : "idle";
}

export function editDraft(d: D, registerId: string, fn: (dr: Draft<PosDraft>) => void) {
  const dr = ensureDraft(d, registerId);
  fn(dr);
  settle(dr, nowIso(d));
}

export function resetDraft(d: D, registerId: string) {
  const prev = d.drafts[draftIdFor(registerId)];
  d.drafts[draftIdFor(registerId)] = blankDraft(registerId, nowIso(d), prev?.channel === "qr" ? "dine_in" : (prev?.channel ?? "dine_in"));
}

export function setStage(d: D, registerId: string, stage: PosDraft["stage"], extra: Partial<Pick<PosDraft, "tipAmount" | "paidAmount" | "changeDue" | "pointsEarned">> = {}) {
  const dr = ensureDraft(d, registerId);
  Object.assign(dr, extra, { stage, updatedAt: nowIso(d) });
}

/** Parks the open ticket under a name and starts a clean one. Returns the held ticket's id. */
export function holdDraft(d: D, registerId: string, name: string): string | undefined {
  const dr = d.drafts[draftIdFor(registerId)];
  if (!dr || (!dr.lines.length && !dr.orderId)) return undefined;
  const at = nowIso(d);
  const id = uid("draft");
  d.drafts[id] = { ...plain(dr), id, heldAt: at, updatedAt: at, stage: "ordering", name };
  resetDraft(d, registerId);
  return id;
}

export function resumeDraft(d: D, registerId: string, heldId: string, autoHoldName: string) {
  const held = d.drafts[heldId];
  if (!held) return;
  const active = d.drafts[draftIdFor(registerId)];
  if (active && (active.lines.length || active.orderId)) holdDraft(d, registerId, autoHoldName);
  d.drafts[draftIdFor(registerId)] = { ...plain(held), id: draftIdFor(registerId), registerId, heldAt: undefined, name: undefined, stage: "ordering", updatedAt: nowIso(d) };
  delete d.drafts[heldId];
}

export function discardDraft(d: D, id: string) {
  delete d.drafts[id];
}

/** Copies an order's lines and terms into the register's ticket (after sending, voiding, or opening a table's check). */
export function syncDraftFromOrder(d: D, registerId: string) {
  const dr = ensureDraft(d, registerId);
  const o = dr.orderId ? d.orders[dr.orderId] : undefined;
  if (!o) return;
  dr.number = o.number;
  dr.lines = plain(o.lines);
  dr.discounts = plain(o.discounts.filter((x) => x.source !== "promotion"));
  dr.couponCode = o.couponCode;
  dr.customerId = o.customerId;
  dr.guests = o.guests ?? dr.guests;
  dr.tableIds = [...(o.tableIds ?? dr.tableIds)];
  dr.tipAmount = o.tipAmount;
  settle(dr, nowIso(d));
}

/** Opens an order on the register (a table's check from the floor plan, a recent order). */
export function loadOrderIntoDraft(d: D, registerId: string, orderId: string, autoHoldName: string) {
  const o = d.orders[orderId];
  if (!o) return;
  const active = d.drafts[draftIdFor(registerId)];
  if (active?.orderId === orderId) return syncDraftFromOrder(d, registerId);
  if (active && (active.lines.length || active.orderId)) holdDraft(d, registerId, autoHoldName);
  const dr = blankDraft(registerId, nowIso(d), o.channel === "qr" ? "dine_in" : o.channel);
  Object.assign(dr, { orderId, guestName: o.guestName, guestPhone: o.guestPhone, deliveryAddress: o.delivery?.address, deliveryZoneId: o.delivery?.zoneId, pickupAt: o.pickupAt });
  d.drafts[dr.id] = dr;
  syncDraftFromOrder(d, registerId);
}

/** Starts a dine-in ticket for a free table (or opens its check when it has one). */
export function startTableDraft(d: D, registerId: string, tableId: string, autoHoldName: string) {
  const t = d.tables[tableId];
  if (!t) return;
  if (t.currentOrderId && d.orders[t.currentOrderId]) return loadOrderIntoDraft(d, registerId, t.currentOrderId, autoHoldName);
  const active = d.drafts[draftIdFor(registerId)];
  if (active && (active.orderId || (active.lines.length && !active.tableIds.includes(tableId)))) holdDraft(d, registerId, autoHoldName);
  editDraft(d, registerId, (dr) => {
    dr.channel = "dine_in";
    dr.tableIds = [tableId];
    dr.guests = t.guests ?? Math.min(Math.max(2, t.minParty), t.seats);
  });
}

/**
 * Adds lines to an open order: unsent lines on the order are replaced by the ticket's unsent lines (edits made
 * on the POS win), new ones are appended. The order wakes up in the kitchen if it was ready or served.
 */
export function appendToOrder(d: D, orderId: string, unsent: OrderLine[]) {
  const o = d.orders[orderId];
  if (!o) return;
  const kept = o.lines.filter((l) => l.sentAt || l.voided);
  const before = new Set(o.lines.map((l) => l.id));
  const fresh = unsent.map((l) => ({ ...plain(l), kdsState: "queued" as const, sentAt: undefined, doneAt: undefined }));
  o.lines = [...kept, ...fresh] as Draft<OrderLine>[];
  const added = fresh.filter((l) => !before.has(l.id));
  if (added.length) {
    o.timeline.push({ at: nowIso(d), kind: "note", by: me(), text: { en: `Added ${added.reduce((s, l) => s + l.qty, 0)} items from the POS`, fa: `${added.reduce((s, l) => s + l.qty, 0)} آیتم از صندوق اضافه شد` } });
    for (const tid of o.tableIds ?? []) {
      const t = d.tables[tid];
      if (t && t.currentOrderId === orderId && (t.status === "served" || t.status === "dessert" || t.status === "seated")) t.status = "ordered";
    }
  }
  reprice(d, o);
}

/** Marks charge lines (delivery fee) as handled so they never wait on a kitchen screen. */
function settleCharges(o: Draft<Order>, at: string) {
  for (const l of o.lines) if (isChargeLine(l) && l.kdsState !== "done") Object.assign(l, { sentAt: l.sentAt ?? at, kdsState: "done", doneAt: at });
}

export type SendOptions = { fire: Course[] | "all"; serverId: string; delivery?: Order["delivery"] };

/** Sends the ticket: a new order (first time) or more lines on the open one, then fires the chosen courses. */
export function sendDraft(d: D, registerId: string, opts: SendOptions): string | undefined {
  const dr = ensureDraft(d, registerId);
  const at = nowIso(d);
  const discounts = effectiveDiscounts(d, current(dr), nowMs(d));
  const unsent = dr.lines.filter((l) => !l.sentAt && !l.voided);
  let o = dr.orderId ? d.orders[dr.orderId] : undefined;
  if (!o) {
    if (!unsent.length) return undefined;
    o = placeOrder(d, {
      channel: dr.channel,
      source: "pos",
      tableIds: dr.tableIds,
      guests: dr.guests,
      customerId: dr.customerId,
      guestName: dr.guestName,
      guestPhone: dr.guestPhone,
      serverId: opts.serverId,
      registerId,
      lines: plain(unsent),
      discounts: plain(discounts),
      couponCode: dr.couponCode,
      notes: dr.notes,
      delivery: opts.delivery,
      pickupAt: dr.pickupAt,
      fire: opts.fire,
    });
    if (dr.couponCode) {
      const promo = Object.values(d.promotions).find((p) => p.code?.toUpperCase() === dr.couponCode?.toUpperCase());
      if (promo) promo.used += 1;
    }
    if (dr.tableIds.length > 1) mergeTables(d, [...dr.tableIds]);
    dr.orderId = o.id;
  } else {
    appendToOrder(d, o.id, plain(unsent));
    Object.assign(o, { discounts: plain(discounts), couponCode: dr.couponCode, customerId: dr.customerId, guests: dr.guests });
    reprice(d, o);
    fireCourses(d, o.id, opts.fire);
  }
  settleCharges(o, at);
  syncDraftFromOrder(d, registerId);
  return o.id;
}

/** Fires held courses of the open order (nothing new on the ticket). */
export function fireDraftCourses(d: D, registerId: string, courses: Course[] | "all") {
  const dr = ensureDraft(d, registerId);
  if (!dr.orderId) return;
  fireCourses(d, dr.orderId, courses);
  syncDraftFromOrder(d, registerId);
}

/** Voids a line already in the kitchen (reason + who approved), then refreshes the ticket. */
export function voidSentLine(d: D, registerId: string, lineId: string, reason: string, by: string, approvedBy?: string) {
  const dr = ensureDraft(d, registerId);
  if (!dr.orderId) return;
  voidLine(d, dr.orderId, lineId, reason, by, approvedBy);
  syncDraftFromOrder(d, registerId);
}

export function createCustomer(d: D, input: { name: string; nameFa?: string; phone: string }): string {
  const id = uid("cu");
  const c: Customer = {
    id,
    name: input.name,
    nameFa: input.nameFa ?? input.name,
    phone: input.phone,
    tags: ["New"],
    tier: "bronze",
    points: 0,
    allergies: [],
    marketingOptIn: false,
    createdAt: nowIso(d),
    pointsLedger: [],
  };
  d.customers[id] = c;
  audit(d, me(), "customer.create", { en: `added ${input.name} as a guest from the POS`, fa: `${input.nameFa ?? input.name} را از صندوق به مهمانان افزود` }, { type: "customer", id, label: input.name });
  return id;
}

export function logDrawerOpen(d: D, by: string, registerName: string) {
  audit(d, by, "pos.drawer", { en: `opened the cash drawer at ${registerName} (no sale)`, fa: `کشوی ${registerName} را بدون فروش باز کرد` }, { type: "register", id: registerName, label: registerName });
}

export { orderLabel };
