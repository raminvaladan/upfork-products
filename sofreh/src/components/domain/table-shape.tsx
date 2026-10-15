/**
 * A dining table drawn top-down, by shape, with its chairs. Used on the floor plan, the POS table picker,
 * the reservation suggestion map and the dashboard's mini floor. Draw it inside an <svg>; it renders in its
 * own local box (0,0)–(w,h).
 */
import type { TableShape as Shape, TableStatus } from "@/mock/types";

type Look = { fill: string; stroke: string; strokeWidth: number; dash?: string; hatch?: boolean };

export const tableLook: Record<TableStatus, Look> = {
  available: { fill: "var(--card)", stroke: "var(--success)", strokeWidth: 2 },
  seated: { fill: "var(--chip-warning)", stroke: "color-mix(in oklch, var(--warning) 70%, var(--foreground))", strokeWidth: 1.5 },
  ordered: { fill: "var(--chip-warning)", stroke: "color-mix(in oklch, var(--warning) 70%, var(--foreground))", strokeWidth: 1.5 },
  served: { fill: "color-mix(in oklch, var(--primary) 42%, var(--card))", stroke: "color-mix(in oklch, var(--warning) 75%, var(--foreground))", strokeWidth: 1.5 },
  dessert: { fill: "color-mix(in oklch, var(--primary) 55%, var(--card))", stroke: "color-mix(in oklch, var(--warning) 75%, var(--foreground))", strokeWidth: 1.5 },
  bill_requested: { fill: "var(--chip-plum)", stroke: "var(--plum)", strokeWidth: 2 },
  cleaning: { fill: "var(--chip-neutral)", stroke: "var(--muted-foreground)", strokeWidth: 1.25, hatch: true },
  reserved: { fill: "var(--card)", stroke: "var(--info)", strokeWidth: 2, dash: "5 4" },
  out_of_service: { fill: "var(--muted)", stroke: "var(--border)", strokeWidth: 1.25, hatch: true },
};

/** Chair positions around a table, in its local box. */
export function chairSpots(shape: Shape, w: number, h: number, seats: number): { x: number; y: number; r: number }[] {
  const out: { x: number; y: number; r: number }[] = [];
  const chair = 11;
  if (shape === "bar") return [];
  if (shape === "round") {
    const R = Math.max(w, h) / 2 + chair + 2;
    for (let i = 0; i < seats; i++) {
      const a = (i / seats) * Math.PI * 2 - Math.PI / 2;
      out.push({ x: w / 2 + Math.cos(a) * R, y: h / 2 + Math.sin(a) * R, r: (Math.atan2(Math.sin(a), Math.cos(a)) * 180) / Math.PI + 90 });
    }
    return out;
  }
  if (shape === "booth") return [];
  // Square and rectangle: seats split over the long sides, one at each short end for 6+ on a rect.
  const ends = shape === "rect" && seats >= 6 ? 2 : shape === "square" && seats === 4 ? 0 : 0;
  const sides = seats - ends;
  const perSide = shape === "square" && seats === 4 ? 1 : Math.ceil(sides / 2);
  if (shape === "square" && seats === 4) {
    out.push({ x: w / 2, y: -chair - 2, r: 0 }, { x: w / 2, y: h + chair + 2, r: 180 }, { x: -chair - 2, y: h / 2, r: 270 }, { x: w + chair + 2, y: h / 2, r: 90 });
    return out;
  }
  for (let i = 0; i < perSide; i++) {
    const x = ((i + 0.5) / perSide) * w;
    out.push({ x, y: -chair - 2, r: 0 });
    if (out.length < sides) out.push({ x, y: h + chair + 2, r: 180 });
  }
  if (ends) out.push({ x: -chair - 2, y: h / 2, r: 270 }, { x: w + chair + 2, y: h / 2, r: 90 });
  return out.slice(0, seats);
}

