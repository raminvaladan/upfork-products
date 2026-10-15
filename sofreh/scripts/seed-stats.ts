import { createCore, createHistory } from "../src/mock/seed";
const opts = { seed: 1405, anchorDate: "2026-10-15", currency: "USD" as const, startMinutes: 20 * 60 + 12, timezone: "Asia/Tehran" };
const t0 = performance.now();
const db = createCore(opts);
const t1 = performance.now();
const h = createHistory(opts);
const t2 = performance.now();
const orders = Object.values(db.orders);
const active = orders.filter((o) => ["new", "accepted", "preparing", "ready", "served", "out_for_delivery"].includes(o.status));
const kds = active.filter((o) => ["new", "accepted", "preparing"].includes(o.status));
const tables = Object.values(db.tables);
const occ = tables.filter((t) => !["available", "reserved", "out_of_service", "cleaning"].includes(t.status));
const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);
const completed = h.orders.filter((o) => o.status === "completed");
const neg = new Map<string, number>();
for (const ing of Object.values(db.ingredients)) {
  const ms = [...h.movements, ...Object.values(db.movements)].filter((m) => m.ingredientId === ing.id).sort((a, b) => b.at.localeCompare(a.at));
  let level = ing.onHand;
  for (const m of ms) { level -= m.delta; if (level < -0.01) { neg.set(ing.id, Math.min(neg.get(ing.id) ?? 0, level)); } }
}
const closing = h.movements.filter((m) => m.note === "Closing count" || m.note === "Late delivery").map((m) => `${m.ingredientId}:${m.delta}`);
console.log({
  coreMs: Math.round(t1 - t0),
  historyMs: Math.round(t2 - t1),
  coreOrders: orders.length,
  active: active.length,
  kds: kds.length,
  statuses: Object.entries(active.reduce((m: Record<string, number>, o) => ((m[o.status] = (m[o.status] ?? 0) + 1), m), {})).join(" "),
  tables: Object.entries(tables.reduce((m: Record<string, number>, t) => ((m[t.status] = (m[t.status] ?? 0) + 1), m), {})).join(" "),
  occupancy: `${occ.length}/${tables.length}`,
  historyOrders: h.orders.length,
  avgTicket: Math.round(sum(completed.map((o) => o.totals.total)) / completed.length),
  reviews: h.reviews.length,
  avgRating: (sum(h.reviews.map((r) => r.rating)) / h.reviews.length).toFixed(2),
  payments: h.payments.length,
  invoices: h.invoices.length + Object.keys(db.invoices).length,
  invoiceCodes: [...h.invoices.slice(-2), ...Object.values(db.invoices).slice(0, 2)].map((i) => i.code).join(" "),
  movements: h.movements.length,
  closing: closing.join(" "),
  negativeLevels: [...neg].join(" "),
  waste: h.waste.length,
  pos: [...h.purchaseOrders, ...Object.values(db.purchaseOrders)].map((p) => `${p.code}:${p.status}`).join(" "),
  tiers: JSON.stringify(Object.values(db.customers).reduce((m: Record<string, number>, c) => ((m[c.tier] = (m[c.tier] ?? 0) + 1), m), {})),
  low: Object.values(db.ingredients).filter((i) => i.onHand < i.min).map((i) => `${i.id}:${i.onHand}`).join(" "),
  coreKB: Math.round(JSON.stringify(db).length / 1024),
});
