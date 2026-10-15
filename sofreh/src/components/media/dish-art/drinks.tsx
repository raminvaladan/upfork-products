/**
 * Drinks at ~10° (near eye level) in clear glassware: each glass shape is chosen for the drink, the liquid is
 * clipped to the inside, condensation beads on the cold part, garnish sits on top.
 */
import type { ReactNode } from "react";
import { type Kit, dashes, dim, lit, nums, r1, scatter } from "./kit";
import { flecks, frame, gloss, leaves } from "./parts";
import type { Recipe } from "./recipes";
import { GOLD, type GlassShape, bubbles, glass, glassHalf, ice, shadow, steam } from "./ware";

/** The liquid: a body from `level` down, lit across, with a lighter surface ellipse. */
function liquid(k: Kit, g: GlassShape, level: number, stops: readonly [string, string, string], opacity = 1, key = stops[1].slice(1)) {
  const hw = glassHalf(g, level) - 1.1;
  return (
    <g opacity={opacity}>
      <rect x={r1(g.cx - g.wt - 4)} y={r1(level)} width={r1((g.wt + 4) * 2)} height={r1(g.bottom - level + 4)} fill={k.lin(`lq${key}`, [
        [0, stops[0]],
        [0.5, stops[1]],
        [1, stops[2]],
      ], [0, 0, 1, 0.25])} />
      <ellipse cx={g.cx} cy={level} rx={r1(hw)} ry={r1(hw * 0.14)} fill={lit(stops[1], 0.35)} />
    </g>
  );
}

function mintSprig(k: Kit, x: number, y: number, s = 1) {
  return leaves(k, [
    [x, y, 9 * s, 3.8 * s, -125],
    [x, y, 8.4 * s, 3.6 * s, -60],
    [x, y - 3 * s, 7 * s, 3 * s, -95],
    [x, y, 6.4 * s, 2.8 * s, -10],
  ], "#3E9A3F", { key: "mint" });
}

/** A citrus wheel seen almost edge-on on the rim, with its cut notch. */
function wheel(k: Kit, x: number, y: number, r: number, rind: string, flesh: string) {
  const segs = [0, 1, 2, 3, 4, 5].map((i) => {
    const a = (i * Math.PI) / 3;
    return [x, y, Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72] as const;
  });
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={k.shade(rind, 0.2)} />
      <circle cx={x} cy={y} r={r1(r * 0.82)} fill={k.rad(`wh${flesh.slice(1)}`, [
        [0, lit(flesh, 0.6)],
        [1, flesh],
      ], [0.5, 0.5, 0.5])} />
      <path d={dashes(segs)} stroke={lit(flesh, 0.75)} strokeWidth={0.5} />
    </g>
  );
}

function straw(x: number, top: number, bottom: number, lean: number, colors: [string, string]) {
  const d = `M${nums(x, top)}L${nums(x + lean, bottom)}`;
  return (
    <g strokeLinecap="round">
      <path d={d} stroke={colors[0]} strokeWidth={3} />
      <path d={d} stroke={colors[1]} strokeWidth={3} strokeDasharray="2.4 2.4" />
      <path d={d} stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={0.7} transform="translate(-.8 0)" />
    </g>
  );
}

function cubes(k: Kit, g: GlassShape, from: number, n: number, size = 9) {
  const list = Array.from({ length: n }, (_, i) => {
    const y = from + (i % 3) * size * 0.7 + k.rng.next() * 2;
    const hw = glassHalf(g, y) - size * 0.55;
    return [g.cx - hw + ((i * 0.618) % 1) * hw * 2, y, size * (0.85 + k.rng.next() * 0.2), Math.round(k.rng.next() * 40 - 20)] as const;
  });
  return ice(k, list);
}

const tall: GlassShape = { cx: 50, top: 17, bottom: 86, wt: 16, wb: 12.5 };

function cold(k: Kit, g: GlassShape, level: number, inside: ReactNode, garnish?: ReactNode, under?: ReactNode) {
  return (
    <g>
      {shadow(k, g.cx, g.bottom + 0.5, g.wb * 1.3, 2.4)}
      {under}
      {glass(k, g, inside, { level, cold: true })}
      {garnish}
    </g>
  );
}

