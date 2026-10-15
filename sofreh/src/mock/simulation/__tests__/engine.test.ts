import { produce } from "immer";
import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/rng";
import { MIN } from "@/lib/time";
import { createCore, type SeedOptions } from "@/mock/seed";
import type { Db } from "@/mock/types";
import { newMemory, orderRate, tick } from "@/mock/simulation/engine";

process.env.TZ = "Asia/Tehran";
const opts: SeedOptions = { seed: 1405, anchorDate: "2026-10-15", currency: "USD", startMinutes: 20 * 60 + 12, timezone: "Asia/Tehran" };

function run(db: Db, minutes: number, seed: number): Db {
  let state = db;
  const start = db.demo.clock.simStart;
  for (let m = 0; m < minutes; m++) {
    const from = start + m * MIN;
    const to = from + MIN;
    const rng = createRng(seed ^ m);
    const mem = newMemory();
    state = produce(state, (d) => {
      d.demo.clock.simStart = to;
      tick(d, from, to, rng, mem);
    });
  }
  return state;
}

describe("simulation", () => {
  it("is deterministic: the same seed and moments give the same restaurant", () => {
    // Runtime ids carry a timestamp, so compare what happened, not the ids.
    const events = (d: Db) =>
      Object.values(d.orders)
        .sort((x, y) => x.number - y.number || x.createdAt.localeCompare(y.createdAt))
        .map((o) => [o.number, o.channel, o.status, o.tableIds?.join("+"), o.totals.total, o.lines.map((l) => `${l.qty}×${l.itemId ?? l.comboId}:${l.kdsState}`).join(",")]);
    const tables = (d: Db) => Object.values(d.tables).map((t) => [t.id, t.status, t.guests]);
    const a = run(createCore(opts), 20, 99);
    const b = run(createCore(opts), 20, 99);
    expect(events(a)).toEqual(events(b));
    expect(tables(a)).toEqual(tables(b));
  });

  it("keeps the evening moving: new orders arrive, tickets get cooked, tables turn", () => {
    const before = createCore(opts);
    const after = run(before, 30, 7);
    const ids = (d: Db) => new Set(Object.keys(d.orders));
    const added = [...ids(after)].filter((id) => !ids(before).has(id));
    expect(added.length).toBeGreaterThan(3);
    const readyOrDone = Object.values(after.orders).filter((o) => before.orders[o.id] && before.orders[o.id].status === "preparing" && o.status !== "preparing");
    expect(readyOrDone.length).toBeGreaterThan(0);
  });

  it("follows the lunch and dinner peaks", () => {
    expect(orderRate(13 * 60 + 15)).toBeGreaterThan(orderRate(16 * 60) * 2);
    expect(orderRate(20 * 60 + 15)).toBeGreaterThan(orderRate(16 * 60) * 2);
    expect(orderRate(20 * 60 + 15)).toBeGreaterThan(orderRate(22 * 60 + 30));
    expect(orderRate(4 * 60)).toBe(0);
  });
});
