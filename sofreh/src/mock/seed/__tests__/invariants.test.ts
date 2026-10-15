import { beforeAll, describe, expect, it } from "vitest";
import { createCore, createHistory, type HistoryChunk, type SeedOptions } from "@/mock/seed";
import type { Db } from "@/mock/types";

process.env.TZ = "Asia/Tehran";
const opts: SeedOptions = { seed: 1405, anchorDate: "2026-10-15", currency: "USD", startMinutes: 20 * 60 + 12, timezone: "Asia/Tehran" };

let core: Db;
let history: HistoryChunk;
beforeAll(() => {
  core = createCore(opts);
  history = createHistory(opts);
}, 60_000);

const allOrders = () => [...Object.values(core.orders), ...history.orders];
const allPayments = () => [...Object.values(core.payments), ...history.payments];
const allInvoices = () => [...Object.values(core.invoices), ...history.invoices];

describe("seed invariants", () => {
  it("is deterministic: the same seed builds the same restaurant", () => {
    expect(JSON.stringify(createCore(opts))).toBe(JSON.stringify(core));
  });

  it("every order line references an existing item or combo", () => {
    for (const o of allOrders())
      for (const l of o.lines) {
        if (l.comboId) {
          expect(core.combos[l.comboId], `${o.id} combo ${l.comboId}`).toBeDefined();
          for (const c of l.comboChoices ?? []) expect(core.items[c.itemId]).toBeDefined();
        } else expect(core.items[l.itemId!], `${o.id} item ${l.itemId}`).toBeDefined();
      }
  });

  it("table codes are the same everywhere", () => {
    for (const o of allOrders()) for (const t of o.tableIds ?? []) expect(core.tables[t], `${o.id} → ${t}`).toBeDefined();
    for (const r of Object.values(core.reservations)) for (const t of r.tableIds) expect(core.tables[t]).toBeDefined();
    for (const t of Object.values(core.tables)) expect(t.code.toLowerCase()).toBe(t.id);
  });

  it("a reservation never has more guests than its tables can seat", () => {
    for (const r of Object.values(core.reservations)) {
      const seats = r.tableIds.reduce((s, id) => s + core.tables[id].maxParty, 0);
      expect(r.partySize, r.code).toBeLessThanOrEqual(seats);
    }
  });

  it("purchase orders only order positive quantities at a real cost", () => {
    for (const po of [...Object.values(core.purchaseOrders), ...history.purchaseOrders])
      for (const l of po.lines) {
        expect(l.qty).toBeGreaterThan(0);
        expect(l.unitCost).toBeGreaterThan(0);
      }
  });

  it("no two live reservations overlap on a table", () => {
    const live = Object.values(core.reservations).filter((r) => r.status !== "cancelled");
    const byTable = new Map<string, [number, number, string][]>();
    for (const r of live) {
      const s = new Date(r.startAt).getTime();
      for (const t of r.tableIds) (byTable.get(t) ?? byTable.set(t, []).get(t)!).push([s, s + r.durationMin * 60_000, r.code]);
    }
    for (const [table, list] of byTable) {
      list.sort((a, b) => a[0] - b[0]);
      for (let i = 1; i < list.length; i++) expect(list[i][0], `${table}: ${list[i - 1][2]} / ${list[i][2]}`).toBeGreaterThanOrEqual(list[i - 1][1]);
    }
  });

  it("every staff member has a role, and every role's count is the same from either side", () => {
    const staff = Object.values(core.staff);
    for (const s of staff) expect(core.roles[s.roleId]).toBeDefined();
    const fromStaff = staff.reduce<Record<string, number>>((m, s) => ((m[s.roleId] = (m[s.roleId] ?? 0) + 1), m), {});
    for (const role of Object.values(core.roles)) expect(staff.filter((s) => s.roleId === role.id).length).toBe(fromStaff[role.id] ?? 0);
  });

  it("invoice totals equal their order totals", () => {
    const orders = new Map(allOrders().map((o) => [o.id, o]));
    for (const inv of allInvoices()) {
      if (!inv.orderId) continue;
      expect(inv.totals.total, inv.code).toBe(orders.get(inv.orderId)!.totals.total);
    }
  });

  it("invoice numbers run without gaps", () => {
    // The retail series; catering invoices (INV-YYYY-C…) run their own.
    const nums = allInvoices()
      .filter((i) => /^INV-\d{4}-\d+$/.test(i.code))
      .map((i) => Number(i.code.slice(9)))
      .sort((a, b) => a - b);
    for (let i = 1; i < nums.length; i++) expect(nums[i]).toBe(nums[i - 1] + 1);
  });

  it("every payment belongs to an order or an invoice, and paid orders are paid in full", () => {
    const orders = new Map(allOrders().map((o) => [o.id, o]));
    const invoices = new Map(allInvoices().map((i) => [i.id, i]));
    const byOrder = new Map<string, number>();
    for (const p of allPayments()) {
      expect(!!(p.orderId && orders.has(p.orderId)) || !!(p.invoiceId && invoices.has(p.invoiceId)), p.code).toBe(true);
      if (p.orderId) byOrder.set(p.orderId, (byOrder.get(p.orderId) ?? 0) + p.amount);
    }
    for (const o of allOrders()) if (o.status === "completed") expect(byOrder.get(o.id), `#${o.number} ${o.id}`).toBe(o.totals.total);
  });

  it("open checks have no payments yet", () => {
    for (const o of Object.values(core.orders)) if (["new", "accepted", "preparing", "ready", "served", "out_for_delivery"].includes(o.status)) expect(o.paymentIds).toEqual([]);
  });

  it("tables point at the open order seated there", () => {
    for (const t of Object.values(core.tables)) {
      if (!t.currentOrderId) continue;
      const o = core.orders[t.currentOrderId];
      expect(o, t.code).toBeDefined();
      expect(o.tableIds).toContain(t.id);
    }
  });

  it("stock never goes below zero along the 120-day trail", () => {
    const moves = [...history.movements, ...Object.values(core.movements)].sort((a, b) => b.at.localeCompare(a.at));
    for (const ing of Object.values(core.ingredients)) {
      let level = ing.onHand;
      for (const m of moves) {
        if (m.ingredientId !== ing.id) continue;
        level -= m.delta;
        expect(level, `${ing.id} before ${m.at}`).toBeGreaterThan(-0.01);
      }
    }
  });

  it("tonight looks like a real service", () => {
    const orders = Object.values(core.orders);
    const kitchen = orders.filter((o) => ["new", "accepted", "preparing"].includes(o.status));
    expect(kitchen.length).toBeGreaterThanOrEqual(10);
    expect(kitchen.length).toBeLessThanOrEqual(16);
    const tables = Object.values(core.tables);
    const busy = tables.filter((t) => !["available", "reserved", "out_of_service", "cleaning"].includes(t.status)).length;
    expect(busy / tables.length).toBeGreaterThan(0.5);
    expect(tables.filter((t) => t.status === "bill_requested")).toHaveLength(1);
    expect(tables.filter((t) => t.status === "cleaning")).toHaveLength(1);
    expect(Object.values(core.waitlist)).toHaveLength(3);
    expect(core.items["grilled-salmon"].availability.status).toBe("86");
    expect(core.ingredients["salmon"].onHand).toBe(0);
    expect(Object.values(core.ingredients).filter((i) => i.onHand > 0 && i.onHand < i.min)).toHaveLength(4);
  });

  it("reviews average about 4.5 over roughly 600 reviews", () => {
    const reviews = [...history.reviews, ...Object.values(core.reviews)];
    expect(reviews.length).toBeGreaterThan(450);
    expect(reviews.length).toBeLessThan(750);
    const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
    expect(avg).toBeGreaterThan(4.3);
    expect(avg).toBeLessThan(4.65);
  });
});