export const drinks: Record<string, Recipe> = {
  "mint-doogh": (k) => {
    const g: GlassShape = { cx: 50, top: 18, bottom: 86, wt: 14, wb: 11.5 };
    return cold(k, g, 25, (
      <>
        {liquid(k, g, 25, ["#FBFCF6", "#EEF2E4", "#C9D2B6"])}
        <rect x={34} y={23} width={32} height={5} fill="#FFFFFF" opacity={0.85} />
        {flecks(k, 40, 50, 40, 10, 16, "#4E7A2E", 0.8, 0.75)}
        {flecks(k, 14, 50, 26, 10, 2, "#4E7A2E", 0.8, 0.9)}
      </>
    ), mintSprig(k, 50, 22, 1.15));
  },
  "fresh-lemonade": (k) => {
    const g = tall;
    return cold(k, g, 27, (
      <>
        {liquid(k, g, 27, ["#FFF6C4", "#F7DE72", "#D9B23A"], 0.95)}
        {cubes(k, g, 27, 5, 10)}
        {leaves(k, [[44, 58, 7, 3, -30], [56, 66, 7, 3, 200]], "#4FA046", { key: "lmint", rib: false })}
        <circle cx={47} cy={74} r={6} fill="none" stroke="#F2C73A" strokeWidth={1.2} opacity={0.6} />
        {bubbles(k, 50, 32, 82, 11, 10)}
      </>
    ), (
      <>
        {wheel(k, 64, 22, 7.5, "#F2C228", "#FBE27A")}
        {straw(38, 8, 60, 6, ["#FFFFFF", "#F0A53A"])}
        {mintSprig(k, 46, 20, 0.85)}
      </>
    ));
  },
  "iced-latte": (k) => {
    const g = tall;
    return cold(k, g, 24, (
      <>
        <rect x={30} y={24} width={40} height={66} fill={k.lin("lat", [
          [0, "#8A5634"],
          [0.22, "#B07A50"],
          [0.42, "#D9B48C"],
          [0.55, "#EFE0CB"],
          [1, "#F6EEE2"],
        ], [0, 0, 0, 1])} />
        <path d="M34 44q6 6 12 0t12 2 10-2M33 52q8 5 16 0t18 1" fill="none" stroke="#B88A60" strokeOpacity={0.5} strokeWidth={1.6} strokeLinecap="round" />
        <ellipse cx={50} cy={24} rx={14.6} ry={2.2} fill="#C6936A" />
        {cubes(k, g, 22, 5, 10)}
      </>
    ), straw(57, 6, 58, -3, ["#2A231D", "#2A231D"]));
  },
  "saffron-rose-tea": (k) => {
    const g: GlassShape = { cx: 50, top: 40, bottom: 78, wt: 11.5, wb: 9, belly: -2.6 };
    return (
      <g>
        {shadow(k, 50, 81.5, 24, 2.6)}
        <ellipse cx={50} cy={81} rx={23} ry={4.6} fill="#D8CCB9" />
        <ellipse cx={50} cy={79.6} rx={23} ry={4.6} fill={k.rad("sau", [
          [0, "#FFFEFA"],
          [1, "#E8DECF"],
        ])} stroke={GOLD} strokeWidth={0.5} />
        <ellipse cx={50} cy={79.4} rx={13} ry={2.6} fill="#EDE4D6" />
        {steam(50, 18, 18)}
        {glass(k, g, (
          <>
            {liquid(k, g, 45, ["#E07A2A", "#B8421A", "#7A1E0C"])}
            <ellipse cx={45} cy={60} rx={2.4} ry={9} fill="#FFC27A" opacity={0.35} />
          </>
        ), { level: 45 })}
        <path d="M58 30L54.5 70" stroke="#E9A22E" strokeWidth={2.6} strokeLinecap="round" />
        <path d="M58 30L56.6 45" stroke="#FFD27A" strokeWidth={3.6} strokeLinecap="round" />
        <path d={dashes([[57.5, 32, 0.4, 3], [56.9, 38, 0.3, 3]])} stroke="#FFF1C8" strokeWidth={0.9} strokeLinecap="round" />
        {leaves(k, [[44, 45, 5, 2.6, -170], [49, 46, 5, 2.6, -20], [46, 44.6, 4.4, 2.4, 80]], "#D9607E", { rib: false, key: "rose" })}
      </g>
    );
  },
  "mango-lassi": (k) => {
    const g: GlassShape = { cx: 50, top: 22, bottom: 86, wt: 13.5, wb: 11, belly: 3.2 };
    return cold(k, g, 26, (
      <>
        {liquid(k, g, 26, ["#FFD27A", "#F9A93A", "#DD7C1A"])}
        <rect x={34} y={24} width={32} height={4.5} fill="#FFE7B0" />
        {flecks(k, 12, 50, 26, 9, 1.4, "#7A4A22", 0.9, 0.9)}
        {flecks(k, 8, 50, 26, 9, 1.4, "#7DB040", 1.1, 1)}
      </>
    ), (
      <g>
        <path d="M60 18l7 3-3 6-7-2z" fill={k.lin("mng", [
          [0, "#FFD36E"],
          [1, "#EE9420"],
        ])} />
        {flecks(k, 6, 50, 23, 7, 1, "#7DB040", 1.3, 1)}
      </g>
    ));
  },
  "sparkling-water": (k) => {
    const g = tall;
    return cold(k, g, 25, (
      <>
        {liquid(k, g, 25, ["#F2FAFD", "#D6EAF3", "#A9CBDB"], 0.85)}
        {cubes(k, g, 25, 4, 10)}
        <circle cx={46} cy={66} r={6.6} fill="#9CCB5A" opacity={0.55} />
        <circle cx={46} cy={66} r={5.2} fill="#DDF0B2" opacity={0.6} />
        {bubbles(k, 50, 30, 84, 12, 34, "#FFFFFF")}
        {bubbles(k, 50, 30, 84, 12, 14, "#7FA8BC")}
      </>
    ), wheel(k, 63, 21, 7, "#7FB43A", "#CDE89A"));
  },
  cola: (k) => {
    const g: GlassShape = { cx: 50, top: 30, bottom: 86, wt: 17, wb: 14 };
    return cold(k, g, 35, (
      <>
        {liquid(k, g, 35, ["#6A2A14", "#3A150A", "#1A0804"])}
        <rect x={32} y={33} width={36} height={3.2} fill="#C79A72" opacity={0.85} />
        {cubes(k, g, 33, 5, 10)}
        {bubbles(k, 50, 40, 84, 13, 22, "#E9B48A")}
        <ellipse cx={42} cy={60} rx={3} ry={14} fill="#B4532A" opacity={0.25} />
      </>
    ), straw(58, 12, 64, -4, ["#FFFFFF", "#C2334D"]));
  },
};

export { dim, frame, gloss, scatter };
