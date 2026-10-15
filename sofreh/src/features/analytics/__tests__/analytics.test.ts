import { describe, expect, it } from "vitest";
import type { Order, Totals } from "@/mock/types";
import { byChannel, byItem, pareto } from "../breakdowns";
import { monthKeyFn } from "../calendar";
import { cohorts, guestMix, firstVisits } from "../customers";
import { factOf, factsIn, filteredFacts, indexOrders, netOf } from "../facts";
import { prepHistogram } from "../kitchen";
import { buckets, byPeriod, daysOf, occupiedAt, peakWindows, projectRest, shareDoneBy, slotProfile, weekdayHourGrid, booked, SERVICE } from "../series";
import { change, summarize } from "../summary";

process.env.TZ = "Asia/Tehran";

const totals = (net: number, extra: Partial<Totals> = {}): Totals => {
  const t = { subtotal: net, lineDiscounts: 0, orderDiscounts: 0, serviceCharge: 0, tax: Math.round(net / 10), taxes: [], tip: 0, rounding: 0, total: 0, paid: 0, balance: 0, ...extra };
  t.total = t.subtotal - t.lineDiscounts - t.orderDiscounts + t.tax + t.serviceCharge + t.tip + t.rounding;
  return t;
};

let n = 0;
const order = (at: string, net: number, over: Partial<Order> = {}): Order => ({
  id: `o${n++}`,
  number: 1000 + n,
  currency: "USD",
  branchId: "riverside",
  channel: "dine_in",
  source: "pos",
  tableIds: ["t-01"],
  guests: 2,
  serverId: "st-arash",
  status: "completed",
  lines: [{ id: `l${n}`, itemId: "koobideh", nameSnapshot: { en: "K", fa: "ک" }, qty: 2, unitPrice: net / 2, modifiers: [], course: "main", stationId: "grill", kdsState: "done" }],
  firedCourses: [],
  discounts: [],
  serviceChargePct: 0,
  tipAmount: 0,
  totals: totals(net),
  paymentIds: [],
  flags: [],
  createdAt: new Date(at).toISOString(),
  acceptedAt: new Date(new Date(at).getTime() + 60_000).toISOString(),
  readyAt: new Date(new Date(at).getTime() + 13 * 60_000).toISOString(),
  closedAt: new Date(new Date(at).getTime() + 55 * 60_000).toISOString(),
  timeline: [],
  ...over,
});

const day = (key: string) => ({ from: new Date(`${key}T00:00:00`).getTime(), to: new Date(`${key}T00:00:00`).getTime() + 86_400_000 });

