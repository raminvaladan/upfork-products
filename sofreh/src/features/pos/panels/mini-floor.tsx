"use client";

/**
 * The room in select mode for the table picker: zones, walls and fittings, and every table drawn with
 * TableShape in its live status. Physical space: never mirrored in RTL.
 */
import { useFormat, useL } from "@/hooks/use-format";
import { TableShape } from "@/components/domain/table-shape";
import type { DiningTable, FloorElement, Zone } from "@/mock/types";
import { cn } from "@/lib/utils";

export type TableState = "free" | "busy" | "off";

export function tableState(t: DiningTable): TableState {
  if (t.mergedInto || t.status === "cleaning" || t.status === "out_of_service") return t.currentOrderId ? "busy" : "off";
  return t.currentOrderId ? "busy" : "free";
}

const floorFill: Record<Zone["floor"], string> = {
  porcelain: "var(--card)",
  wood: "color-mix(in oklch, var(--primary) 9%, var(--card))",
  stone: "color-mix(in oklch, var(--muted-foreground) 10%, var(--card))",
  carpet: "color-mix(in oklch, var(--plum) 8%, var(--card))",
};

function Element({ e, label }: { e: FloorElement; label: string }) {
  const common = { x: e.x, y: e.y, width: e.w, height: e.h };
  if (e.kind === "wall") return <rect {...common} rx={3} fill="var(--foreground)" opacity={0.55} />;
  if (e.kind === "window") return <rect {...common} rx={2} fill="color-mix(in oklch, var(--info) 30%, var(--card))" stroke="var(--info)" strokeOpacity={0.5} />;
  if (e.kind === "door") return <rect {...common} rx={3} fill="var(--background)" stroke="var(--border)" strokeDasharray="4 3" />;
  if (e.kind === "plant") return <circle cx={e.x + e.w / 2} cy={e.y + e.h / 2} r={e.w / 2} fill="color-mix(in oklch, var(--success) 35%, var(--card))" stroke="var(--success)" strokeOpacity={0.5} />;
  if (e.kind === "column") return <rect {...common} rx={4} fill="var(--muted-foreground)" opacity={0.45} />;
  if (e.kind === "label")
    return (
      <text x={e.x} y={e.y + e.h / 2} fontSize={13} fill="var(--muted-foreground)" dominantBaseline="middle">
        {label}
      </text>
    );
  return (
    <g>
      <rect {...common} rx={8} fill={e.kind === "kitchen_pass" ? "var(--chip-warning)" : "color-mix(in oklch, var(--muted-foreground) 22%, var(--card))"} stroke="var(--border)" />
      <text x={e.x + e.w / 2} y={e.y + e.h / 2} fontSize={18} textAnchor="middle" dominantBaseline="middle" fill="var(--muted-foreground)" fontWeight={600}>
        {label}
      </text>
    </g>
  );
}

export function MiniFloor({
  tables,
  zones,
  elements,
  selected,
  candidates,
  onPick,
  viewBox,
  className,
}: {
  tables: DiningTable[];
  zones: Zone[];
  elements: FloorElement[];
  selected: string[];
  /** Tables that can be merged with the selection (highlighted). */
  candidates?: string[];
  onPick: (t: DiningTable) => void;
  viewBox: string;
  className?: string;
}) {
  const l = useL();
  const fmt = useFormat();
  return (
    <div dir="ltr" className={cn("h-full w-full", className)}>
    <svg viewBox={viewBox} className="h-full w-full select-none" role="group" preserveAspectRatio="xMidYMid meet">
      {zones.map((z) => (
        <g key={z.id}>
          <polygon points={z.outline.map((p) => `${p.x},${p.y}`).join(" ")} fill={floorFill[z.floor]} stroke="var(--border)" />
          <text x={z.outline[0].x + 16} y={z.outline[0].y + 28} fontSize={20} fontWeight={600} fill="var(--muted-foreground)" opacity={0.8}>
            {l.t(z.name)}
          </text>
        </g>
      ))}
      {elements.map((e) => (
        <Element key={e.id} e={e} label={l.t(e.label)} />
      ))}
      {tables.map((t) => {
        const state = tableState(t);
        const isSel = selected.includes(t.id);
        const cand = candidates?.includes(t.id);
        return (
          <g
            key={t.id}
            transform={`translate(${t.x} ${t.y}) rotate(${t.rotation} ${t.w / 2} ${t.h / 2})`}
            onClick={() => state !== "off" && onPick(t)}
            className={cn("outline-none", state === "off" ? "cursor-not-allowed" : "cursor-pointer")}
            role="button"
            tabIndex={state === "off" ? -1 : 0}
            aria-pressed={isSel}
            aria-label={`${t.code} · ${t.seats}`}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), state !== "off" && onPick(t))}
          >
            <TableShape shape={t.shape} w={t.w} h={t.h} seats={t.seats} status={t.status} guests={t.guests ?? 0} selected={isSel} dimmed={state === "off"} idSuffix="-pick" />
            {cand && !isSel ? <rect x={-8} y={-8} width={t.w + 16} height={t.h + 16} rx={14} fill="none" stroke="var(--primary)" strokeWidth={2.5} strokeDasharray="6 5" /> : null}
            <text x={t.w / 2} y={t.h / 2 - (t.shape === "bar" ? 0 : 6)} textAnchor="middle" dominantBaseline="middle" fontSize={t.shape === "bar" ? 13 : 17} fontWeight={700} fill="var(--foreground)">
              {fmt.digits(t.code)}
            </text>
            {t.shape !== "bar" ? (
              <text x={t.w / 2} y={t.h / 2 + 13} textAnchor="middle" dominantBaseline="middle" fontSize={13} fill="var(--muted-foreground)">
                {t.guests ? `${fmt.integer(t.guests)}/${fmt.integer(t.seats)}` : fmt.integer(t.seats)}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
    </div>
  );
}
