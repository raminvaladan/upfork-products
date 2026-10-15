/**
 * Team: staff records, the shift schedule, timeclock punches, roles and the permission matrix. Edits to punches
 * and permissions are audited; publishing a week "notifies" the staff (logged, nothing is sent).
 */
import { HOUR, iso } from "@/lib/time";
import type { Action, Localized, Resource, Role, ScheduledShift, SpecialPermission, StaffMember } from "@/mock/types";
import { uid } from "@/store/persist";
import { audit, me, notify, nowIso, type D } from "./util";

const label = (s: StaffMember) => s.name;
const labelFa = (s: StaffMember) => s.nameFa || s.name;

/* ───────────── Staff ───────────── */

export type StaffInput = Pick<StaffMember, "name" | "nameFa" | "email" | "phone" | "roleId" | "stationIds" | "hourlyRate" | "pin"> & Partial<Pick<StaffMember, "status" | "hiredAt">>;

export function addStaff(d: D, input: StaffInput): string {
  const id = uid("st");
  d.staff[id] = { id, ...input, nameFa: input.nameFa || input.name, status: input.status ?? "active", hiredAt: input.hiredAt ?? nowIso(d) };
  audit(d, me(), "staff.create", { en: `added ${input.name} to the team`, fa: `${input.nameFa || input.name} را به تیم افزود` }, { type: "staff", id, label: input.name });
  return id;
}

export function updateStaff(d: D, id: string, patch: Partial<StaffInput>) {
  const s = d.staff[id];
  if (!s) return;
  const diff: Record<string, [unknown, unknown]> = {};
  if (patch.roleId && patch.roleId !== s.roleId) diff.role = [s.roleId, patch.roleId];
  if (patch.hourlyRate !== undefined && patch.hourlyRate !== s.hourlyRate) diff.rate = [s.hourlyRate, patch.hourlyRate];
  Object.assign(s, patch);
  if (Object.keys(diff).length)
    audit(d, me(), "staff.update", { en: `updated ${label(s)}'s role or pay`, fa: `نقش یا دستمزد ${labelFa(s)} را تغییر داد` }, { type: "staff", id, label: s.name }, diff);
}

export function setStaffStatus(d: D, id: string, status: StaffMember["status"]) {
  const s = d.staff[id];
  if (!s || s.status === status) return;
  const was = s.status;
  s.status = status;
  audit(d, me(), "staff.status", { en: `marked ${label(s)} ${status.replace("_", " ")}`, fa: `وضعیت ${labelFa(s)} را تغییر داد` }, { type: "staff", id, label: s.name }, { status: [was, status] });
}

/** Imports rows from a CSV; people whose e-mail is already on the team are skipped. Returns how many were added. */
export function importStaff(d: D, rows: StaffInput[]): number {
  const known = new Set(Object.values(d.staff).map((s) => s.email.toLowerCase()));
  let n = 0;
  for (const r of rows) {
    if (!r.email || known.has(r.email.toLowerCase())) continue;
    known.add(r.email.toLowerCase());
    addStaff(d, r);
    n++;
  }
  return n;
}

/* ───────────── Schedule ───────────── */

export type ShiftInput = Pick<ScheduledShift, "staffId" | "start" | "end"> & Partial<Pick<ScheduledShift, "roleId" | "stationId">>;

export function addShift(d: D, input: ShiftInput): string {
  const id = uid("ss");
  const s = d.staff[input.staffId];
  d.schedule[id] = { id, staffId: input.staffId, start: input.start, end: input.end, roleId: input.roleId ?? s?.roleId ?? "", stationId: input.stationId ?? s?.stationIds[0], published: false };
  return id;
}

/** Moving, resizing or reassigning a shift puts it back into draft until the week is published again. */
export function updateShift(d: D, id: string, patch: Partial<ShiftInput>) {
  const sh = d.schedule[id];
  if (!sh) return;
  Object.assign(sh, patch);
  if (patch.staffId && !patch.roleId) sh.roleId = d.staff[patch.staffId]?.roleId ?? sh.roleId;
  sh.published = false;
}

