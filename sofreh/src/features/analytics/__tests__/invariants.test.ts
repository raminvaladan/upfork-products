/**
 * Every figure on the dashboard and in the reports traces back to the orders: these run the analytics over
 * the seeded restaurant (today + 120 days) and recompute the same numbers the plain way.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { presetRange, compareRange } from "@/lib/ranges";
import { createCore, createHistory, type SeedOptions } from "@/mock/seed";
import type { Db, Order } from "@/mock/types";
import { byChannel, byItem, byStaff, byTax } from "../breakdowns";
import { factsIn, indexOrders } from "../facts";
import { byMethod } from "../payments";
import { buckets, byPeriod, netSales, slotProfile, booked } from "../series";
import { summarize } from "../summary";
import { monthKeyFn } from "../calendar";

process.env.TZ = "Asia/Tehran";
const opts: SeedOptions = { seed: 1405, anchorDate: "2026-10-15", currency: "USD", startMinutes: 20 * 60 + 12, timezone: "Asia/Tehran" };

let db: Db;
let now: number;
beforeAll(() => {
  db = createCore(opts);
  const h = createHistory(opts);
  for (const o of h.orders) db.orders[o.id] = o;
  for (const p of h.payments) db.payments[p.id] = p;
  now = db.demo.clock.simStart;
}, 60_000);

const placedIn = (o: Order, r: { from: number; to: number }) => {
  const t = new Date(o.createdAt).getTime();
  return t >= r.from && t < r.to;
};
const completedIn = (r: { from: number; to: number }) => Object.values(db.orders).filter((o) => o.status === "completed" && placedIn(o, r));

describe("dashboard and report figures equal the orders they come from", () => {
  for (const preset of ["today", "yesterday", "last7", "last30", "thisMonth"] as const) {
    it(`net sales and collected totals — ${preset}`, () => {
      const r = presetRange(preset, now);
      const s = summarize(factsIn(indexOrders(db.orders), r));
      const done = completedIn(r);
      expect(done.length).toBeGreaterThan(0);
      // Collected = the sum of the completed orders' totals.
      expect(s.collected).toBe(done.reduce((a, o) => a + o.totals.total, 0));
      // Net sales = those totals without tax, service charge, tips and rounding.
      expect(s.net).toBe(done.reduce((a, o) => a + o.totals.total - o.totals.tax - o.totals.serviceCharge - o.totals.tip - o.totals.rounding, 0));
      // And the waterfall reconciles.
      expect(s.gross - s.discounts - s.refunds).toBe(s.net);
      expect(s.net + s.tax + s.service + s.tips + s.rounding).toBe(s.collected);
      expect(s.completed).toBe(done.length);
      expect(s.avgTicket).toBeCloseTo(s.net / done.length);
    });
  }

  it("the comparison is the same hours a week earlier", () => {
    const r = presetRange("today", now);
    const c = compareRange(r, "sameDayLastWeek", now)!;
    expect(c.to - c.from).toBe(now - r.from);
    const s = summarize(factsIn(indexOrders(db.orders), c));
    expect(s.net).toBe(completedIn(c).reduce((a, o) => a + o.totals.total - o.totals.tax - o.totals.serviceCharge - o.totals.tip - o.totals.rounding, 0));
  });

  it("sparklines, the sales pulse and the daily table add up to the KPI", () => {
    const r = presetRange("last7", now);
    const facts = factsIn(indexOrders(db.orders), r);
    const s = summarize(facts);
    expect(buckets(facts, r, 24, netSales).reduce((a, x) => a + x, 0)).toBe(s.net);
    const days = byPeriod(facts, r, "day", { weekStart: 6, monthKey: monthKeyFn("gregorian") });
    expect(days).toHaveLength(7);
    expect(days.reduce((a, d) => a + d.net, 0)).toBe(s.net);
    const pulse = slotProfile(facts, booked);
    const bookedTotal = facts.filter((f) => f.kind !== "cancelled").reduce((a, f) => a + f.net, 0);
    expect(Math.round(pulse.reduce((a, x) => a + x, 0))).toBe(bookedTotal);
  });

  it("channels, staff and dishes split the same total", () => {
    const r = presetRange("last30", now);
    const facts = factsIn(indexOrders(db.orders), r);
    const s = summarize(facts);
    expect(byChannel(facts).reduce((a, c) => a + c.net, 0)).toBe(s.net);
    expect(byStaff(facts).reduce((a, c) => a + c.net, 0)).toBe(s.net);
    expect(byStaff(facts).reduce((a, c) => a + c.tips, 0)).toBe(s.tips);
    const lines = facts.filter((f) => f.kind === "done").flatMap((f) => f.o.lines.filter((l) => !l.voided));
    const qty = lines.reduce((a, l) => a + l.qty * (l.comboChoices?.length ?? 1), 0);
    expect(byItem(facts, db.items).reduce((a, i) => a + i.qty, 0)).toBe(qty);
    expect(byTax(facts).reduce((a, t) => a + t.amount, 0)).toBe(s.tax);
  });

  it("payments by method add up to the payments taken", () => {
    const r = presetRange("last7", now);
    const rows = byMethod(db.payments, r);
    const plain = Object.values(db.payments).filter((p) => {
      const t = new Date(p.at).getTime();
      return t >= r.from && t < r.to && p.status !== "failed" && p.status !== "pending";
    });
    expect(rows.reduce((a, m) => a + m.amount, 0)).toBe(plain.reduce((a, p) => a + p.amount, 0));
  });
});
