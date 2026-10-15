/**
 * Sides & starters at ~35°: fries in the house kraft cone, loaded fries and onion rings on the plate, glossy
 * wings with celery and a dip, and the two Persian eggplant dips in shallow bowls with warm bread.
 */
import type { ReactNode } from "react";
import { type Kit, blob, dashes, dim, lit, nums, r1, scatter } from "./kit";
import { flatbread, flecks, frame, gloss, leaves } from "./parts";
import type { Recipe } from "./recipes";
import { GOLD, bowl, plate, shadow } from "./ware";

type Fry = readonly [x: number, y: number, len: number, deg: number];

/** Fries as stacked strokes: a shadowed side, the golden body, a lit edge, browned tips. */
export function fries(k: Kit, list: readonly Fry[], w = 3.8) {
  const seg = (f: Fry, from: number, to: number, off = 0) => {
    const [x, y, len, deg] = f;
    const a = (deg * Math.PI) / 180;
    const nx = -Math.sin(a) * off;
    const ny = Math.cos(a) * off;
    return `M${nums(x + Math.cos(a) * len * from + nx, y + Math.sin(a) * len * from + ny)}L${nums(x + Math.cos(a) * len * to + nx, y + Math.sin(a) * len * to + ny)}`;
  };
  return (
    <g fill="none" strokeLinecap="butt">
      <path d={list.map((f) => seg(f, 0, 1)).join("")} stroke="#B76E1E" strokeWidth={w + 0.8} />
      <path d={list.map((f) => seg(f, 0, 0.99)).join("")} stroke={k.lin("fry", [
        [0, "#FCE29C"],
        [1, "#F0B655"],
      ])} strokeWidth={w} />
      <path d={list.map((f) => seg(f, 0.9, 1)).join("")} stroke="#D08A3A" strokeOpacity={0.55} strokeWidth={w} />
      <path d={list.map((f) => seg(f, 0.05, 0.85, -w * 0.28)).join("")} stroke="#FFF1C6" strokeOpacity={0.8} strokeWidth={w * 0.25} />
    </g>
  );
}

/** The house kraft-paper cone, opening ellipse at (cx, top). Contents go between its back wall and its front. */
function cone(k: Kit, cx: number, top: number, contents: ReactNode) {
  const rx = 17.5;
  const ry = 6.2;
  const bottom = 86;
  const front = `M${nums(cx - rx, top)}A${nums(rx, ry)} 0 0 0 ${nums(cx + rx, top)}L${nums(cx + 6.5, bottom - 1)}Q${nums(cx, bottom + 2, cx - 6.5, bottom - 1)}Z`;
  return (
    <g>
      {shadow(k, cx, bottom + 1, 13, 2.6)}
      <ellipse cx={cx} cy={top} rx={rx} ry={ry} fill="#8C6033" />
      {contents}
      <path d={front} fill={k.lin("kraft", [
        [0, "#E8C690"],
        [0.45, "#D2A468"],
        [1, "#9E7040"],
      ], [0, 0.3, 1, 0.5])} />
      <path d={`M${nums(cx - 9, top + 6)}L${nums(cx - 3, bottom - 2)}M${nums(cx + 4, top + 6.4)}L${nums(cx + 2.4, bottom - 2)}`} stroke="#8E6234" strokeOpacity={0.35} strokeWidth={0.6} />
      <path d={`M${nums(cx - 7, top + 6.2)}L${nums(cx - 1.5, bottom - 2)}`} stroke="#FFF1D6" strokeOpacity={0.45} strokeWidth={0.8} />
      <path d={`M${nums(cx + 12, top + 4.4)}L${nums(cx + 5, bottom - 6)}`} stroke="#7E5428" strokeOpacity={0.4} strokeWidth={1} />
      <path d={`M${nums(cx - rx, top)}A${nums(rx, ry)} 0 0 0 ${nums(cx + rx, top)}`} fill="none" stroke="#F2D9AE" strokeWidth={1.1} />
    </g>
  );
}

