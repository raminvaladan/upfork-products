/**
 * The drawing kit every dish shares: one gradient registry per <svg> (ids namespaced by the instance, only the
 * gradients a dish actually uses are written), seeded scatter (stable between server and client), and the warm
 * colour helpers that keep 46 dishes in one light: key light from the top-left, shadows that lean warm brown.
 */
import type { ReactElement } from "react";
import { mix } from "@/lib/color";
import { createRng, hashString, type Rng } from "@/lib/rng";

export type Stop = readonly [offset: number, color: string, opacity?: number];
/** x1 y1 x2 y2 for linear gradients (objectBoundingBox). */
export type Dir = readonly [number, number, number, number];
/** cx cy r (fx fy) for radial gradients (objectBoundingBox). */
export type Focus = readonly [number, number, number, number?, number?];

export type Kit = {
  rng: Rng;
  /** Small details (seeds, flecks, condensation) are drawn only when the art is shown at 64 px or more. */
  fine: boolean;
  lin: (key: string, stops: readonly Stop[], dir?: Dir) => string;
  rad: (key: string, stops: readonly Stop[], focus?: Focus) => string;
  /** A soft top-left lit fill for any shape of this colour. */
  shade: (color: string, depth?: number) => string;
  /** A rounded, dome-lit fill (spheres, mounds, buns). */
  dome: (color: string, depth?: number) => string;
  /** Soft white specular highlight (use on ellipses). */
  hl: () => string;
  /** Soft warm contact shadow (use on ellipses). */
  sh: () => string;
  /** A stable id (for clip paths) inside this svg. */
  id: (key: string) => string;
  defs: () => ReactElement[];
};

const WARM_DARK = "#2B160A";
const WARM_LIGHT = "#FFF9EE";

/** Lighter (t of the way to warm white). */
export const lit = (c: string, t: number) => mix(WARM_LIGHT, c, t);
/** Darker (t of the way to a warm, never grey, shadow). */
export const dim = (c: string, t: number) => mix(WARM_DARK, c, t);

export const r1 = (n: number) => Math.round(n * 10) / 10;

/** A number for path data: one decimal, no leading zero ("-.5"). */
export const fx = (n: number) => {
  const v = Math.round(n * 10) / 10;
  return (v === 0 ? "0" : String(v)).replace(/^(-?)0\./, "$1.");
};

/** Numbers joined the short way SVG allows: no space before "-", or before "." after a decimal. */
export function nums(...ns: number[]) {
  let out = "";
  let prevDot = false;
  for (const n of ns) {
    const t = fx(n);
    if (out && !(t[0] === "-" || (t[0] === "." && prevDot))) out += " ";
    out += t;
    prevDot = t.includes(".");
  }
  return out;
}

export const DIR_DOWN: Dir = [0.2, 0, 0.75, 1];
export const DIR_RIGHT: Dir = [0, 0.3, 1, 0.7];

export function createKit(prefix: string, seed: string, fine: boolean): Kit {
  const defs = new Map<string, ReactElement>();
  const ref = (key: string) => `url(#${prefix}${key})`;
  const kit: Kit = {
    rng: createRng(hashString(seed)),
    fine,
    lin(key, stops, dir = DIR_DOWN) {
      if (!defs.has(key)) {
        defs.set(
          key,
          <linearGradient key={key} id={prefix + key} x1={dir[0]} y1={dir[1]} x2={dir[2]} y2={dir[3]}>
            {stops.map(([o, c, a], i) => (
              <stop key={i} offset={o} stopColor={c} stopOpacity={a === undefined ? undefined : r1(a * 100) / 100} />
            ))}
          </linearGradient>,
        );
      }
      return ref(key);
    },
    rad(key, stops, focus = [0.38, 0.32, 0.78]) {
      if (!defs.has(key)) {
        defs.set(
          key,
          <radialGradient key={key} id={prefix + key} cx={focus[0]} cy={focus[1]} r={focus[2]} fx={focus[3]} fy={focus[4]}>
            {stops.map(([o, c, a], i) => (
              <stop key={i} offset={o} stopColor={c} stopOpacity={a === undefined ? undefined : r1(a * 100) / 100} />
            ))}
          </radialGradient>,
        );
      }
      return ref(key);
    },
    shade(color, depth = 0.32) {
      return kit.lin(`s${color.slice(1)}${Math.round(depth * 100)}`, [
        [0, lit(color, 0.22)],
        [0.55, color],
        [1, dim(color, depth)],
      ]);
    },
    dome(color, depth = 0.38) {
      return kit.rad(
        `d${color.slice(1)}${Math.round(depth * 100)}`,
        [
          [0, lit(color, 0.3)],
          [0.5, color],
          [1, dim(color, depth)],
        ],
        [0.36, 0.3, 0.82],
      );
    },
    hl() {
      return kit.rad("hl", [
        [0, "#FFFFFF", 0.85],
        [0.45, "#FFFFFF", 0.32],
        [1, "#FFFFFF", 0],
      ], [0.5, 0.5, 0.5]);
    },
    sh() {
      return kit.rad("sh", [
        [0, WARM_DARK, 0.36],
        [0.5, WARM_DARK, 0.16],
        [1, WARM_DARK, 0],
      ], [0.5, 0.5, 0.5]);
    },
    id: (key) => prefix + key,
    defs: () => [...defs.values()],
  };
  return kit;
}

