"use client";

/**
 * /floor — the live floor plan (map, grid or list), the reservations & waitlist rail, the table panel, and the
 * layout editor for roles that may edit the floor. View, zone, mode and the open table live in the URL.
 */
import { LayoutGrid, List, Map as MapIcon, PencilRuler, Radio } from "lucide-react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, type ReactNode } from "react";
import { Guard, useCan } from "@/components/domain/can";
import { confirmDialog } from "@/components/domain/confirm";
import { Ready } from "@/components/domain/ready";
import { PageHeader } from "@/components/shell/page-header";
import { Segmented } from "@/components/ui/segmented";
import { useFormat } from "@/hooks/use-format";
import { useDb, useNow } from "@/store/hooks";
import { useEditor } from "./edit/editor-store";
import { readRailPref, useFloorUi, writeRailPref } from "./floor-ui";
import { FloorSkeleton, EditorSkeleton } from "./floor-skeleton";
import { FloorGrid } from "./grid/floor-grid";
import { QuickStats } from "./header/quick-stats";
import { WalkInButton } from "./header/walk-in-button";
import { ZoneTabs } from "./header/zone-tabs";
import { FloorList } from "./list/floor-list";
import { MapView } from "./map/map-view";
import { TablePanel } from "./panel/table-panel";
import { FloorRail } from "./rail/floor-rail";
import { RailSheet } from "./rail/rail-sheet";
import { quickStats } from "./selectors";
import { useFloorUrl, useMedia, type FloorMode, type FloorViewKind } from "./use-floor-url";
import { usePick } from "./use-pick";

const FloorEditor = dynamic(() => import("./edit/floor-editor").then((m) => m.FloorEditor), { loading: () => <EditorSkeleton />, ssr: false });

export function FloorView() {
  return (
    <Ready fallback={<FloorSkeleton />}>
      <Guard resource="floor">
        <FloorPage />
      </Guard>
    </Ready>
  );
}

function FloorPage() {
  const t = useTranslations("floor");
  const fmt = useFormat();
  const url = useFloorUrl();
  const { can } = useCan();
  const canEdit = can("floor", "edit");
  const mode: FloorMode = canEdit ? url.mode : "live";
  const tables = useDb((d) => d.tables);
  const orders = useDb((d) => d.orders);
  const reservations = useDb((d) => d.reservations);
  const now = useNow(15_000);
  const zone = url.zone;
  const stats = useMemo(() => quickStats({ tables, orders, reservations }, now, zone === "all" ? undefined : zone), [tables, orders, reservations, now, zone]);
  const { choose } = usePick();
  const railPref = useFloorUi((s) => s.railOpen);
  const set = useFloorUi((s) => s.set);
  const wide = useMedia("(min-width: 1280px)", true);
  const desk = useMedia("(min-width: 1024px)", true);
  const railOpen = railPref ?? wide;
  const dirty = useEditor((s) => s.dirty);

  useEffect(() => set({ railOpen: readRailPref() }), [set]);
  // Leaving the page clears a half-done pick and the preview.
  useEffect(() => () => set({ pick: null, preview: 0, hover: null, drag: null }), [set]);

  const open = (id: string) => {
    if (choose(id)) return;
    url.openTable(id);
  };
  const toMap = () => {
    url.openTable(null);
    if (url.view !== "map") url.setView("map");
  };
  const setMode = async (m: FloorMode) => {
    if (m === "live" && dirty && !(await confirmDialog({ title: t("edit.leaveTitle"), description: t("edit.leaveBody"), confirmLabel: t("edit.discard"), destructive: true }))) return;
    set({ pick: null, preview: 0 });
    url.setMode(m);
  };

  const live = mode === "live";
  const views: { value: FloorViewKind; label: string; icon: ReactNode }[] = [
    { value: "map", label: t("views.map"), icon: <MapIcon className="size-3.5" /> },
    { value: "grid", label: t("views.grid"), icon: <LayoutGrid className="size-3.5" /> },
    { value: "list", label: t("views.list"), icon: <List className="size-3.5" /> },
  ];

  return (
    <>
      <PageHeader
        title={t("title")}
        description={live ? t("summary", { busy: fmt.integer(stats.occupiedTables), total: fmt.integer(stats.usableTables), covers: fmt.integer(stats.covers) }) : t("edit.description")}
        actions={
          <>
            {live && canEdit ? <WalkInButton onPick={toMap} /> : null}
            {live && !desk ? <RailSheet onPick={toMap} /> : null}
            {live ? <Segmented value={url.view} onChange={url.setView} label={t("views.label")} options={views.map((v) => ({ value: v.value, label: <span className="hidden sm:inline">{v.label}</span>, icon: v.icon }))} /> : null}
            {canEdit ? (
              <Segmented
                value={mode}
                onChange={(m) => void setMode(m)}
                label={t("modes.label")}
                options={[
                  { value: "live", label: t("modes.live"), icon: <Radio className="size-3.5" /> },
                  { value: "edit", label: t("modes.edit"), icon: <PencilRuler className="size-3.5" /> },
                ]}
              />
            ) : null}
          </>
        }
      >
        {live ? (
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <ZoneTabs value={zone} onChange={url.setZone} />
            <QuickStats stats={stats} className="max-w-full overflow-x-auto" />
          </div>
        ) : null}
      </PageHeader>

      {live ? (
        <div className="flex items-stretch gap-3">
          <div className="min-w-0 flex-1">
            {url.view === "map" ? (
              <MapView zone={zone} avgDiningMin={stats.avgDiningMin ?? 55} onOpen={open} className="h-[calc(100svh-16rem)] min-h-[460px]" />
            ) : url.view === "grid" ? (
              <FloorGrid zone={zone} onOpen={open} />
            ) : (
              <FloorList zone={zone} onOpen={open} />
            )}
          </div>
          {desk ? (
            <div className={url.view === "map" ? "flex h-[calc(100svh-16rem)] min-h-[460px]" : "sticky top-20 flex h-[calc(100svh-7rem)] self-start"}>
              <FloorRail
                open={railOpen}
                onPick={toMap}
                onToggle={() => {
                  set({ railOpen: !railOpen });
                  writeRailPref(!railOpen);
                }}
              />
            </div>
          ) : null}
        </div>
      ) : (
        <FloorEditor />
      )}

      <TablePanel tableId={live ? url.table : null} onClose={() => url.openTable(null)} onPick={toMap} />
    </>
  );
}
