/**
 * Building blocks for drawing tables on any of the floor's maps: placement (with rotation), a soft contact
 * shadow, the status rings (highlight pulse, focus) and the join between pushed-together tables.
 */
import type { ReactNode } from "react";
import { TableShape } from "@/components/domain/table-shape";
import type { DiningTable, TableStatus } from "@/mock/types";

/** Unoccupied chairs on the floor plan: an outlined seat that reads on wood, stone and carpet in both themes. */
export const EMPTY_CHAIR = { fill: "var(--card)", stroke: "color-mix(in oklch, var(--muted-foreground) 55%, var(--card))" };

export const tableTransform = (t: Pick<DiningTable, "x" | "y" | "w" | "h" | "rotation">) =>
  `translate(${t.x} ${t.y})${t.rotation ? ` rotate(${t.rotation} ${t.w / 2} ${t.h / 2})` : ""}`;

export const tableCenter = (t: Pick<DiningTable, "x" | "y" | "w" | "h">) => ({ x: t.x + t.w / 2, y: t.y + t.h / 2 });

const radiusOf = (t: Pick<DiningTable, "shape" | "w" | "h">) => (t.shape === "round" || t.shape === "bar" ? Math.min(t.w, t.h) / 2 : t.shape === "booth" ? 10 : 8);

/** A ring around a table's body (local box), `inset` < 0 grows it. */
export function TableRing({ t, gap, stroke, width = 2, dash, className, opacity }: { t: Pick<DiningTable, "shape" | "w" | "h">; gap: number; stroke: string; width?: number; dash?: string; className?: string; opacity?: number }) {
  const round = t.shape === "round" || t.shape === "bar";
  const common = { fill: "none", stroke, strokeWidth: width, strokeDasharray: dash, className, opacity, style: { transformBox: "fill-box" as const, transformOrigin: "center" } };
  return round ? <ellipse cx={t.w / 2} cy={t.h / 2} rx={t.w / 2 + gap} ry={t.h / 2 + gap} {...common} /> : <rect x={-gap} y={-gap} width={t.w + gap * 2} height={t.h + gap * 2} rx={radiusOf(t) + gap} {...common} />;
}

/** A call-out ring: a steady outline plus a soft expanding pulse (the pulse stops with reduced motion). */
export function PulseRing({ t, color = "var(--success)" }: { t: Pick<DiningTable, "shape" | "w" | "h">; color?: string }) {
  return (
    <>
      <TableRing t={t} gap={14} stroke={color} width={2.5} className="animate-[floorpulse_1.6s_ease-out_infinite]" />
      <TableRing t={t} gap={9} stroke={color} width={2} dash="6 4" />
    </>
  );
}

/** The table, its chairs and a contact shadow, in its own rotated frame. Extra rings go in `children`. */
export function TableBody({
  t,
  status,
  guests,
  dimmed,
  selected,
  pulse,
  children,
}: {
  t: DiningTable;
  status: TableStatus;
  guests?: number;
  dimmed?: boolean;
  selected?: boolean;
  pulse?: boolean;
  children?: ReactNode;
}) {
  const round = t.shape === "round" || t.shape === "bar";
  return (
    <g transform={tableTransform(t)} className="[&_ellipse]:transition-[fill,stroke] [&_ellipse]:duration-300 [&_rect]:transition-[fill,stroke] [&_rect]:duration-300">
      {round ? (
        <ellipse cx={t.w / 2} cy={t.h / 2 + 3} rx={t.w / 2} ry={t.h / 2} fill="var(--foreground)" opacity={dimmed ? 0.02 : 0.07} />
      ) : (
        <rect x={0} y={3} width={t.w} height={t.h} rx={radiusOf(t)} fill="var(--foreground)" opacity={dimmed ? 0.02 : 0.07} />
      )}
      <TableShape shape={t.shape} w={t.w} h={t.h} seats={t.seats} status={status} guests={guests} dimmed={dimmed} selected={selected} pulse={pulse} idSuffix={`-${t.id}`} emptyChair={EMPTY_CHAIR} />
      {children}
    </g>
  );
}

/** Dashed bridges between tables pushed together (mergedInto). */
export function MergeLinks({ tables }: { tables: DiningTable[] }) {
  const byId = new Map(tables.map((t) => [t.id, t]));
  return (
    <g pointerEvents="none">
      {tables
        .filter((t) => t.mergedInto && byId.has(t.mergedInto))
        .map((t) => {
          const a = tableCenter(t);
          const b = tableCenter(byId.get(t.mergedInto!)!);
          return <line key={t.id} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--warning-ink)" strokeOpacity="0.55" strokeWidth="6" strokeLinecap="round" strokeDasharray="2 10" />;
        })}
    </g>
  );
}
