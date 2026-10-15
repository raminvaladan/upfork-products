"use client";

import { parseAsArrayOf, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import type { ReservationStatus } from "@/mock/types";

export const RSV_VIEWS = ["timeline", "list", "calendar", "waitlist"] as const;
export type RsvView = (typeof RSV_VIEWS)[number];
const STATUSES = ["pending", "confirmed", "arrived", "seated", "completed", "no_show", "cancelled"] as const satisfies readonly ReservationStatus[];
const SOURCES = ["phone", "walk_in", "website", "social", "partner"] as const;

/**
 * The page's state lives in the URL: view, day, open sheets and list filters. `new=1` and `add=1` come from the
 * quick-create menu (New reservation, Add to waitlist).
 */
export function useRsvUrl() {
  const [q, set] = useQueryStates(
    {
      view: parseAsStringLiteral(RSV_VIEWS).withDefault("timeline"),
      date: parseAsString,
      rsv: parseAsString,
      edit: parseAsString,
      new: parseAsString,
      add: parseAsString,
      cal: parseAsStringLiteral(["month", "week"] as const).withDefault("month"),
      scope: parseAsStringLiteral(["day", "upcoming", "past"] as const).withDefault("day"),
      q: parseAsString.withDefault(""),
      status: parseAsArrayOf(parseAsStringLiteral(STATUSES)).withDefault([]),
      source: parseAsArrayOf(parseAsStringLiteral(SOURCES)).withDefault([]),
      tag: parseAsArrayOf(parseAsString).withDefault([]),
      t: parseAsString,
      table: parseAsString,
      customer: parseAsString,
    },
    { history: "replace", scroll: false },
  );
  return { q, set };
}
