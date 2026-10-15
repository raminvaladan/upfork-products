/**
 * The order-status board: which orders a guest can look for, and in which column.
 *
 * Shown: takeaway (the guest collects at the counter), QR orders (the guest ordered from their phone and
 * follows the number it showed them) and delivery (the rider collects at the pass). Dine-in orders keyed by
 * a waiter are carried to the table, so they stay off the board. A number stays in "Ready" for five
 * minutes after it is picked up (marked as collected), then disappears.
 */
import type { Channel, Db, Order, OrderStatus } from "@/mock/types";

export const BOARD_CHANNELS: Channel[] = ["takeaway", "qr", "delivery"];
export const LINGER_MS = 5 * 60_000;
const PREPARING: OrderStatus[] = ["new", "accepted", "preparing"];
const PICKED: OrderStatus[] = ["served", "out_for_delivery", "completed"];

export type BoardEntry = {
  id: string;
  number: number;
  channel: Channel;
  state: "preparing" | "ready" | "collected";
  /** For ordering: placed (preparing), ready (ready), picked up (collected). */
  at: string;
  customerId?: string;
  guestName?: string;
};

export function boardEntries(orders: Db["orders"], now: number): { preparing: BoardEntry[]; ready: BoardEntry[] } {
  const since = new Date(now - 12 * 60 * 60_000).toISOString();
  const preparing: BoardEntry[] = [];
  const ready: BoardEntry[] = [];
  for (const o of Object.values(orders)) {
    if (!BOARD_CHANNELS.includes(o.channel) || o.createdAt < since) continue;
    const base = { id: o.id, number: o.number, channel: o.channel, customerId: o.customerId, guestName: o.guestName };
    if (PREPARING.includes(o.status)) preparing.push({ ...base, state: "preparing", at: o.createdAt });
    else if (o.status === "ready") ready.push({ ...base, state: "ready", at: o.readyAt ?? o.createdAt });
    else if (PICKED.includes(o.status)) {
      const picked = pickedAt(o);
      if (picked && now - new Date(picked).getTime() < LINGER_MS && new Date(picked).getTime() <= now) ready.push({ ...base, state: "collected", at: picked });
    }
  }
  preparing.sort((a, b) => a.at.localeCompare(b.at));
  // Waiting longest first; collected ones after them, most recent first.
  ready.sort((a, b) => Number(a.state === "collected") - Number(b.state === "collected") || (a.state === "collected" ? b.at.localeCompare(a.at) : a.at.localeCompare(b.at)));
  return { preparing, ready };
}

const pickedAt = (o: Order) => o.servedAt ?? o.closedAt;

/** The first name and the last initial ("Sara K."), for a screen the public can see. */
export function privateName(full: string): string {
  const parts = full.replace(/\(.*?\)/g, " ").trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return parts[0] ?? "";
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}
