"use client";

import { useEffect, useRef } from "react";
import type { KdsView, Ticket } from "./model";
import { recentBumped } from "./recall-menu";
import type { TicketActions } from "./ticket-actions";
import { useKdsPrefs } from "./use-kds-prefs";

const persianDigits = "۱۲۳۴۵۶۷۸۹";

/**
 * Bump-bar keys, as on a kitchen keypad: 1–9 select a ticket, Enter advances it (start → ready → bump),
 * ← → move the selection (in reading direction), R recalls the last bumped ticket.
 */
export function useBumpKeys(opts: { ordered: Ticket[]; selectedId: string | null; setSelected: (id: string | null) => void; act: TicketActions; station: string; view: KdsView; enabled: boolean }) {
  const ref = useRef(opts);
  useEffect(() => {
    ref.current = opts;
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { ordered, selectedId, setSelected, act, station, view, enabled } = ref.current;
      if (!enabled || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea, select, [contenteditable='true'], [role='dialog'], [role='menu'], [role='listbox'], [role='radiogroup']")) return;
      const idx = ordered.findIndex((t) => t.id === selectedId);
      const digit = /^[1-9]$/.test(e.key) ? Number(e.key) : persianDigits.indexOf(e.key) + 1;
      if (digit > 0) {
        const tk = ordered[digit - 1];
        if (tk) {
          e.preventDefault();
          setSelected(tk.id);
        }
        return;
      }
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        if (!ordered.length) return;
        e.preventDefault();
        const rtl = document.documentElement.dir === "rtl";
        const step = (e.key === "ArrowRight" ? 1 : -1) * (rtl ? -1 : 1);
        const next = idx < 0 ? 0 : Math.min(ordered.length - 1, Math.max(0, idx + step));
        setSelected(ordered[next].id);
        return;
      }
      if (e.key === "Enter") {
        if (el?.closest("button, a, [role='button']")) return;
        const tk = ordered[idx];
        if (!tk) return;
        e.preventDefault();
        if (view === "expo") {
          if (tk.lane === "ready") act.handOff(tk.order);
        } else if (tk.lane === "new") act.start(tk.order);
        else if (tk.lane === "cooking") act.ready(tk.order);
        else {
          act.bump(tk.order, tk.clearKey);
          const after = ordered[idx + 1] ?? ordered[idx - 1];
          setSelected(after?.id ?? null);
        }
        return;
      }
      if (e.key === "r" || e.key === "R" || e.key === "ق") {
        const last = recentBumped(useKdsPrefs.getState().bumped, station)[0];
        if (last) {
          e.preventDefault();
          act.recallBumped(last);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
