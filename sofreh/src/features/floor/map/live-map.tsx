"use client";

/**
 * The live floor map: the room, every table with its live status, pan/zoom (wheel, pinch, drag, buttons,
 * Fit), the time-scrubber preview, pick flows (move, merge, seat) and dragging a party token onto another
 * table. Physical space: it never mirrors in RTL — only the controls around it do.
 */
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { confirmDialog } from "@/components/domain/confirm";
import { useFormat } from "@/hooks/use-format";
import { MIN } from "@/lib/time";
import type { DiningTable } from "@/mock/types";
import { getDb } from "@/store/db";
import { useDb, useNow } from "@/store/hooks";
import { useFloorUi } from "../floor-ui";
import { aabb, labelScale, pad, rectOfPoints, union, type Rect } from "../geometry";
import { FloorDefs, floorVars } from "../room/floor-defs";
import { RoomLayer } from "../room/room-layer";
import { nextReservationByTable, previewTable, upcomingReservations, type Preview } from "../selectors";
import { useFloorActions } from "../use-floor-actions";
import { usePick } from "../use-pick";
import { DragGhost } from "./drag-ghost";
import { LiveTable } from "./live-table";
import { MergeLinks } from "./table-node";
import { usePanZoom, type PanZoom } from "./use-pan-zoom";

export function contentRect(zones: { outline: { x: number; y: number }[] }[], elements: Parameters<typeof aabb>[0][]): Rect {
  return union([...zones.map((z) => rectOfPoints(z.outline)).filter((r): r is Rect => !!r), ...elements.map(aabb)]) ?? { minX: 0, minY: 0, maxX: 1600, maxY: 1000 };
}

function hit(tables: Record<string, DiningTable>, p: { x: number; y: number }): DiningTable | undefined {
  return Object.values(tables).find((t) => {
    const r = pad(aabb(t), 10);
    return p.x >= r.minX && p.x <= r.maxX && p.y >= r.minY && p.y <= r.maxY;
  });
}

