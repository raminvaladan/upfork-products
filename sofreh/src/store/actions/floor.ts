/**
 * Floor plan: the layout editor (tables, room elements and zones) and the host's seating moves that the
 * table actions don't cover (seat from the waitlist or a reservation, move a party back, table notes).
 */
import type { DiningTable, FloorElement, Zone } from "@/mock/types";
import { mergeTables, seatParty } from "./tables";
import { audit, me, nowIso, type D } from "./util";

/** The fields of a table that belong to the layout (the rest is live service state). */
export const LAYOUT_KEYS = ["code", "label", "zoneId", "seats", "minParty", "maxParty", "shape", "x", "y", "w", "h", "rotation", "mergeableWith", "onlineReservable"] as const;
export type LayoutTable = Pick<DiningTable, "id" | (typeof LAYOUT_KEYS)[number]>;
export type Layout = { tables: Record<string, LayoutTable>; elements: Record<string, FloorElement>; zones: Record<string, Zone> };

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
const clone = <T>(v: T): T => (v && typeof v === "object" ? (JSON.parse(JSON.stringify(v)) as T) : v);

export function layoutTable(t: DiningTable): LayoutTable {
  const out = { id: t.id } as LayoutTable;
  for (const k of LAYOUT_KEYS) (out as Record<string, unknown>)[k] = clone(t[k]);
  return out;
}

/** A deep copy of the current layout (what the editor starts from). */
export function layoutOf(db: { tables: Record<string, DiningTable>; floorElements: Record<string, FloorElement>; zones: Record<string, Zone> }): Layout {
  return {
    tables: Object.fromEntries(Object.values(db.tables).map((t) => [t.id, layoutTable(t)])),
    elements: clone(db.floorElements),
    zones: clone(db.zones),
  };
}

/** Writes an edited layout back. Live state on tables (status, party, order, server) is kept untouched. */
export function saveLayout(d: D, next: Layout) {
  let changed = 0;
  const sync = <T extends { id: string }>(cur: Record<string, T>, want: Record<string, T>) => {
    for (const id of Object.keys(cur)) {
      if (want[id]) continue;
      delete cur[id];
      changed++;
    }
    for (const v of Object.values(want)) {
      if (same(cur[v.id], v)) continue;
      cur[v.id] = clone(v);
      changed++;
    }
  };
  sync(d.zones as Record<string, Zone>, next.zones);
  sync(d.floorElements as Record<string, FloorElement>, next.elements);
  for (const id of Object.keys(d.tables)) {
    if (next.tables[id]) continue;
    delete d.tables[id];
    for (const r of Object.values(d.reservations)) if (r.tableIds.includes(id)) r.tableIds = r.tableIds.filter((x) => x !== id);
    changed++;
  }
  for (const t of Object.values(next.tables)) {
    const cur = d.tables[t.id];
    if (!cur) {
      d.tables[t.id] = { ...clone(t), status: "available" };
      changed++;
      continue;
    }
    for (const k of LAYOUT_KEYS) {
      if (same(cur[k], t[k])) continue;
      (cur as Record<string, unknown>)[k] = clone(t[k]);
      changed++;
    }
  }
  if (changed) audit(d, me(), "floor.layout", { en: "saved the floor layout", fa: "چیدمان سالن را ذخیره کرد" }, { type: "floor", id: "layout", label: "Floor" });
  return changed;
}

/** Seats a waitlist party at a table. */
export function seatWaitlist(d: D, entryId: string, tableId: string, serverId?: string) {
  const w = d.waitlist[entryId];
  const t = d.tables[tableId];
  if (!w || !t) return;
  seatParty(d, tableId, w.partySize, serverId);
  w.status = "seated";
  audit(d, me(), "waitlist.seat", { en: `seated ${w.guestName} (${w.partySize}) at ${t.code}`, fa: `${w.guestNameFa ?? w.guestName} (${w.partySize} نفر) را روی ${t.code} نشاند` }, { type: "table", id: t.id, label: t.code });
}

/** Seats a reservation at its tables (or at `tableIds` when the host picks others); several tables are pushed together. */
export function seatReservation(d: D, rsvId: string, tableIds?: string[], serverId?: string) {
  const r = d.reservations[rsvId];
  if (!r) return;
  const ids = (tableIds?.length ? tableIds : r.tableIds).filter((id) => d.tables[id]);
  if (!ids.length) return;
  const moved = tableIds?.length && tableIds.join() !== r.tableIds.join();
  if (moved) {
    r.log.push({ at: nowIso(d), text: { en: `Moved to ${ids.map((id) => d.tables[id].code).join(" + ")}`, fa: `انتقال به ${ids.map((id) => d.tables[id].code).join(" + ")}` }, by: me() });
    r.tableIds = ids;
  }
  seatParty(d, ids[0], r.partySize, serverId, r.id);
  if (ids.length > 1) mergeTables(d, ids);
  const t = d.tables[ids[0]];
  audit(d, me(), "reservation.seat", { en: `seated ${r.guestName} (${r.partySize}) at ${t.code}`, fa: `${r.guestNameFa ?? r.guestName} (${r.partySize} نفر) را روی ${t.code} نشاند` }, { type: "reservation", id: r.id, label: r.code });
}

/** Tells a waitlist party their table is ready (the SMS itself is simulated). */
export function notifyWaitlist(d: D, entryId: string) {
  const w = d.waitlist[entryId];
  if (!w) return;
  w.status = "notified";
  w.notifiedAt = nowIso(d);
}

/** Undo for a move: the party goes back and the table it left is free again (nobody sat there). */
export function moveBack(d: D, fromId: string, toId: string) {
  const from = d.tables[fromId];
  const to = d.tables[toId];
  if (!from || !to) return;
  const { status, guests, seatedAt, currentOrderId, serverId } = from;
  Object.assign(to, { status, guests, seatedAt, currentOrderId, serverId });
  if (currentOrderId && d.orders[currentOrderId]) {
    const o = d.orders[currentOrderId];
    o.tableIds = (o.tableIds ?? []).map((id) => (id === fromId ? toId : id));
  }
  Object.assign(from, { status: "available", guests: undefined, seatedAt: undefined, currentOrderId: undefined, serverId: undefined });
}

export function setTableNote(d: D, tableId: string, note: string) {
  const t = d.tables[tableId];
  if (t) t.note = note.trim() || undefined;
}
