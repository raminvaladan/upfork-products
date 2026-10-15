/**
 * House tableware: warm-white matte ceramic with a hairline saffron-gold rim, clear glassware, a kraft cone.
 * Every piece takes its own ellipse (rx, ry) so the same plate works at 30°, 45° and straight overhead.
 */
import type { ReactNode } from "react";
import { type Kit, dashes, r1 } from "./kit";

export const GOLD = "#D3A04E";
export const CERAMIC = "#F7F1E7";

/** Soft contact shadow under a dish: a wide halo plus a tighter core. */
export function shadow(k: Kit, cx: number, cy: number, rx: number, ry: number) {
  return (
    <g fill={k.sh()}>
      <ellipse cx={cx} cy={cy} rx={r1(rx * 1.08)} ry={r1(ry * 1.4)} opacity={0.7} />
      <ellipse cx={cx} cy={cy - ry * 0.15} rx={r1(rx * 0.8)} ry={r1(ry * 0.75)} />
    </g>
  );
}

function plateFill(k: Kit) {
  return k.rad("pl", [
    [0, "#FFFEFB"],
    [0.62, "#F8F2E9"],
    [1, "#E7DCCB"],
  ], [0.4, 0.34, 0.74]);
}

/** A round (or oval) plate seen at an angle: thickness, surface, gold hairline, the shallow well. */
export function plate(k: Kit, cx: number, cy: number, rx: number, ry: number, opts: { well?: number; lip?: number } = {}) {
  const well = opts.well ?? 0.7;
  const lip = opts.lip ?? Math.max(0.6, (1 - ry / rx) * rx * 0.075);
  return (
    <g>
      <ellipse cx={cx} cy={r1(cy + lip)} rx={r1(rx * 0.985)} ry={ry} fill="#D9CCB9" />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={plateFill(k)} />
      <ellipse cx={cx} cy={cy} rx={r1(rx - 0.7)} ry={r1(ry - 0.7 * (ry / rx))} fill="none" stroke={GOLD} strokeWidth={0.55} opacity={0.9} />
      {well > 0 ? (
        <ellipse
          cx={cx}
          cy={r1(cy + ry * 0.03)}
          rx={r1(rx * well)}
          ry={r1(ry * well)}
          fill={k.lin("pw", [
            [0, "#E6DBCB"],
            [0.35, "#F4EEE4"],
            [1, "#FFFDF8"],
          ])}
          stroke="#E3D7C5"
          strokeWidth={0.4}
        />
      ) : null}
    </g>
  );
}

/**
 * A bowl: the body below the rim, the far inner wall, whatever food you pass, then the near lip drawn over it.
 * `depth` is how far the body drops below the rim ellipse.
 */
export function bowl(k: Kit, cx: number, cy: number, rx: number, ry: number, depth: number, food: ReactNode, opts: { inner?: string; foot?: boolean } = {}) {
  const x0 = r1(cx - rx);
  const x1 = r1(cx + rx);
  const yb = r1(cy + ry + depth);
  const body = `M${x0} ${cy}C${x0} ${r1(cy + ry + depth * 0.7)} ${r1(cx - rx * 0.55)} ${yb} ${cx} ${yb}C${r1(cx + rx * 0.55)} ${yb} ${x1} ${r1(cy + ry + depth * 0.7)} ${x1} ${cy}Z`;
  const lip = `M${x0} ${cy}A${rx} ${ry} 0 0 0 ${x1} ${cy}`;
  return (
    <g>
      {opts.foot !== false ? <ellipse cx={cx} cy={r1(yb - 0.6)} rx={r1(rx * 0.42)} ry={r1(ry * 0.22)} fill="#D7C9B5" /> : null}
      <path d={body} fill={k.rad("bb", [
        [0, "#FFFDF8"],
        [0.55, "#F3ECE1"],
        [1, "#D9CBB7"],
      ], [0.32, 0.1, 1])} />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={opts.inner ?? k.lin("bi", [
        [0, "#EFE6D9"],
        [0.6, "#E2D5C2"],
        [1, "#D3C3AC"],
      ])} />
      <path d={`M${r1(x0 - 0.7)} ${cy}A${r1(rx + 0.7)} ${r1(ry + 0.7)} 0 0 1 ${r1(x1 + 0.7)} ${cy}`} fill="none" stroke={GOLD} strokeWidth={0.55} opacity={0.9} />
      {food}
      <path d={lip} fill="none" stroke={k.lin("bl", [
        [0, "#FFFFFF"],
        [1, "#EDE3D4"],
      ], [0, 0, 1, 0.4])} strokeWidth={2} />
      <path d={`M${r1(x0 - 0.7)} ${cy}A${r1(rx + 0.7)} ${r1(ry + 0.7)} 0 0 0 ${r1(x1 + 0.7)} ${cy}`} fill="none" stroke={GOLD} strokeWidth={0.55} opacity={0.9} />
    </g>
  );
}