function ramekin(k: Kit, cx: number, cy: number, r: number, sauce: string, flecked?: string) {
  return (
    <g>
      <ellipse cx={cx} cy={r1(cy + r * 0.55)} rx={r} ry={r1(r * 0.5)} fill="#D9CCB9" />
      <path d={`M${nums(cx - r, cy)}V${nums(cy + r * 0.45)}A${nums(r, r * 0.5)} 0 0 0 ${nums(cx + r, cy + r * 0.45)}V${nums(cy)}Z`} fill={k.lin("ram", [
        [0, "#FFFDF8"],
        [1, "#E2D6C4"],
      ], [0, 0, 1, 0.3])} />
      <ellipse cx={cx} cy={cy} rx={r} ry={r1(r * 0.5)} fill="#F4EEE4" stroke={GOLD} strokeWidth={0.45} />
      <ellipse cx={cx} cy={r1(cy + 0.3)} rx={r1(r - 1.3)} ry={r1(r * 0.5 - 1)} fill={k.rad(`sau${sauce.slice(1)}`, [
        [0, lit(sauce, 0.5)],
        [1, sauce],
      ])} />
      {flecked ? flecks(k, 6, cx, cy + 0.3, r - 2.5, r * 0.3, flecked, 0.9) : null}
    </g>
  );
}

/** A shallow house bowl at 35° for dips. */
function dipBowl(k: Kit, food: ReactNode, bread = true) {
  return (
    <g>
      {shadow(k, 53, 79, 32, 3.4)}
      {bread ? flatbread(k, 32, 44, 18, 7.5, -28) : null}
      {bowl(k, 54, 62, 34, 17, 5, food, { foot: false })}
    </g>
  );
}

/** A thick dip heaped a little in the dish, with a soft swirl in its surface. */
function dip(k: Kit, key: string, stops: [string, string, string]) {
  return (
    <>
      <path d={`M24 62C25 52 40 48.5 54 48.5S83 52 84 62A30 14.6 0 0 1 24 62Z`} fill={k.rad(key, [
        [0, stops[0]],
        [0.6, stops[1]],
        [1, stops[2]],
      ], [0.42, 0.3, 0.8])} />
      <path d="M33 58q10-6 21-5t20 4M36 64q9-4 18-3t16 3" fill="none" stroke="#FFFFFF" strokeOpacity={0.18} strokeWidth={1.4} strokeLinecap="round" />
      <path d="M34 60q10-6 21-5t20 4" fill="none" stroke="#2B160A" strokeOpacity={0.14} strokeWidth={1.2} strokeLinecap="round" transform="translate(0 1.6)" />
    </>
  );
}

/** Fries packed in the cone: back row first, fanning out from the middle. */
function coneFries(k: Kit): Fry[] {
  return Array.from({ length: 16 }, (_, i) => {
    const u = (i % 8) / 7 - 0.5 + (k.rng.next() - 0.5) * 0.08;
    const back = i < 8;
    return [50 + u * 26, (back ? 47 : 51) + k.rng.next() * 2, (back ? 31 : 25) + k.rng.next() * 8, -90 + u * 40 + (k.rng.next() - 0.5) * 12] as const;
  });
}

