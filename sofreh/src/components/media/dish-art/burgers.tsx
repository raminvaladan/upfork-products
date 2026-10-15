/**
 * Burgers at ~15°, no plate: a stack of layers drawn bottom-up (each the side band of a short cylinder, so the
 * front edges curve with the bun) under a domed, glossy top bun. Every burger is one list of layers.
 */
import type { ReactNode } from "react";
import { type Kit, dashes, dim, lit, nums, r1, scatter, smooth } from "./kit";
import { flecks } from "./parts";
import type { Recipe } from "./recipes";
import { shadow } from "./ware";

const CX = 50;
const ARC = 0.15;

type Layer = { h: number; w: number; draw: (k: Kit, L: Band) => ReactNode };
type Band = { yt: number; yb: number; hw: number; ry: number };

/** The side band of a cylinder: top edge (far arc of the top face), sides, front bottom arc. */
function band(b: Band, out = 0) {
  const x0 = CX - b.hw - out;
  const x1 = CX + b.hw + out;
  return `M${nums(x0, b.yt)}V${fxn(b.yb)}A${nums(b.hw + out, b.ry)} 0 0 0 ${nums(x1, b.yb)}V${fxn(b.yt)}A${nums(b.hw + out, b.ry)} 0 0 0 ${nums(x0, b.yt)}Z`;
}
const fxn = (n: number) => nums(n);

/** A wobbly band (patties, crispy chicken, lettuce): points along the front-bottom arc and back along the top. */
function roughBand(k: Kit, b: Band, out: number, rough: number, n = 16, droop = 0) {
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = Math.PI * (1 - t);
    const x = CX + Math.cos(a) * (b.hw + out);
    const y = b.yb + Math.sin(a) * b.ry + (k.rng.next() - 0.3) * rough + (i % 2 ? droop : 0);
    pts.push([x + (k.rng.next() - 0.5) * rough * 0.6, y]);
  }
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = Math.PI * t;
    pts.push([CX + Math.cos(a) * (b.hw + out) + (k.rng.next() - 0.5) * rough * 0.5, b.yt - Math.sin(a) * b.ry * 0.6 + (k.rng.next() - 0.5) * rough * 0.4]);
  }
  return smooth(pts);
}

/** Drips hanging from a layer's front edge (melted cheese, sauces): uneven spacing, rounded ends. */
function drips(k: Kit, b: Band, n: number, len: number, w: number, out = 0.8) {
  let d = `M${nums(CX - b.hw - out, b.yt)}V${fxn(b.yb)}`;
  const step = 1.7 / n;
  const xs = Array.from({ length: n }, (_, i) => -0.85 + step * (i + 0.3 + k.rng.next() * 0.4));
  for (const u of xs) {
    const x = CX + u * (b.hw + out);
    const y = b.yb + Math.sqrt(Math.max(0, 1 - u * u)) * b.ry;
    const l = len * (0.45 + k.rng.next() * 0.9);
    const ww = w * (0.75 + k.rng.next() * 0.5);
    d += `L${nums(x - ww, y)}c${nums(ww * 0.25, l * 0.4, -ww * 0.1, l, ww, l)}s${nums(ww * 0.75, -l * 0.6, ww, -l)}`;
  }
  d += `L${nums(CX + b.hw + out, b.yb)}V${fxn(b.yt)}Z`;
  return d;
}

const patty = (color = "#5E3119"): Layer["draw"] => (k, b) => (
  <g>
    <path d={roughBand(k, b, 1.8, 1.8, 20)} fill={k.lin(`pt${color.slice(1)}`, [
      [0, dim(color, 0.3)],
      [0.3, lit(color, 0.18)],
      [0.6, color],
      [1, dim(color, 0.5)],
    ], [0, 0, 0, 1])} />
    {flecks(k, 26, CX, (b.yt + b.yb) / 2 + b.ry * 0.6, b.hw, (b.yb - b.yt) / 2 + 0.5, "#A2683F", 0.8, 0.8)}
    {flecks(k, 10, CX - b.hw * 0.4, b.yt + b.ry * 0.6, b.hw * 0.5, 1.2, "#FFFFFF", 0.7, 0.5, 1)}
  </g>
);

