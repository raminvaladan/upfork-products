"use client";

/** The party token following the pointer while a seated party is dragged to another table. */
import { useFormat } from "@/hooks/use-format";
import { useDb } from "@/store/hooks";
import { useFloorUi } from "../floor-ui";
import { tableCenter } from "./table-node";

export function DragGhost() {
  const drag = useFloorUi((s) => s.drag);
  const from = useDb((d) => (drag ? d.tables[drag.fromId] : undefined));
  const fmt = useFormat();
  if (!drag || !from) return null;
  const c = tableCenter(from);
  return (
    <g pointerEvents="none">
      <line x1={c.x} y1={c.y} x2={drag.x} y2={drag.y} stroke="var(--primary-ink)" strokeWidth={2} strokeDasharray="6 6" strokeLinecap="round" opacity={0.7} />
      <g transform={`translate(${drag.x} ${drag.y})`}>
        <g style={{ transform: "scale(var(--ls, 1))" }}>
          <circle r={15} fill={drag.overId ? "var(--primary)" : "var(--foreground)"} stroke="var(--card)" strokeWidth={2.5} />
          <text textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={700} fill={drag.overId ? "var(--primary-foreground)" : "var(--background)"} className="tabular-nums">
            {fmt.digits(from.guests ?? 0)}
          </text>
        </g>
      </g>
    </g>
  );
}
