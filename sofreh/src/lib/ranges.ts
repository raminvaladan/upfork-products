/**
 * Date ranges for dashboards, reports and lists. Ranges are whole local days: [from, to) in ms.
 */
import { dayStart, dateKey, DAY } from "@/lib/time";

export type RangePreset = "today" | "yesterday" | "last7" | "last30" | "thisMonth" | "custom";
export type ComparePreset = "previousPeriod" | "sameDayLastWeek" | "lastYear" | "none";
export type Range = { from: number; to: number };

export function presetRange(preset: RangePreset, now: number, custom?: { from: string; to: string }): Range {
  const today = dayStart(dateKey(now)).getTime();
  switch (preset) {
    case "today":
      return { from: today, to: today + DAY };
    case "yesterday":
      return { from: today - DAY, to: today };
    case "last7":
      return { from: today - 6 * DAY, to: today + DAY };
    case "last30":
      return { from: today - 29 * DAY, to: today + DAY };
    case "thisMonth": {
      const d = new Date(today);
      return { from: new Date(d.getFullYear(), d.getMonth(), 1).getTime(), to: today + DAY };
    }
    case "custom": {
      if (!custom) return { from: today, to: today + DAY };
      return { from: dayStart(custom.from).getTime(), to: dayStart(custom.to, 1).getTime() };
    }
  }
}

/** The range to compare against. "Today" compares the same hours (up to now) so partial days are fair. */
export function compareRange(range: Range, compare: ComparePreset, now?: number): Range | null {
  const len = range.to - range.from;
  const cutoff = now !== undefined && now < range.to ? now - range.from : len;
  switch (compare) {
    case "none":
      return null;
    case "previousPeriod":
      return { from: range.from - len, to: range.from - len + cutoff };
    case "sameDayLastWeek":
      return { from: range.from - 7 * DAY, to: range.from - 7 * DAY + cutoff };
    case "lastYear":
      return { from: range.from - 364 * DAY, to: range.from - 364 * DAY + cutoff };
  }
}

export const inRange = (iso: string | undefined, r: Range) => {
  if (!iso) return false;
  const t = new Date(iso).getTime();
  return t >= r.from && t < r.to;
};

/** Number of whole days a range spans. */
export const rangeDays = (r: Range) => Math.max(1, Math.round((r.to - r.from) / DAY));
