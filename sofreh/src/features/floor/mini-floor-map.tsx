"use client";

/**
 * MiniFloorMap — a compact, read-only floor plan for other modules (dashboard "Service now", the POS table
 * picker, the reservation table suggestion). Status-coloured, live, never mirrored in RTL.
 *
 *   import { MiniFloorMap } from "@/features/floor/mini-floor-map";
 *
 *   // Live overview; clicking a table opens it on the floor page:
 *   <MiniFloorMap onTableClick={(id) => router.push(`/floor?table=${id}`)} />
 *
 *   // Picker: free tables are clickable, the rest dimmed; the chosen ones get a saffron ring:
 *   <MiniFloorMap mode="select" selected={ids} isSelectable={(t) => t.status === "available"}
 *     onTableClick={(id) => setIds((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))} />
 *
 *   // Suggestion: call out the best fit with a pulse, show one zone only:
 *   <MiniFloorMap zoneId="main" highlight={["t-06"]} />
 *
 * Props
 * - zoneId?       show one zone (the view fits its outline); default the whole room
 * - highlight?    table ids to call out with a pulsing basil ring
 * - mode?         "view" (default) or "select" (tables toggle, aria-pressed, unselectable ones dimmed)
 * - selected?     selected table ids (saffron ring)
 * - isSelectable? which tables can be clicked; default all (only matters with onTableClick)
 * - onTableClick? called with the table id; tables become keyboard-focusable buttons when set
 * - live?         status colours from the service (default true); false draws a plain layout
 * - labels?       draw table codes (default true)
 * - className?    size it from outside (it keeps the room's aspect ratio inside)
 * - label?        accessible name of the map
 */
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { DiningTable } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { aabb, clamp, pad, rectOfPoints, union } from "./geometry";
import { MergeLinks, PulseRing, TableBody, TableRing, tableCenter } from "./map/table-node";
import { FloorDefs, floorVars } from "./room/floor-defs";
import { MapText } from "./room/element-shape";
import { RoomLayer } from "./room/room-layer";
import { isOccupied } from "./selectors";

export type MiniFloorMapProps = {
  zoneId?: string;
  highlight?: string[];
  mode?: "view" | "select";
  selected?: string[];
  isSelectable?: (t: DiningTable) => boolean;
  onTableClick?: (tableId: string) => void;
  live?: boolean;
  labels?: boolean;
  className?: string;
  label?: string;
};

export function MiniFloorMap({ zoneId, highlight, mode = "view", selected, isSelectable, onTableClick, live = true, labels = true, className, label }: MiniFloorMapProps) {
  const t = useTranslations("floor");
  const ts = useTranslations("data.tableStatus");
  const fmt = useFormat();
  const prefix = `mini${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const zones = useDb((d) => d.zones);
  const tables = useDb((d) => d.tables);
  const elements = useDb((d) => d.floorElements);
  const ref = useRef<SVGSVGElement>(null);
  const [ls, setLs] = useState(1.6);
  const [focus, setFocus] = useState<string | null>(null);

  const zoneList = useMemo(() => Object.values(zones ?? {}), [zones]);
  const tableList = useMemo(() => Object.values(tables ?? {}).filter((x) => !zoneId || x.zoneId === zoneId), [tables, zoneId]);
  const elementList = useMemo(() => Object.values(elements ?? {}), [elements]);
  const box = useMemo(() => {
    const z = zoneId ? zones?.[zoneId] : undefined;
    const r = z ? rectOfPoints(z.outline) : union([...zoneList.map((x) => rectOfPoints(x.outline)!), ...elementList.map(aabb)].filter(Boolean));
    const rr = pad(r ?? { minX: 0, minY: 0, maxX: 1600, maxY: 1000 }, 16);
    return { x: rr.minX, y: rr.minY, w: rr.maxX - rr.minX, h: rr.maxY - rr.minY };
  }, [zoneId, zones, zoneList, elementList]);

  // Codes stay legible at any size: 14 units scaled to land around 10–13 px on screen.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const k = Math.min(el.clientWidth / box.w, el.clientHeight / box.h) || 0.5;
      setLs(clamp(clamp(14 * k, 10, 13) / (14 * k), 0.6, 3));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [box.w, box.h]);

  const hl = new Set(highlight ?? []);
  const sel = new Set(selected ?? []);
  const select = mode === "select";

  return (
    <svg
      ref={ref}
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
      preserveAspectRatio="xMidYMid meet"
      role="group"
      aria-label={label ?? t("mini.label")}
      className={cn("block aspect-[16/10] h-auto w-full select-none", className)}
      style={{ ...floorVars, ["--ls" as string]: ls, direction: "ltr" }}
    >
      <FloorDefs prefix={prefix} />
      <RoomLayer zones={zoneId ? zoneList.filter((z) => z.id === zoneId) : zoneList} elements={zoneId ? [] : elementList} prefix={prefix} sheet={false} zoneNames={false} />
      <MergeLinks tables={tableList} />
      {tableList.map((tb) => {
        const status = live ? tb.status : "available";
        const can = !!onTableClick && (isSelectable ? isSelectable(tb) : true);
        const dim = select && !!isSelectable && !isSelectable(tb) && !sel.has(tb.id);
        const c = tableCenter(tb);
        const name = `${tb.code} · ${ts(status)}${live && isOccupied(tb) && tb.guests ? ` · ${t("guestsShort", { n: tb.guests })}` : ""}`;
        return (
          <g
            key={tb.id}
            role={can ? "button" : undefined}
            tabIndex={can ? 0 : undefined}
            aria-label={can ? name : undefined}
            aria-pressed={can && select ? sel.has(tb.id) : undefined}
            className={cn(can && "cursor-pointer outline-none")}
            onClick={can ? () => onTableClick!(tb.id) : undefined}
            onKeyDown={
              can
                ? (e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onTableClick!(tb.id);
                    }
                  }
                : undefined
            }
            onFocus={() => setFocus(tb.id)}
            onBlur={() => setFocus((f) => (f === tb.id ? null : f))}
          >
            {can ? <title>{name}</title> : null}
            <TableBody t={tb} status={status} guests={live && isOccupied(tb) ? tb.guests : 0} dimmed={dim} selected={sel.has(tb.id)}>
              {hl.has(tb.id) ? <PulseRing t={tb} /> : null}
              {focus === tb.id ? <TableRing t={tb} gap={sel.has(tb.id) ? 11 : 7} stroke="var(--ring)" width={3} /> : null}
            </TableBody>
            {labels ? (
              <MapText x={c.x} y={c.y} size={14} weight={650} cap={3} fill={dim ? "var(--muted-foreground)" : "var(--foreground)"}>
                {fmt.digits(tb.code)}
              </MapText>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}
