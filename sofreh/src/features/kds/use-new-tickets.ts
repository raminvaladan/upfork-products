"use client";

import { useEffect, useRef, useState } from "react";
import type { Ticket } from "./model";

const FLASH_MS = 1200;

/**
 * Notices tickets that arrive while the screen is open (not the ones already there, and not on a station
 * switch) and calls `onNew` for the chime and the announcement. Returns the ids flashing right now.
 */
export function useNewTickets(tickets: Ticket[], station: string, onNew: (added: Ticket[]) => void): ReadonlySet<string> {
  const seen = useRef<{ station: string; keys: Set<string> } | null>(null);
  const cb = useRef(onNew);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const [fresh, setFresh] = useState<ReadonlySet<string>>(() => new Set());

  useEffect(() => {
    cb.current = onNew;
  });

  useEffect(() => {
    const key = (t: Ticket) => `${t.id}|${t.since}`;
    if (!seen.current || seen.current.station !== station) {
      seen.current = { station, keys: new Set(tickets.map(key)) };
      return;
    }
    const known = seen.current.keys;
    const added = tickets.filter((t) => !known.has(key(t)) && t.lane !== "ready");
    for (const t of tickets) known.add(key(t));
    if (!added.length) return;
    cb.current(added);
    const ids = added.map((t) => t.id);
    const start = setTimeout(() => {
      timers.current.delete(start);
      setFresh((prev) => new Set([...prev, ...ids]));
    }, 0);
    const end = setTimeout(() => {
      timers.current.delete(end);
      setFresh((prev) => new Set([...prev].filter((id) => !ids.includes(id))));
    }, FLASH_MS + 80);
    timers.current.add(start);
    timers.current.add(end);
  }, [tickets, station]);

  useEffect(() => {
    const set = timers.current;
    return () => set.forEach(clearTimeout);
  }, []);

  return fresh;
}
