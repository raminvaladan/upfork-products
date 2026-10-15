/**
 * Schedules (days × time ranges) for dishes, categories, combos and promotions: the order days are shown
 * in, short summaries for chips, and checks.
 */
import type { Schedule, Weekday } from "@/mock/types";

/** The week in display order, starting on the locale's first day (Monday in English, Saturday in Persian). */
export function weekOrder(start: Weekday): Weekday[] {
  return Array.from({ length: 7 }, (_, i) => ((start + i) % 7) as Weekday);
}

/** A date that falls on `day` (0 = Sunday), for formatting weekday names. */
export const dateOfWeekday = (day: Weekday) => new Date(2026, 9, 18 + day, 12);

/** Groups the chosen days into runs in display order: [[Mon…Fri], [Sun]]. */
export function dayRuns(days: Weekday[], order: Weekday[]): Weekday[][] {
  const set = new Set(days);
  const runs: Weekday[][] = [];
  let cur: Weekday[] = [];
  for (const d of order) {
    if (set.has(d)) cur.push(d);
    else if (cur.length) {
      runs.push(cur);
      cur = [];
    }
  }
  if (cur.length) runs.push(cur);
  return runs;
}

export type ScheduleSummary = { kind: "always" } | { kind: "ranges"; parts: { days: Weekday[][]; every: boolean; from: string; to: string }[] };

export function summarize(schedule: Schedule | undefined, order: Weekday[]): ScheduleSummary {
  if (!schedule || !schedule.length) return { kind: "always" };
  return {
    kind: "ranges",
    parts: schedule.map((r) => ({ days: dayRuns(r.days, order), every: r.days.length === 7, from: r.from, to: r.to })),
  };
}

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
export const validTime = (s: string) => HHMM.test(s);

/** A range is valid when it has days and two times; overnight ranges (22:00–02:00) are allowed. */
export const validRange = (r: { days: readonly number[]; from: string; to: string }) => r.days.length > 0 && validTime(r.from) && validTime(r.to) && r.from !== r.to;

/** "MM-DD" inside a seasonal window (windows may wrap the new year: 11-01 → 02-28). */
export function inSeason(season: { from: string; to: string } | undefined, now: number): boolean {
  if (!season) return true;
  const d = new Date(now);
  const md = `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return season.from <= season.to ? md >= season.from && md <= season.to : md >= season.from || md <= season.to;
}

export const presetSchedules: { key: "breakfast" | "lunch" | "dinner" | "lateNight"; from: string; to: string }[] = [
  { key: "breakfast", from: "07:00", to: "11:30" },
  { key: "lunch", from: "11:30", to: "15:00" },
  { key: "dinner", from: "18:00", to: "23:00" },
  { key: "lateNight", from: "22:00", to: "02:00" },
];
