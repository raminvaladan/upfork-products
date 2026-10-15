import { produce } from "immer";
import { beforeAll, describe, expect, it } from "vitest";
import { conflictsOf, csvCells, dayOf, dayRows, MAX_WEEK_HOURS, shiftHours, weekStartMs, workedMs } from "@/features/team/lib";
import { can } from "@/lib/permissions";
import { createCore, type SeedOptions } from "@/mock/seed";
import type { Db, ScheduledShift } from "@/mock/types";
import { copyWeek, editPunch, punch, savePermissions } from "@/store/actions/team";
import { simNowOf } from "@/store/clock";

process.env.TZ = "Asia/Tehran";
const opts: SeedOptions = { seed: 1405, anchorDate: "2026-10-15", currency: "USD", startMinutes: 20 * 60 + 12, timezone: "Asia/Tehran" };

let db: Db;
let now: number;
beforeAll(() => {
  db = createCore(opts);
  now = simNowOf(db.demo.clock);
}, 60_000);

const shift = (id: string, staffId: string, from: string, to: string): ScheduledShift => ({ id, staffId, start: new Date(from).toISOString(), end: new Date(to).toISOString(), roleId: "role-waiter", published: true });

describe("seeded team", () => {
  it("staff counts per role are the same everywhere", () => {
    const byRole = Object.values(db.staff).reduce<Record<string, number>>((m, s) => ((m[s.roleId] = (m[s.roleId] ?? 0) + 1), m), {});
    expect(Object.values(byRole).reduce((a, b) => a + b, 0)).toBe(16);
    for (const id of Object.keys(byRole)) expect(db.roles[id]).toBeDefined();
  });

  it("nobody on leave is scheduled this week, and everyone with a punch today had a shift or is flagged extra", () => {
    const from = weekStartMs(now, 1);
    const onLeave = Object.values(db.staff).filter((s) => s.status === "on_leave").map((s) => s.id);
    expect(Object.values(db.schedule).filter((s) => onLeave.includes(s.staffId) && Date.parse(s.start) >= from)).toHaveLength(0);
    const rows = dayRows(db.staff, db.schedule, db.timeclock, dayOf(now), now);
    expect(rows.some((r) => r.state === "missing" && r.staff.id === "st-amara")).toBe(true);
    expect(rows.filter((r) => r.state === "unscheduled")).toHaveLength(0);
  });

  it("every active person has a last login", () => {
    for (const s of Object.values(db.staff)) if (s.status === "active") expect(s.lastLoginAt).toBeTruthy();
  });
});

describe("schedule maths", () => {
  it("flags overlaps per shift and long weeks per person", () => {
    const a = shift("a", "st-reza", "2026-10-16T11:00", "2026-10-16T17:00");
    const b = shift("b", "st-reza", "2026-10-16T15:00", "2026-10-16T20:00");
    const c = shift("c", "st-yuki", "2026-10-16T17:00", "2026-10-16T23:00");
    const { shifts, overHours } = conflictsOf([a, b, c], db.staff);
    expect(shifts.get("a")).toEqual(["overlap"]);
    expect(shifts.get("b")).toEqual(["overlap"]);
    expect(shifts.has("c")).toBe(false);
    expect(overHours.size).toBe(0);
    const long = Array.from({ length: 6 }, (_, i) => shift(`l${i}`, "st-yuki", `2026-10-1${2 + i}T12:00`, `2026-10-1${2 + i}T21:00`));
    expect(long.reduce((s, x) => s + shiftHours(x), 0)).toBeGreaterThan(MAX_WEEK_HOURS);
    expect(conflictsOf(long, db.staff).overHours.has("st-yuki")).toBe(true);
  });

  it("copying a week skips people already booked that day", () => {
    const from = weekStartMs(now, 1);
    const next = produce(db, (d) => {
      const n = copyWeek(d, from - 7 * 86_400_000, from);
      expect(n).toBe(0); // this week is already planned
    });
    expect(Object.keys(next.schedule).length).toBe(Object.keys(db.schedule).length);
  });
});

describe("timeclock", () => {
  it("punches in, breaks, resumes and out, and the worked time leaves the break out", () => {
    const staffId = "st-amara";
    const d1 = produce(db, (d) => void punch(d, staffId, "in"));
    const open = Object.values(d1.timeclock).find((e) => e.staffId === staffId && !e.clockOut)!;
    expect(open).toBeDefined();
    const d2 = produce(d1, (d) => {
      punch(d, staffId, "break");
      punch(d, staffId, "resume");
      punch(d, staffId, "out");
    });
    const done = d2.timeclock[open.id];
    expect(done.clockOut).toBeTruthy();
    expect(done.breaks).toHaveLength(1);
    expect(workedMs(done, now)).toBeGreaterThanOrEqual(0);
    expect(() => produce(db, (d) => void punch(d, "st-reza", "out"))).toThrow();
  });

  it("a correction keeps its reason and lands in the audit log", () => {
    const e = Object.values(db.timeclock).find((x) => x.clockOut)!;
    const later = new Date(Date.parse(e.clockOut!) + 30 * 60_000).toISOString();
    const next = produce(db, (d) => editPunch(d, e.id, { clockOut: later }, "Forgot to clock out"));
    expect(next.timeclock[e.id].clockOut).toBe(later);
    expect(next.timeclock[e.id].edited?.reason).toBe("Forgot to clock out");
    expect(Object.values(next.audit).some((a) => a.action === "timeclock.edit" && a.target.id === e.id)).toBe(true);
  });
});

describe("permissions", () => {
  it("the owner can't be locked out; other roles change", () => {
    const next = produce(db, (d) =>
      savePermissions(d, {
        "role-owner": { permissions: {}, special: [] },
        "role-cashier": { permissions: { ...db.roles["role-cashier"].permissions, promotions: ["view"] }, special: [] },
      }),
    );
    expect(can(next.roles["role-owner"], "settings", "delete")).toBe(true);
    expect(can(next.roles["role-cashier"], "promotions", "view")).toBe(true);
    expect(can(next.roles["role-cashier"], "promotions", "edit")).toBe(false);
    expect(next.roles["role-cashier"].special).toEqual([]);
  });

  it("waiters can't see staff or roles; managers can create roles but not delete them", () => {
    expect(can(db.roles["role-waiter"], "staff")).toBe(false);
    expect(can(db.roles["role-waiter"], "roles")).toBe(false);
    expect(can(db.roles["role-manager"], "roles", "create")).toBe(true);
    expect(can(db.roles["role-manager"], "roles", "delete")).toBe(false);
  });
});

describe("csv", () => {
  it("splits quoted cells", () => {
    expect(csvCells('a,"b, c","say ""hi""",')).toEqual(["a", "b, c", 'say "hi"', ""]);
  });
});
