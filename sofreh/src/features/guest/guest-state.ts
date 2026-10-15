"use client";

/**
 * The guest's side of a table: the cart, the orders they placed from this phone, their name and the menu
 * filters. Kept in this browser only (localStorage, per table) — the orders themselves live in the shared store.
 */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Selection } from "@/features/pos/lib/lines";
import type { Allergen, DietTag } from "@/mock/types";

export type CartLine = { key: string; itemId: string; sel: Selection; qty: number; note?: string };

type GuestTable = { cart: CartLine[]; orderIds: string[]; name: string; reviewed: string[] };

type GuestStore = {
  tables: Record<string, GuestTable>;
  hide: Allergen[];
  diet: DietTag[];
  add: (table: string, line: Omit<CartLine, "key">) => void;
  setQty: (table: string, key: string, qty: number) => void;
  clearCart: (table: string) => void;
  placed: (table: string, orderId: string, name: string) => void;
  reviewed: (table: string, orderIds: string[]) => void;
  setFilters: (patch: { hide?: Allergen[]; diet?: DietTag[] }) => void;
};

const empty: GuestTable = { cart: [], orderIds: [], name: "", reviewed: [] };
const sameSel = (a: Selection, b: Selection) => JSON.stringify(a) === JSON.stringify(b);

export const useGuest = create<GuestStore>()(
  persist(
    (set) => ({
      tables: {},
      hide: [],
      diet: [],
      add: (table, line) =>
        set((s) => {
          const t = s.tables[table] ?? empty;
          const same = t.cart.find((c) => c.itemId === line.itemId && sameSel(c.sel, line.sel) && (c.note ?? "") === (line.note ?? ""));
          const cart = same ? t.cart.map((c) => (c === same ? { ...c, qty: c.qty + line.qty } : c)) : [...t.cart, { ...line, key: `${line.itemId}-${Date.now().toString(36)}` }];
          return { tables: { ...s.tables, [table]: { ...t, cart } } };
        }),
      setQty: (table, key, qty) =>
        set((s) => {
          const t = s.tables[table] ?? empty;
          const cart = qty <= 0 ? t.cart.filter((c) => c.key !== key) : t.cart.map((c) => (c.key === key ? { ...c, qty } : c));
          return { tables: { ...s.tables, [table]: { ...t, cart } } };
        }),
      clearCart: (table) => set((s) => ({ tables: { ...s.tables, [table]: { ...(s.tables[table] ?? empty), cart: [] } } })),
      placed: (table, orderId, name) =>
        set((s) => {
          const t = s.tables[table] ?? empty;
          return { tables: { ...s.tables, [table]: { ...t, cart: [], name, orderIds: [...t.orderIds, orderId] } } };
        }),
      reviewed: (table, orderIds) =>
        set((s) => {
          const t = s.tables[table] ?? empty;
          return { tables: { ...s.tables, [table]: { ...t, reviewed: [...t.reviewed, ...orderIds] } } };
        }),
      setFilters: (patch) => set(patch),
    }),
    { name: "sofreh:guest", storage: createJSONStorage(() => localStorage), version: 1 },
  ),
);

export const useGuestTable = (table: string) => useGuest((s) => s.tables[table] ?? empty);
