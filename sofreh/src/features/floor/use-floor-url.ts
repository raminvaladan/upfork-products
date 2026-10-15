"use client";

/**
 * The floor page's shareable state lives in the URL: ?table=<id> opens a table's panel (notifications link
 * there), ?zone=, ?view=map|grid|list and ?mode=live|edit. Phones open on the grid; the map stays one tap away.
 */
import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useCallback, useSyncExternalStore } from "react";

export const VIEWS = ["map", "grid", "list"] as const;
export const MODES = ["live", "edit"] as const;
export type FloorViewKind = (typeof VIEWS)[number];
export type FloorMode = (typeof MODES)[number];

const parsers = {
  table: parseAsString,
  zone: parseAsString,
  view: parseAsStringLiteral(VIEWS),
  mode: parseAsStringLiteral(MODES),
};

export function useMedia(query: string, server = false): boolean {
  const subscribe = useCallback(
    (cb: () => void) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => server);
}

export const usePhone = () => useMedia("(max-width: 639px)");

export function useFloorUrl() {
  const [q, setQ] = useQueryStates(parsers, { history: "replace", scroll: false });
  const phone = usePhone();
  return {
    table: q.table,
    zone: q.zone ?? "all",
    view: (q.view ?? (phone ? "grid" : "map")) as FloorViewKind,
    mode: (q.mode ?? "live") as FloorMode,
    openTable: (id: string | null) => void setQ({ table: id }),
    setZone: (zone: string) => void setQ({ zone: zone === "all" ? null : zone }),
    setView: (view: FloorViewKind) => void setQ({ view }),
    setMode: (mode: FloorMode) => void setQ({ mode: mode === "live" ? null : mode, table: null }),
  };
}
