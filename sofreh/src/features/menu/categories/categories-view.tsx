"use client";

import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import type { ColumnDef } from "@tanstack/react-table";
import { LayoutGrid, Plus, Rows3 } from "lucide-react";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useCan } from "@/components/domain/can";
import { DataTable } from "@/components/data-table/data-table";
import { EmptyState } from "@/components/domain/empty-state";
import { StatusChip } from "@/components/domain/status-chip";
import { Icon } from "@/components/icons/icon";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { Switch } from "@/components/ui/switch";
import { plateTints } from "@/config/theme-presets";
import { useFormat, useL } from "@/hooks/use-format";
import type { Category } from "@/mock/types";
import { getDb } from "@/store/db";
import { useDb } from "@/store/hooks";
import { uid } from "@/store/persist";
import { menuApi } from "../api";
import { ChannelIcons } from "../components/channel-toggles";
import { ItemThumb } from "../components/item-thumb";
import { CardGridSkeleton, HeaderSkeleton, MenuPage } from "../components/page-shell";
import { ScheduleChip } from "../components/schedule";
import { useSortedCategories } from "../selectors";
import { useRun } from "../use-run";
import { CategoryCard } from "./category-card";
import { CategorySheet } from "./category-sheet";

export function CategoriesView() {
  return (
    <MenuPage
      resource="menu"
      skeleton={
        <>
          <HeaderSkeleton />
          <CardGridSkeleton count={8} className="grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))]" height="h-64" />
        </>
      }
    >
      <CategoriesBody />
    </MenuPage>
  );
}

