/**
 * Whole pizzas, no plate, ~70° overhead: a hand-stretched crust (puffy rim with soft leopard char), a sauce,
 * melted cheese with browned blisters and a seeded topping scatter. `s` is the view squash, so the sofreh
 * scene can lay the same pizza flat.
 */
import type { ReactNode } from "react";
import { type Kit, blob, dim, lit, nums, r1, scatter, spots } from "./kit";
import { flecks, frame, leaves, type Leaf } from "./parts";
import { shadow } from "./ware";

export type PizzaFrame = { cx: number; cy: number; rx: number; ry: number; s: number };

export type PizzaSpec = {
  sauce: string;
  /** Cheese coverage 0 (no blanket: margherita) to 1. */
  cheese: number;
  cheeseColor?: string;
  /** Leopard char on the rim, 0–1.5. */
  char: number;
  blisters?: number;
  toppings: (k: Kit, p: PizzaFrame) => ReactNode;
};

/** Soft round spots that fade at the edge (char, browned cheese), each with its own gradient box. */
function softSpots(k: Kit, key: string, color: string, alpha: number, pts: readonly (readonly [number, number, number])[], s: number) {
  return spots(pts.map(([x, y, r]) => [x, y, r, r * s]), k.rad(key, [
    [0, color, alpha],
    [0.5, color, alpha * 0.6],
    [1, color, 0],
  ], [0.5, 0.5, 0.5]));
}

/**
 * Pieces that sit *on* the dish: each path gets its own shading, and all of them share one soft drop shadow.
 * The paths are written once and drawn twice through <use>.
 */
