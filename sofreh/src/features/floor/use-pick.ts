"use client";

/**
 * "Pick a table" flows on the map: move a party (click the destination), merge (toggle mergeable neighbours,
 * then confirm), and seat a waitlist party, a reservation or a walk-in (suitable free tables pulse).
 */
import { useCallback, useMemo } from "react";
import { useDb } from "@/store/hooks";
import { getDb, simNow } from "@/store/db";
import { useFloorUi } from "./floor-ui";
import { lightestWaiter, mergeCandidates, suitableTables } from "./selectors";
import { useFloorActions } from "./use-floor-actions";

export function usePick() {
  const pick = useFloorUi((s) => s.pick);
  const set = useFloorUi((s) => s.set);
  const tables = useDb((d) => d.tables);
  const actions = useFloorActions();

  const candidates = useMemo<Set<string> | null>(() => {
    if (!pick) return null;
    if (pick.kind === "move") return new Set(Object.values(tables).filter((t) => t.id !== pick.fromId && !t.mergedInto && (t.status === "available" || t.status === "reserved")).map((t) => t.id));
    if (pick.kind === "merge") {
      const out = new Set<string>();
      for (const id of [pick.baseId, ...pick.ids]) for (const m of mergeCandidates(tables, id)) if (m.id !== pick.baseId) out.add(m.id);
      pick.ids.forEach((id) => out.add(id));
      return out;
    }
    return new Set(suitableTables(tables, pick.party).map((t) => t.id));
  }, [pick, tables]);

  /** Handles a click on a table while picking; returns false when nothing is being picked. */
  const choose = useCallback(
    (id: string): boolean => {
      if (!pick) return false;
      if (!candidates?.has(id)) return true;
      if (pick.kind === "move") {
        set({ pick: null });
        void actions.move(pick.fromId, id);
      } else if (pick.kind === "merge") {
        set({ pick: { ...pick, ids: pick.ids.includes(id) ? pick.ids.filter((x) => x !== id) : [...pick.ids, id] } });
      } else {
        set({ pick: null });
        const server = lightestWaiter(getDb(), simNow());
        if (pick.entryId) void actions.seatWaitlist(pick.entryId, id, pick.name ?? "", server);
        else if (pick.rsvId) void actions.seatReservation(pick.rsvId, pick.name ?? "", [id], server);
        else void actions.seat(id, pick.party, server);
      }
      return true;
    },
    [pick, candidates, set, actions],
  );

  const commitMerge = useCallback(() => {
    if (pick?.kind !== "merge" || !pick.ids.length) return;
    set({ pick: null });
    void actions.merge([pick.baseId, ...pick.ids]);
  }, [pick, set, actions]);

  return { pick, candidates, choose, commitMerge, cancel: () => set({ pick: null }) };
}