function CategoriesBody() {
  const t = useTranslations("menu.categories");
  const fmt = useFormat();
  const l = useL();
  const run = useRun();
  const { can } = useCan();
  const canEdit = can("menu", "edit");
  const categories = useSortedCategories();
  const items = useDb((d) => d.items);
  const stations = useDb((d) => d.stations);
  const [view, setView] = useQueryState("view", parseAsStringLiteral(["grid", "table"] as const).withDefault("grid").withOptions({ history: "replace" }));
  const [editing, setEditing] = useState<{ cat: Category; isNew: boolean } | null>(null);
  const counts = useMemo(() => {
    const out: Record<string, number> = {};
    for (const i of Object.values(items)) out[i.categoryId] = (out[i.categoryId] ?? 0) + 1;
    return out;
  }, [items]);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  const create = () => {
    const d = getDb();
    const order = Math.max(-1, ...Object.values(d.categories).map((c) => c.sortOrder)) + 1;
    setEditing({
      isNew: true,
      cat: { id: uid("cat"), key: "sides", name: { en: "", fa: "" }, description: { en: "", fa: "" }, icon: "UtensilsCrossed", heroImageId: "", plateTint: plateTints.sides, angle: 35, sortOrder: order, active: true, defaultStationId: "hot", defaultCourse: "main", channels: ["dine_in", "takeaway", "delivery", "qr"] },
    });
  };
  const save = (c: Category) => run(menuApi.saveCategory(c), t(editing?.isNew ? "created" : "saved", { name: l.t(c.name) }));
  const remove = async (c: Category) => {
    setEditing(null);
    await run(menuApi.deleteCategory(c.id), t("deleted", { name: l.t(c.name) }), () => void menuApi.restore("categories", c));
  };
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const ids = categories.map((c) => c.id);
    void run(menuApi.reorderCategories(arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id)))));
  };

  const columns = useMemo<ColumnDef<Category, unknown>[]>(
    () => [
      {
        id: "name",
        accessorFn: (c) => l.t(c.name),
        header: t("col.name"),
        meta: { label: t("col.name"), sticky: true },
        cell: ({ row: { original: c } }) => (
          <div className="flex items-center gap-3 py-1">
            <span className="grid size-11 place-items-center rounded-lg" style={{ background: `var(--plate-${c.key})` }}>
              {items[c.heroImageId] ? <ItemThumb itemId={c.heroImageId} size={40} plate={false} /> : <Icon name={c.icon} className="size-5" />}
            </span>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 font-medium">
                <Icon name={c.icon} className="size-3.5 text-muted-foreground" />
                {l.t(c.name)}
              </p>
              <p className="truncate text-xs text-muted-foreground">{l.fa ? c.name.en : c.name.fa}</p>
            </div>
          </div>
        ),
      },
      { id: "items", accessorFn: (c) => counts[c.id] ?? 0, header: t("col.items"), meta: { label: t("col.items"), align: "end" }, cell: ({ getValue }) => <span className="tabular-nums">{fmt.integer(getValue() as number)}</span> },
      {
        id: "station",
        accessorFn: (c) => l.t(stations[c.defaultStationId]?.name),
        header: t("col.station"),
        meta: { label: t("col.station") },
        cell: ({ row: { original: c } }) => (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="size-2 rounded-full" style={{ background: stations[c.defaultStationId]?.color }} />
            {l.t(stations[c.defaultStationId]?.name)}
          </span>
        ),
      },
      { id: "schedule", header: t("col.schedule"), enableSorting: false, meta: { label: t("col.schedule") }, cell: ({ row: { original: c } }) => <ScheduleChip schedule={c.schedule} /> },
      { id: "channels", header: t("col.channels"), enableSorting: false, meta: { label: t("col.channels") }, cell: ({ row: { original: c } }) => <ChannelIcons value={c.channels} /> },
      {
        id: "status",
        accessorFn: (c) => (c.active ? 1 : 0),
        header: t("col.status"),
        meta: { label: t("col.status") },
        cell: ({ row: { original: c } }) => (
          <span className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
            <Switch checked={c.active} disabled={!canEdit} onCheckedChange={(v) => void run(menuApi.setCategoryActive(c.id, v), t(v ? "activated" : "deactivated", { name: l.t(c.name) }))} aria-label={t("toggle", { name: l.t(c.name) })} />
            <StatusChip tone={c.active ? "success" : "neutral"} size="sm">
              {c.active ? t("active") : t("inactive")}
            </StatusChip>
          </span>
        ),
      },
    ],
    [t, l, fmt, items, counts, stations, canEdit, run],
  );

  return (
    <div>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <>
            <Segmented
              label={t("view")}
              value={view}
              onChange={(v) => void setView(v)}
              options={[
                { value: "grid", label: <span className="sr-only sm:not-sr-only">{t("grid")}</span>, icon: <LayoutGrid className="size-4" /> },
                { value: "table", label: <span className="sr-only sm:not-sr-only">{t("table")}</span>, icon: <Rows3 className="size-4" /> },
              ]}
            />
            {can("menu", "create") ? (
              <Button data-page-new onClick={create}>
                <Plus />
                {t("new")}
              </Button>
            ) : null}
          </>
        }
      />
      {categories.length === 0 ? (
        <div className="rounded-lg border bg-card">
          <EmptyState illustration="empty-tray" title={t("empty.title")} description={t("empty.body")} action={can("menu", "create") ? <Button onClick={create}>{t("new")}</Button> : undefined} />
        </div>
      ) : view === "grid" ? (
        <>
          {canEdit ? <p className="mb-3 text-sm text-muted-foreground">{t("dragHint")}</p> : null}
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={categories.map((c) => c.id)} strategy={rectSortingStrategy}>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-4">
                {categories.map((c) => (
                  <CategoryCard key={c.id} cat={c} count={counts[c.id] ?? 0} canEdit={canEdit} onOpen={() => setEditing({ cat: c, isNew: false })} />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </>
      ) : (
        <DataTable data={categories} columns={columns} getRowId={(c) => c.id} onRowClick={(c) => setEditing({ cat: c, isNew: false })} pageSizes={null} storageKey="menu-categories" />
      )}
      <CategorySheet cat={editing?.cat ?? null} isNew={!!editing?.isNew} itemCount={editing ? (counts[editing.cat.id] ?? 0) : 0} onClose={() => setEditing(null)} onSave={save} onDelete={(c) => void remove(c)} />
    </div>
  );
}
