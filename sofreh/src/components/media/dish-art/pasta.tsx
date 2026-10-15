/**
 * Pasta at ~45° on the house plate: twirled nests built from loops that climb as they tighten (spaghetti,
 * fettuccine), a pile of ridged penne, pesto gnocchi around a whole burrata.
 */
import type { ReactNode } from "react";
import { type Kit, blob, dashes, dim, lit, nums, r1, scatter } from "./kit";
import { flecks, frame, gloss, leaves, type Leaf } from "./parts";
import type { Recipe } from "./recipes";
import { plate, shadow } from "./ware";

const CX = 50;
const CY = 58;

function pastaPlate(k: Kit, food: ReactNode) {
  return (
    <g>
      {shadow(k, CX, CY + 27, 34, 4)}
      {plate(k, CX, CY, 41, 27, { well: 0.64 })}
      {food}
    </g>
  );
}

/** A twirled nest: a dome of loops, each loop lying on the dome at its own height, plus strands crossing over. */
function nest(k: Kit, color: string, width: number, loops = 26, rx = 23, h = 15) {
  const sq = 0.6;
  const cy = CY - 1;
  const strands: { d: string; t: number }[] = [];
  for (let i = 0; i < loops; i++) {
    const t = i / loops;
    const z = h * Math.min(0.97, t * 1.05) * (0.96 + k.rng.next() * 0.08);
    const r = rx * Math.sqrt(Math.max(0.03, 1 - (z / h) ** 2)) * (0.95 + k.rng.next() * 0.08);
    const yc = cy - z;
    const xc = CX + (k.rng.next() - 0.5) * 2.4;
    const rot = (k.rng.next() - 0.5) * (t > 0.3 ? 34 : 14);
    const ca = Math.cos((rot * Math.PI) / 180);
    const sa = Math.sin((rot * Math.PI) / 180);
    const pt = (a: number) => {
      const u = Math.cos(a) * r;
      const v = Math.sin(a) * r * sq;
      return [xc + u * ca - v * sa, yc + u * sa + v * ca];
    };
    const a0 = k.rng.next() * Math.PI * 2;
    const sweep = Math.PI * (1.15 + k.rng.next() * 0.75);
    const p0 = pt(a0);
    const p1 = pt(a0 + sweep);
    strands.push({ d: `M${nums(p0[0], p0[1])}A${nums(r, r * sq)} ${Math.round(rot)} ${sweep > Math.PI ? 1 : 0} 1 ${nums(p1[0], p1[1])}`, t });
  }
  const dome = `M${nums(CX - rx, cy)}C${nums(CX - rx, cy - h * 0.9, CX - rx * 0.5, cy - h * 1.05, CX, cy - h * 1.05)}C${nums(CX + rx * 0.5, cy - h * 1.05, CX + rx, cy - h * 0.9, CX + rx, cy)}A${nums(rx, rx * sq)} 0 0 1 ${nums(CX - rx, cy)}Z`;
  const lower = strands.filter((x) => x.t < 0.45).map((x) => x.d).join("");
  const upper = strands.filter((x) => x.t >= 0.45).map((x) => x.d).join("");
  return (
    <g fill="none" strokeLinecap="round">
      <path d={dome} fill={k.rad(`nb${color.slice(1)}`, [
        [0, dim(color, 0.1)],
        [0.7, dim(color, 0.28)],
        [1, dim(color, 0.45)],
      ], [0.45, 0.3, 0.8])} />
      <path d={lower} stroke={dim(color, 0.4)} strokeWidth={width + 0.5} />
      <path d={lower} stroke={dim(color, 0.06)} strokeWidth={width} />
      <path d={upper} stroke={dim(color, 0.35)} strokeWidth={width + 0.5} />
      <path d={upper} stroke={color} strokeWidth={width} />
      <path d={upper} stroke={lit(color, 0.6)} strokeOpacity={0.8} strokeWidth={width * 0.3} transform="translate(-.3 -.4)" />
    </g>
  );
}