export function LiveMap({ zone, avgDiningMin, onOpen, children }: { zone: string; avgDiningMin: number; onOpen: (id: string) => void; children?: (pz: PanZoom) => ReactNode }) {
  const t = useTranslations("floor");
  const fmt = useFormat();
  const pz = usePanZoom();
  const { container, group } = pz;
  const [detail, setDetail] = useState<1 | 2 | 3>(1);
  useEffect(() => pz.subscribe((v) => setDetail(labelScale(v.k).detail)), [pz]);

  const zones = useDb((d) => d.zones);
  const tables = useDb((d) => d.tables);
  const elements = useDb((d) => d.floorElements);
  const reservations = useDb((d) => d.reservations);
  const preview = useFloorUi((s) => s.preview);
  const set = useFloorUi((s) => s.set);
  const dragFrom = useFloorUi((s) => s.drag?.fromId);
  const dragOver = useFloorUi((s) => s.drag?.overId);
  const now = useNow(15_000);
  const actions = useFloorActions();
  const { pick, candidates, choose, cancel } = usePick();

  const zoneList = useMemo(() => Object.values(zones), [zones]);
  const elementList = useMemo(() => Object.values(elements), [elements]);
  const tableList = useMemo(() => Object.values(tables), [tables]);

  // Fit the whole room, or the chosen zone; animate when the zone changes.
  const fitRect = useMemo(() => {
    const z = zone !== "all" ? zones[zone] : undefined;
    return z ? pad(rectOfPoints(z.outline) ?? contentRect(zoneList, elementList), 8) : contentRect(zoneList, elementList);
  }, [zone, zones, zoneList, elementList]);
  const first = useRef(true);
  useEffect(() => {
    pz.fit(fitRect, !first.current);
    first.current = false;
  }, [fitRect, pz]);

  const soon = useMemo(() => (now ? nextReservationByTable({ reservations }, now) : new Map()), [reservations, now]);
  const previews = useMemo(() => {
    if (!preview || !now) return null;
    const at = now + preview * MIN;
    const rsvs = upcomingReservations({ reservations }, now, preview + 60, 30);
    const map = new Map<string, Preview>();
    for (const tb of tableList) map.set(tb.id, previewTable(tb, rsvs, at, now, avgDiningMin));
    return map;
  }, [preview, now, reservations, tableList, avgDiningMin]);

  const open = useCallback(
    (id: string) => {
      if (pz.didPan()) return;
      if (choose(id)) return;
      onOpen(id);
    },
    [pz, choose, onOpen],
  );

  const onHover = useCallback(
    (id: string | null, e?: ReactPointerEvent) => {
      const r = container.current?.getBoundingClientRect();
      if (!id || !e || !r || container.current?.dataset.panning) return set({ hover: null });
      set({ hover: { id, x: e.clientX - r.left, y: e.clientY - r.top } });
    },
    [set, container],
  );

  const onFocusTable = useCallback((tb: DiningTable) => pz.reveal(aabb(tb)), [pz]);

  const onTokenDown = useCallback(
    (fromId: string, e: ReactPointerEvent) => {
      if (e.button !== 0) return;
      const sx = e.clientX;
      const sy = e.clientY;
      let moved = false;
      const move = (ev: PointerEvent) => {
        if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return;
        moved = true;
        const p = pz.clientToCanvas(ev.clientX, ev.clientY);
        const over = hit(getDb().tables, p);
        const ok = over && over.id !== fromId && !over.mergedInto && (over.status === "available" || over.status === "reserved");
        set({ drag: { fromId, x: p.x, y: p.y, overId: ok ? over.id : undefined }, hover: null });
      };
      const up = async () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
        const d = useFloorUi.getState().drag;
        set({ drag: null });
        if (!moved) return onOpen(fromId);
        if (!d?.overId) return;
        const db = getDb();
        const from = fmt.digits(db.tables[fromId].code);
        const to = fmt.digits(db.tables[d.overId].code);
        const ok = await confirmDialog({ title: t("move.confirmTitle", { from, to }), description: t("move.confirmBody", { n: db.tables[fromId].guests ?? 0, to }), confirmLabel: t("move.confirm") });
        if (ok) void actions.move(fromId, d.overId);
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    },
    [pz, set, onOpen, actions, fmt, t],
  );

  const pickBase = pick?.kind === "move" ? pick.fromId : pick?.kind === "merge" ? pick.baseId : undefined;

  return (
    <div
      ref={container}
      className="relative size-full touch-none overflow-hidden outline-none select-none data-[panning]:cursor-grabbing"
      data-detail="1"
      onKeyDown={(e) => {
        if (e.key === "Escape" && pick) {
          e.preventDefault();
          cancel();
          return;
        }
        pz.onKeyDown(e);
      }}
    >
      <svg className="absolute inset-0 size-full cursor-grab" style={{ ...floorVars, direction: "ltr" }} role="group" aria-label={t("map.label")}>
        <FloorDefs prefix="fl" />
        <g ref={group}>
          <RoomLayer zones={zoneList} elements={elementList} prefix="fl" focusZone={zone !== "all" ? zone : undefined} />
          <MergeLinks tables={tableList} />
          {tableList.map((tb) => {
            const pv = previews?.get(tb.id);
            const status = pv?.status ?? tb.status;
            const outOfZone = zone !== "all" && tb.zoneId !== zone;
            const isCandidate = !!candidates?.has(tb.id);
            return (
              <LiveTable
                key={tb.id}
                t={tb}
                status={status}
                detail={detail}
                rsv={pv ? pv.rsv : soon.get(tb.id)}
                preview={!!pv}
                projected={pv?.projected}
                dimmed={outOfZone || (!!pick && !isCandidate && tb.id !== pickBase) || (!!dragFrom && tb.id !== dragFrom && tb.id !== dragOver)}
                candidate={isCandidate && !(pick?.kind === "merge" && pick.ids.includes(tb.id))}
                picked={tb.id === pickBase || (pick?.kind === "merge" && pick.ids.includes(tb.id))}
                dropTarget={dragOver === tb.id}
                onOpen={open}
                onHover={onHover}
                onFocusTable={onFocusTable}
                onTokenDown={pv || pick ? undefined : onTokenDown}
              />
            );
          })}
          <DragGhost />
        </g>
      </svg>
      {children?.(pz)}
    </div>
  );
}
