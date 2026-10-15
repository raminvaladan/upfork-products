/**
 * Desserts at ~30°: saffron bastani in the house bowl, a cheesecake wedge, a split lava cake with a quenelle,
 * a layered tiramisu block, and faloodeh in a stemmed glass coupe.
 */
import type { ReactNode } from "react";
import { type Kit, blob, dashes, nums, r1, scatter } from "./kit";
import { flecks, frame, gloss, leaves, lemonWedge } from "./parts";
import type { Recipe } from "./recipes";
import { bowl, plate, shadow } from "./ware";

function dessertPlate(k: Kit, food: ReactNode) {
  return (
    <g>
      {shadow(k, 50, 83, 32, 3.6)}
      {plate(k, 50, 68, 36, 17, { well: 0.68 })}
      {food}
    </g>
  );
}

const mint = (k: Kit, x: number, y: number) => leaves(k, [[x, y, 7, 3, -40], [x, y, 6.4, 2.8, 30], [x, y, 5.6, 2.6, -110]], "#3F8F3A", { key: "dmint" });

/** A scoop: a round top with a ruffled lower edge where the scoop was dragged. */
function scoop(k: Kit, cx: number, cy: number, r: number, fill: string) {
  let edge = "";
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const a = Math.PI * (i / n);
    const rr = r * (i % 2 ? 0.92 : 1.02);
    edge += `${i ? "L" : "M"}${nums(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.42 + (i % 2 ? 0.6 : 0))}`;
  }
  return <path d={`${edge}C${nums(cx - r * 1.1, cy - r * 0.6, cx - r * 0.6, cy - r * 1.15, cx, cy - r * 1.15)}C${nums(cx + r * 0.6, cy - r * 1.15, cx + r * 1.1, cy - r * 0.6, cx + r, cy)}Z`} fill={fill} />;
}

