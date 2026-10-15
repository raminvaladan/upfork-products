/**
 * Bowls & salads at ~50° in the house bowl: a generous heap rising above the rim, pieces placed back to front
 * so nearer ones overlap farther ones, the near lip drawn over the heap's edge.
 */
import type { ReactNode } from "react";
import { type Kit, blob, dashes, dim, lit, nums, r1, scatter } from "./kit";
import { flatbread, flecks, frame, gloss, leaves, type Leaf } from "./parts";
import type { Recipe } from "./recipes";
import { bowl, shadow } from "./ware";

const CX = 50;
const CY = 53;
const RX = 39;
const RY = 20;
const DEPTH = 11;

type Area = readonly [cx: number, cy: number, rx: number, ry: number];
/** Where things sit on the heap. */
const TOP: Area = [CX, CY - 9, RX - 9, RY - 8];

/** Points spread over the visible face of the heap (from its crown down to just above the near lip). */
function onHeap(k: Kit, n: number, rise: number, gap: number, band: readonly [number, number] = [0, 1], spreadX = 0.86) {
  const out: [number, number][] = [];
  let guard = 0;
  while (out.length < n && guard++ < n * 40) {
    const u = (k.rng.next() * 2 - 1) * spreadX;
    const w = Math.sqrt(1 - u * u);
    const top = CY - (RY * 0.55 + rise) * Math.pow(w, 0.7) + 3;
    const bot = CY + (RY - 3) * w - 2.5;
    const t = band[0] + k.rng.next() * (band[1] - band[0]);
    const x = CX + u * (RX - 4);
    const y = top + (bot - top) * t;
    if (out.some(([px, py]) => (px - x) ** 2 + (py - y) ** 2 < gap * gap)) continue;
    out.push([x, y]);
  }
  return out.sort((a, b) => a[1] - b[1]);
}

const byY = <T extends readonly [number, number, ...unknown[]]>(pts: T[]) => [...pts].sort((a, b) => a[1] - b[1]);
const at = (k: Kit, n: number, a: Area, gap: number) => byY(scatter(k.rng, n, a[0], a[1], a[2], a[3], gap));

/** The heap: fills the bowl and rises `rise` above the rim, lit from the top-left. */
function heap(k: Kit, color: string, rise = 14) {
  const x0 = CX - RX + 2;
  const x1 = CX + RX - 2;
  const d = `M${nums(x0, CY)}C${nums(x0 + 2, CY - rise * 0.9, CX - RX * 0.5, CY - RY * 0.55 - rise, CX, CY - RY * 0.55 - rise)}C${nums(CX + RX * 0.5, CY - RY * 0.55 - rise, x1 - 2, CY - rise * 0.9, x1, CY)}A${nums(RX - 2, RY - 1.5)} 0 0 1 ${nums(x0, CY)}Z`;
  return <path d={d} fill={k.rad(`hp${color.slice(1)}`, [
    [0, lit(color, 0.3)],
    [0.6, color],
    [1, dim(color, 0.35)],
  ], [0.4, 0.3, 0.8])} />;
}

function houseBowl(k: Kit, food: ReactNode) {
  return (
    <g>
      {shadow(k, CX, CY + RY + DEPTH, RX * 0.72, 3.4)}
      {bowl(k, CX, CY, RX, RY, DEPTH, food)}
    </g>
  );
}

/** Diced pieces as short round-capped strokes: a shadow, the piece, a lit edge. Cheap and convincing. */
function dice(k: Kit, where: readonly (readonly [number, number])[], color: string, size = 3.4) {
  const pts = where.map(([x, y]) => {
    const a = k.rng.next() * Math.PI;
    const l = size * 0.12;
    return [x, y, Math.cos(a) * l, Math.sin(a) * l] as const;
  });
  return (
    <g strokeLinecap="square" strokeLinejoin="round" fill="none">
      <path d={dashes(pts.map(([x, y, dx, dy]) => [x + 0.4, y + 0.7, dx, dy]))} stroke="#2B160A" strokeOpacity={0.25} strokeWidth={size} />
      <path d={dashes(pts)} stroke={color} strokeWidth={size} />
      <path d={dashes(pts.map(([x, y, dx, dy]) => [x - size * 0.18, y - size * 0.2, dx * 0.6, dy * 0.6]))} stroke={lit(color, 0.45)} strokeWidth={size * 0.35} />
    </g>
  );
}

