"use client";

import { parseAsArrayOf, parseAsFloat, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import type { Channel, OrderStatus } from "@/mock/types";
import type { RangePreset } from "@/lib/ranges";
import { ORDER_TABS, PAID_STATES, type OrderFilters, type PaidState } from "./selectors";

const CHANNELS = ["dine_in", "takeaway", "delivery", "qr"] as const satisfies readonly Channel[];
const STATUSES = ["new", "accepted", "preparing", "ready", "served", "out_for_delivery", "completed", "cancelled", "refunded", "held"] as const satisfies readonly OrderStatus[];
const PRESETS = ["today", "yesterday", "last7", "last30", "thisMonth", "custom"] as const satisfies readonly RangePreset[];

/** Every filter of the orders list lives in the URL, so a view can be shared or saved. */
export function useOrderFilters() {
  const [q, set] = useQueryStates(
    {
      tab: parseAsStringLiteral(ORDER_TABS).withDefault("all"),
      q: parseAsString.withDefault(""),
      channel: parseAsArrayOf(parseAsStringLiteral(CHANNELS)).withDefault([]),
      status: parseAsArrayOf(parseAsStringLiteral(STATUSES)).withDefault([]),
      server: parseAsArrayOf(parseAsString).withDefault([]),
      place: parseAsArrayOf(parseAsString).withDefault([]),
      payment: parseAsArrayOf(parseAsStringLiteral(PAID_STATES)).withDefault([]),
      min: parseAsFloat,
      max: parseAsFloat,
      range: parseAsStringLiteral(PRESETS).withDefault("today"),
      from: parseAsString,
      to: parseAsString,
      view: parseAsStringLiteral(["table", "board"] as const).withDefault("table"),
      order: parseAsString,
    },
    { history: "replace" },
  );
  const filters: OrderFilters = {
    tab: q.tab,
    q: q.q,
    channel: q.channel as Channel[],
    status: q.status as OrderStatus[],
    server: q.server,
    place: q.place,
    payment: q.payment as PaidState[],
    min: q.min,
    max: q.max,
  };
  const activeCount = [q.channel.length, q.status.length, q.server.length, q.place.length, q.payment.length, q.min !== null || q.max !== null ? 1 : 0, q.q ? 1 : 0].filter(Boolean).length;
  const clear = () => set({ q: "", channel: [], status: [], server: [], place: [], payment: [], min: null, max: null });
  return { q, set, filters, activeCount, clear };
}
