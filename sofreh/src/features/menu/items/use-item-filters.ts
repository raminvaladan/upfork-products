"use client";

import { parseAsArrayOf, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useMemo } from "react";
import { matchScore } from "@/lib/search";
import type { Allergen, Badge, DietTag } from "@/mock/types";
import type { ItemRow } from "../selectors";

const list = parseAsArrayOf(parseAsString).withDefault([]);

export const itemFilterParsers = {
  q: parseAsString.withDefault(""),
  view: parseAsStringLiteral(["grid", "table"] as const).withDefault("grid"),
  cat: list,
  diet: list,
  free: list,
  station: list,
  status: list,
  avail: list,
  margin: list,
  badge: list,
};

export type ItemFilters = {
  q: string;
  view: "grid" | "table";
  cat: string[];
  diet: string[];
  free: string[];
  station: string[];
  status: string[];
  avail: string[];
  margin: string[];
  badge: string[];
};

export const filterKeys = ["cat", "diet", "free", "station", "status", "avail", "margin", "badge"] as const;
export type FilterKey = (typeof filterKeys)[number];

/** The list's filters, kept in the URL so a filtered view can be shared. */
export function useItemFilters() {
  const [f, setF] = useQueryStates(itemFilterParsers, { history: "replace" });
  const active = filterKeys.reduce((n, k) => n + (f[k].length ? 1 : 0), 0) + (f.q ? 1 : 0);
  const clear = () => setF({ q: "", cat: [], diet: [], free: [], station: [], status: [], avail: [], margin: [], badge: [] });
  return { f: f as ItemFilters, setF, active, clear };
}

/** Does a row pass every filter except, optionally, one (for the counts next to that filter's options). */
export function passes(r: ItemRow, f: ItemFilters, except?: FilterKey): boolean {
  const i = r.item;
  if (f.q && !matchScore(`${i.name.en} ${i.name.fa} ${i.sku} ${i.description.en} ${i.description.fa}`, f.q)) return false;
  if (except !== "cat" && f.cat.length && !f.cat.includes(i.categoryId)) return false;
  if (except !== "diet" && f.diet.length && !f.diet.every((d) => i.diet.includes(d as DietTag))) return false;
  if (except !== "free" && f.free.length && f.free.some((a) => i.allergens.includes(a as Allergen))) return false;
  if (except !== "station" && f.station.length && !f.station.includes(i.stationId)) return false;
  if (except !== "status" && f.status.length && !f.status.includes(i.active ? "active" : "inactive")) return false;
  if (except !== "avail" && f.avail.length && !f.avail.includes(i.availability.status)) return false;
  if (except !== "margin" && f.margin.length && !f.margin.includes(r.band)) return false;
  if (except !== "badge" && f.badge.length && !f.badge.some((b) => i.badges.includes(b as Badge))) return false;
  return true;
}

export function useFilteredRows(rows: ItemRow[], f: ItemFilters) {
  return useMemo(() => rows.filter((r) => passes(r, f)), [rows, f]);
}
