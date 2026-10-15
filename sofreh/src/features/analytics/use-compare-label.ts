"use client";

import { useTranslations } from "next-intl";
import { useFormat } from "@/hooks/use-format";
import type { RangeState } from "./use-analytics";

/** "vs last Thursday", "vs yesterday", "vs previous period", "vs last year" — for deltas and legends. */
export function useCompareLabel(rs: Pick<RangeState, "value" | "compare" | "range">, short = false): string {
  const t = useTranslations("reports.compare");
  const fmt = useFormat();
  const c = rs.value.compare;
  if (c === "none" || !rs.compare) return "";
  if (c === "sameDayLastWeek") return rs.range.to - rs.range.from <= 26 * 3_600_000 ? t("lastWeekday", { day: fmt.date(rs.compare.from, short ? "weekdayShort" : "weekday") }) : t("lastWeek");
  if (c === "previousPeriod") return rs.range.to - rs.range.from <= 26 * 3_600_000 ? t("dayBefore") : t("previousPeriod");
  return t("lastYear");
}
