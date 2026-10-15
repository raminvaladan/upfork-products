"use client";

import { useMemo } from "react";
import { useDb } from "@/store/hooks";
import { ALL, buildTickets, EXPO, kitchenOrders, slaTable, type Ticket } from "./model";
import { clearedKeys, useKdsPrefs } from "./use-kds-prefs";

/**
 * The tickets for a station, recomputed when an order changes. The store replaces only the orders that
 * changed, so every unchanged ticket keeps its `order` object and its memoised card skips the render.
 */
export function useKdsData(station: string) {
  const orders = useDb((d) => d.orders);
  const items = useDb((d) => d.items);
  const stations = useDb((d) => d.stations);
  const kitchenSla = useDb((d) => d.settings.kitchenSla);
  const bumped = useKdsPrefs((s) => s.bumped);
  const cleared = clearedKeys(bumped);
  const sla = useMemo(() => slaTable(stations, kitchenSla), [stations, kitchenSla]);
  const active = useMemo(() => kitchenOrders(orders), [orders]);
  const tickets = useMemo(() => buildTickets(active, items, station, sla, cleared), [active, items, station, sla, cleared]);
  const stationIds = useMemo(() => Object.keys(stations), [stations]);

  /** Station pills: tickets still to cook at each station; the expo pill counts tickets waiting at the pass. */
  const counts = useMemo(() => {
    const out: Record<string, number> = {};
    const queue = (list: Ticket[]) => list.filter((t) => t.lane !== "ready").length;
    out[ALL] = queue(station === ALL ? tickets : buildTickets(active, items, ALL, sla, cleared));
    for (const id of stationIds) {
      if (id === EXPO) continue;
      out[id] = queue(id === station ? tickets : buildTickets(active, items, id, sla, cleared));
    }
    out[EXPO] = active.filter((o) => o.status === "ready").length;
    return out;
  }, [active, items, sla, cleared, stationIds, station, tickets]);

  return { orders, tickets, active, items, sla, stations, stationIds, counts };
}