const cheese = (color: string, n = 5, len = 5): Layer["draw"] => (k, b) => (
  <g>
    <path d={drips(k, b, n, len, 2.5)} fill={k.lin(`cz${color.slice(1)}`, [
      [0, lit(color, 0.35)],
      [0.6, color],
      [1, dim(color, 0.2)],
    ], [0, 0, 0.3, 1])} />
    <path d={`M${nums(CX - b.hw * 0.75, b.yb + b.ry * 0.55)}q${nums(b.hw * 0.5, b.ry * 0.5, b.hw * 0.9, b.ry * 0.25)}`} fill="none" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={0.7} strokeLinecap="round" />
  </g>
);

const frill = (color: string, out = 4, n = 13): Layer["draw"] => (k, b) => {
  const d = roughBand(k, b, out, 1.6, n, 2.6);
  return (
    <g>
      <path d={d} fill={k.lin(`fr${color.slice(1)}`, [
        [0, dim(color, 0.25)],
        [0.5, color],
        [1, lit(color, 0.35)],
      ], [0, 0, 0, 1])} />
      <path d={dashes(Array.from({ length: 7 }, (_, i) => {
        const u = -0.88 + (1.76 * (i + 0.2 + k.rng.next() * 0.6)) / 7;
        return [CX + u * (b.hw + out * 0.5), b.yb + Math.sqrt(1 - u * u) * b.ry - 2, (k.rng.next() - 0.5) * 3, 2 + k.rng.next() * 2] as const;
      }))} stroke={lit(color, 0.5)} strokeOpacity={0.5} strokeWidth={0.5} strokeLinecap="round" />
    </g>
  );
};

const plain = (color: string, edge?: string): Layer["draw"] => (k, b) => (
  <g>
    <path d={band(b, 0.6)} fill={k.lin(`pl${color.slice(1)}`, [
      [0, lit(color, 0.25)],
      [1, dim(color, 0.25)],
    ], [0, 0, 0, 1])} />
    {edge ? <path d={`M${nums(CX - b.hw, b.yb - 0.6)}A${nums(b.hw, b.ry)} 0 0 0 ${nums(CX + b.hw, b.yb - 0.6)}`} fill="none" stroke={edge} strokeWidth={0.9} strokeOpacity={0.8} /> : null}
  </g>
);

/** Round things peeking out of the front edge (pickles, jalapeños, onion rings, mushroom slices). */
const peek = (fill: string, ring: string, n: number, r: number, hole = 0): Layer["draw"] => (k, b) => {
  const xs = Array.from({ length: n }, (_, i) => -0.75 + (1.5 * (i + 0.5)) / n + (k.rng.next() - 0.5) * 0.12);
  const pts = xs.map((u) => [CX + u * b.hw, b.yb - 0.5 + Math.sqrt(1 - u * u) * b.ry] as const);
  return (
    <g>
      <g fill={k.dome(fill, 0.3)} stroke={ring} strokeWidth={0.6}>
        {pts.map(([x, y], i) => (
          <ellipse key={i} cx={r1(x)} cy={r1(y)} rx={r} ry={r1(r * 0.62)} />
        ))}
      </g>
      {hole ? <path d={dashes(pts.map(([x, y]) => [x - hole / 2, y, hole, 0]))} stroke={lit(fill, 0.55)} strokeWidth={0.9} strokeLinecap="round" /> : null}
    </g>
  );
};

