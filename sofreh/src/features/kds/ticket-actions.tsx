"use client";

import { useTranslations } from "next-intl";
import { createContext, useContext, useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";
import { ApiError, api, mutate } from "@/mock/api";
import type { Order, OrderLine } from "@/mock/types";
import { finishLines, startLines, unstrikeLine } from "@/store/actions/kds";
import { getDb, simNow } from "@/store/db";
import { KITCHEN_STATUSES, seesAll, ticketLines, type Lane, type Ticket } from "./model";
import { useKdsPrefs, type BumpedEntry } from "./use-kds-prefs";

export type TicketActions = {
  start: (o: Order) => void;
  ready: (o: Order) => void;
  strike: (o: Order, line: OrderLine) => void;
  bump: (o: Order, clearKey: string) => void;
  recall: (o: Order) => void;
  undoHold: (o: Order) => void;
  print: (o: Order) => void;
  select: (id: string) => void;
  move: (t: Ticket, to: Lane) => void;
  handOff: (o: Order) => void;
  recallBumped: (e: BumpedEntry) => void;
};

const Ctx = createContext<TicketActions | null>(null);
export const TicketActionsProvider = Ctx.Provider;
export function useTicketActions(): TicketActions {
  const v = useContext(Ctx);
  if (!v) throw new Error("useTicketActions outside TicketActionsProvider");
  return v;
}

/** Hold time before a fully struck ticket moves to Ready (the undo window). */
export const HOLD_MS = 3000;

/**
 * The screen's actions, as one stable object (so memoised cards never re-render because of a handler).
 * Writes go through the mock API: optimistic, synced to every tab, rolled back with a toast on failure.
 */
export function useActionsImpl(opts: {
  station: string;
  hold: (orderId: string, until: number | null) => void;
  select: (id: string) => void;
  print: (orderId: string) => void;
}): TicketActions {
  const t = useTranslations("kds");
  const tc = useTranslations("common");
  const ref = useRef(opts);
  const tr = useRef({ t, tc });
  useEffect(() => {
    ref.current = opts;
    tr.current = { t, tc };
  });

  return useMemo<TicketActions>(() => {
    const prefs = () => useKdsPrefs.getState();
    const run = (p: Promise<unknown>) =>
      p.catch((e) => {
        if (e instanceof ApiError)
          toast.error(tr.current.tc("demo.rolledBack"), { description: tr.current.tc("demo.rolledBackHint") });
        else throw e;
      });
    const shown = (o: Order) => ticketLines(o, ref.current.station, getDb().items);
    const label = (o: Order) => `#${o.number}`;

    const start = (o: Order) => {
      const ids = shown(o)
        .filter((l) => l.kdsState === "queued")
        .map((l) => l.id);
      if (ids.length) void run(mutate("kds.start", (d) => startLines(d, o.id, ids)));
    };
    const ready = (o: Order) => {
      const ids = shown(o)
        .filter((l) => l.kdsState !== "done")
        .map((l) => l.id);
      if (ids.length) void run(mutate("kds.ready", (d) => finishLines(d, o.id, ids)));
    };
    const recall = (o: Order) => void run(api.orders.recall(o.id));

    const handOff = (o: Order) => {
      const { t: tt, tc: ttc } = tr.current;
      const where = o.tableIds?.length ? (getDb().tables[o.tableIds[0]]?.code ?? "") : (o.guestName ?? "");
      if (o.channel === "takeaway") {
        void run(api.orders.handover(o.id)).then(() => toast.success(tt("toast.pickedUp", { number: label(o) })));
        return;
      }
      void run(api.orders.serve(o.id));
      const action =
        o.channel === "delivery"
          ? tt("toast.rider", { number: label(o) })
          : tt("toast.runner", { number: label(o), where });
      toast.success(ttc("demo.simulatedToast", { action }));
    };

    return {
      start,
      ready,
      recall,
      handOff,
      strike: (o, line) => {
        if (line.kdsState === "done") {
          void run(mutate("kds.unstrike", (d) => unstrikeLine(d, o.id, line.id)));
          return;
        }
        const lines = shown(o);
        const last = lines.every((l) => l.id === line.id || l.kdsState === "done");
        if (last) ref.current.hold(o.id, Date.now() + HOLD_MS);
        void run(api.orders.bump(o.id, { lineId: line.id }));
      },
      undoHold: (o) => {
        ref.current.hold(o.id, null);
        recall(o);
      },
      bump: (o, key) => {
        const { station } = ref.current;
        const entry = { key, orderId: o.id, station, at: simNow() };
        // At a station, a ready ticket only leaves this screen. On the pass (All / Expo) it is handed on,
        // except takeaway, which waits on the pickup shelf (the order board still shows it as ready).
        if (seesAll(station) && o.status === "ready" && o.channel !== "takeaway") {
          prefs().pushBumped({ ...entry, via: "served" });
          void run(api.orders.serve(o.id));
        } else prefs().pushBumped({ ...entry, via: "cleared" });
      },
      move: (tk, to) => {
        if (to === "cooking" && tk.lane === "new") start(tk.order);
        else if (to === "ready") ready(tk.order);
        else if (to === "cooking" && tk.lane === "ready") recall(tk.order);
      },
      recallBumped: (e) => {
        const o = getDb().orders[e.orderId];
        prefs().dropBumped(e.key);
        if (!o) return;
        if (e.via === "cleared" && KITCHEN_STATUSES.includes(o.status)) return;
        if (o.status === "completed" || o.status === "cancelled" || o.status === "refunded") {
          toast(tr.current.t("recall.closed", { number: label(o) }));
          return;
        }
        recall(o);
      },
      print: (o) => ref.current.print(o.id),
      select: (id) => ref.current.select(id),
    };
  }, []);
}