describe("facts and the index", () => {
  const orders = Object.fromEntries(
    [
      order("2026-10-14T12:30:00", 4000),
      order("2026-10-15T13:05:00", 2000, { channel: "takeaway", tableIds: undefined }),
      order("2026-10-15T20:10:00", 6000, { status: "preparing", closedAt: undefined, readyAt: undefined }),
      order("2026-10-15T19:40:00", 3000, { status: "cancelled" }),
      order("2026-10-15T21:00:00", 5000, { status: "refunded" }),
      order("2026-10-15T10:00:00", 999, { status: "held" }),
    ].map((o) => [o.id, o]),
  );

  it("net sales are the order total without tax, service, tips and rounding", () => {
    const t = totals(10_000, { serviceCharge: 1000, tip: 1500, rounding: -3, lineDiscounts: 200 });
    expect(netOf(t)).toBe(10_000 - 200);
  });

  it("memoizes on the collection and on each order", () => {
    const idx = indexOrders(orders);
    expect(indexOrders(orders)).toBe(idx);
    const first = Object.values(orders)[0];
    expect(factOf(first)).toBe(factOf(first));
    // A changed collection with the same order objects reuses their facts.
    const next = indexOrders({ ...orders });
    expect(next).not.toBe(idx);
    expect(next.list[0]).toBe(idx.list[0]);
  });

  it("drops drafts and held tickets, keeps the rest sorted by time", () => {
    const idx = indexOrders(orders);
    expect(idx.list).toHaveLength(5);
    for (let i = 1; i < idx.list.length; i++) expect(idx.list[i].t).toBeGreaterThanOrEqual(idx.list[i - 1].t);
  });

  it("slices a range like a plain filter would", () => {
    const idx = indexOrders(orders);
    const r = day("2026-10-15");
    const naive = idx.list.filter((f) => f.t >= r.from && f.t < r.to);
    expect(factsIn(idx, r)).toEqual(naive);
    expect(factsIn(idx, r)).toBe(factsIn(idx, r));
    expect(filteredFacts(idx, r, { channel: "takeaway" })).toHaveLength(1);
  });

  it("summarizes and the sales waterfall reconciles", () => {
    const s = summarize(factsIn(indexOrders(orders), day("2026-10-15")));
    expect(s.orders).toBe(3); // takeaway, open, refunded
    expect(s.cancelled).toBe(1);
    expect(s.completed).toBe(1);
    expect(s.net).toBe(2000);
    expect(s.refunds).toBe(5000);
    expect(s.gross - s.discounts - s.refunds).toBe(s.net);
    expect(s.net + s.tax + s.service + s.tips + s.rounding).toBe(s.collected);
    expect(s.openValue).toBe(6000);
    expect(s.avgTicket).toBe(2000);
    expect(s.covers).toBe(4); // open dine-in + refunded dine-in, takeaway has none
  });

  it("change() is relative and undefined without a base", () => {
    expect(change(120, 100)).toBeCloseTo(0.2);
    expect(change(5, 0)).toBeUndefined();
    expect(change(5, undefined)).toBeUndefined();
  });
});

describe("series", () => {
  const list = [order("2026-10-15T12:10:00", 1000), order("2026-10-15T12:40:00", 2000), order("2026-10-15T20:15:00", 3000), order("2026-10-16T00:20:00", 500)];
  const idx = indexOrders(Object.fromEntries(list.map((o) => [o.id, o])));

  it("equal buckets add up to the total and stop at `until`", () => {
    const r = day("2026-10-15");
    const facts = factsIn(idx, r);
    const b = buckets(facts, r, 24, booked);
    expect(b).toHaveLength(24);
    expect(b.reduce((a, x) => a + x, 0)).toBe(6000);
    expect(b[12]).toBe(3000);
    expect(buckets(facts, r, 24, booked, r.from + 13 * 3_600_000)).toHaveLength(13);
  });

  it("puts after-midnight orders at the end of the service day", () => {
    const p = slotProfile(idx.list, booked);
    expect(p).toHaveLength((SERVICE.end - SERVICE.start) / SERVICE.slot);
    expect(p[(24 * 60 + 20 - SERVICE.start) / 30 | 0]).toBe(500);
    expect(p[(12 * 60 + 10 - SERVICE.start) / 30 | 0]).toBe(1000);
  });

  it("finds the lunch and dinner rush", () => {
    const s = new Array(30).fill(1);
    s[5] = 8; s[6] = 9; s[7] = 7; // 12:30–14:00
    s[19] = 14; s[20] = 20; s[21] = 15; s[22] = 6; // 19:30–21:00
    const w = peakWindows(s);
    expect(w.map((x) => [x.meal, x.from, x.to])).toEqual([
      ["lunch", 12 * 60 + 30, 14 * 60],
      ["dinner", 19 * 60 + 30, 21 * 60],
    ]);
    expect(peakWindows(new Array(30).fill(0))).toEqual([]);
  });

  it("projects the rest of the day from the reference shape", () => {
    expect(projectRest([2, 2, 0, 0], [1, 1, 3, 4], 2)).toEqual([6, 8]);
    expect(projectRest([2, 2], [0, 0], 1)).toEqual([]);
    expect(shareDoneBy([1, 1, 2], 2)).toBeCloseTo(0.5);
  });

  it("groups by day, keeping empty days", () => {
    const r = { from: day("2026-10-13").from, to: day("2026-10-16").to };
    const rows = byPeriod(idx.list, r, "day", { weekStart: 6, monthKey: monthKeyFn("gregorian") });
    expect(rows.map((x) => x.key)).toEqual(daysOf(r).map((t) => new Date(t).toLocaleDateString("en-CA")));
    expect(rows.reduce((a, x) => a + x.net, 0)).toBe(6500);
  });

  it("averages the weekday × hour grid per occurrence", () => {
    const r = { from: day("2026-10-02").from, to: day("2026-10-15").to };
    const g = weekdayHourGrid(idx.list, r, [12, 20]);
    const thu = new Date("2026-10-15T12:00:00").getDay();
    expect(g.cells.find((c) => c.weekday === thu && c.hour === 12)?.orders).toBe(1); // 2 orders / 2 Thursdays
  });

  it("counts tables occupied at a moment", () => {
    expect(occupiedAt(idx.list, new Date("2026-10-15T12:45:00").getTime())).toBe(1);
    expect(occupiedAt(idx.list, new Date("2026-10-15T16:00:00").getTime())).toBe(0);
  });
});