export const sides: Record<string, Recipe> = {
  "truffle-fries": (k) =>
    cone(k, 50, 46, (
      <>
        {fries(k, coneFries(k), 4.3)}
        {flecks(k, 26, 51, 26, 14, 10, "#FFFBEA", 1.3)}
        {flecks(k, 18, 51, 26, 14, 10, "#3E8A33", 0.9, 1, 0.4)}
        {flecks(k, 8, 51, 28, 12, 9, "#2A2220", 0.6)}
      </>
    )),
  "loaded-fries": (k) => {
    const pile: Fry[] = Array.from({ length: 18 }, () => {
      const [x, y] = scatter(k.rng, 1, 50, 56, 22, 8)[0];
      return [x - 9, y, 18 + k.rng.next() * 6, -30 + k.rng.next() * 60] as const;
    }).sort((a, b) => a[1] - b[1]);
    return (
      <g>
        {shadow(k, 50, 80, 36, 3.6)}
        {plate(k, 50, 62, 40, 21, { well: 0.7 })}
        {fries(k, pile, 3.6)}
        <path d={`M28 52q8-6 14 0t14-1 14 2${"q-6 6-12 2t-12 2-12-1z"}`} fill={k.lin("chz", [
          [0, "#FFD36A"],
          [1, "#E9952A"],
        ])} />
        {[[34, 60], [57, 62], [66, 52]].map(([x, y], i) => (
          <path key={i} d={blob(k.rng, x, y, 6, 3, 8, 0.4)} fill="#F4AE3A" />
        ))}
        <g fill={k.rad("lbf", [
          [0, "#A54A33"],
          [1, "#4E180C"],
        ])}>
          {scatter(k.rng, 9, 50, 55, 18, 6, 4).map(([x, y], i) => (
            <path key={i} d={blob(k.rng, x, y, 2.2, 1.6, 5, 0.4)} />
          ))}
        </g>
        <g fill="#5DA03A" stroke="#2E6A1E" strokeWidth={0.5}>
          {scatter(k.rng, 5, 50, 54, 17, 6, 6).map(([x, y], i) => (
            <ellipse key={i} cx={r1(x)} cy={r1(y)} rx={2.6} ry={1.7} />
          ))}
        </g>
        {flecks(k, 14, 50, 54, 17, 6, "#3E8A33", 1, 1, 1.4)}
        {gloss(k, [[40, 51, 5, 1.2], [60, 52, 4, 1]], 0.8)}
      </g>
    );
  },
  "onion-rings": (k) => (
    <g>
      {shadow(k, 50, 80, 36, 3.6)}
      {plate(k, 50, 62, 40, 21, { well: 0.7 })}
      {ramekin(k, 73, 58, 8, "#F7EEDB", "#5E8A2E")}
      {[0, 1, 2, 3].map((i) => {
        const cx = 42 + (i % 2 ? 3 : -2) + i * 1.5;
        const cy = 66 - i * 6.5;
        const rx = 17 - i * 0.8;
        const ry = rx * 0.48;
        return (
          <g key={i}>
            <ellipse cx={r1(cx + 0.6)} cy={r1(cy + 2)} rx={rx} ry={r1(ry)} fill="none" stroke="#3A1606" strokeOpacity={0.25} strokeWidth={5.6} />
            <ellipse cx={r1(cx)} cy={r1(cy)} rx={rx} ry={r1(ry)} fill="none" stroke={k.lin("ring", [
              [0, "#FCDC93"],
              [0.5, "#E8A445"],
              [1, "#A9611E"],
            ])} strokeWidth={5.6} />
            <ellipse cx={r1(cx)} cy={r1(cy)} rx={rx} ry={r1(ry)} fill="none" stroke="#FFF0C4" strokeOpacity={0.75} strokeWidth={1.1} strokeDasharray="0.2 2.6" strokeLinecap="round" transform={`translate(-.6 -1.4)`} />
            <ellipse cx={r1(cx)} cy={r1(cy)} rx={rx} ry={r1(ry)} fill="none" stroke="#9A561C" strokeOpacity={0.5} strokeWidth={1} strokeDasharray="0.2 3.1" strokeLinecap="round" transform={`translate(.4 1.6)`} />
          </g>
        );
      })}
    </g>
  ),
  "chicken-wings": (k) => {
    const wings = [[34, 58, -20], [46, 54, 15], [58, 57, -10], [40, 66, 25], [54, 66, -25], [66, 64, 10], [48, 61, 0]] as const;
    return (
      <g>
        {shadow(k, 50, 80, 36, 3.6)}
        {plate(k, 50, 62, 40, 21, { well: 0.7 })}
        <path d="M70 70l16-12M72 72l16-11" stroke="#9CC46A" strokeWidth={3.2} strokeLinecap="round" />
        <path d="M70 70l16-12M72 72l16-11" stroke="#D9EBB8" strokeWidth={0.8} strokeLinecap="round" transform="translate(-.4 -.8)" />
        {ramekin(k, 76, 54, 7.4, "#F4F1E8", "#5B7FA6")}
        {wings.map(([x, y, deg], i) => {
          const f = frame(x, y, deg, 1);
          const P = (u: number, v: number) => nums(...f(u, v));
          const d = i % 2
            ? `M${P(-8, -2.6)}C${P(-6, -5.2)} ${P(-1, -4)} ${P(2, -3.6)}C${P(6, -4.6)} ${P(9, -3)} ${P(8.6, 0)}C${P(9, 3)} ${P(6, 4.4)} ${P(2, 3.6)}C${P(-1, 4)} ${P(-6, 5)} ${P(-8, 2.6)}C${P(-9.4, 1)} ${P(-9.4, -1)} ${P(-8, -2.6)}Z`
            : `M${P(-9, -1.1)}C${P(-10.6, -2.6)} ${P(-10.6, 2.6)} ${P(-9, 1.1)}L${P(-3, 1.6)}C${P(0, 5.4)} ${P(8, 5.6)} ${P(8.4, 0)}C${P(8, -5.6)} ${P(0, -5.4)} ${P(-3, -1.6)}Z`;
          return (
            <g key={i}>
              <path d={d} fill="#3A1606" opacity={0.25} transform="translate(.6 1.2)" />
              <path d={d} fill={k.rad("wng", [
                [0, "#FA9A58"],
                [0.45, "#DD5A2A"],
                [0.8, "#A9320F"],
                [1, "#6A1C07"],
              ], [0.42, 0.36, 0.7])} />
            </g>
          );
        })}
        {gloss(k, wings.map(([x, y]) => [x - 2, y - 2, 3, 1] as const), 0.9)}
        {flecks(k, 14, 50, 60, 16, 6, "#5A1A08", 1.4, 0.4)}
      </g>
    );
  },
  "mirza-ghasemi": (k) =>
    dipBowl(k, (
      <>
        {dip(k, "mirza", ["#E8A25A", "#C26E33", "#8E4A1E"])}
        {scatter(k.rng, 8, 54, 57, 19, 6, 6).map(([x, y], i) => (
          <path key={i} d={blob(k.rng, x, y, 3.8, 1.8, 6, 0.4)} fill="#F4C64E" opacity={0.9} />
        ))}
        {flecks(k, 18, 54, 57, 21, 7, "#C5341C", 1.7, 0.8)}
        {flecks(k, 14, 54, 57, 21, 7, "#6B3414", 1.4, 0.45)}
        <path d={dashes(scatter(k.rng, 7, 58, 54, 11, 4, 3).map(([x, y]) => [x, y, 1.7, -0.5]))} stroke="#F8E3A8" strokeWidth={1.7} strokeLinecap="round" />
        {leaves(k, [[66, 53, 7.5, 3, -30], [66, 53, 6.5, 2.8, 40], [66, 53, 6, 2.6, -110]], "#3F8F3A", { key: "mmint" })}
        {gloss(k, [[46, 52, 7, 1.4]], 0.6)}
      </>
    )),
  "kashk-bademjan": (k) => {
    let spiral = "M54 56.5";
    for (let i = 1; i <= 26; i++) {
      const a = i * 0.55;
      const r = 1.2 + i * 0.75;
      spiral += `L${nums(54 + Math.cos(a) * r, 56.5 + Math.sin(a) * r * 0.46)}`;
    }
    return dipBowl(k, (
      <>
        {dip(k, "kashk", ["#DDBA8E", "#B78A5A", "#835A34"])}
        <path d={spiral} fill="none" stroke="#FBF6EA" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        <path d={spiral} fill="none" stroke="#4E5A1E" strokeWidth={0.7} strokeLinecap="round" strokeLinejoin="round" transform="translate(1.6 1.1)" opacity={0.85} />
        <path d={dashes(scatter(k.rng, 14, 54, 55, 9, 3.6, 2).map(([x, y]) => {
          const a = k.rng.next() * 3;
          return [x, y, Math.cos(a) * 2.6, Math.sin(a) * 1.2] as const;
        }))} stroke="#B56A1A" strokeWidth={1.3} strokeLinecap="round" />
        <g fill={k.dome("#CDA570", 0.4)}>
          {scatter(k.rng, 5, 54, 55, 10, 3.6, 5).map(([x, y], i) => (
            <path key={i} d={blob(k.rng, x, y, 2.1, 1.6, 6, 0.45)} />
          ))}
        </g>
        {flecks(k, 10, 54, 57, 18, 6, "#2E4A16", 1, 0.8)}
      </>
    ));
  },
};

export { dim };