export function TableShape({
  shape,
  w,
  h,
  seats,
  status,
  guests = 0,
  selected,
  pulse,
  dimmed,
  idSuffix = "",
  emptyChair,
}: {
  shape: Shape;
  w: number;
  h: number;
  seats: number;
  status: TableStatus;
  guests?: number;
  selected?: boolean;
  pulse?: boolean;
  dimmed?: boolean;
  idSuffix?: string;
  /** Colours for unoccupied chairs (default: muted). The floor plan passes stronger ones so chairs read on wood and stone. */
  emptyChair?: { fill: string; stroke: string };
}) {
  const look = tableLook[status];
  const hatchId = `hatch-${status}${idSuffix}`;
  const chairs = chairSpots(shape, w, h, seats);
  const occupied = ["seated", "ordered", "served", "dessert", "bill_requested"].includes(status);
  const radius = shape === "round" || shape === "bar" ? Math.min(w, h) / 2 : shape === "booth" ? 10 : 8;
  const body =
    shape === "round" || shape === "bar" ? (
      <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} fill={look.fill} stroke={look.stroke} strokeWidth={look.strokeWidth} strokeDasharray={look.dash} />
    ) : (
      <rect x={0} y={0} width={w} height={h} rx={radius} fill={look.fill} stroke={look.stroke} strokeWidth={look.strokeWidth} strokeDasharray={look.dash} />
    );
  return (
    <g opacity={dimmed ? 0.35 : 1} style={{ transition: "opacity 300ms" }}>
      {look.hatch ? (
        <defs>
          <pattern id={hatchId} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="7" stroke="var(--muted-foreground)" strokeOpacity="0.28" strokeWidth="2" />
          </pattern>
        </defs>
      ) : null}
      {pulse ? (
        <rect x={-8} y={-8} width={w + 16} height={h + 16} rx={radius + 8} fill="none" stroke="var(--plum)" strokeWidth="2" className="origin-center animate-[floorpulse_1.6s_ease-out_infinite]" style={{ transformBox: "fill-box" }} />
      ) : null}
      {selected ? <rect x={-6} y={-6} width={w + 12} height={h + 12} rx={radius + 6} fill="none" stroke="var(--primary-ink)" strokeWidth="2" /> : null}
      {shape === "booth" ? (
        <>
          <rect x={-4} y={-15} width={w + 8} height={13} rx={6} fill={occupied ? "color-mix(in oklch, var(--primary) 30%, var(--muted))" : (emptyChair?.fill ?? "var(--muted)")} stroke={occupied ? "var(--border)" : (emptyChair?.stroke ?? "var(--border)")} />
          <rect x={-4} y={h + 2} width={w + 8} height={13} rx={6} fill={occupied ? "color-mix(in oklch, var(--primary) 30%, var(--muted))" : (emptyChair?.fill ?? "var(--muted)")} stroke={occupied ? "var(--border)" : (emptyChair?.stroke ?? "var(--border)")} />
        </>
      ) : null}
      {chairs.map((c, i) => (
        <rect
          key={i}
          x={c.x - 9}
          y={c.y - 6}
          width={18}
          height={12}
          rx={5}
          transform={`rotate(${c.r} ${c.x} ${c.y})`}
          fill={i < guests ? "color-mix(in oklch, var(--warning) 55%, var(--card))" : (emptyChair?.fill ?? "var(--muted)")}
          stroke={i < guests ? "color-mix(in oklch, var(--warning) 70%, var(--foreground))" : (emptyChair?.stroke ?? "var(--border)")}
          strokeWidth="1"
          style={{ transition: "fill 300ms, stroke 300ms" }}
        />
      ))}
      <g style={{ transition: "fill 300ms" }}>{body}</g>
      {look.hatch ? (
        shape === "round" || shape === "bar" ? (
          <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} fill={`url(#${hatchId})`} />
        ) : (
          <rect x={0} y={0} width={w} height={h} rx={radius} fill={`url(#${hatchId})`} />
        )
      ) : null}
    </g>
  );
}
