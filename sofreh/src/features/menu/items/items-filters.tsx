"use client";

import { LayoutGrid, Rows3 } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { SearchInput } from "@/components/data-table/toolbar";
import { AllergenIcon, BadgeIcon, DietIcon } from "@/components/icons/diet";
import { Icon } from "@/components/icons/icon";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { useL } from "@/hooks/use-format";
import type { Allergen, Badge, DietTag } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { useMemo } from "react";
import { FilterPopover, type FilterOption } from "@/components/domain/filter-popover";
import { useSortedCategories, type ItemRow } from "../selectors";
import { filterKeys, passes, type FilterKey, type ItemFilters } from "./use-item-filters";

export const ALLERGENS: Allergen[] = ["gluten", "crustaceans", "eggs", "fish", "peanuts", "soy", "milk", "nuts", "celery", "mustard", "sesame", "sulphites", "lupin", "molluscs"];
export const DIETS: DietTag[] = ["vegetarian", "vegan", "halal", "gluten_free", "contains_meat", "seafood", "egg"];
export const BADGES: Badge[] = ["bestseller", "new", "chef", "seasonal"];

/** Search, the eight filters with live counts, and the grid/table switch. */
export function ItemsFilters({
  rows,
  f,
  setF,
  active,
  clear,
  showCosts,
  end,
}: {
  rows: ItemRow[];
  f: ItemFilters;
  setF: (patch: Partial<ItemFilters>) => void;
  active: number;
  clear: () => void;
  showCosts: boolean;
  end?: ReactNode;
}) {
  const t = useTranslations("menu.items");
  const td = useTranslations("data");
  const l = useL();
  const categories = useSortedCategories();
  const stations = useDb((d) => d.stations);

  // Each filter's counts ignore that filter itself (so its options show what picking them would give).
  const bases = useMemo(() => Object.fromEntries(filterKeys.map((k) => [k, rows.filter((r) => passes(r, f, k))])) as Record<FilterKey, ItemRow[]>, [rows, f]);
  const count = (key: FilterKey, test: (r: ItemRow) => boolean) => bases[key].filter(test).length;

  const opts = {
    cat: categories.map<FilterOption>((c) => ({ value: c.id, label: l.t(c.name), icon: <Icon name={c.icon} className="size-4 text-muted-foreground" />, count: count("cat", (r) => r.item.categoryId === c.id) })),
    diet: DIETS.map<FilterOption>((d) => ({ value: d, label: td(`diet.${d}`), icon: <DietIcon diet={d} />, count: count("diet", (r) => r.item.diet.includes(d)) })),
    free: ALLERGENS.map<FilterOption>((a) => ({ value: a, label: t("filters.freeFrom", { allergen: td(`allergen.${a}`) }), icon: <AllergenIcon allergen={a} className="text-muted-foreground" />, count: count("free", (r) => !r.item.allergens.includes(a)) })),
    station: Object.values(stations)
      .filter((s) => s.id !== "expo")
      .map<FilterOption>((s) => ({ value: s.id, label: l.t(s.name), icon: <span className="size-2.5 rounded-full" style={{ background: s.color }} />, count: count("station", (r) => r.item.stationId === s.id) })),
    status: (["active", "inactive"] as const).map<FilterOption>((s) => ({ value: s, label: t(`status.${s}`), count: count("status", (r) => (r.item.active ? "active" : "inactive") === s) })),
    avail: (["available", "86", "hidden"] as const).map<FilterOption>((s) => ({ value: s, label: t(`availability.${s}`), count: count("avail", (r) => r.item.availability.status === s) })),
    margin: (["high", "target", "thin"] as const).map<FilterOption>((b) => ({ value: b, label: t(`band.${b}`), count: count("margin", (r) => r.band === b) })),
    badge: BADGES.map<FilterOption>((b) => ({ value: b, label: td(`badge.${b}`), icon: <BadgeIcon badge={b} className="text-muted-foreground" />, count: count("badge", (r) => r.item.badges.includes(b)) })),
  };

  return (
    <div className="mb-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput value={f.q} onChange={(q) => setF({ q })} placeholder={t("search")} />
        <div className="ms-auto flex items-center gap-2">
          {end}
          <Segmented
            label={t("view.label")}
            value={f.view}
            onChange={(view) => setF({ view })}
            options={[
              { value: "grid", label: <span className="hidden sm:inline">{t("view.grid")}</span>, icon: <LayoutGrid className="size-4" /> },
              { value: "table", label: <span className="hidden sm:inline">{t("view.table")}</span>, icon: <Rows3 className="size-4" /> },
            ]}
          />
        </div>
      </div>
      <div className="no-scrollbar -mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-0.5">
        <FilterPopover label={t("filters.category")} options={opts.cat} value={f.cat} onChange={(cat) => setF({ cat })} />
        <FilterPopover label={t("filters.diet")} options={opts.diet} value={f.diet} onChange={(diet) => setF({ diet })} />
        <FilterPopover label={t("filters.allergenFree")} options={opts.free} value={f.free} onChange={(free) => setF({ free })} width="w-72" />
        <FilterPopover label={t("filters.station")} options={opts.station} value={f.station} onChange={(station) => setF({ station })} />
        <FilterPopover label={t("filters.status")} options={opts.status} value={f.status} onChange={(status) => setF({ status })} />
        <FilterPopover label={t("filters.availability")} options={opts.avail} value={f.avail} onChange={(avail) => setF({ avail })} />
        {showCosts ? <FilterPopover label={t("filters.margin")} options={opts.margin} value={f.margin} onChange={(margin) => setF({ margin })} width="w-72" /> : null}
        <FilterPopover label={t("filters.badges")} options={opts.badge} value={f.badge} onChange={(badge) => setF({ badge })} />
        {active ? (
          <Button variant="ghost" size="sm" onClick={clear} className="shrink-0 text-muted-foreground">
            {t("filters.clear", { count: active })}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
