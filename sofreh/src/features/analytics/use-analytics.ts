"use client";

import { useLocale } from "next-intl";
import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useCallback, useMemo } from "react";
import type { RangeValue } from "@/components/domain/date-range";
import { compareRange, presetRange, type ComparePreset, type Range, type RangePreset } from "@/lib/ranges";
import { dateKey, dayStart } from "@/lib/time";
import { useDb, useHistory, useNow } from "@/store/hooks";
import { monthKeyFn, type CalendarId } from "./calendar";
import { indexOrders } from "./facts";

const PRESETS = ["today", "yesterday", "last7", "last30", "thisMonth", "custom"] as const satisfies readonly RangePreset[];
const COMPARES = ["previousPeriod", "sameDayLastWeek", "lastYear", "none"] as const satisfies readonly ComparePreset[];

/** The order facts of the whole restaurant (today's live orders plus the history once it has arrived). */
export function useOrderIndex() {
  const orders = useDb((d) => d.orders);
  return useMemo(() => indexOrders(orders), [orders]);
}

/** The month-key function for the viewer's calendar (Jalali in Persian, unless the store says otherwise). */
export function useMonthKey(): { monthKey: (t: number) => string; calendar: CalendarId } {
  const locale = useLocale() as "en" | "fa";
  const calendar = useDb((d) => d.settings.calendar[locale]);
  return useMemo(() => ({ monthKey: monthKeyFn(calendar), calendar }), [calendar]);
}

export const defaultCompare = (preset: RangePreset): ComparePreset => (preset === "today" || preset === "yesterday" ? "sameDayLastWeek" : "previousPeriod");

export type RangeState = {
  value: RangeValue;
  set: (v: RangeValue) => void;
  /** The selected range, [from, to). */
  range: Range;
  /** Comparison up to the same moment ("so far" for today), for deltas. */
  compare: Range | null;
  /** The whole comparison period, for charts that show its full shape. */
  compareFull: Range | null;
  now: number;
  /** The range is today (live). */
  live: boolean;
  /** Start of today. */
  today: number;
  /** Whether everything shown needs the 120-day history (any day before today). */
  needsHistory: boolean;
  history: ReturnType<typeof useHistory>;
};

/** Date range + comparison, kept in the URL (?range=last7&compare=previousPeriod&from=&to=). */
export function useRangeState(defaultPreset: RangePreset = "today", period = 60_000): RangeState {
  const [q, setQ] = useQueryStates({
    range: parseAsStringLiteral(PRESETS).withDefault(defaultPreset),
    compare: parseAsStringLiteral(COMPARES),
    from: parseAsString,
    to: parseAsString,
  });
  const now = useNow(period);
  const history = useHistory(true);
  const preset = q.range;
  const cmp = q.compare ?? defaultCompare(preset);
  const custom = preset === "custom" && q.from && q.to ? { from: q.from, to: q.to } : undefined;
  const value = useMemo<RangeValue>(() => ({ preset, compare: cmp, custom }), [preset, cmp, custom?.from, custom?.to]); // eslint-disable-line react-hooks/exhaustive-deps
  const minute = Math.floor(now / 60_000);
  const derived = useMemo(() => {
    const t = minute * 60_000;
    const range = presetRange(preset, t, custom);
    const today = dayStart(dateKey(t)).getTime();
    return {
      range,
      compare: compareRange(range, cmp, t),
      compareFull: compareRange(range, cmp),
      live: range.from <= t && t < range.to,
      today,
      needsHistory: range.from < today || cmp !== "none",
    };
  }, [minute, preset, cmp, custom?.from, custom?.to]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = useCallback(
    (v: RangeValue) =>
      void setQ({
        range: v.preset === defaultPreset ? null : v.preset,
        compare: v.compare === defaultCompare(v.preset) ? null : v.compare,
        from: v.preset === "custom" ? (v.custom?.from ?? null) : null,
        to: v.preset === "custom" ? (v.custom?.to ?? null) : null,
      }),
    [setQ, defaultPreset],
  );
  return useMemo(() => ({ value, set, now: minute * 60_000, history, ...derived }), [value, set, minute, history, derived]);
}