describe("breakdowns", () => {
  const items = { koobideh: { id: "koobideh", price: { amount: 1500, currency: "USD" }, cost: { amount: 500, currency: "USD" }, categoryId: "grill" } } as never;
  const list = [order("2026-10-15T12:10:00", 3000), order("2026-10-15T13:10:00", 3000, { channel: "delivery", tableIds: undefined, guests: 1 })];
  const facts = indexOrders(Object.fromEntries(list.map((o) => [o.id, o]))).list;

  it("sums dish quantities, revenue and margin", () => {
    const [s] = byItem(facts, items);
    expect(s).toMatchObject({ qty: 4, revenue: 6000, cost: 2000, margin: 4000, orders: 2 });
  });

  it("channel shares add up to one", () => {
    const rows = byChannel(facts);
    expect(rows.reduce((a, r) => a + r.share, 0)).toBeCloseTo(1);
    expect(rows.find((r) => r.key === "delivery")?.covers).toBe(0);
  });

  it("pareto is cumulative and ends at 100 %", () => {
    const p = pareto([5, 3, 2], (x) => x);
    expect(p.map((x) => x.cumulative)).toEqual([0.5, 0.8, 1]);
  });

  it("bins ticket times", () => {
    const bins = prepHistogram(facts, 2, 20);
    expect(bins.reduce((a, b) => a + b.count, 0)).toBe(2);
    expect(bins[6].count).toBe(2); // 12 minutes
  });
});

describe("guests", () => {
  const list = [
    order("2026-08-02T12:00:00", 1000, { customerId: "a" }),
    order("2026-09-03T12:00:00", 1000, { customerId: "a" }),
    order("2026-09-10T12:00:00", 1000, { customerId: "b" }),
    order("2026-10-05T12:00:00", 1000, { customerId: "b" }),
    order("2026-10-06T12:00:00", 1000, { customerId: "c" }),
    order("2026-10-07T12:00:00", 1000),
  ];
  const idx = indexOrders(Object.fromEntries(list.map((o) => [o.id, o])));

  it("tells new guests from returning ones", () => {
    const r = { from: day("2026-10-01").from, to: day("2026-10-31").to };
    const m = guestMix(factsIn(idx, r), firstVisits(idx), r);
    expect(m).toMatchObject({ newGuests: 1, returning: 1, anonymousOrders: 1 });
  });

  it("builds monthly retention cohorts", () => {
    const c = cohorts(idx, monthKeyFn("gregorian"));
    expect(c.map((x) => [x.key, x.size])).toEqual([
      ["2026-08", 1],
      ["2026-09", 1],
      ["2026-10", 1],
    ]);
    expect(c[0].retention).toEqual([1, 1, 0]);
    expect(c[1].retention).toEqual([1, 1]);
  });

  it("uses Jalali months in Persian", () => {
    expect(monthKeyFn("jalali")(new Date("2026-10-15T12:00:00").getTime())).toBe("1405-07");
  });
});
