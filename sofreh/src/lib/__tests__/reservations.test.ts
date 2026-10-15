import { beforeAll, describe, expect, it } from "vitest";
import { conflictsFor, defaultDuration, holds, reservationsOn, serviceWindow, slotCapacity, slotsOf, suggestTables } from "@/lib/reservations";
import { MIN } from "@/lib/time";
import { createCore, type SeedOptions } from "@/mock/seed";
import type { Db, Reservation } from "@/mock/types";

process.env.TZ = "Asia/Tehran";
const opts: SeedOptions = { seed: 1405, anchorDate: "2026-10-15", currency: "USD", startMinutes: 20 * 60 + 12, timezone: "Asia/Tehran" };

let db: Db;
beforeAll(() => {
  db = createCore(opts);
}, 60_000);

const at = (hhmm: string, day = "2026-10-16") => new Date(`${day}T${hhmm}:00`).getTime();
const booking = (over: Partial<Reservation>): Reservation => ({
  id: "x",
  code: "RSV-X",
  guestName: "Test",
  phone: "+1",
  partySize: 2,
  startAt: new Date(at("19:00")).toISOString(),
  durationMin: 90,
  tableIds: ["t-01"],
  status: "confirmed",
  tags: [],
  source: "phone",
  createdBy: "st-sara",
  createdAt: new Date(at("10:00")).toISOString(),
  log: [],
  ...over,
});

describe("conflicts", () => {
  it("overlap counts the buffer between seatings", () => {
    const list = { x: booking({}) };
    // 19:00–20:30 plus a 15-minute buffer: 20:40 clashes, 20:45 doesn't.
    expect(conflictsFor(list, { tableIds: ["t-01"], start: at("20:40"), durationMin: 60 }, 15)).toHaveLength(1);
    expect(conflictsFor(list, { tableIds: ["t-01"], start: at("20:45"), durationMin: 60 }, 15)).toHaveLength(0);
    expect(conflictsFor(list, { tableIds: ["t-01"], start: at("17:00"), durationMin: 110 }, 15)).toHaveLength(1);
    expect(conflictsFor(list, { tableIds: ["t-01"], start: at("17:00"), durationMin: 105 }, 15)).toHaveLength(0);
  });
  it("ignores other tables, the booking itself and bookings that don't hold a table", () => {
    const list = { x: booking({}), y: booking({ id: "y", status: "cancelled" }), z: booking({ id: "z", status: "no_show" }) };
    expect(conflictsFor(list, { tableIds: ["t-02"], start: at("19:00"), durationMin: 90 }, 15)).toHaveLength(0);
    expect(conflictsFor(list, { tableIds: ["t-01"], start: at("19:00"), durationMin: 90, excludeId: "x" }, 15)).toHaveLength(0);
    expect(holds({ status: "completed" })).toBe(false);
  });
});

describe("hours and slots", () => {
  it("the service window follows the opening hours, past midnight included", () => {
    const thu = serviceWindow(db.settings, "2026-10-15")!;
    expect(new Date(thu.open).getHours()).toBe(11);
    expect((thu.close - thu.open) / MIN).toBe(13 * 60);
  });
  it("slots step by the configured interval and leave room for the shortest sitting", () => {
    const slots = slotsOf(db.settings, "2026-10-16");
    expect(slots[1] - slots[0]).toBe(db.settings.reservations.slotMin * MIN);
    const w = serviceWindow(db.settings, "2026-10-16")!;
    expect(slots.at(-1)! + 75 * MIN).toBeLessThanOrEqual(w.close);
  });
  it("default length grows with the party", () => {
    expect(defaultDuration(db.settings, 2)).toBeLessThan(defaultDuration(db.settings, 8));
  });
});

describe("table suggestions", () => {
  it("the best fit is the smallest free table that seats the party", () => {
    const day = Object.fromEntries(reservationsOn(db.reservations, "2026-10-16").filter(holds).map((r) => [r.id, r]));
    const [best] = suggestTables(db.tables, day, { party: 4, start: at("12:00"), durationMin: 90, bufferMin: 15 });
    expect(best.merged).toBe(false);
    expect(best.seats).toBeGreaterThanOrEqual(4);
    const smallest = Math.min(...Object.values(db.tables).filter((t) => t.shape !== "bar" && t.maxParty >= 4 && t.minParty <= 4).map((t) => t.seats));
    expect(best.seats).toBe(smallest);
  });
  it("big parties get two mergeable tables when no single table fits", () => {
    const biggest = Math.max(...Object.values(db.tables).map((t) => t.maxParty));
    const s = suggestTables(db.tables, {}, { party: biggest + 1, start: at("12:00"), durationMin: 150, bufferMin: 15 });
    for (const x of s) {
      expect(x.merged).toBe(true);
      expect(x.seats).toBeGreaterThanOrEqual(biggest + 1);
      expect(db.tables[x.tableIds[0]].mergeableWith).toContain(x.tableIds[1]);
    }
  });
  it("never suggests a table that is taken then", () => {
    const day = Object.fromEntries(reservationsOn(db.reservations, "2026-10-16").filter(holds).map((r) => [r.id, r]));
    for (const s of suggestTables(db.tables, day, { party: 2, start: at("20:00"), durationMin: 75, bufferMin: 15 })) expect(conflictsFor(day, { tableIds: s.tableIds, start: at("20:00"), durationMin: 75 }, 15)).toHaveLength(0);
  });
  it("capacity drops as the evening fills and is never negative", () => {
    const day = Object.fromEntries(reservationsOn(db.reservations, "2026-10-16").filter(holds).map((r) => [r.id, r]));
    const noon = slotCapacity(db.tables, day, db.settings, at("12:00"), 2);
    const peak = slotCapacity(db.tables, day, db.settings, at("20:00"), 2);
    expect(noon).toBeGreaterThanOrEqual(peak);
    expect(peak).toBeGreaterThanOrEqual(0);
  });
});
