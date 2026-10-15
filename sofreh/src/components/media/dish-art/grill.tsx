/**
 * Grill & kebab at ~45° on the house oval platter: saffron-capped chelo, charcoal-grilled tomato, and the
 * kebab itself — rippled koobideh logs, saffron joojeh chunks on a flat skewer, a wide barg strip, bone-in
 * lamb cutlets, a salmon fillet. The pieces are exported for the sofreh scene.
 */
import type { ReactNode } from "react";
import { type Kit, blob, nums, smooth } from "./kit";
import { flatbread, flecks, frame, gloss, grillMarks, grilledTomato, leaves, lemonWedge, riceDome, tahdig, type Leaf } from "./parts";
import type { Recipe } from "./recipes";
import { plate, shadow } from "./ware";

type P2 = readonly [number, number];

function axis(a: P2, b: P2) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  return { ux: dx / len, uy: dy / len, nx: -dy / len, ny: dx / len, len };
}

/** A path drawn with a soft offset shadow under it (pieces resting on the plate). */
function rest(d: string, fill: string, extra?: ReactNode, dy = 1.4) {
  return (
    <g>
      <path d={d} fill="#3A1606" opacity={0.22} transform={`translate(.6 ${dy})`} />
      <path d={d} fill={fill} />
      {extra}
    </g>
  );
}

/** An organic log between two points (koobideh, barg), sides sampled with a little wobble. */
function log(k: Kit, a: P2, b: P2, w: number, wobble = 0.5, n = 9) {
  const { ux, uy, nx, ny, len } = axis(a, b);
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const ww = w * (0.94 + k.rng.next() * 0.12) + (k.rng.next() - 0.5) * wobble;
    pts.push([a[0] + ux * len * t + nx * ww, a[1] + uy * len * t + ny * ww]);
  }
  pts.push([b[0] + ux * w * 0.9, b[1] + uy * w * 0.9]);
  for (let i = n; i >= 0; i--) {
    const t = i / n;
    const ww = w * (0.94 + k.rng.next() * 0.12) + (k.rng.next() - 0.5) * wobble;
    pts.push([a[0] + ux * len * t - nx * ww, a[1] + uy * len * t - ny * ww]);
  }
  pts.push([a[0] - ux * w * 0.9, a[1] - uy * w * 0.9]);
  return smooth(pts);
}

/** Koobideh: a hand-pressed minced-meat log with finger ripples and charcoal char. */
export function koobideh(k: Kit, a: P2, b: P2, w = 3.8) {
  const { ux, uy, nx, ny, len } = axis(a, b);
  const ripples: string[] = [];
  const ridges: string[] = [];
  const steps = Math.floor(len / 3.2);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const cx = a[0] + ux * len * t;
    const cy = a[1] + uy * len * t;
    ripples.push(`M${nums(cx + nx * w * 0.8, cy + ny * w * 0.8)}q${nums(ux * 1.4 - nx * w * 0.8, uy * 1.4 - ny * w * 0.8, -nx * w * 1.55, -ny * w * 1.55)}`);
    ridges.push(`M${nums(cx + ux * 1.3 + nx * w * 0.6, cy + uy * 1.3 + ny * w * 0.6)}q${nums(ux * 1.1 - nx * w * 0.6, uy * 1.1 - ny * w * 0.6, -nx * w * 1.1, -ny * w * 1.1)}`);
  }
  return rest(log(k, a, b, w), k.lin("koob", [
    [0, "#CF8A4E"],
    [0.35, "#A35C30"],
    [0.75, "#6E3317"],
    [1, "#46200D"],
  ], [0, 0, 0, 1]), (
    <>
      <path d={ripples.join("")} fill="none" stroke="#3B1A0A" strokeOpacity={0.5} strokeWidth={0.9} strokeLinecap="round" />
      <path d={ridges.join("")} fill="none" stroke="#F0BE88" strokeOpacity={0.32} strokeWidth={0.6} strokeLinecap="round" />
      {flecks(k, 7, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, len * 0.42, w * 0.6, "#2B1206", 1.8, 0.35)}
    </>
  ));
}