function topBun(k: Kit, yb: number, hw: number, h: number, color: string, seeds: "none" | "sesame" | "black" | "multigrain" | "flour") {
  const ry = hw * ARC;
  const x0 = CX - hw;
  const x1 = CX + hw;
  const yt = yb - h;
  const d = `M${nums(x0, yb)}C${nums(x0 - 0.5, yb - h * 0.85, x0 + hw * 0.3, yt, CX, yt)}C${nums(x1 - hw * 0.3, yt, x1 + 0.5, yb - h * 0.85, x1, yb)}A${nums(hw, ry)} 0 0 1 ${nums(x0, yb)}Z`;
  const seedPts = (n: number) =>
    scatter(k.rng, k.fine ? n : Math.ceil(n / 2), CX, yt + h * 0.42, hw * 0.78, h * 0.34, 3.2).map(([x, y]) => {
      const a = (k.rng.next() - 0.5) * 1.6 + ((x - CX) / hw) * 0.6;
      return [x, y, Math.cos(a) * 1.5, Math.sin(a) * 0.7] as const;
    });
  const s1 = seeds === "sesame" || seeds === "black" ? seedPts(22) : [];
  return (
    <g>
      <path d={d} fill={k.rad(`bun${color.slice(1)}`, [
        [0, lit(color, 0.42)],
        [0.5, color],
        [0.85, dim(color, 0.28)],
        [1, dim(color, 0.42)],
      ], [0.4, 0.22, 0.85])} />
      <path d={`M${nums(x0 + 0.6, yb - 0.2)}A${nums(hw - 0.6, ry)} 0 0 0 ${nums(x1 - 0.6, yb - 0.2)}`} fill="none" stroke="#F6DDB0" strokeWidth={1.1} strokeOpacity={0.9} />
      <ellipse cx={r1(CX - hw * 0.34)} cy={r1(yt + h * 0.3)} rx={r1(hw * 0.36)} ry={r1(h * 0.16)} fill={k.hl()} transform={`rotate(-14 ${r1(CX - hw * 0.34)} ${r1(yt + h * 0.3)})`} />
      {s1.length ? (
        <>
          <path d={dashes(s1.map(([x, y, dx, dy]) => [x + 0.3, y + 0.5, dx, dy]))} stroke="#8A4A18" strokeOpacity={0.35} strokeWidth={1.2} strokeLinecap="round" />
          <path d={dashes(s1)} stroke={seeds === "black" ? "#FBF1DA" : "#FBF1DA"} strokeWidth={1.15} strokeLinecap="round" />
          {seeds === "black" ? <path d={dashes(s1.filter((_, i) => i % 2).map(([x, y, dx, dy]) => [x, y, dx, dy]))} stroke="#2A2220" strokeWidth={1.15} strokeLinecap="round" /> : null}
        </>
      ) : null}
      {seeds === "multigrain" ? (
        <>
          {flecks(k, 16, CX, yt + h * 0.42, hw * 0.78, h * 0.34, "#EBD3A2", 1.6, 1, 1.2)}
          {flecks(k, 18, CX, yt + h * 0.42, hw * 0.8, h * 0.36, "#4A3022", 0.9, 0.9, 0.5)}
        </>
      ) : null}
      {seeds === "flour" ? flecks(k, 26, CX, yt + h * 0.36, hw * 0.6, h * 0.24, "#FFF9EC", 1.4, 0.7) : null}
    </g>
  );
}

function bottomBun(k: Kit, b: Band, color: string) {
  return (
    <g>
      <path d={`M${nums(CX - b.hw, b.yt)}V${nums(b.yb - 2)}Q${nums(CX - b.hw, b.yb + b.ry * 0.5, CX - b.hw * 0.6, b.yb + b.ry * 0.85)}Q${nums(CX, b.yb + b.ry * 1.3, CX + b.hw * 0.6, b.yb + b.ry * 0.85)}Q${nums(CX + b.hw, b.yb + b.ry * 0.5, CX + b.hw, b.yb - 2)}V${nums(b.yt)}A${nums(b.hw, b.ry)} 0 0 0 ${nums(CX - b.hw, b.yt)}Z`} fill={k.lin(`bb${color.slice(1)}`, [
        [0, "#F4DDB0"],
        [0.28, lit(color, 0.15)],
        [1, dim(color, 0.35)],
      ], [0, 0, 0, 1])} />
    </g>
  );
}

