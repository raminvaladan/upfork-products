"use client";

/**
 * The floor page's own interaction state (this tab only): what the pointer hovers, a pending "pick a table"
 * (move, merge, seat a waitlist party / reservation / walk-in), the time scrubber and the rail.
 * Kept out of the db so hovering or scrubbing never re-renders other tabs or the shell.
 */
import { create } from "zustand";

export type Pick =
  | { kind: "move"; fromId: string }
  | { kind: "merge"; baseId: string; ids: string[] }
  | { kind: "seat"; party: number; entryId?: string; rsvId?: string; name?: string };

type FloorUi = {
  hover: { id: string; x: number; y: number } | null;
  pick: Pick | null;
  /** Minutes ahead the map previews (0 = now). */
  preview: number;
  railOpen: boolean | null;
  /** A seated party's token being dragged (canvas coordinates). */
  drag: { fromId: string; x: number; y: number; overId?: string } | null;
  set: (patch: Partial<Omit<FloorUi, "set">>) => void;
};

export const useFloorUi = create<FloorUi>((set) => ({
  hover: null,
  pick: null,
  preview: 0,
  railOpen: null,
  drag: null,
  set: (patch) => set(patch),
}));

const RAIL_KEY = "sofreh:floor:rail";

export function readRailPref(): boolean | null {
  try {
    const v = localStorage.getItem(RAIL_KEY);
    return v === null ? null : v === "1";
  } catch {
    return null;
  }
}

export function writeRailPref(open: boolean) {
  try {
    localStorage.setItem(RAIL_KEY, open ? "1" : "0");
  } catch {
    /* private mode: fine */
  }
}
