/**
 * One room element drawn top-down in its local box (0,0)–(w,h): walls, glazing, doors with their swing,
 * the bar counter, the kitchen pass with heat lamps, columns, plants and free labels.
 */
import { memo, type ReactNode } from "react";
import type { FloorElement } from "@/mock/types";

/** Text that keeps a readable size on screen (scaled by the map's --ls) and stays upright. */
export function MapText({ x, y, children, size = 11, weight = 500, fill = "var(--muted-foreground)", caps, rotate, anchor = "middle", cap = 1.45 }: { x: number; y: number; children: ReactNode; size?: number; weight?: number; fill?: string; caps?: boolean; rotate?: number; anchor?: "start" | "middle" | "end"; /** Largest counter-zoom scale (room labels stay modest; table codes may grow more). */ cap?: number }) {
  return (
    <g transform={`translate(${x} ${y})${rotate ? ` rotate(${rotate})` : ""}`} pointerEvents="none">
      <g style={{ transform: `scale(min(var(--ls, 1), ${cap}))` }}>
        <text
          textAnchor={anchor}
          dominantBaseline="central"
          fontSize={size}
          fontWeight={weight}
          fill={fill}
          className={caps ? "uppercase tracking-[0.08em] rtl:normal-case rtl:tracking-normal" : undefined}
        >
          {children}
        </text>
      </g>
    </g>
  );
}

function Door({ w, h, label }: { w: number; h: number; label?: string }) {
  const vertical = h > w;
  const span = vertical ? h : w;
  const t = 12;
  const leaves = span > 70 ? 2 : 1;
  const leaf = span / leaves;
  // Work in a horizontal frame (opening along x, swing towards +y), rotate for vertical doors.
  const frame = vertical ? `translate(${w / 2 - t / 2} ${h}) rotate(-90)` : `translate(0 ${h / 2 - t / 2})`;
  const arcs: ReactNode[] = [];
  for (let i = 0; i < leaves; i++) {
    const hinge = i === 0 ? 0 : span;
    const dir = i === 0 ? 1 : -1;
    const tip = hinge + dir * leaf;
    arcs.push(
      <g key={i}>
        <path d={`M${tip} ${t} A${leaf} ${leaf} 0 0 ${dir > 0 ? 1 : 0} ${hinge} ${t + leaf}`} fill="none" stroke="var(--fl-wall)" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="3 3" />
        <rect x={hinge - (dir > 0 ? 0 : 3)} y={t} width={3} height={leaf} rx={1} fill="var(--fl-wall)" opacity="0.8" />
      </g>,
    );
  }
  return (
    <>
      <g transform={frame}>
        <rect x={0} y={0} width={span} height={t} fill="var(--fl-threshold)" />
        {arcs}
      </g>
      {label ? (
        <MapText x={vertical ? -8 : w / 2} y={vertical ? h / 2 : h / 2 - t / 2 - 9} rotate={vertical ? -90 : undefined} size={10} caps>
          {label}
        </MapText>
      ) : null}
    </>
  );
}

function Plant({ w, h }: { w: number; h: number }) {
  const r = Math.min(w, h) / 2;
  const leaves = [0, 1, 2, 3, 4, 5, 6];
  return (
    <g transform={`translate(${w / 2} ${h / 2})`}>
      <circle r={r * 0.72} fill="var(--fl-pot)" />
      {leaves.map((i) => (
        <ellipse key={i} cx={r * 0.5} cy={0} rx={r * 0.48} ry={r * 0.2} fill="var(--fl-leaf)" transform={`rotate(${i * (360 / 7) + 8})`} />
      ))}
      {leaves.slice(0, 5).map((i) => (
        <ellipse key={`i${i}`} cx={r * 0.28} cy={0} rx={r * 0.3} ry={r * 0.13} fill="var(--fl-leaf-light)" transform={`rotate(${i * 72 + 40})`} />
      ))}
    </g>
  );
}

export const ElementShape = memo(function ElementShape({ el, label }: { el: FloorElement; label?: string }) {
  const { w, h } = el;
  switch (el.kind) {
    case "wall":
      return <rect width={w} height={h} rx={2} fill="var(--fl-wall)" />;
    case "window": {
      const horizontal = w >= h;
      return (
        <>
          <rect width={w} height={h} fill="var(--fl-porcelain)" stroke="var(--fl-wall)" strokeWidth="1.2" />
          {horizontal ? <line x1={2} x2={w - 2} y1={h / 2} y2={h / 2} stroke="var(--fl-glass)" strokeWidth="2.5" /> : <line y1={2} y2={h - 2} x1={w / 2} x2={w / 2} stroke="var(--fl-glass)" strokeWidth="2.5" />}
        </>
      );
    }
    case "door":
      return <Door w={w} h={h} label={label} />;
    case "bar_counter":
      return (
        <>
          <rect width={w} height={h} rx={Math.min(14, h / 2)} fill="var(--fl-counter)" stroke="var(--fl-counter-edge)" strokeWidth="1.5" />
          <rect x={7} y={7} width={Math.max(0, w - 14)} height={Math.max(0, h - 14)} rx={Math.min(9, h / 2 - 7)} fill="none" stroke="var(--fl-counter-edge)" strokeOpacity="0.45" />
          {label ? (
            <MapText x={w / 2} y={h / 2} size={12} weight={600} fill="var(--warning-ink)" caps>
              {label}
            </MapText>
          ) : null}
        </>
      );
    case "kitchen_pass": {
      const lamps = Math.max(1, Math.floor(w / 56));
      return (
        <>
          <rect width={w} height={h} rx={6} fill="var(--fl-steel)" stroke="var(--fl-steel-edge)" strokeWidth="1.2" />
          {Array.from({ length: lamps }, (_, i) => {
            const cx = ((i + 0.5) / lamps) * w;
            return (
              <g key={i}>
                <circle cx={cx} cy={11} r={8} fill="var(--primary)" opacity="0.18" />
                <circle cx={cx} cy={11} r={3.5} fill="var(--primary)" opacity="0.85" />
              </g>
            );
          })}
          {label ? (
            <MapText x={w / 2} y={h - 15} size={10.5} weight={600} caps>
              {label}
            </MapText>
          ) : null}
        </>
      );
    }
    case "plant":
      return <Plant w={w} h={h} />;
    case "column":
      return <rect width={w} height={h} rx={3} fill="var(--fl-column)" stroke="var(--fl-wall)" strokeOpacity="0.5" />;
    case "label":
      return label ? (
        <MapText x={w / 2} y={h / 2} size={10.5} weight={600} caps>
          {label}
        </MapText>
      ) : null;
  }
});