/** Separate ellipses (each gets its own gradient box when the group's fill is a gradient). */
export function spots(pts: readonly (readonly [number, number, number, number?])[], fill: string, opacity?: number) {
  return (
    <g fill={fill} opacity={opacity}>
      {pts.map(([x, y, rx, ry], i) => (
        <ellipse key={i} cx={r1(x)} cy={r1(y)} rx={r1(rx)} ry={r1(ry ?? rx)} />
      ))}
    </g>
  );
}

/** "M x y" + "l dx dy" pairs joined: one path, many strokes (seeds, grains, flecks). Round caps make dots of zero-length ones. */
export function dashes(points: readonly (readonly [number, number, number, number])[]) {
  return points.map(([x, y, dx, dy]) => `M${nums(x, y)}l${nums(dx, dy)}`).join("");
}

/** Points scattered in an ellipse, nudged apart so they read as hand-placed, not random. */
export function scatter(rng: Rng, n: number, cx: number, cy: number, rx: number, ry: number, minGap = 0) {
  const out: [number, number][] = [];
  let guard = 0;
  while (out.length < n && guard++ < n * 30) {
    const a = rng.next() * Math.PI * 2;
    const d = Math.sqrt(rng.next());
    const x = cx + Math.cos(a) * rx * d;
    const y = cy + Math.sin(a) * ry * d;
    if (minGap > 0 && out.some(([px, py]) => (px - x) ** 2 + ((py - y) * (rx / ry)) ** 2 < minGap * minGap)) continue;
    out.push([x, y]);
  }
  return out;
}

/** A closed blob through n points around (cx, cy), smoothed with quadratic curves. Wobble 0–1. */
export function blob(rng: Rng, cx: number, cy: number, rx: number, ry: number, n = 7, wobble = 0.18, rot = 0) {
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2;
    const k = 1 - wobble / 2 + rng.next() * wobble;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return smooth(pts);
}

/** A smooth closed path through the midpoints of the given points. */
export function smooth(pts: readonly (readonly [number, number])[]) {
  const n = pts.length;
  const q = (v: number) => Math.round(v * 10) / 10;
  const mid = (i: number) => [q((pts[i % n][0] + pts[(i + 1) % n][0]) / 2), q((pts[i % n][1] + pts[(i + 1) % n][1]) / 2)];
  let [px, py] = mid(0);
  let d = `M${nums(px, py)}q`;
  for (let i = 1; i <= n; i++) {
    const c = pts[i % n];
    const m = mid(i);
    d += `${i > 1 && !(fx(q(c[0]) - px)[0] === "-") ? " " : ""}${nums(q(c[0]) - px, q(c[1]) - py, m[0] - px, m[1] - py)}`;
    [px, py] = m;
  }
  return `${d}z`;
}

/** An ellipse as a path (lets several ellipses share one <path>). */
export function ell(cx: number, cy: number, rx: number, ry: number) {
  const a = `a${nums(rx, ry)} 0 1 0 `;
  return `M${nums(cx - rx, cy)}${a}${fx(rx * 2)} 0${a}${fx(-rx * 2)} 0z`;
}