/** Penne: ridged tubes with angled ends, the near end open. */
function penne(k: Kit, pts: readonly (readonly [number, number])[], color: string) {
  const tubes = pts.map(([x, y]) => {
    const f = frame(x, y, k.rng.next() * 180 - 90, 1);
    const P = (u: number, v: number) => nums(...f(u, v));
    return {
      body: `M${P(-5.2, -1.8)}L${P(3.6, -1.8)}L${P(5.2, 1.8)}L${P(-3.6, 1.8)}Z`,
      ridges: `M${P(-4.4, -0.6)}L${P(4, -0.6)}M${P(-4, 0.6)}L${P(4.4, 0.6)}`,
      hole: `M${P(3.6, -1.8)}L${P(5.2, 1.8)}`,
    };
  });
  return (
    <g>
      <path d={tubes.map((t) => t.body).join("")} fill="#3A1606" opacity={0.25} transform="translate(.5 1)" />
      <g fill={k.lin(`pn${color.slice(1)}`, [
        [0, lit(color, 0.35)],
        [0.55, color],
        [1, dim(color, 0.3)],
      ])}>
        {tubes.map((t, i) => (
          <path key={i} d={t.body} />
        ))}
      </g>
      <path d={tubes.map((t) => t.ridges).join("")} stroke={dim(color, 0.3)} strokeOpacity={0.5} strokeWidth={0.4} />
      <path d={tubes.map((t) => t.hole).join("")} stroke="#6E1C0C" strokeWidth={1.3} strokeLinecap="round" />
    </g>
  );
}

const basil = (k: Kit, list: Leaf[]) => leaves(k, list, "#3A8C33", { key: "basil" });