/** Round pieces (chickpeas, olives, falafel…), each lit as a little sphere. */
function balls(k: Kit, pts: readonly (readonly [number, number])[], r: number, color: string, depth = 0.4) {
  return (
    <g>
      <g fill="#2B160A" opacity={0.22}>
        {pts.map(([x, y], i) => (
          <ellipse key={i} cx={r1(x + 0.5)} cy={r1(y + 0.9)} rx={r} ry={r1(r * 0.86)} />
        ))}
      </g>
      <g fill={k.dome(color, depth)}>
        {pts.map(([x, y], i) => (
          <ellipse key={i} cx={r1(x)} cy={r1(y)} rx={r} ry={r1(r * 0.86)} />
        ))}
      </g>
    </g>
  );
}

function greens(k: Kit, where: readonly (readonly [number, number])[], color: string, len = 13, w = 5, key?: string) {
  const list: Leaf[] = where.map(([x, y]) => [x, y, len * (0.8 + k.rng.next() * 0.4), w, -170 + k.rng.next() * 160]);
  return leaves(k, list, color, { key });
}

function drizzle(x0: number, y0: number, x1: number, y1: number, n: number, amp: number, color: string, width = 1.1) {
  let d = `M${nums(x0, y0)}`;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    d += `Q${nums(x0 + (x1 - x0) * (t - 0.5 / n), y0 + (y1 - y0) * (t - 0.5 / n) + (i % 2 ? -amp : amp), x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)}`;
  }
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke="#3A1606" strokeOpacity={0.15} strokeWidth={width + 0.6} transform="translate(.3 .6)" />
      <path d={d} stroke={color} strokeWidth={width} />
    </g>
  );
}

function croutons(k: Kit, pts: readonly (readonly [number, number])[]) {
  return (
    <g fill={k.lin("crt", [
      [0, "#FCE3A8"],
      [0.5, "#E5A64F"],
      [1, "#A7651F"],
    ])} stroke="#9A5A1A" strokeOpacity={0.3} strokeWidth={0.4}>
      {pts.map(([x, y], i) => (
        <rect key={i} x={r1(x - 3.4)} y={r1(y - 2.9)} width={6.8} height={5.8} rx={1.4} transform={`rotate(${Math.round(k.rng.next() * 60 - 30)} ${r1(x)} ${r1(y)})`} />
      ))}
    </g>
  );
}

function shavings(k: Kit, n: number, area: Area) {
  const ds = at(k, n, area, 7).map(([x, y]) => {
    const f = frame(x, y, k.rng.next() * 180, 1.2);
    const P = (u: number, v: number) => nums(...f(u, v));
    return `M${P(-3.4, -1)}L${P(3, -1.6)}L${P(3.6, 0.8)}L${P(-2.8, 1.6)}Z`;
  });
  return <path d={ds.join("")} fill="#FFF8E4" stroke="#E7D3A4" strokeWidth={0.4} strokeLinejoin="round" />;
}

/** Wedges / half-moons (tomato, cucumber, avocado) with a lighter cut face. */
function crescents(k: Kit, pts: readonly (readonly [number, number])[], r: number, skin: string, flesh: string, key: string, spin = 360) {
  const ds = pts.map(([x, y]) => {
    const f = frame(x, y, -spin / 2 + k.rng.next() * spin, r / 5);
    const P = (u: number, v: number) => nums(...f(u, v));
    return { outer: `M${P(-5, 0)}A5 3.8 0 0 0 ${P(5, 0)}Z`, inner: `M${P(-3.9, 0.2)}A3.9 2.6 0 0 0 ${P(3.9, 0.2)}Z` };
  });
  return (
    <g>
      <path d={ds.map((d) => d.outer).join("")} fill={k.shade(skin, 0.3)} />
      <path d={ds.map((d) => d.inner).join("")} fill={k.lin(`cr${key}`, [
        [0, lit(flesh, 0.45)],
        [1, flesh],
      ])} />
    </g>
  );
}