export function deleteShift(d: D, id: string) {
  delete d.schedule[id];
}

const inWeek = (at: string, from: number) => {
  const t = new Date(at).getTime();
  return t >= from && t < from + 7 * 24 * HOUR + HOUR; // an hour of slack for a DST change inside the week
};

/** Copies the week starting at `fromMs` onto the week starting at `toMs`, skipping people already scheduled that day. */
export function copyWeek(d: D, fromMs: number, toMs: number): number {
  const shift = toMs - fromMs;
  const taken = new Set(
    Object.values(d.schedule)
      .filter((s) => inWeek(s.start, toMs))
      .map((s) => `${s.staffId}:${new Date(s.start).toDateString()}`),
  );
  let n = 0;
  for (const s of Object.values(d.schedule).filter((x) => inWeek(x.start, fromMs))) {
    const start = moveDays(s.start, shift);
    const key = `${s.staffId}:${new Date(start).toDateString()}`;
    if (taken.has(key) || d.staff[s.staffId]?.status !== "active") continue;
    taken.add(key);
    addShift(d, { staffId: s.staffId, start, end: moveDays(s.end, shift), roleId: s.roleId, stationId: s.stationId });
    n++;
  }
  return n;
}

/** Shifts by whole calendar days, keeping the wall-clock time across a DST change. */
function moveDays(at: string, ms: number) {
  const x = new Date(at);
  const days = Math.round(ms / (24 * HOUR));
  return iso(new Date(x.getFullYear(), x.getMonth(), x.getDate() + days, x.getHours(), x.getMinutes()));
}

export function publishWeek(d: D, fromMs: number): number {
  const list = Object.values(d.schedule).filter((s) => !s.published && inWeek(s.start, fromMs));
  for (const s of list) s.published = true;
  const people = new Set(list.map((s) => s.staffId)).size;
  if (list.length) {
    notify(d, { kind: "system", category: "team", priority: "low", title: { en: "Schedule published", fa: "برنامهٔ شیفت منتشر شد" }, body: { en: `${people} staff notified`, fa: `${people} نفر مطلع شدند` }, link: "/team/schedule" });
    audit(d, me(), "schedule.publish", { en: `published ${list.length} shifts`, fa: `${list.length} شیفت را منتشر کرد` }, { type: "schedule", id: String(fromMs), label: "Week schedule" });
  }
  return list.length;
}

/* ───────────── Timeclock ───────────── */

const openEntry = (d: D, staffId: string) => Object.values(d.timeclock).find((t) => t.staffId === staffId && !t.clockOut);

export type PunchKind = "in" | "out" | "break" | "resume";

/** One punch from the kiosk or the timeclock page. Returns what actually happened. */
export function punch(d: D, staffId: string, kind: PunchKind): PunchKind {
  const at = nowIso(d);
  const open = openEntry(d, staffId);
  const s = d.staff[staffId];
  if (kind === "in") {
    if (open) return "in";
    const id = uid("tc");
    d.timeclock[id] = { id, staffId, clockIn: at, breaks: [] };
    if (s) s.lastLoginAt = at;
    return "in";
  }
  if (!open) throw new Error("not clocked in");
  const onBreak = open.breaks.find((b) => !b.end);
  if (kind === "break") {
    if (!onBreak) open.breaks.push({ start: at });
    return "break";
  }
  if (onBreak) onBreak.end = at;
  if (kind === "resume") return "resume";
  open.clockOut = at;
  return "out";
}

