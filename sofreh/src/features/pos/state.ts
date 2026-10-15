"use client";

/**
 * The POS screen's own state: which sheet or drawer is open, the selected ticket line, the print job.
 * Filters, the category and the ticket grouping live in the URL (shareable, survive reload).
 */
import { parseAsArrayOf, parseAsString, parseAsStringLiteral, useQueryState } from "nuqs";
import { create } from "zustand";

export type Panel = "held" | "qr" | "recent" | "tables" | "staff" | null;
export type PrintJob = { kind: "receipt" | "kot"; orderId: string; reprint?: boolean; lineIds?: string[] };

type PosUi = {
  query: string;
  /** Modifier sheet: a dish to add, or a ticket line to edit. */
  sheet: { itemId: string; lineId?: string } | null;
  combo: string | null;
  quickLook: string | null;
  payment: boolean;
  panel: Panel;
  /** The ticket as a bottom sheet (< 1024 px). */
  ticketOpen: boolean;
  selectedLine: string | null;
  print: PrintJob | null;
  /** Bumps when the search box should take focus ("/"). */
  focusSearch: number;
  set: (patch: Partial<Omit<PosUi, "set">>) => void;
};

export const usePosUi = create<PosUi>((set) => ({
  query: "",
  sheet: null,
  combo: null,
  quickLook: null,
  payment: false,
  panel: null,
  ticketOpen: false,
  selectedLine: null,
  print: null,
  focusSearch: 0,
  set: (patch) => set(patch),
}));

/** True while any sheet, drawer or overlay covers the register (keyboard shortcuts pause). */
export const anyOverlay = (s: PosUi) => !!(s.sheet || s.combo || s.quickLook || s.payment || s.panel || s.print);

export const FILTERS = ["vegetarian", "vegan", "spicy", "gluten_free", "hide86"] as const;
export type Filter = (typeof FILTERS)[number];
export const SORTS = ["popular", "name", "price"] as const;
export type Sort = (typeof SORTS)[number];

export const useCategoryParam = () => useQueryState("cat", parseAsString.withDefault("all"));
export const useSortParam = () => useQueryState("sort", parseAsStringLiteral(SORTS).withDefault("popular"));
export const useFiltersParam = () => useQueryState("only", parseAsArrayOf(parseAsStringLiteral(FILTERS)).withDefault([]));
export const useGroupParam = () => useQueryState("group", parseAsStringLiteral(["course", "seat"] as const).withDefault("course"));