export type GlassShape = {
  cx: number;
  /** Rim y and bottom y. */
  top: number;
  bottom: number;
  /** Half widths at the rim and the base. */
  wt: number;
  wb: number;
  /** Curvature of the sides: 0 straight, >0 bulging (lassi), <0 waisted (tulip). */
  belly?: number;
};

/** Outline of a glass (or the liquid inside it, inset) as a closed path. */
export function glassPath(g: GlassShape, inset = 0, fromY?: number) {
  const top = fromY ?? g.top;
  const t = (y: number) => (y - g.top) / (g.bottom - g.top);
  const half = (y: number) => g.wt + (g.wb - g.wt) * t(y) + (g.belly ?? 0) * Math.sin(Math.PI * t(y)) - inset;
  const bot = g.bottom - inset * 1.6;
  const ht = half(top);
  const hb = half(bot);
  const mid = (top + bot) / 2;
  const hm = half(mid);
  // Sides as quadratic curves through the mid width; the base is a shallow arc (seen slightly from above).
  const qx = (h0: number, h1: number, hmid: number) => 2 * hmid - (h0 + h1) / 2;
  const q = qx(ht, hb, hm);
  const by = g.bottom - g.top > 0 ? (g.wb * 0.16) : 0;
  return `M${r1(g.cx - ht)} ${r1(top)}Q${r1(g.cx - q)} ${r1(mid)} ${r1(g.cx - hb)} ${r1(bot)}Q${r1(g.cx)} ${r1(bot + by * 2)} ${r1(g.cx + hb)} ${r1(bot)}Q${r1(g.cx + q)} ${r1(mid)} ${r1(g.cx + ht)} ${r1(top)}Z`;
}

/** Half width of the glass at height y (for placing ice, garnish and the liquid surface). */
export function glassHalf(g: GlassShape, y: number) {
  const t = (y - g.top) / (g.bottom - g.top);
  return g.wt + (g.wb - g.wt) * t + (g.belly ?? 0) * Math.sin(Math.PI * t);
}

/**
 * Clear glassware near eye level: the glass body, the liquid you pass (already clipped to the inside),
 * a thick base, side reflections and the rim. `cold` adds condensation on the liquid part.
 */