export const bowls: Record<string, Recipe> = {
  "caesar-salad": (k) =>
    houseBowl(k, (
      <>
        {heap(k, "#4F7E2C", 13)}
        {greens(k, onHeap(k, 12, 13, 6, [0, 0.7]), "#6DA43E", 19, 7, "rom")}
        {greens(k, onHeap(k, 12, 13, 6, [0.2, 1]), "#A3CE6C", 17, 6.4, "rom2")}
        {croutons(k, onHeap(k, 6, 13, 9, [0.1, 0.6], 0.7))}
        {shavings(k, 6, [CX, CY - 12, RX - 14, 7])}
        {drizzle(CX - 22, CY - 15, CX + 20, CY - 8, 6, 3, "#FBF1D6", 1.3)}
        {flecks(k, 20, CX, CY - 10, RX - 10, 9, "#2A2220", 0.8)}
      </>
    )),
  "shirazi-salad": (k) =>
    houseBowl(k, (
      <>
        {heap(k, "#9DBB6C", 9)}
        {dice(k, onHeap(k, 44, 9, 2.6, [0, 1], 0.92), "#C9E09A", 3)}
        {dice(k, onHeap(k, 30, 9, 3, [0, 1], 0.92), "#5E9A3A", 3)}
        {dice(k, onHeap(k, 34, 9, 3, [0, 1], 0.92), "#E2432C", 3.2)}
        {dice(k, onHeap(k, 14, 9, 3, [0, 1], 0.9), "#EBD3F0", 2.4)}
        {flecks(k, 34, TOP[0], TOP[1], TOP[2], TOP[3], "#3F5E22", 0.8, 0.9, 0.6)}
        {gloss(k, [[CX - 12, CY - 15, 8, 2.2]], 0.55)}
      </>
    )),
  "greek-salad": (k) =>
    houseBowl(k, (
      <>
        {heap(k, "#5E8E36", 11)}
        {greens(k, onHeap(k, 16, 11, 5), "#6FA83E", 15, 6, "gr")}
        {crescents(k, onHeap(k, 9, 11, 8, [0.1, 1]), 6.6, "#D9361F", "#F27050", "tom", 120)}
        {crescents(k, onHeap(k, 8, 11, 8, [0.1, 1]), 5.8, "#3F7A2A", "#E2EEC0", "cuc", 120)}
        {balls(k, onHeap(k, 8, 11, 6, [0.1, 0.95]), 2.9, "#4A2A3A", 0.5)}
        <path d={onHeap(k, 3, 11, 9, [0.2, 0.8]).map(([x, y]) => `M${nums(x - 4.4, y)}a4.4 2.8 0 1 0 8.8 0a4.4 2.8 0 1 0-8.8 0`).join("")} fill="none" stroke="#A34D8E" strokeWidth={1.2} />
        <path d="M37 31L57 27L62 35L42 39Z" fill="#3A1606" opacity={0.2} transform="translate(.6 1.6)" />
        <path d="M37 31L42 39L42 42L37 34Z" fill="#E6D9BE" />
        <path d="M42 39L62 35L62 38L42 42Z" fill="#F1E9D8" />
        <path d="M37 31L57 27L62 35L42 39Z" fill={k.lin("feta", [
          [0, "#FFFFFF"],
          [1, "#F3ECDD"],
        ])} />
        {flecks(k, 14, 49.5, 33, 10, 3.5, "#5E7A2E", 0.9, 1, 0.5)}
      </>
    )),
  "quinoa-power-bowl": (k) =>
    houseBowl(k, (
      <>
        {heap(k, "#C8A96E", 10)}
        <path d={dashes(onHeap(k, 70, 10, 1.6, [0, 1], 0.9).map(([x, y]) => [x, y, 0.5, 0.2]))} stroke="#F4E2BC" strokeWidth={1.2} strokeLinecap="round" />
        <path d={dashes(onHeap(k, 40, 10, 2, [0, 1], 0.9).map(([x, y]) => [x, y, 0.4, 0.2]))} stroke="#A07C44" strokeWidth={1} strokeLinecap="round" />
        {greens(k, byY(scatter(k.rng, 7, CX + 18, CY - 14, 10, 5, 4)), "#3F7F2E", 12, 4.6, "kale")}
        <path d={dashes(at(k, 14, [CX - 20, CY - 13, 7, 4], 1).map(([x, y]) => [x, y, 3, -1.2]))} stroke="#8E3A7A" strokeWidth={1.1} strokeLinecap="round" />
        {balls(k, at(k, 11, [CX + 14, CY - 3, 11, 5], 3.8), 2.4, "#E2A24A", 0.45)}
        {crescents(k, [[CX - 19, CY - 2], [CX - 11, CY], [CX - 3, CY + 1]], 7.4, "#3E6B22", "#CFE27E", "avo", 30)}
        {drizzle(CX - 22, CY - 17, CX + 20, CY - 7, 7, 2.6, "#F6E7C8", 1.1)}
      </>
    )),
  "teriyaki-chicken-bowl": (k) =>
    houseBowl(k, (
      <>
        {heap(k, "#F2EBDD", 11)}
        <path d={dashes(onHeap(k, 44, 11, 2.6, [0, 1], 0.9).map(([x, y]) => {
          const a = k.rng.next() * 3;
          return [x, y, Math.cos(a) * 1.3, Math.sin(a) * 0.6] as const;
        }))} stroke="#D6C9AE" strokeOpacity={0.7} strokeWidth={0.9} strokeLinecap="round" />
        <path d={dashes(onHeap(k, 30, 11, 3, [0, 0.6], 0.8).map(([x, y]) => [x, y, 1.2, 0.4]))} stroke="#FFFFFF" strokeWidth={1} strokeLinecap="round" />
        <g>
          {at(k, 8, [CX + 5, CY - 14, 15, 6], 7.5).map(([x, y], i) => (
            <path key={i} d={blob(k.rng, x, y, 5.4, 4.2, 6, 0.3, k.rng.next() * 3)} fill={k.rad("teri", [
              [0, "#D88A45"],
              [0.5, "#99461A"],
              [1, "#4E1E08"],
            ])} />
          ))}
        </g>
        {gloss(k, at(k, 6, [CX + 5, CY - 16, 14, 5], 4).map(([x, y]) => [x - 1, y - 1, 2.2, 0.8] as const), 0.85)}
        <path d={dashes(at(k, 12, [CX - 20, CY - 7, 7, 4], 1).map(([x, y]) => [x, y, 5, -1.6]))} stroke="#F08A2E" strokeWidth={1.3} strokeLinecap="round" />
        {balls(k, at(k, 5, [CX + 13, CY - 2, 9, 3], 4), 2, "#7FB848", 0.35)}
        <g fill="none" stroke="#4E9A32" strokeWidth={1}>
          {at(k, 9, TOP, 4).map(([x, y], i) => (
            <ellipse key={i} cx={r1(x)} cy={r1(y)} rx={1.5} ry={1.1} />
          ))}
        </g>
        <path d={dashes(at(k, 20, [CX + 4, CY - 14, 17, 6], 1).map(([x, y]) => [x, y, 0.9, 0.3]))} stroke="#FFF6E0" strokeWidth={0.8} strokeLinecap="round" />
      </>
    )),
  "falafel-bowl": (k) =>
    houseBowl(k, (
      <>
        {heap(k, "#3F6E26", 10)}
        {flatbread(k, CX + 13, CY - 22, 14, 6.5, -16)}
        {greens(k, onHeap(k, 16, 10, 6), "#5AA33E", 13, 5, "fg")}
        <path d={blob(k.rng, CX + 11, CY - 7, 14, 7, 10, 0.08)} fill={k.rad("hum", [
          [0, "#FCEFD0"],
          [0.7, "#E8CB92"],
          [1, "#C99E5E"],
        ])} />
        <path d={`M${nums(CX + 3, CY - 7)}q7-5 14 0q-5 5-10 1`} fill="none" stroke="#C49A5B" strokeWidth={0.8} />
        {flecks(k, 12, CX + 11, CY - 7, 8, 3, "#C2341C", 1.1, 0.8)}
        <ellipse cx={CX + 12} cy={CY - 7} rx={3.2} ry={1.4} fill="#D9B53A" opacity={0.75} />
        {balls(k, [[CX - 12, CY - 9], [CX - 4, CY - 5], [CX - 16, CY - 1], [CX - 6, CY + 2]], 5, "#7B5A2C", 0.55)}
        {flecks(k, 26, CX - 10, CY - 4, 10, 6, "#C99D5A", 1.2, 0.6)}
        <path d={dashes([[CX + 16, CY + 1, 6, -2], [CX + 19, CY + 3, 6, -1.6]])} stroke="#D9649A" strokeWidth={2.4} strokeLinecap="round" />
        {crescents(k, [[CX + 8, CY + 2]], 4.6, "#4E7F2E", "#D7E6A6", "pk", 40)}
      </>
    )),
};
