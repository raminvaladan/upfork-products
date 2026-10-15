"use client";

import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { Icon } from "@/components/icons/icon";
import { Button } from "@/components/ui/button";
import { useFormat, useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import type { Category } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { menuApi } from "../api";
import { ScheduleChip } from "../components/schedule";
import { useSortedCategories, type ItemRow } from "../selectors";
import { useRun } from "../use-run";
import { ItemGridCard } from "./item-grid-card";

type Props = {
  rows: ItemRow[];
  selected: Set<string>;
  setSelected: (s: Set<string>) => void;
  canEdit: boolean;
  showCosts: boolean;
  onToggleActive: (row: ItemRow, on: boolean) => void;
  onToggle86: (row: ItemRow, on: boolean) => void;
};

/** Dishes as photo cards, grouped by category in menu order. Drag a card's handle to reorder it. */
export function ItemsGrid({ rows, selected, setSelected, canEdit, showCosts, onToggleActive, onToggle86 }: Props) {
  const categories = useSortedCategories();
  const groups = useMemo(() => {
    const by = new Map<string, ItemRow[]>();
    for (const r of rows) by.set(r.item.categoryId, [...(by.get(r.item.categoryId) ?? []), r]);
    return categories.filter((c) => by.has(c.id)).map((c) => ({ cat: c, rows: by.get(c.id)! }));
  }, [rows, categories]);
  const dietStyle = useDb((d) => d.settings.dietMarking);
  const select = (id: string, on: boolean) => {
    const next = new Set(selected);
    if (on) next.add(id);
    else next.delete(id);
    setSelected(next);
  };

  return (
    <div className="space-y-10">
      {groups.map(({ cat, rows: list }) => (
        <CategorySection key={cat.id} cat={cat} rows={list} canEdit={canEdit}>
          {list.map((r) => (
            <ItemGridCard
              key={r.item.id}
              row={r}
              selected={selected.has(r.item.id)}
              selecting={selected.size > 0}
              onSelect={(on) => select(r.item.id, on)}
              canEdit={canEdit}
              showCosts={showCosts}
              dietStyle={dietStyle}
              onToggleActive={(on) => onToggleActive(r, on)}
              onToggle86={(on) => onToggle86(r, on)}
            />
          ))}
        </CategorySection>
      ))}
    </div>
  );
}

function CategorySection({ cat, rows, canEdit, children }: { cat: Category; rows: ItemRow[]; canEdit: boolean; children: React.ReactNode }) {
  const t = useTranslations("menu.items");
  const fmt = useFormat();
  const l = useL();
  const run = useRun();
  const all = useDb((d) => d.items);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const ids = rows.map((r) => r.item.id);

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const full = Object.values(all)
      .filter((i) => i.categoryId === cat.id)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((i) => i.id);
    const next = arrayMove(full, full.indexOf(String(active.id)), full.indexOf(String(over.id)));
    void run(menuApi.reorderItems(next));
  };

  return (
    <section aria-labelledby={`cat-${cat.id}`}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="grid size-8 place-items-center rounded-lg text-foreground/80" style={{ background: `var(--plate-${cat.key})` }}>
          <Icon name={cat.icon} className="size-4" />
        </span>
        <h2 id={`cat-${cat.id}`} className="text-base font-semibold">
          {l.t(cat.name)}
        </h2>
        <span className="text-sm text-muted-foreground tabular-nums">{t("dishCount", { count: rows.length, n: fmt.integer(rows.length) })}</span>
        {cat.schedule?.length ? <ScheduleChip schedule={cat.schedule} /> : null}
        {!cat.active ? <span className="rounded-full bg-chip-neutral px-2 py-0.5 text-[11px] font-medium text-chip-neutral-foreground">{t("categoryOff")}</span> : null}
        {canEdit ? (
          <Button asChild variant="ghost" size="xs" className="ms-auto text-muted-foreground">
            <Link href={`/menu/items/new?category=${cat.id}`}>
              <Plus />
              {t("addToCategory")}
            </Link>
          </Button>
        ) : null}
      </header>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={ids} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,13.5rem),1fr))] gap-x-4 gap-y-3">{children}</div>
        </SortableContext>
      </DndContext>
    </section>
  );
}