function burger(k: Kit, bun: string, seeds: Parameters<typeof topBun>[5], layers: Layer[], domeH = 25) {
  const hw = 29;
  let y = 82;
  const out: ReactNode[] = [];
  const bb: Band = { yt: y - 11, yb: y, hw: hw - 1, ry: (hw - 1) * ARC };
  out.push(<g key="bb">{bottomBun(k, bb, bun)}</g>);
  y -= 11;
  layers.forEach((L, i) => {
    const b: Band = { yt: y - L.h, yb: y, hw: L.w, ry: L.w * ARC };
    // the shadow this layer casts on the one below, drawn first so the layer covers all but its soft edge
    out.push(<path key={`s${i}`} d={`M${nums(CX - L.w * 0.9, y + 0.9)}A${nums(L.w, L.w * ARC)} 0 0 0 ${nums(CX + L.w * 0.9, y + 0.9)}`} fill="none" stroke="#2B1206" strokeOpacity={0.28} strokeWidth={2.2} strokeLinecap="round" />);
    out.push(<g key={i}>{L.draw(k, b)}</g>);
    y -= L.h;
  });
  const top = y + 1.5;
  return (
    <g>
      {shadow(k, CX, 85, 32, 4)}
      {out}
      <path d={`M${nums(CX - hw * 0.95, top + 1.2)}A${nums(hw, hw * ARC)} 0 0 0 ${nums(CX + hw * 0.95, top + 1.2)}`} fill="none" stroke="#2B1206" strokeOpacity={0.3} strokeWidth={2.2} strokeLinecap="round" />
      {topBun(k, top, hw + 0.5, domeH, bun, seeds)}
    </g>
  );
}

const L = (h: number, w: number, draw: Layer["draw"]): Layer => ({ h, w, draw });

/** Thin sliced brisket: overlapping slices, dark bark on top, a pink smoke ring under it. */
const brisket: Layer["draw"] = (k, b) => (
  <g>
    {[0, 1, 2].map((i) => {
      const bi: Band = { ...b, yt: b.yt + i * 2.6 - 1, yb: b.yt + i * 2.6 + 3.2, hw: b.hw + 3 - i * 1.2 };
      return (
        <path key={i} d={roughBand(k, bi, 1, 1.3, 12, i === 2 ? 1.2 : 0.4)} stroke="#2E140A" strokeOpacity={0.35} strokeWidth={0.4} fill={k.lin("brk", [
          [0, "#2E140A"],
          [0.2, "#5A2614"],
          [0.32, "#B0583E"],
          [0.5, "#8E4A30"],
          [1, "#4E2213"],
        ], [0, 0, 0, 1])} />
      );
    })}
    {flecks(k, 16, CX, b.yt + 5, b.hw, 3, "#5A2614", 0.4, 0.6, 2.4)}
  </g>
);

const slaw: Layer["draw"] = (k, b) => (
  <g>
    <path d={roughBand(k, b, 3.5, 1.5, 16, 1.4)} fill={k.lin("slaw", [
      [0, "#E6DCC8"],
      [0.5, "#FBF7EE"],
      [1, "#E9DFCB"],
    ], [0, 0, 0, 1])} />
    {flecks(k, 14, CX, b.yb + b.ry * 0.6, b.hw, 2, "#8E3A7A", 0.9, 0.9, 2.4)}
    {flecks(k, 10, CX, b.yb + b.ry * 0.6, b.hw, 2, "#F08A2E", 0.8, 0.9, 2.2)}
  </g>
);

