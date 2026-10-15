import { createHistory } from "../src/mock/seed";
import { ingredientDefs } from "../src/mock/seed/inventory-data";
const h = createHistory({ seed: 1405, anchorDate: "2026-10-15", currency: "USD", startMinutes: 1212, timezone: "Asia/Tehran" });
const sales = h.movements.filter((m) => m.reason === "sale");
const byIng = new Map<string, number[]>();
for (const m of sales) (byIng.get(m.ingredientId) ?? byIng.set(m.ingredientId, []).get(m.ingredientId)!).push(-m.delta);
for (const d of ingredientDefs) {
  const a = byIng.get(d.id) ?? [];
  const mean = a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);
  const max = Math.max(0, ...a);
  console.log(d.id.padEnd(16), d.unit.padEnd(3), "mean", mean.toFixed(2).padStart(8), "max", max.toFixed(2).padStart(8), "par", String(d.par).padStart(5), "min", String(d.min).padStart(5));
}