/** A flat steel skewer with its wide end. */
export function skewer(a: P2, b: P2) {
  const { ux, uy, nx, ny } = axis(a, b);
  return (
    <g strokeLinecap="round">
      <path d={`M${nums(...a)}L${nums(...b)}`} stroke="#8F8981" strokeWidth={1.6} />
      <path d={`M${nums(a[0] + nx * 0.35, a[1] + ny * 0.35)}L${nums(b[0] + nx * 0.35, b[1] + ny * 0.35)}`} stroke="#F4F1EC" strokeWidth={0.45} />
      <path d={`M${nums(a[0] - ux * 5 + nx * 1.7, a[1] - uy * 5 + ny * 1.7)}l${nums(ux * 5, uy * 5)}l${nums(-nx * 3.4, -ny * 3.4)}l${nums(-ux * 5, -uy * 5)}z`} fill="#BDB7B0" stroke="#8D867E" strokeWidth={0.4} />
    </g>
  );
}

/** Saffron joojeh: irregular chunks threaded on a skewer, charred on their edges. */
export function joojeh(k: Kit, a: P2, b: P2, n: number, size = 5.4) {
  const { ux, uy, len } = axis(a, b);
  const ds = Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n;
    return blob(k.rng, a[0] + ux * len * t + (k.rng.next() - 0.5), a[1] + uy * len * t + (k.rng.next() - 0.5) * 1.5, size * (0.9 + k.rng.next() * 0.25), size * (0.78 + k.rng.next() * 0.15), 6, 0.34, k.rng.next() * 3);
  });
  return (
    <g>
      {skewer([a[0] - ux * 4, a[1] - uy * 4], [b[0] + ux * 4, b[1] + uy * 4])}
      <path d={ds.join("")} fill="#3A1606" opacity={0.22} transform="translate(.6 1.5)" />
      <g fill={k.rad("joo", [
        [0, "#FFD983"],
        [0.4, "#F6A93C"],
        [0.75, "#DE7A1F"],
        [0.92, "#A44A12"],
        [1, "#6B2A0A"],
      ], [0.42, 0.36, 0.7])}>
        {ds.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      {flecks(k, n * 3, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + size * 0.2, len * 0.46, size * 0.55, "#4A1C07", 1.9, 0.45)}
      {flecks(k, n * 2, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - size * 0.35, len * 0.44, size * 0.3, "#FFF3D0", 1, 0.75, 0.8)}
    </g>
  );
}

/** A bone-in lamb cutlet: a teardrop of seared meat with a rim of fat, tapering into a clean rib bone. */
export function cutlet(k: Kit, x: number, y: number, deg: number, s = 1) {
  const f = frame(x, y, deg, s);
  const P = (u: number, v: number) => nums(...f(u, v));
  const meat = `M${P(-10, 0)}C${P(-10, -6.5)} ${P(-3, -7.5)} ${P(1, -5.2)}C${P(3.5, -3.6)} ${P(5, -2.4)} ${P(5.5, -1.6)}L${P(5.5, 1.6)}C${P(4.5, 3)} ${P(2, 5.6)} ${P(-2, 6.2)}C${P(-7, 6.8)} ${P(-10, 4)} ${P(-10, 0)}Z`;
  return (
    <g>
      <path d={`M${P(4, -1.4)}L${P(13.5, -1.1)}C${P(15, -3)} ${P(17.4, -2)} ${P(17.2, 0)}C${P(17.4, 2)} ${P(15, 3)} ${P(13.5, 1.1)}L${P(4, 1.4)}Z`} fill={k.lin("bone", [
        [0, "#FFFDF7"],
        [0.6, "#F1E6D2"],
        [1, "#C9B795"],
      ])} stroke="#B7A27C" strokeOpacity={0.5} strokeWidth={0.35} />
      {rest(meat, k.rad("chop", [
        [0, "#C47A4C"],
        [0.5, "#96492A"],
        [0.78, "#5E2610"],
        [0.88, "#B9824E"],
        [1, "#EED3A4"],
      ], [0.42, 0.45, 0.62]), <path d={`M${P(-7.5, -3.5)}L${P(-1, 4.5)}M${P(-4, -5)}L${P(2.4, 2.6)}`} stroke="#2E1206" strokeOpacity={0.5} strokeWidth={1.1} strokeLinecap="round" />, 1)}
    </g>
  );
}

