"use client";

/** A small top-down drawing of one table and its chairs on its zone's floor, generated from shape and seats. */
import { useId } from "react";
import { chairSpots, TableShape } from "@/components/domain/table-shape";
import type { DiningTable, TableStatus, Zone } from "@/mock/types";
import { EMPTY_CHAIR } from "../map/table-node";
import { FloorDefs, floorFill, floorVars } from "../room/floor-defs";

export function ChairDiagram({ t, status, floor, className }: { t: DiningTable; status: TableStatus; floor?: Zone["floor"]; className?: string }) {
  const prefix = `cd${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const chairs = chairSpots(t.shape, t.w, t.h, t.seats);
  const xs = [0, t.w, ...chairs.map((c) => c.x - 10), ...chairs.map((c) => c.x + 10)];
  const ys = [t.shape === "booth" ? -16 : 0, t.shape === "booth" ? t.h + 16 : t.h, ...chairs.map((c) => c.y - 10), ...chairs.map((c) => c.y + 10)];
  const pad = 14;
  const minX = Math.min(...xs) - pad;
  const minY = Math.min(...ys) - pad;
  const w = Math.max(...xs) - minX + pad;
  const h = Math.max(...ys) - minY + pad;
  // Keep every card's drawing at the same scale feel: pad the view box to at least 200 × 120.
  const vw = Math.max(w, 200);
  const vh = Math.max(h, 120);
  const ox = minX - (vw - w) / 2;
  const oy = minY - (vh - h) / 2;
  return (
    <svg viewBox={`${ox} ${oy} ${vw} ${vh}`} className={className} style={{ ...floorVars, direction: "ltr" }} aria-hidden preserveAspectRatio="xMidYMid meet">
      <FloorDefs prefix={prefix} />
      <rect x={ox} y={oy} width={vw} height={vh} fill={floor ? floorFill(floor, prefix) : "var(--muted)"} />
      <g className="[&_ellipse]:transition-[fill,stroke] [&_ellipse]:duration-300 [&_rect]:transition-[fill,stroke] [&_rect]:duration-300">
        <TableShape shape={t.shape} w={t.w} h={t.h} seats={t.seats} status={status} guests={t.guests ?? 0} idSuffix={`-${prefix}`} emptyChair={EMPTY_CHAIR} />
      </g>
    </svg>
  );
}