export const desserts: Record<string, Recipe> = {
  "saffron-pistachio-ice-cream": (k) => {
    const fill = k.rad("bas", [
      [0, "#FFE7A0"],
      [0.5, "#F6C452"],
      [1, "#D9931E"],
    ], [0.4, 0.3, 0.8]);
    return (
      <g>
        {shadow(k, 50, 84, 24, 3.4)}
        {bowl(k, 50, 62, 28, 12, 12, (
          <>
            {scoop(k, 39, 60, 11, fill)}
            {scoop(k, 61, 60, 11, fill)}
            {scoop(k, 50, 52, 12.5, fill)}
            {scatter(k.rng, 9, 50, 50, 18, 8, 5).map(([x, y], i) => (
              <path key={i} d={blob(k.rng, x, y, 1.8, 1.2, 5, 0.5)} fill="#FFF9EA" />
            ))}
            <path d={dashes(scatter(k.rng, 16, 50, 43, 9, 3.5, 1.4).map(([x, y]) => [x, y, 1.6, -0.6]))} stroke="#8DBA4A" strokeWidth={1.3} strokeLinecap="round" />
            <path d={dashes(scatter(k.rng, 6, 50, 43, 9, 3.5, 1.4).map(([x, y]) => [x, y, 1.2, 0.4]))} stroke="#9E5A6E" strokeWidth={1.1} strokeLinecap="round" />
            {leaves(k, [[47, 42, 4.4, 2.4, -150], [53, 42, 4.4, 2.4, -30], [50, 44, 4, 2.2, 80]], "#E2799A", { rib: false, key: "rose" })}
            {gloss(k, [[42, 44, 4, 1.6], [33, 54, 3, 1.2]], 0.7)}
          </>
        ))}
      </g>
    );
  },
  "ny-cheesecake": (k) =>
    dessertPlate(k, (
      <>
        <path d="M22 59L74 66L74 75L22 68Z" fill="#3A1606" opacity={0.18} transform="translate(1 2)" />
        <path d="M74 52Q80 57 76 66L76 75Q80 66 78 60Z" fill="#B8823E" />
        <path d="M22 56L74 64L74 73L22 65Z" fill={k.lin("cut", [
          [0, "#FDF4DE"],
          [0.75, "#F3E1B8"],
          [0.76, "#B9773A"],
          [1, "#8E5524"],
        ], [0, 0, 0, 1])} />
        <path d="M22 56L58 44Q72 46 76 52Q78 58 74 64Z" fill={k.lin("ckt", [
          [0, "#F6DCA2"],
          [0.6, "#E8BE77"],
          [1, "#C98E45"],
        ])} />
        <path d="M58 44Q72 46 76 52Q78 58 74 64" fill="none" stroke="#A86A2C" strokeWidth={1.6} strokeLinecap="round" />
        <path d={blob(k.rng, 52, 54, 10, 3.6, 9, 0.25)} fill={k.rad("berry", [
          [0, "#D2364F"],
          [0.7, "#9E1E3A"],
          [1, "#6E1026"],
        ])} />
        <path d="M45 56q2 4 0 7M57 58q1.4 3 0 5" stroke="#9E1E3A" strokeWidth={1.6} strokeLinecap="round" />
        {gloss(k, [[49, 52.5, 3.4, 1.2], [36, 56, 6, 1]], 0.8)}
        {mint(k, 62, 49)}
        <path d="M28 74q4 2 8 0" stroke="#9E1E3A" strokeOpacity={0.8} strokeWidth={1.4} strokeLinecap="round" />
      </>
    )),
  "chocolate-lava-cake": (k) =>
    dessertPlate(k, (
      <>
        <path d={blob(k.rng, 46, 72, 16, 5, 10, 0.25)} fill={k.rad("lava", [
          [0, "#6E3A1E"],
          [0.6, "#3E1A0C"],
          [1, "#2A1006"],
        ])} />
        <path d="M30 46C30 38 58 38 58 46L58 63Q44 69 30 63Z" fill={k.lin("cake", [
          [0, "#6A3622"],
          [0.5, "#4A2416"],
          [1, "#2A120A"],
        ], [0, 0, 1, 0.3])} />
        <ellipse cx={44} cy={46} rx={14} ry={5.4} fill={k.rad("ctop", [
          [0, "#7A4430"],
          [1, "#4A2416"],
        ])} />
        {flecks(k, 26, 44, 45.5, 11, 3.6, "#FFFFFF", 1, 0.85)}
        <path d="M38 52Q44 49 50 52L52 64Q44 68 36 64Z" fill="#2A1006" />
        <path d="M39 55Q44 53 49 55L48 70Q44 73 40 70Z" fill={k.lin("molt", [
          [0, "#8A4A28"],
          [0.5, "#5E2A12"],
          [1, "#3E1A0C"],
        ])} />
        {gloss(k, [[42, 60, 1.2, 4], [38, 72, 5, 1], [33, 44, 4, 1.2]], 0.8)}
        <path d="M60 64C60 58 76 56 78 62C79 67 62 69 60 64Z" fill={k.rad("van", [
          [0, "#FFFFFF"],
          [0.7, "#FBF2DC"],
          [1, "#E9D7AE"],
        ])} />
        <path d="M63 61q6-2 12 0" fill="none" stroke="#E2CFA0" strokeWidth={0.6} />
        {flecks(k, 10, 69, 63, 6, 2, "#3A2418", 0.6)}
        {mint(k, 70, 57)}
      </>
    )),
  tiramisu: (k) => {
    const stack = [
  [0, "#4E2A16"],
  [0.07, "#F8EED8"],
  [0.27, "#F1E1BF"],
  [0.29, "#A26C3A"],
  [0.49, "#875630"],
  [0.51, "#F6EAD0"],
  [0.72, "#EEDDBA"],
  [0.74, "#A26C3A"],
  [1, "#7A4A26"],
] as const;
    return dessertPlate(k, (
      <>
        <path d="M24 68L40 75L76 70L76 60L24 58Z" fill="#3A1606" opacity={0.2} transform="translate(1 2)" />
        <path d="M24 52L40 59L40 75L24 68Z" fill={k.lin("tl", stack.map(([o, c]) => [o, c, 0.92] as const), [0, 0, 0, 1])} />
        <path d="M24 52L40 59L40 75L24 68Z" fill="#2B160A" opacity={0.18} />
        <path d="M40 59L76 54L76 70L40 75Z" fill={k.lin("tf", stack, [0, 0, 0, 1])} />
        <path d="M24 52L60 47L76 54L40 59Z" fill={k.lin("coc", [
          [0, "#93603C"],
          [1, "#5A321A"],
        ])} />
        {flecks(k, 34, 50, 53, 20, 4, "#B07A50", 1.1, 0.85)}
        {flecks(k, 16, 50, 53, 20, 4, "#3E2010", 0.9, 0.7)}
        <path d="M40 59L76 54" stroke="#FFFFFF" strokeOpacity={0.25} strokeWidth={0.6} />
        <g fill={k.dome("#4A2A18", 0.5)}>
          <ellipse cx={30} cy={76} rx={2.6} ry={1.7} transform="rotate(-20 30 76)" />
          <ellipse cx={35} cy={78.4} rx={2.6} ry={1.7} transform="rotate(15 35 78.4)" />
        </g>
        <path d="M29.2 75.4l1.8-.6M34.2 78.4h1.8" stroke="#2A140A" strokeWidth={0.5} strokeLinecap="round" />
        {mint(k, 64, 50)}
      </>
    ));
  },
  "faloodeh-shirazi": (k) => {
    const clip = k.id("fm");
    const strands = scatter(k.rng, 34, 50, 38, 20, 9).map(([x, y]) => {
      const f = frame(x, y, k.rng.next() * 180, 1);
      return `M${nums(...f(-3.4, 0))}q${nums(1.7, -1.5, 3.4, 0)}t${nums(3.4, 0)}`;
    });
    const mound = "M28 43C29 32 40 27 50 27S71 32 72 43Z";
    return (
      <g>
        {shadow(k, 50, 84, 16, 2.8)}
        <ellipse cx={50} cy={81} rx={13} ry={3.6} fill="#FFFFFF" fillOpacity={0.45} stroke="#FFFFFF" strokeOpacity={0.85} strokeWidth={0.6} />
        <path d="M48.4 58L47.8 80h4.4l-.6-22z" fill="#FFFFFF" fillOpacity={0.5} stroke="#FFFFFF" strokeOpacity={0.75} strokeWidth={0.4} />
        <path d="M26 43Q28 58 50 59.5Q72 58 74 43Z" fill={k.lin("fal", [
          [0, "#FBF8F2", 0.95],
          [1, "#DCD7CE", 0.8],
        ])} />
        <defs>
          <clipPath id={clip}>
            <path d={mound} />
          </clipPath>
        </defs>
        <path d={mound} fill={k.rad("fmd", [
          [0, "#FFFFFF"],
          [0.7, "#F2EEE6"],
          [1, "#D9D3C7"],
        ], [0.4, 0.3, 0.8])} />
        <g clipPath={`url(#${clip})`} fill="none" strokeLinecap="round">
          <path d={strands.join("")} stroke="#CFC7B6" strokeWidth={0.7} transform="translate(.4 .8)" />
          <path d={strands.join("")} stroke="#FFFFFF" strokeWidth={0.8} />
        </g>
        <path d={blob(k.rng, 47, 33, 10, 4, 10, 0.35)} fill={k.rad("cher", [
          [0, "#D63452"],
          [0.7, "#A3122A"],
          [1, "#7A0C1E"],
        ])} />
        <path d="M41 36q0 4 1.6 7M53 35q.4 4-.6 8.4M47 37q.2 3-.4 5" stroke="#A3122A" strokeOpacity={0.85} strokeWidth={1.5} strokeLinecap="round" />
        {gloss(k, [[44, 31.5, 3.4, 1.1], [32, 48, 1.4, 5]], 0.9)}
        <path d="M26 43Q28 58 50 59.5Q72 58 74 43" fill="none" stroke="#FFFFFF" strokeOpacity={0.9} strokeWidth={0.7} />
        <path d="M26 43A24 5.6 0 0 0 74 43" fill="none" stroke="#FFFFFF" strokeOpacity={0.95} strokeWidth={0.9} />
        {lemonWedge(k, 64, 39, 11, -20, "#A9C84A")}
      </g>
    );
  },
};

export { r1 };
