"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import type { Db } from "@/mock/types";
import { simNowOf } from "./clock";
import { dbStore, ensureHistory, type HistoryStatus } from "./db";

/** Reads from the domain store. Selectors must return stable values (a collection, an entity, a primitive). */
export function useDb<T>(selector: (db: Db) => T): T {
  return useStore(dbStore, (s) => selector(s.db));
}

/** Same, for selectors that build a new array or object: compared shallowly. */
export function useDbShallow<T>(selector: (db: Db) => T): T {
  return useStore(dbStore, useShallow((s) => selector(s.db)));
}

export const useReady = () => useStore(dbStore, (s) => s.ready);
export const useIsLeader = () => useStore(dbStore, (s) => s.leader);
export const useRev = () => useStore(dbStore, (s) => s.rev);

/** Asks for the 120-day history (built once, in a worker) and returns its status. */
export function useHistory(request = true): HistoryStatus {
  const status = useStore(dbStore, (s) => s.history);
  const ready = useReady();
  useEffect(() => {
    if (request && ready) ensureHistory();
  }, [request, ready]);
  return status;
}

/* ───────────── The restaurant clock, ticking ───────────── */

type Tick = { real: number; subs: Set<() => void>; timer: ReturnType<typeof setInterval> | null };
const ticks = new Map<number, Tick>();

function getTick(period: number): Tick {
  let t = ticks.get(period);
  if (!t) {
    t = { real: Date.now(), subs: new Set(), timer: null };
    ticks.set(period, t);
  }
  return t;
}

function subscribeTick(period: number, cb: () => void) {
  const tick = getTick(period);
  tick.subs.add(cb);
  if (!tick.timer) {
    tick.timer = setInterval(() => {
      tick.real = Date.now();
      tick.subs.forEach((s) => s());
    }, period);
  }
  return () => {
    tick.subs.delete(cb);
    if (!tick.subs.size && tick.timer) {
      clearInterval(tick.timer);
      tick.timer = null;
    }
  };
}

const serverSnapshot = () => 0;

/**
 * The simulated "now" in ms, re-rendering every `period` ms. It is 0 on the server and before the data is
 * ready, so live times never cause hydration mismatches.
 */
export function useNow(period = 1000): number {
  const clock = useStore(dbStore, (s) => (s.ready ? s.db.demo.clock : null));
  const subscribe = useCallback((cb: () => void) => subscribeTick(period, cb), [period]);
  const snapshot = useCallback(() => getTick(period).real, [period]);
  const real = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  return clock && real ? simNowOf(clock, real) : 0;
}
