"use client";

import { ArrowDownWideNarrow, Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { FilterChip } from "@/components/domain/filter-chip";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { FILTERS, SORTS, useFiltersParam, usePosUi, useSortParam, type Sort } from "../state";

/** Search, diet filters and sort — always above the dishes. */
export function ProductToolbar() {
  const t = useTranslations("pos.toolbar");
  const query = usePosUi((s) => s.query);
  const focusSearch = usePosUi((s) => s.focusSearch);
  const set = usePosUi((s) => s.set);
  const [filters, setFilters] = useFiltersParam();
  const [sort, setSort] = useSortParam();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusSearch) {
      input.current?.focus();
      input.current?.select();
    }
  }, [focusSearch]);

  return (
    <div className="flex shrink-0 flex-col gap-2 border-b bg-background px-3 py-2.5 md:flex-row md:items-center md:px-4">
      <div className="relative md:w-72 md:shrink-0 xl:w-80">
        <Search className="pointer-events-none absolute start-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={input}
          value={query}
          onChange={(e) => set({ query: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              set({ query: "" });
              input.current?.blur();
            }
          }}
          placeholder={t("search")}
          aria-label={t("search")}
          className="h-12 rounded-full ps-10 pe-12 text-base md:text-sm"
          type="search"
          enterKeyHint="search"
        />
        {query ? (
          <button type="button" onClick={() => set({ query: "" })} className="absolute end-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted" aria-label={t("clear")}>
            <X className="size-4" />
          </button>
        ) : (
          <Kbd className="pointer-events-none absolute end-3.5 top-1/2 hidden -translate-y-1/2 md:inline-flex">/</Kbd>
        )}
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <div className="-mx-1 flex min-w-0 flex-1 gap-1.5 overflow-x-auto px-1 py-1 no-scrollbar" role="group" aria-label={t("filters")}>
          {FILTERS.map((f) => {
            const active = filters.includes(f);
            return (
              <FilterChip key={f} active={active} className="h-10 px-3.5" onClick={() => void setFilters(active ? filters.filter((x) => x !== f) : [...filters, f])}>
                {t(`filter.${f}`)}
              </FilterChip>
            );
          })}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="h-10 shrink-0 rounded-full px-3.5" aria-label={t("sort")}>
              <ArrowDownWideNarrow />
              <span className="hidden sm:inline">{t(`sortBy.${sort}`)}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuLabel className="text-xs text-muted-foreground">{t("sort")}</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={sort} onValueChange={(v) => void setSort(v as Sort)}>
              {SORTS.map((s) => (
                <DropdownMenuRadioItem key={s} value={s} className="min-h-10">
                  {t(`sortBy.${s}`)}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