const crispy: Layer["draw"] = (k, b) => (
  <g>
    <path d={roughBand(k, b, 5.5, 2.8, 24, 0.8)} fill={k.lin("crisp", [
      [0, "#B66A26"],
      [0.25, "#F7CB7A"],
      [0.6, "#E39C43"],
      [1, "#A0541A"],
    ], [0, 0, 0, 1])} />
    {flecks(k, 34, CX, (b.yt + b.yb) / 2 + b.ry * 0.7, b.hw + 3, (b.yb - b.yt) / 2, "#FCDFA0", 1.7, 0.85)}
    {flecks(k, 24, CX, (b.yt + b.yb) / 2 + b.ry * 0.7, b.hw + 3, (b.yb - b.yt) / 2, "#8E4814", 1.1, 0.5)}
  </g>
);

const halloumi: Layer["draw"] = (k, b) => (
  <g>
    {plain("#F5ECD9")(k, b)}
    <path d={dashes(Array.from({ length: 6 }, (_, i) => [CX - b.hw + 6 + i * 9.6, b.yt + 1.6, -2.2, b.yb - b.yt + b.ry * 0.8 - 1] as const))} stroke="#8A5226" strokeOpacity={0.8} strokeWidth={1.5} strokeLinecap="round" />
  </g>
);

const pepper: Layer["draw"] = (k, b) => (
  <g>
    <path d={roughBand(k, b, 2, 1.6, 10, 1.4)} fill={k.lin("rpep", [
      [0, "#8E1A0C"],
      [0.35, "#F0644A"],
      [1, "#A5200F"],
    ], [0, 0, 0, 1])} />
    <path d={`M${nums(CX - b.hw * 0.7, b.yb + b.ry * 0.3)}q${nums(b.hw * 0.6, b.ry, b.hw * 1.3, b.ry * 0.2)}`} fill="none" stroke="#FFC1B0" strokeOpacity={0.75} strokeWidth={0.7} />
  </g>
);

export const burgers: Record<string, Recipe> = {
  "smoked-brisket-burger": (k) =>
    burger(k, "#B5622A", "none", [
      L(4, 30, frill("#6FAE3A")),
      L(10, 30, brisket),
      L(1.5, 30, cheese("#F29B2B", 3, 7)),
      L(2, 28, peek("#EBB0D2", "#B9558F", 4, 3.4, 2.6)),
    ]),
  "double-smash-burger": (k) =>
    burger(k, "#D9902F", "none", [
      L(4, 30, frill("#7FBA45")),
      L(2, 28, peek("#86AC4A", "#5C7F2E", 4, 3)),
      L(6, 32, patty("#5A2F18")),
      L(1.5, 31, cheese("#F7B52E", 3, 6)),
      L(6, 32, patty("#5E3119")),
      L(1.5, 31, cheese("#F7B52E", 4, 7)),
      L(1.5, 29, cheese("#EF8A5B", 2, 4)),
    ], 24),
  "crispy-chicken-burger": (k) =>
    burger(k, "#D69234", "sesame", [
      L(5, 30, slaw),
      L(12, 31, crispy),
      L(1.5, 29, cheese("#E46A3C", 3, 5)),
    ]),
  "mushroom-swiss-burger": (k) =>
    burger(k, "#E0A253", "flour", [
      L(4, 30, frill("#7FBA45")),
      L(8, 31, patty("#5B3019")),
      L(1.5, 31, cheese("#F6E3A0", 3, 8)),
      L(3.5, 29, peek("#A0703F", "#6B4424", 5, 3.8)),
    ]),
  "halloumi-garden-burger": (k) =>
    burger(k, "#B5814A", "multigrain", [
      L(4.5, 30, frill("#3E7F2A", 5, 17)),
      L(5, 30, pepper),
      L(7, 29, halloumi),
      L(1.5, 28, cheese("#5E9A35", 3, 5)),
    ]),
  "jalapeno-fire-burger": (k) =>
    burger(k, "#CF8A33", "black", [
      L(4, 30, frill("#7FBA45")),
      L(8, 31, patty("#5A2E18")),
      L(1.5, 31, cheese("#F5DE9A", 3, 7)),
      L(2, 29, cheese("#8E1E12", 3, 4.5)),
      L(2, 28, peek("#4E9A3A", "#2E6A22", 5, 3.3, 1.8)),
    ]),
};