/** Corrects a punch. The reason is kept on the entry and in the audit log. */
export function editPunch(d: D, id: string, patch: { clockIn?: string; clockOut?: string | null }, reason: string) {
  const e = d.timeclock[id];
  if (!e) return;
  const diff: Record<string, [unknown, unknown]> = {};
  if (patch.clockIn && patch.clockIn !== e.clockIn) {
    diff.clockIn = [e.clockIn, patch.clockIn];
    e.clockIn = patch.clockIn;
  }
  if (patch.clockOut !== undefined && (patch.clockOut ?? undefined) !== e.clockOut) {
    diff.clockOut = [e.clockOut ?? null, patch.clockOut];
    e.clockOut = patch.clockOut ?? undefined;
    if (e.clockOut) for (const b of e.breaks) if (!b.end) b.end = e.clockOut;
  }
  e.edited = { by: me(), reason, at: nowIso(d) };
  const s = d.staff[e.staffId];
  audit(d, me(), "timeclock.edit", { en: `corrected ${s ? label(s) : "a"} punch — ${reason}`, fa: `ورود و خروج ${s ? labelFa(s) : ""} را اصلاح کرد — ${reason}` }, { type: "timeclock", id, label: s?.name ?? id }, diff);
}

/* ───────────── Roles & permissions ───────────── */

export type RoleInput = { name: Localized; description: Localized; color: string; copyFrom?: string; landing?: string };

export function createRole(d: D, input: RoleInput): string {
  const id = uid("role");
  const base = input.copyFrom ? d.roles[input.copyFrom] : undefined;
  d.roles[id] = {
    id,
    key: "custom",
    name: input.name,
    description: input.description,
    color: input.color,
    system: false,
    permissions: base ? structuredClone(base.permissions) : { orders: ["view"], menu: ["view"] },
    special: base ? [...base.special] : [],
    landing: input.landing ?? base?.landing ?? "/dashboard",
  };
  audit(d, me(), "role.create", { en: `created the role ${input.name.en}`, fa: `نقش ${input.name.fa || input.name.en} را ساخت` }, { type: "role", id, label: input.name.en });
  return id;
}

export function updateRole(d: D, id: string, patch: Partial<Pick<Role, "name" | "description" | "color" | "landing">>) {
  const r = d.roles[id];
  if (!r) return;
  Object.assign(r, patch);
}

export function duplicateRole(d: D, id: string): string {
  const r = d.roles[id];
  if (!r) throw new Error("no role");
  return createRole(d, { name: { en: `${r.name.en} (copy)`, fa: `${r.name.fa} (نسخه)` }, description: r.description, color: r.color, copyFrom: id, landing: r.landing });
}

/** Custom roles only. Anyone holding it moves to `reassignTo`. */
export function deleteRole(d: D, id: string, reassignTo: string) {
  const r = d.roles[id];
  if (!r || r.system || !d.roles[reassignTo]) return;
  for (const s of Object.values(d.staff)) if (s.roleId === id) s.roleId = reassignTo;
  for (const sh of Object.values(d.schedule)) if (sh.roleId === id) sh.roleId = reassignTo;
  delete d.roles[id];
  audit(d, me(), "role.delete", { en: `deleted the role ${r.name.en}`, fa: `نقش ${r.name.fa} را حذف کرد` }, { type: "role", id, label: r.name.en });
}

export type RoleGrants = { permissions: Partial<Record<Resource, Action[]>>; special: SpecialPermission[] };

/** Saves the matrix. The owner role always keeps everything, so a typo can't lock the business out. */
export function savePermissions(d: D, changes: Record<string, RoleGrants>) {
  for (const [id, g] of Object.entries(changes)) {
    const r = d.roles[id];
    if (!r || r.key === "owner") continue;
    const before = { permissions: r.permissions, special: r.special };
    r.permissions = g.permissions;
    r.special = g.special;
    audit(d, me(), "role.permissions", { en: `changed permissions for ${r.name.en}`, fa: `دسترسی‌های ${r.name.fa} را تغییر داد` }, { type: "role", id, label: r.name.en }, { permissions: [before, g] });
  }
}