export const pasta: Record<string, Recipe> = {
  "spaghetti-carbonara": (k) =>
    pastaPlate(k, (
      <>
        {nest(k, "#F1CF7C", 1.25, 30)}
        <g fill={k.rad("bef", [
          [0, "#A8483A"],
          [0.6, "#6E2618"],
          [1, "#3E1209"],
        ])}>
          {scatter(k.rng, 8, CX, CY - 12, 13, 6, 5).map(([x, y], i) => (
            <path key={i} d={blob(k.rng, x, y, 2.4, 1.8, 6, 0.4)} />
          ))}
        </g>
        {flecks(k, 26, CX, CY - 11, 16, 8, "#2A2220", 0.8)}
        {flecks(k, 18, CX, CY - 13, 12, 6, "#FFF9E8", 1.2, 0.95)}
        {gloss(k, [[CX - 8, CY - 16, 6, 1.6]], 0.7)}
      </>
    )),
  "penne-arrabbiata": (k) =>
    pastaPlate(k, (
      <>
        <path d={blob(k.rng, CX, CY - 4, 25, 15, 12, 0.1)} fill={k.rad("arr", [
          [0, "#E1532E"],
          [0.7, "#B92E16"],
          [1, "#7E1A0A"],
        ])} />
        {penne(k, [...scatter(k.rng, 9, CX, CY - 2, 19, 9, 6), ...scatter(k.rng, 6, CX, CY - 9, 13, 6, 6)].sort((a, b) => a[1] - b[1]), "#E6743F")}
        <path d={blob(k.rng, CX - 2, CY - 9, 9, 4, 8, 0.3)} fill="#C2341C" opacity={0.55} />
        {basil(k, [[CX - 2, CY - 12, 10, 4.4, -40], [CX + 1, CY - 12, 9, 4, -140], [CX - 1, CY - 11, 8, 3.6, 70]])}
        {flecks(k, 18, CX, CY - 6, 18, 8, "#8E1A0A", 1, 1, 0.6)}
        {gloss(k, [[CX - 10, CY - 10, 5, 1.4], [CX + 8, CY - 6, 4, 1.2]], 0.7)}
      </>
    )),
  "chicken-alfredo": (k) =>
    pastaPlate(k, (
      <>
        <path d={blob(k.rng, CX, CY + 2, 27, 14, 12, 0.08)} fill={k.rad("crm", [
          [0, "#FFFBF0"],
          [0.8, "#F5E9C9"],
          [1, "#E3D0A2"],
        ])} />
        {nest(k, "#F2DCA2", 2.6, 18, 22, 13)}
        {[0, 1, 2, 3, 4].map((i) => {
          const f = frame(CX - 10 + i * 4.6, CY - 12 + Math.abs(i - 2) * 0.8, -70 + i * 9, 1);
          const P = (u: number, v: number) => nums(...f(u, v));
          return (
            <g key={i}>
              <path d={`M${P(-6.5, -1.6)}Q${P(-1, -3.6)} ${P(6.5, -1.8)}Q${P(7.4, 0)} ${P(6.2, 1.8)}Q${P(0, 3)} ${P(-6.5, 1.6)}Q${P(-7.4, 0)} ${P(-6.5, -1.6)}Z`} fill="#3A1606" opacity={0.2} transform="translate(.5 .9)" />
              <path d={`M${P(-6.5, -1.6)}Q${P(-1, -3.6)} ${P(6.5, -1.8)}Q${P(7.4, 0)} ${P(6.2, 1.8)}Q${P(0, 3)} ${P(-6.5, 1.6)}Q${P(-7.4, 0)} ${P(-6.5, -1.6)}Z`} fill={k.lin("chs", [
                [0, "#8E4E1C"],
                [0.38, "#D4914A"],
                [0.75, "#F1D6A6"],
                [1, "#E6CB98"],
              ], [0, 0, 1, 0.3])} />
            </g>
          );
        })}
        {flecks(k, 20, CX, CY - 8, 18, 8, "#3E8A33", 0.9, 1, 0.5)}
        {flecks(k, 14, CX, CY - 8, 18, 8, "#2A2220", 0.6)}
      </>
    )),
  "pesto-gnocchi": (k) => {
    const pts = scatter(k.rng, 15, CX, CY - 1, 24, 12, 6.6).sort((a, b) => a[1] - b[1]);
    const g = pts.map(([x, y]) => {
      const f = frame(x, y, k.rng.next() * 60 - 30, 1);
      const P = (u: number, v: number) => nums(...f(u, v));
      return { body: `M${P(-4.4, 0)}C${P(-4.4, -3.8)} ${P(4.4, -3.8)} ${P(4.4, 0)}C${P(4.4, 3.6)} ${P(-4.4, 3.6)} ${P(-4.4, 0)}Z`, ridge: `M${P(-1.6, -2)}q.6 2 0 4M${P(0.4, -2.2)}q.6 2.2 0 4.4M${P(2.2, -1.8)}q.5 1.8 0 3.6` };
    });
    return pastaPlate(k, (
      <>
        <path d={blob(k.rng, CX, CY, 26, 13, 12, 0.14)} fill={k.rad("pes", [
          [0, "#7FA83A"],
          [0.8, "#557F24"],
          [1, "#557F24", 0.4],
        ])} />
        <path d={g.map((x) => x.body).join("")} fill="#2E4A12" opacity={0.3} transform="translate(.5 1)" />
        <g fill={k.rad("gno", [
          [0, "#E6DA8A"],
          [0.45, "#9DBB4A"],
          [1, "#4E7A22"],
        ])}>
          {g.map((x, i) => (
            <path key={i} d={x.body} />
          ))}
        </g>
        <path d={g.map((x) => x.ridge).join("")} fill="none" stroke="#3E6A1C" strokeOpacity={0.5} strokeWidth={0.5} />
        <ellipse cx={CX + 1} cy={CY - 3} rx={12} ry={4} fill="#2E4A12" opacity={0.3} />
        <path d={`M${CX - 10} ${CY - 6}C${CX - 11} ${CY - 18} ${CX + 11} ${CY - 18} ${CX + 10} ${CY - 6}C${CX + 9} ${CY - 1} ${CX - 9} ${CY - 1} ${CX - 10} ${CY - 6}Z`} fill={k.rad("bur", [
          [0, "#FFFFFF"],
          [0.6, "#FBF5E8"],
          [1, "#E2D3B2"],
        ], [0.38, 0.3, 0.8])} />
        <path d={blob(k.rng, CX + 1, CY - 12.5, 5.5, 2.6, 9, 0.35)} fill={k.rad("stra", [
          [0, "#FFFDF6"],
          [1, "#EADBB8"],
        ])} />
        <path d={dashes(scatter(k.rng, 6, CX + 1, CY - 12.5, 4, 1.6).map(([x, y]) => [x, y, 1.2, 0.4]))} stroke="#D9C79A" strokeWidth={0.6} strokeLinecap="round" />
        <path d={`M${CX - 7} ${CY - 13}q5 -3 9 0t7 -1`} fill="none" stroke="#C8B13A" strokeOpacity={0.8} strokeWidth={0.8} strokeLinecap="round" />
        {basil(k, [[CX + 7, CY - 13, 9, 4, -35], [CX + 8, CY - 13, 8, 3.6, 30]])}
        {flecks(k, 22, CX, CY - 2, 22, 10, "#A6C95A", 1.2, 1)}
        {flecks(k, 10, CX, CY - 2, 22, 10, "#8E5A7A", 1, 0.8)}
        {gloss(k, [[CX - 4, CY - 14, 3.4, 1.6]], 0.9)}
      </>
    ));
  },
};

export { r1 };