function herbs(k: Kit, x: number, y: number, n = 5, color = "#3F8F3A") {
  const list: Leaf[] = Array.from({ length: n }, (_, i) => [x + (k.rng.next() - 0.5) * 4, y + (k.rng.next() - 0.5) * 3, 6 + k.rng.next() * 2, 2.6, -150 + i * (300 / n) + k.rng.next() * 20]);
  return leaves(k, list, color, { key: "herb" });
}

function onionRings(x: number, y: number) {
  const d = `M${nums(x - 4, y)}a4 2.4 0 1 0 8 0a4 2.4 0 1 0-8 0M${nums(x - 1.5, y + 2.6)}a3.4 2 0 1 0 6.8 0a3.4 2 0 1 0-6.8 0`;
  return (
    <g fill="none">
      <path d={d} stroke="#B65B9C" strokeWidth={1.2} />
      <path d={d} stroke="#F6E3F0" strokeWidth={0.4} />
    </g>
  );
}

/** A charred long green pepper. */
function greenPepper(k: Kit, a: P2, b: P2) {
  const { ux, uy, len } = axis(a, b);
  const pts: [number, number][] = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const w = 2.8 * Math.sin(Math.PI * (0.15 + t * 0.85)) + 0.4;
    pts.push([a[0] + ux * len * t - uy * w, a[1] + uy * len * t + ux * w]);
  }
  for (let i = 8; i >= 0; i--) {
    const t = i / 8;
    const w = 2.8 * Math.sin(Math.PI * (0.15 + t * 0.85)) + 0.4;
    pts.push([a[0] + ux * len * t + uy * w, a[1] + uy * len * t - ux * w]);
  }
  return (
    <g>
      {rest(smooth(pts), k.lin("gpep", [
        [0, "#9BCB60"],
        [0.45, "#55973A"],
        [1, "#24521A"],
      ], [0, 0, 0, 1]), (
        <>
          <ellipse cx={nums((a[0] + b[0]) / 2 + 2)} cy={nums((a[1] + b[1]) / 2 + 1)} rx={5} ry={1.6} fill="#1E2C0E" opacity={0.3} />
          <path d={`M${nums(a[0] + ux * len * 0.25, a[1] + uy * len * 0.25 - 1.6)}l${nums(ux * len * 0.5, uy * len * 0.5)}`} stroke="#E4F5C8" strokeOpacity={0.7} strokeWidth={0.6} strokeLinecap="round" />
        </>
      ), 1)}
      <path d={`M${nums(...a)}q${nums(-ux * 2, -uy * 2 - 1.5, -ux * 3.4, -uy * 3.4 - 1)}`} fill="none" stroke="#4F6B2A" strokeWidth={1.2} strokeLinecap="round" />
    </g>
  );
}

/** The house oval platter at 45° with its shadow. */
function platter(k: Kit, rx = 41, ry = 26, cy = 58) {
  return (
    <>
      {shadow(k, 50, cy + ry + 1.5, rx * 0.86, 4)}
      {plate(k, 50, cy, rx, ry, { well: 0.74 })}
    </>
  );
}

const sumac = (k: Kit, x: number, y: number, rx: number, ry: number) => flecks(k, 12, x, y, rx, ry, "#7E1D2A", 1, 0.8);

