/**
 * Helpers for domain actions. Actions are plain functions over an Immer draft of the db: the UI (through
 * the mock API), the live simulation and tests all call the same ones, so there is one source of truth.
 */
import type { Draft } from "immer";
import { priceOrder, type PricingCtx } from "@/lib/order-math";
import { iso } from "@/lib/time";
import type { AppNotification, AuditEvent, Db, Localized, Order } from "@/mock/types";
import { DEMO_USER_ID } from "@/mock/seed/people-data";
import { simNowOf } from "@/store/clock";
import { uid } from "@/store/persist";

export type D = Draft<Db>;

export const nowMs = (d: D) => simNowOf(d.demo.clock);
export const nowIso = (d: D) => iso(nowMs(d));
export const me = () => DEMO_USER_ID;

export function pricingOf(d: D): PricingCtx {
  return { items: d.items as Db["items"], taxClasses: d.settings.taxClasses, taxInclusive: d.settings.taxInclusive, currency: d.settings.currency };
}

/** Re-prices an order in place (after lines, discounts, tip or service charge change). */
export function reprice(d: D, o: Draft<Order>) {
  const paid = o.paymentIds.reduce((s, id) => {
    const p = d.payments[id];
    return p && p.status !== "failed" ? s + p.amount - p.refunds.reduce((r, x) => r + x.amount, 0) : s;
  }, 0);
  const { totals, discounts } = priceOrder(o as Order, pricingOf(d), paid);
  o.totals = totals;
  o.discounts = discounts;
}

export function notify(d: D, n: Omit<AppNotification, "id" | "at" | "read"> & { at?: string }) {
  const id = uid("nt");
  d.notifications[id] = { id, at: n.at ?? nowIso(d), read: false, ...n };
  return id;
}

export function audit(d: D, actorId: string, action: string, text: Localized, target: AuditEvent["target"], diff?: AuditEvent["diff"]) {
  const id = uid("au");
  d.audit[id] = { id, actorId, action, text, target, diff, at: nowIso(d) };
}

export const orderLabel = (o: { number: number }) => `#${o.number}`;
