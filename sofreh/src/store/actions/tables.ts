/** Tables: seat, request the bill, clean, move, merge and split. */
import type { TableStatus } from "@/mock/types";
import { audit, me, notify, nowIso, type D } from "./util";

export function seatParty(d: D, tableId: string, guests: number, serverId?: string, reservationId?: string) {
  const t = d.tables[tableId];
  if (!t) return;
  t.status = "seated";
  t.guests = guests;
  t.seatedAt = nowIso(d);
  t.serverId = serverId ?? t.serverId ?? "st-arash";
  if (reservationId && d.reservations[reservationId]) {
    const r = d.reservations[reservationId];
    r.status = "seated";
    r.log.push({ at: nowIso(d), text: { en: `Seated at ${t.code}`, fa: `روی ${t.code} نشست` }, by: me() });
  }
}

export function setTableStatus(d: D, tableId: string, status: TableStatus) {
  const t = d.tables[tableId];
  if (t) t.status = status;
}

export function requestBill(d: D, tableId: string, from: "staff" | "guest" = "staff") {
  const t = d.tables[tableId];
  if (!t) return;
  t.status = "bill_requested";
  notify(d, {
    kind: "bill_requested",
    category: "orders",
    priority: "high",
    title: { en: `${t.code} asked for the bill`, fa: `میز ${t.code} صورت‌حساب خواست` },
    body: from === "guest" ? { en: "Requested from the QR menu", fa: "از منوی QR درخواست شد" } : { en: "Guests are ready to pay", fa: "مهمانان آمادهٔ پرداخت هستند" },
    link: `/floor?table=${t.id}`,
    refId: t.id,
    actions: [{ id: "print", label: { en: "Print check", fa: "چاپ صورت‌حساب" }, intent: "primary" }],
  });
}

export function callWaiter(d: D, tableId: string) {
  const t = d.tables[tableId];
  if (!t) return;
  notify(d, {
    kind: "call_waiter",
    category: "orders",
    priority: "high",
    title: { en: `${t.code} is calling a waiter`, fa: `میز ${t.code} گارسون را صدا می‌زند` },
    body: { en: "From the QR menu", fa: "از منوی QR" },
    link: `/floor?table=${t.id}`,
    refId: t.id,
  });
}

export function cleanTable(d: D, tableId: string) {
  const t = d.tables[tableId];
  if (!t) return;
  for (const other of Object.values(d.tables)) if (other.mergedInto === tableId) Object.assign(other, { mergedInto: undefined, status: "available", guests: undefined, seatedAt: undefined, currentOrderId: undefined });
  Object.assign(t, { status: "available", guests: undefined, seatedAt: undefined, currentOrderId: undefined, serverId: undefined, mergedInto: undefined });
}

export function moveParty(d: D, fromId: string, toId: string) {
  const from = d.tables[fromId];
  const to = d.tables[toId];
  if (!from || !to) return;
  const { status, guests, seatedAt, currentOrderId, serverId } = from;
  Object.assign(to, { status, guests, seatedAt, currentOrderId, serverId });
  if (currentOrderId && d.orders[currentOrderId]) {
    const o = d.orders[currentOrderId];
    o.tableIds = (o.tableIds ?? []).map((id) => (id === fromId ? toId : id));
    o.timeline.push({ at: nowIso(d), kind: "moved", by: me(), text: { en: `Moved from ${from.code} to ${to.code}`, fa: `انتقال از ${from.code} به ${to.code}` } });
  }
  Object.assign(from, { status: "cleaning", guests: undefined, seatedAt: undefined, currentOrderId: undefined, serverId: undefined });
  audit(d, me(), "table.move", { en: `moved a party from ${from.code} to ${to.code}`, fa: `مهمانان را از ${from.code} به ${to.code} منتقل کرد` }, { type: "table", id: toId, label: to.code });
}

/** Pushes tables together: the first one keeps the party, the others mirror it. */
export function mergeTables(d: D, ids: string[]) {
  const [main, ...rest] = ids.map((id) => d.tables[id]).filter(Boolean);
  if (!main) return;
  for (const t of rest) Object.assign(t, { mergedInto: main.id, status: main.status === "available" ? "seated" : main.status, serverId: main.serverId });
  if (main.currentOrderId && d.orders[main.currentOrderId]) d.orders[main.currentOrderId].tableIds = ids;
  audit(d, me(), "table.merge", { en: `merged ${ids.map((i) => d.tables[i].code).join(" + ")}`, fa: `میزهای ${ids.map((i) => d.tables[i].code).join(" + ")} را ادغام کرد` }, { type: "table", id: main.id, label: main.code });
}

export function splitTable(d: D, tableId: string) {
  for (const t of Object.values(d.tables)) if (t.mergedInto === tableId) Object.assign(t, { mergedInto: undefined, status: "available", serverId: undefined });
  const main = d.tables[tableId];
  if (main?.currentOrderId && d.orders[main.currentOrderId]) d.orders[main.currentOrderId].tableIds = [tableId];
}

export function assignServer(d: D, tableId: string, serverId: string) {
  const t = d.tables[tableId];
  if (!t) return;
  t.serverId = serverId;
  if (t.currentOrderId && d.orders[t.currentOrderId]) d.orders[t.currentOrderId].serverId = serverId;
}
