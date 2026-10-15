"use client";

import { useTranslations } from "next-intl";
import { useMemo, useRef } from "react";
import { DishCard } from "@/components/domain/dish-card";
import { NoResults } from "@/components/domain/empty-state";
import { Icon } from "@/components/icons/icon";
import { useFormat, useL } from "@/hooks/use-format";
import type { MenuItem } from "@/mock/types";
import { canMake } from "@/store/actions/stock";
import { useDb } from "@/store/hooks";
import { ticketQty, unsentQty } from "../lib/draft-math";
import { priceFor } from "../lib/lines";
import { useFiltersParam, usePosUi } from "../state";
import { useDraft } from "../use-pos";
import { useTicketActions } from "../use-ticket-actions";
import { ComboGrid } from "./combo-grid";
import { useMenu } from "./use-menu";

const GRID = "grid grid-cols-[repeat(auto-fill,minmax(148px,1fr))] gap-x-3 gap-y-1 sm:grid-cols-[repeat(auto-fill,minmax(176px,1fr))]";

/** The dish grid: one category, Favourites, a search, or everything with sticky category headers. */
export function ProductArea() {
  const t = useTranslations("pos.grid");
  const tt = useTranslations("pos.toolbar");
  const l = useL();
  const fmt = useFormat();
  const { sections, category, channel } = useMenu();
  const draft = useDraft();
  const ingredients = useDb((d) => d.ingredients);
  const items = useDb((d) => d.items);
  const dietStyle = useDb((d) => d.settings.dietMarking);
  const set = usePosUi((s) => s.set);
  const [, setFilters] = useFiltersParam();
  const { tapItem } = useTicketActions();
  const root = useRef<HTMLDivElement>(null);
  const press = useRef<{ timer: number; fired: boolean; x: number; y: number } | null>(null);

  const inTicket = useMemo(() => ticketQty(draft.lines), [draft.lines]);
  const pending = useMemo(() => unsentQty(draft.lines), [draft.lines]);
  const shown = useMemo(() => sections.flatMap((s) => s.items), [sections]);
  const stock = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of shown) {
      const n = canMake({ items, ingredients }, i.id);
      if (Number.isFinite(n)) m.set(i.id, Math.max(0, n - (pending.get(i.id) ?? 0)));
    }
    return m;
  }, [shown, items, ingredients, pending]);

  const imageOf = (id: string) => root.current?.querySelector(`[data-dish="${id}"] [data-dish-image]`) ?? null;

  const startPress = (item: MenuItem, e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const timer = window.setTimeout(() => {
      if (press.current) press.current.fired = true;
      set({ quickLook: item.id });
    }, 520);
    press.current = { timer, fired: false, x: e.clientX, y: e.clientY };
  };
  const endPress = () => {
    if (press.current) window.clearTimeout(press.current.timer);
  };
  const select = (item: MenuItem, quick = false) => {
    if (press.current?.fired) {
      press.current = null;
      return;
    }
    tapItem(item, imageOf(item.id), quick);
  };

  if (category === "combos") return <ComboGrid />;

  const card = (item: MenuItem) => (
    <div
      key={item.id}
      onPointerDown={(e) => startPress(item, e)}
      onPointerUp={endPress}
      onPointerCancel={endPress}
      onPointerLeave={endPress}
      onPointerMove={(e) => {
        if (press.current && Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > 10) endPress();
      }}
      className="touch-manipulation"
    >
      <DishCard
        item={item}
        price={priceFor(item, channel)}
        qty={inTicket.get(item.id) ?? 0}
        lowStock={stock.get(item.id)}
        dietStyle={dietStyle}
        onSelect={() => select(item)}
        onQuickAdd={() => select(item, true)}
        onContextMenu={(e) => {
          e.preventDefault();
          endPress();
          set({ quickLook: item.id });
        }}
      />
    </div>
  );

  const empty = !sections.some((s) => s.items.length);
  return (
    <div ref={root} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-28 md:px-4 lg:pb-6" data-pos-grid>
      {empty ? (
        <NoResults className="mt-8" onClear={() => (set({ query: "" }), void setFilters([]))} />
      ) : (
        sections.map((s) => (
          <section key={s.id} aria-label={s.category ? l.t(s.category.name) : undefined} className="pb-4">
            {s.category && category === "all" ? (
              <h2 className="sticky top-0 z-[3] -mx-3 flex items-center gap-2 bg-background/92 px-3 pt-3 pb-1 text-sm font-semibold backdrop-blur md:-mx-4 md:px-4">
                <Icon name={s.category.icon} className="size-4 text-primary-ink" />
                {l.t(s.category.name)}
                <span className="font-normal text-muted-foreground tabular-nums">{fmt.integer(s.items.length)}</span>
              </h2>
            ) : s.id === "favourites" ? (
              <p className="pt-3 text-sm text-muted-foreground">{t("favouritesHint")}</p>
            ) : (
              <p className="pt-3 text-sm text-muted-foreground tabular-nums">{tt("results", { count: s.items.length })}</p>
            )}
            <div className={GRID}>{s.items.map(card)}</div>
          </section>
        ))
      )}
    </div>
  );
}
