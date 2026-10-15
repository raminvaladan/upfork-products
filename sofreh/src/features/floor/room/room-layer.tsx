"use client";

/**
 * The room under the tables: the drafting sheet, each zone's floor material, the zone names, and every
 * element (walls, glazing, doors, bar, kitchen pass, columns, plants, labels). Memoised: it only redraws
 * when the layout changes, never on pan, zoom or the live service.
 */
import { memo } from "react";
import { useL } from "@/hooks/use-format";
import type { FloorElement, Zone } from "@/mock/types";
import { CANVAS } from "../geometry";
import { ElementShape, MapText } from "./element-shape";
import { floorFill } from "./floor-defs";

export const elementTransform = (e: Pick<FloorElement, "x" | "y" | "w" | "h" | "rotation">) =>
  `translate(${e.x} ${e.y})${e.rotation ? ` rotate(${e.rotation} ${e.w / 2} ${e.h / 2})` : ""}`;

export const zonePath = (z: Pick<Zone, "outline">) => (z.outline.length ? `M${z.outline.map((p) => `${p.x} ${p.y}`).join("L")}Z` : "");

export const RoomLayer = memo(function RoomLayer({
  zones,
  elements,
  prefix,
  focusZone,
  zoneNames = true,
  sheet = true,
}: {
  zones: Zone[];
  elements: FloorElement[];
  prefix: string;
  /** Other zones are washed back when one is in focus. */
  focusZone?: string;
  zoneNames?: boolean;
  sheet?: boolean;
}) {
  const l = useL();
  const names = new Set(zones.map((z) => z.name.en.trim().toLowerCase()));
  // A door named after the zone it opens into would repeat that zone's name right next to it.
  const labelOf = (e: FloorElement) => (e.kind === "door" && names.has(e.label?.en.trim().toLowerCase() ?? "") ? undefined : l.t(e.label));
  return (
    <g>
      {sheet ? <rect x={-800} y={-600} width={CANVAS.w + 1600} height={CANVAS.h + 1200} fill={`url(#${prefix}-sheet)`} /> : null}
      {zones.map((z) => (
        <path key={z.id} d={zonePath(z)} fill={floorFill(z.floor, prefix)} />
      ))}
      {elements.map((e) => (
        <g key={e.id} transform={elementTransform(e)}>
          <ElementShape el={e} label={labelOf(e)} />
        </g>
      ))}
      {zoneNames
        ? zones.map((z) => {
            const minX = Math.min(...z.outline.map((p) => p.x));
            const minY = Math.min(...z.outline.map((p) => p.y));
            return (
              <MapText key={z.id} x={minX + 14} y={minY + 22} anchor="start" size={11} weight={650} caps fill={`color-mix(in oklch, ${z.color} 62%, var(--foreground))`}>
                {l.t(z.name)}
              </MapText>
            );
          })
        : null}
      {focusZone
        ? zones
            .filter((z) => z.id !== focusZone)
            .map((z) => <path key={`wash-${z.id}`} d={zonePath(z)} fill="var(--background)" opacity="0.55" pointerEvents="none" />)
        : null}
    </g>
  );
});