export function glass(k: Kit, g: GlassShape, inside: ReactNode, opts: { level: number; cold?: boolean; base?: number } = { level: 0 }) {
  const clip = k.id(`gc${Math.round(g.cx)}`);
  const base = opts.base ?? 3;
  const rimRy = r1(g.wt * 0.16);
  const drops = [] as [number, number, number, number][];
  if (opts.cold && k.fine) {
    for (let i = 0; i < 26; i++) {
      const y = opts.level + 2 + k.rng.next() * (g.bottom - base - opts.level - 4);
      const hw = glassHalf(g, y) - 1.4;
      const x = g.cx + (k.rng.next() * 2 - 1) * hw;
      drops.push([x, y, 0, k.rng.next() * 0.7]);
    }
  }
  return (
    <g>
      <defs>
        <clipPath id={clip}>
          <path d={glassPath(g, 1.1)} />
        </clipPath>
      </defs>
      {/* the glass wall: faintly visible on any background */}
      <path d={glassPath(g)} fill="#FFFFFF" fillOpacity={0.16} stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={0.6} />
      <g clipPath={`url(#${clip})`}>{inside}</g>
      {/* thick glass base */}
      <path d={glassPath(g, 0.6, g.bottom - base)} fill={k.lin("gb", [
        [0, "#FFFFFF", 0.1],
        [1, "#FFFFFF", 0.5],
      ], [0, 0, 0, 1])} />
      {/* reflections: a long soft streak on the light side, a thin one on the far side */}
      <path d={`M${r1(g.cx - g.wt + 2.2)} ${r1(g.top + 3)}Q${r1(g.cx - glassHalf(g, (g.top + g.bottom) / 2) + 2)} ${r1((g.top + g.bottom) / 2)} ${r1(g.cx - g.wb + 2.4)} ${r1(g.bottom - base - 1)}`} fill="none" stroke="#FFFFFF" strokeOpacity={0.7} strokeWidth={1.6} strokeLinecap="round" />
      <path d={`M${r1(g.cx + g.wt - 2.4)} ${r1(g.top + 5)}L${r1(g.cx + glassHalf(g, g.top + (g.bottom - g.top) * 0.45) - 2.2)} ${r1(g.top + (g.bottom - g.top) * 0.45)}`} fill="none" stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={0.8} strokeLinecap="round" />
      {drops.length ? (
        <>
          <path d={dashes(drops.map(([x, y]) => [x + 0.25, y + 0.35, 0, 0.3]))} stroke="#000000" strokeOpacity={0.1} strokeWidth={1} strokeLinecap="round" />
          <path d={dashes(drops)} stroke="#FFFFFF" strokeOpacity={0.75} strokeWidth={0.9} strokeLinecap="round" />
        </>
      ) : null}
      <ellipse cx={g.cx} cy={g.top} rx={g.wt} ry={rimRy} fill="none" stroke="#FFFFFF" strokeOpacity={0.8} strokeWidth={0.7} />
    </g>
  );
}

/** Ice cubes: rounded, clear, with a lit top edge. */
export function ice(k: Kit, cubes: readonly (readonly [number, number, number, number])[]) {
  return (
    <g>
      {cubes.map(([x, y, s, rot], i) => (
        <g key={i} transform={`rotate(${rot} ${x} ${y})`}>
          <rect x={r1(x - s / 2)} y={r1(y - s / 2)} width={s} height={s} rx={r1(s * 0.24)} fill="#FFFFFF" fillOpacity={0.3} stroke="#FFFFFF" strokeOpacity={0.75} strokeWidth={0.5} />
          <path d={`M${r1(x - s / 2 + 1)} ${r1(y - s / 2 + 1.1)}h${r1(s * 0.55)}`} stroke="#FFFFFF" strokeOpacity={0.9} strokeWidth={0.8} strokeLinecap="round" />
        </g>
      ))}
    </g>
  );
}

/** Rising bubbles (sparkling drinks): small open rings. */
export function bubbles(k: Kit, cx: number, top: number, bottom: number, half: number, n: number, color = "#FFFFFF") {
  if (!k.fine) return null;
  const pts: [number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const y = top + k.rng.next() * (bottom - top);
    pts.push([cx + (k.rng.next() * 2 - 1) * half, y, 0.35 + k.rng.next() * 0.5]);
  }
  return (
    <g fill="none" stroke={color} strokeOpacity={0.75} strokeWidth={0.35}>
      {pts.map(([x, y, r], i) => (
        <circle key={i} cx={r1(x)} cy={r1(y)} r={r1(r)} />
      ))}
    </g>
  );
}

/** Thin rising steam: two or three soft S-curves. */
export function steam(cx: number, top: number, h: number, n = 3) {
  const paths = [] as string[];
  for (let i = 0; i < n; i++) {
    const x = cx + (i - (n - 1) / 2) * 5;
    paths.push(`M${r1(x)} ${r1(top + h)}c-3 ${r1(-h * 0.25)} 3 ${r1(-h * 0.45)} 0 ${r1(-h * 0.7)}s3 ${r1(-h * 0.2)} 0 ${r1(-h * 0.3)}`);
  }
  return <path d={paths.join("")} fill="none" stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={1.1} strokeLinecap="round" />;
}
