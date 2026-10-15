"use client";

import { useLocale } from "next-intl";
import { useMemo } from "react";
import { normalize } from "@/lib/search";
import type { Category, MenuItem } from "@/mock/types";
import { getDb } from "@/store/db";
import { useDb, useNow } from "@/store/hooks";
import { priceFor } from "../lib/lines";
import { activeCombos, favourites, filterAndSort, sellable, soldToday, sortedCategories } from "../selectors";
import { useCategoryParam, useFiltersParam, usePosUi, useSortParam } from "../state";
import { useDraft } from "../use-pos";

export type MenuSection = { id: string; category?: Category; items: MenuItem[] };

/** Everything the dish grid and the category rail show, derived once per change. */
export function useMenu() {
  const locale = useLocale();
  const draft = useDraft();
  const channel = draft.channel === "qr" ? "dine_in" : draft.channel;
  const items = useDb((d) => d.items);
  const categories = useDb((d) => d.categories);
  const combosById = useDb((d) => d.combos);
  const now = useNow(60_000);
  const minute = Math.floor(now / 60_000);
  const [category] = useCategoryParam();
  const [sort] = useSortParam();
  const [filters] = useFiltersParam();
  const query = usePosUi((s) => s.query);

  const cats = useMemo(() => sortedCategories(categories), [categories]);
  const list = useMemo(() => sellable(items, channel), [items, channel]);
  // "Popular" is a snapshot refreshed every ten minutes: dishes must not reshuffle under the cashier's finger.
  const slot = Math.floor(minute / 10);
  const sold = useMemo(() => soldToday(getDb().orders, slot * 600_000 + 1), [slot]);
  const favs = useMemo(() => favourites(list, sold), [list, sold]);
  const combos = useMemo(() => activeCombos(combosById), [combosById]);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of list) m.set(i.categoryId, (m.get(i.categoryId) ?? 0) + 1);
    return m;
  }, [list]);

  const sections = useMemo((): MenuSection[] => {
    const name = (i: MenuItem) => (locale === "fa" ? i.name.fa : i.name.en);
    const q = normalize(query);
    const matched = q ? list.filter((i) => normalize(`${i.name.en} ${i.name.fa} ${i.sku}`).includes(q)) : list;
    const sorted = (xs: MenuItem[]) => filterAndSort(xs, { filters, sort, sold, price: (i) => priceFor(i, channel), name, locale });
    if (q) return [{ id: "search", items: sorted(matched) }];
    if (category === "favourites") return [{ id: "favourites", items: filterAndSort(favs, { filters, sort: "popular", sold, price: (i) => priceFor(i, channel), name, locale }) }];
    if (category === "all") return cats.map((c) => ({ id: c.id, category: c, items: sorted(matched.filter((i) => i.categoryId === c.id)) })).filter((s) => s.items.length);
    const cat = cats.find((c) => c.id === category);
    return cat ? [{ id: cat.id, category: cat, items: sorted(matched.filter((i) => i.categoryId === cat.id)) }] : [];
  }, [list, query, filters, sort, sold, channel, locale, category, favs, cats]);

  return { channel, cats, list, sold, favs, combos, counts, sections, category, now: minute * 60_000 };
}