export function lifted(k: Kit, key: string, ds: readonly string[], fill: string, extra?: ReactNode, dy = 0.9) {
  const id = k.id(key);
  return (
    <g>
      <defs>
        <g id={id}>
          {ds.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      </defs>
      <use href={`#${id}`} fill="#3A1606" opacity={0.26} transform={`translate(.5 ${dy})`} />
      <use href={`#${id}`} fill={fill} />
      {extra}
    </g>
  );
}

export function pizza(k: Kit, spec: PizzaSpec, cx = 50, cy = 46.5, r = 40, s = 0.92, withShadow = true) {
  const ry = r * s;
  const inner = r * 0.8;
  const p: PizzaFrame = { cx, cy, rx: inner, ry: inner * s, s };
  const rim = scatter(k.rng, Math.round(spec.char * (k.fine ? 22 : 10)), cx, cy, r * 0.96, ry * 0.96)
    .filter(([x, y]) => ((x - cx) / r) ** 2 + ((y - cy) / ry) ** 2 > 0.7)
    .map(([x, y]) => [x, y, 1.2 + k.rng.next() * 2.2] as const);
  const blisters = scatter(k.rng, Math.round((spec.blisters ?? spec.cheese) * (k.fine ? 12 : 6)), cx, cy, inner * 0.84, inner * s * 0.84, 6).map(([x, y]) => [x, y, 2 + k.rng.next() * 2.4] as const);
  const cheese = spec.cheeseColor ?? "#F8E2A6";
  return (
    <g>
      {withShadow ? shadow(k, cx, cy + ry + 3, r * 0.9, 3.8) : null}
      <ellipse cx={cx} cy={r1(cy + 1.4 + (1 - s) * 12)} rx={r1(r * 0.985)} ry={r1(ry)} fill={k.lin("cside", [
        [0, "#C98940"],
        [1, "#8F521F"],
      ])} />
      <path d={blob(k.rng, cx, cy, r, ry, 22, 0.035)} fill={k.rad("crust", [
        [0, "#F9DEB0"],
        [0.66, "#F0C27E"],
        [0.84, "#DE9C50"],
        [1, "#B9732E"],
      ], [0.42, 0.38, 0.62])} />
      {softSpots(k, "char", "#3B1A0A", Math.min(0.9, 0.55 + spec.char * 0.25), rim, s)}
      {/* light catching the top of the puffy rim */}
      <path d={`M${nums(cx - r * 0.9, cy - ry * 0.05)}A${nums(r * 0.9, ry * 0.9)} 0 0 1 ${nums(cx + r * 0.25, cy - ry * 0.87)}`} fill="none" stroke="#FFF4DC" strokeOpacity={0.7} strokeWidth={1.6} strokeLinecap="round" />
      <ellipse cx={cx} cy={r1(cy + 0.8)} rx={r1(inner + 2.2)} ry={r1(inner * s + 2)} fill={k.rad("rimsh", [
        [0.82, "#6B3512", 0.42],
        [1, "#6B3512", 0],
      ], [0.5, 0.5, 0.5])} />
      <path d={blob(k.rng, cx, cy, inner, inner * s, 18, 0.07)} fill={k.rad(`sc${spec.sauce.slice(1)}`, [
        [0, lit(spec.sauce, 0.16)],
        [0.7, spec.sauce],
        [1, dim(spec.sauce, 0.32)],
      ], [0.42, 0.38, 0.7])} />
      {spec.cheese > 0 ? (
        <path d={blob(k.rng, cx, cy, inner * (0.8 + spec.cheese * 0.16), inner * s * (0.8 + spec.cheese * 0.16), 24, 0.16)} fill={k.rad(`ch${cheese.slice(1)}`, [
          [0, lit(cheese, 0.55)],
          [0.65, cheese],
          [1, dim(cheese, 0.1)],
        ], [0.4, 0.36, 0.72])} />
      ) : null}
      {blisters.length ? softSpots(k, "blis", "#B86A1E", 0.55, blisters, s) : null}
      {spec.toppings(k, p)}
      <ellipse cx={r1(cx - inner * 0.42)} cy={r1(cy - inner * s * 0.38)} rx={r1(inner * 0.3)} ry={r1(inner * s * 0.12)} fill={k.hl()} opacity={0.45} transform={`rotate(-28 ${r1(cx - inner * 0.42)} ${r1(cy - inner * s * 0.38)})`} />
    </g>
  );
}

const basil = (k: Kit, p: PizzaFrame, n: number, size = 11) => {
  const list: Leaf[] = scatter(k.rng, n, p.cx, p.cy, p.rx * 0.66, p.ry * 0.66, 13).map(([x, y]) => [x, y, size * (0.8 + k.rng.next() * 0.4), size * 0.44, k.rng.next() * 360]);
  return leaves(k, list, "#3A8C33", { key: "basil" });
};

const at = (k: Kit, p: PizzaFrame, n: number, spread: number, gap: number) => scatter(k.rng, n, p.cx, p.cy, p.rx * spread, p.ry * spread, gap);

/** A shape drawn in a local frame (u, v) placed at (x, y), turned `deg`, scaled `sc`. */
const local = (x: number, y: number, deg: number, sc: number) => {
  const f = frame(x, y, deg, sc);
  return (u: number, v: number) => nums(...f(u, v));
};

export const pizzas: Record<string, PizzaSpec> = {
  margherita: {
    sauce: "#CB2F1A",
    cheese: 0,
    char: 1.4,
    toppings: (k, p) => (
      <>
        {lifted(k, "mz", at(k, p, 6, 0.62, 13).map(([x, y]) => blob(k.rng, x, y, 7.2, 6.2 * p.s, 9, 0.32)), k.rad("mozz", [
          [0, "#FFFFFF"],
          [0.62, "#FCF5E6"],
          [0.9, "#F0D9A6"],
          [1, "#DDB06A"],
        ]))}
        {flecks(k, 12, p.cx, p.cy, p.rx * 0.82, p.ry * 0.82, "#FFB347", 1.6, 0.55)}
        {basil(k, p, 5)}
      </>
    ),
  },
  "pepperoni-hot-honey": {
    sauce: "#C2381E",
    cheese: 0.92,
    char: 0.9,
    toppings: (k, p) => {
      const cups = at(k, p, 11, 0.8, 10.5);
      const f = frame(p.cx, p.cy, -14);
      const P = (u: number, v: number) => nums(...f(u * p.rx, v * p.ry));
      const honey = `M${P(-0.78, -0.3)}C${P(-0.3, -0.75)} ${P(-0.1, 0.1)} ${P(0.3, -0.35)}S${P(0.6, -0.05)} ${P(0.78, 0.05)}M${P(-0.7, 0.3)}C${P(-0.3, -0.05)} ${P(0, 0.75)} ${P(0.35, 0.3)}S${P(0.65, 0.45)} ${P(0.7, 0.55)}`;
      return (
        <>
          <g transform="translate(.5 .9)">{spots(cups.map(([x, y]) => [x, y, 5.3, 5.1 * p.s]), "#3A1606", 0.26)}</g>
          {spots(cups.map(([x, y]) => [x, y, 5.3, 5.1 * p.s]), k.rad("pep", [
            [0, "#8F1F10"],
            [0.5, "#BF3A20"],
            [0.78, "#D04A2A"],
            [0.92, "#8A2410"],
            [1, "#5A1608"],
          ], [0.5, 0.5, 0.5]))}
          <path d={cups.map(([x, y]) => `M${nums(x - 3, y - 1.6 * p.s)}q2-2.2 4.4-.8`).join("")} fill="none" stroke="#FFD2BA" strokeOpacity={0.8} strokeWidth={0.9} strokeLinecap="round" />
          <path d={honey} fill="none" stroke="#B86A0E" strokeOpacity={0.35} strokeWidth={1.7} strokeLinecap="round" transform="translate(.3 .6)" />
          <path d={honey} fill="none" stroke="#F0A830" strokeWidth={1.3} strokeLinecap="round" />
          <path d={honey} fill="none" stroke="#FFE3A3" strokeWidth={0.4} strokeLinecap="round" />
          {flecks(k, 18, p.cx, p.cy, p.rx * 0.8, p.ry * 0.8, "#A3200E", 1, 1, 0.6)}
        </>
      );
    },
  },
  "truffle-funghi": {
    sauce: "#EAD7B0",
    cheese: 0.8,
    cheeseColor: "#F7EACB",
    char: 1,
    blisters: 0.5,
    toppings: (k, p) => {
      const mush = at(k, p, 7, 0.68, 13).map(([x, y]) => {
        const P = local(x, y, k.rng.next() * 360, 1.45);
        return `M${P(-4, 0)}Q${P(-4.2, -4.6)} ${P(0, -4.6)}Q${P(4.2, -4.6)} ${P(4, 0)}Q${P(2, 0.6)} ${P(1.4, 0.5)}L${P(1.3, 3.6)}Q${P(0, 4.2)} ${P(-1.3, 3.6)}L${P(-1.4, 0.5)}Q${P(-2, 0.6)} ${P(-4, 0)}Z`;
      });
      const truffle = at(k, p, 6, 0.74, 10);
      return (
        <>
          {lifted(k, "mu", mush, k.lin("mush", [
            [0, "#E9CDA6"],
            [0.5, "#C29467"],
            [1, "#7E5230"],
          ]))}
          {lifted(k, "tr", truffle.map(([x, y]) => blob(k.rng, x, y, 4.2, 3.9 * p.s, 7, 0.15)), k.rad("truf", [
            [0, "#73513C"],
            [1, "#2E1D14"],
          ]), <path d={truffle.map(([x, y]) => `M${nums(x - 2.8, y)}q1.5-1.4 2.6 0t2.8-.2M${nums(x - 1.5, y + 1.8)}q1.4-1 2.8 0`).join("")} fill="none" stroke="#B89478" strokeOpacity={0.75} strokeWidth={0.35} />)}
          {flecks(k, 8, p.cx, p.cy, p.rx * 0.72, p.ry * 0.72, "#FFF9EA", 1.6, 1, 3)}
          {flecks(k, 22, p.cx, p.cy, p.rx * 0.82, p.ry * 0.82, "#4F7A2E", 0.9, 1, 0.6)}
        </>
      );
    },
  },
  "bbq-chicken-pizza": {
    sauce: "#7E2C14",
    cheese: 0.62,
    cheeseColor: "#F6DC98",
    char: 1,
    toppings: (k, p) => {
      const chunks = at(k, p, 9, 0.74, 10).map(([x, y]) => blob(k.rng, x, y, 4.6, 3.7 * p.s, 6, 0.38));
      const onions = at(k, p, 7, 0.76, 6).map(([x, y]) => {
        const a = k.rng.next() * 6;
        return `M${nums(x + Math.cos(a) * 5, y + Math.sin(a) * 4)}A5 4 0 0 1 ${nums(x - Math.cos(a) * 5, y - Math.sin(a) * 4)}`;
      });
      const cor: Leaf[] = at(k, p, 6, 0.7, 9).map(([x, y]) => [x, y, 5.5, 3.6, k.rng.next() * 360]);
      const f = frame(p.cx, p.cy, 18);
      const P = (u: number, v: number) => nums(...f(u * p.rx, v * p.ry));
      return (
        <>
          {lifted(k, "ck", chunks, k.rad("chk", [
            [0, "#F7DDB0"],
            [0.55, "#DDA05A"],
            [1, "#94521F"],
          ]))}
          <path d={`M${P(-0.75, -0.1)}C${P(-0.4, -0.6)} ${P(-0.2, 0.4)} ${P(0.15, -0.1)}S${P(0.55, 0.2)} ${P(0.75, -0.15)}`} fill="none" stroke="#4E180A" strokeWidth={1.3} strokeLinecap="round" />
          <path d={onions.join("")} fill="none" stroke="#8D2F73" strokeWidth={1.6} strokeLinecap="round" />
          <path d={onions.join("")} fill="none" stroke="#E9B8DC" strokeOpacity={0.8} strokeWidth={0.45} strokeLinecap="round" />
          {leaves(k, cor, "#4A9A38", { rib: false, key: "cor" })}
        </>
      );
    },
  },
  "garden-veggie-pizza": {
    sauce: "#C83A1F",
    cheese: 0.6,
    char: 1,
    toppings: (k, p) => {
      const strip = (color: string, n: number, key: string) => {
        const d = at(k, p, n, 0.74, 9)
          .map(([x, y]) => {
            const a = k.rng.next() * 6;
            return `M${nums(x - Math.cos(a) * 4.5, y - Math.sin(a) * 3.8)}q${nums(Math.cos(a + 1.2) * 2.6, Math.sin(a + 1.2) * 2.6, Math.cos(a) * 9, Math.sin(a) * 7.6)}`;
          })
          .join("");
        return (
          <g key={key} fill="none" strokeLinecap="round">
            <path d={d} stroke={dim(color, 0.35)} strokeWidth={3} transform="translate(.4 .7)" opacity={0.5} />
            <path d={d} stroke={color} strokeWidth={2.6} />
            <path d={d} stroke={lit(color, 0.6)} strokeWidth={0.6} transform="translate(-.4 -.5)" />
          </g>
        );
      };
      const olives = at(k, p, 7, 0.76, 7);
      const tom = at(k, p, 4, 0.6, 12);
      return (
        <>
          {strip("#D9362A", 3, "r")}
          {strip("#F2BE2C", 3, "y")}
          {strip("#3E8A35", 2, "g")}
          <g fill="none" stroke="#2A2220" strokeWidth={1.7}>
            {olives.map(([x, y], i) => (
              <ellipse key={i} cx={r1(x)} cy={r1(y)} rx={2.3} ry={r1(2.2 * p.s)} />
            ))}
          </g>
          <g transform="translate(.5 .9)">{spots(tom.map(([x, y]) => [x, y, 4.2, 4 * p.s]), "#3A1606", 0.26)}</g>
          {spots(tom.map(([x, y]) => [x, y, 4.2, 4 * p.s]), k.dome("#E2452B", 0.3))}
          <path d={tom.map(([x, y]) => `M${nums(x - 2.2, y + 0.4)}h1.4m1.2-1.6h1.4m-.6 2.6h1.4`).join("")} stroke="#FFC6A2" strokeWidth={0.9} strokeLinecap="round" />
          {flecks(k, 10, p.cx, p.cy, p.rx * 0.78, p.ry * 0.78, "#8F3C83", 1.4, 0.85, 2)}
        </>
      );
    },
  },
  "quattro-formaggi": {
    sauce: "#E9C47C",
    cheese: 0.96,
    cheeseColor: "#F6D480",
    char: 1.1,
    blisters: 1.2,
    toppings: (k, p) => {
      const pools = (n: number, rr: number) => at(k, p, n, 0.7, rr * 1.7).map(([x, y]) => blob(k.rng, x, y, rr, rr * p.s * 0.85, 8, 0.4));
      const hall = at(k, p, 3, 0.48, 16).map(([x, y]) => local(x, y, k.rng.next() * 50 - 25, 1.2));
      return (
        <>
          {lifted(k, "wc", pools(5, 6), k.rad("wch", [
            [0, "#FFFFFF"],
            [0.75, "#FFF8E8"],
            [1, "#F1DDAE"],
          ]), undefined, 0.5)}
          {lifted(k, "oc", pools(4, 4.4), k.dome("#EE9A32", 0.22), undefined, 0.5)}
          {lifted(k, "ha", hall.map((P) => `M${P(-5.5, -2.8)}L${P(5.5, -2.8)}L${P(5.5, 2.8)}L${P(-5.5, 2.8)}Z`), "#FAF2E2")}
          <path d={hall.map((P) => `M${P(-3, -2.3)}L${P(-4.3, 2.3)}M${P(0.6, -2.3)}L${P(-0.7, 2.3)}M${P(4.3, -2.3)}L${P(3, 2.3)}`).join("")} stroke="#8C5328" strokeOpacity={0.8} strokeWidth={1.1} strokeLinecap="round" />
          {flecks(k, 12, p.cx, p.cy, p.rx * 0.8, p.ry * 0.8, "#FFF7E2", 1.5, 1, 2.4)}
        </>
      );
    },
  },
};