export const grill: Record<string, Recipe> = {
  koobideh: (k) => (
    <g>
      {platter(k)}
      {riceDome(k, 34, 55, 17, 17, 0.6)}
      {grilledTomato(k, 70, 46, 6.8)}
      {koobideh(k, [30, 66], [76, 57.5])}
      {koobideh(k, [27, 74.5], [77, 65])}
      {herbs(k, 83, 57, 4)}
      {sumac(k, 55, 70, 16, 4)}
    </g>
  ),
  "saffron-joojeh": (k) => (
    <g>
      {platter(k)}
      {riceDome(k, 33, 55, 17, 17, 0.6)}
      {grilledTomato(k, 70, 45, 6.6)}
      {lemonWedge(k, 79, 59, 9.5, -25)}
      {joojeh(k, [31, 71], [74, 59], 5, 5.8)}
      {herbs(k, 50, 50, 3)}
    </g>
  ),
  barg: (k) => (
    <g>
      {platter(k)}
      {riceDome(k, 64, 53, 17, 17, 0.6)}
      {grilledTomato(k, 30, 46, 6.4)}
      {rest(log(k, [18, 67], [68, 71], 7, 2.2, 14), k.lin("barg", [
        [0, "#5C2410"],
        [0.18, "#C47447"],
        [0.55, "#99482A"],
        [1, "#4C1E0C"],
      ], [0, 0, 0, 1]), (
        <>
          {grillMarks(23, 65.5, 63, 69.5, 7, 62, 10, 1.3, "#2E1206", 0.55)}
          {gloss(k, [[34, 66, 8, 1.2], [53, 68.5, 6, 1]], 0.55)}
        </>
      ), 1.8)}
      {onionRings(80, 64)}
      {sumac(k, 42, 69, 18, 3)}
    </g>
  ),
  "lamb-shishlik": (k) => (
    <g>
      {platter(k)}
      {riceDome(k, 31, 54, 16, 16, 0.6)}
      {grilledTomato(k, 48, 45, 5.8)}
      {greenPepper(k, [64, 46], [82, 52])}
      {cutlet(k, 44, 64, -38, 1)}
      {cutlet(k, 40, 72, -12, 1.05)}
      {cutlet(k, 60, 70, -24, 1)}
      {flecks(k, 10, 54, 66, 14, 4, "#F2A23A", 1.2, 0.8)}
    </g>
  ),
  "grilled-salmon": (k) => (
    <g>
      {platter(k)}
      {riceDome(k, 32, 54, 15, 15, 0.6)}
      {lemonWedge(k, 71, 46, 10.5, 15)}
      {rest(`M38 64Q37 58 45 57.5Q58 56.5 70 59Q77 61 76 66Q75 71 66 72Q52 73.5 43 71.5Q38 70 38 64Z`, k.lin("salm", [
        [0, "#F9B286"],
        [0.5, "#EC7F4F"],
        [1, "#B5482A"],
      ]), (
        <>
          <path d={[0, 1, 2, 3, 4].map((i) => `M${nums(44 + i * 6.2, 58.5)}q-3.2 6 .6 13`).join("")} fill="none" stroke="#FFE4D2" strokeOpacity={0.8} strokeWidth={0.8} />
          {grillMarks(46, 61.5, 68, 65.5, 5, 112, 10, 1.4, "#3B1508", 0.5)}
          <path d="M52 59l7.5-1.4 1.6 4.2-7.6 1.6z" fill={k.lin("butr", [
            [0, "#FFF4C2"],
            [1, "#E7C55C"],
          ])} />
          {flecks(k, 9, 57, 60, 5, 2, "#3F8F3A", 0.9, 1, 0.6)}
          {gloss(k, [[50, 60, 6, 1.2]], 0.6)}
        </>
      ), 1.6)}
      {herbs(k, 80, 62, 4, "#5A9A3A")}
    </g>
  ),
  "mixed-grill-platter": (k) => (
    <g>
      {platter(k, 44, 28, 58)}
      {flatbread(k, 64, 44.5, 16, 6, -8)}
      {riceDome(k, 29, 53, 15, 15, 0.6)}
      {tahdig(k, [[18, 66, 9, 6, -20], [26.5, 69, 9, 6, 8]])}
      {grilledTomato(k, 81, 53, 5.4)}
      {grilledTomato(k, 46, 46, 4.6)}
      {cutlet(k, 56, 56, -20, 0.9)}
      {koobideh(k, [40, 69], [81, 61], 3.4)}
      {joojeh(k, [40, 78.5], [72, 72], 4, 5)}
      {herbs(k, 87, 67, 3)}
    </g>
  ),
};
