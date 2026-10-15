/**
 * Food parts more than one category uses: leaves and herb flecks, the saffron rice dome, tahdig, grilled
 * tomato, lemon, flatbread, grill marks. Everything is drawn in absolute coordinates (no per-part transforms)
 * so many pieces can share one <path> and one gradient lit from the top-left.
 */
import { type Kit, dashes, dim, lit, nums, r1, scatter, spots } from "./kit";

type Pt = readonly [number, number];

/** Maps local (u, v) to the page: origin (x, y), rotated `deg`, scaled `s`. */
export function frame(x: number, y: number, deg: number, s = 1) {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a) * s;
  const sn = Math.sin(a) * s;
  return (u: number, v: number): Pt => [x + u * c - v * sn, y + u * sn + v * c];
}

const P = (p: Pt) => nums(p[0], p[1]);

/** A pointed leaf (basil, mint, rocket) from its base along `deg`; returns blade and midrib path pieces. */
export function leafPath(x: number, y: number, len: number, w: number, deg: number) {
  const f = frame(x, y, deg);
  const blade = `M${P(f(0, 0))}C${P(f(len * 0.25, -w))} ${P(f(len * 0.75, -w * 0.85))} ${P(f(len, 0))}C${P(f(len * 0.75, w * 0.85))} ${P(f(len * 0.25, w))} ${P(f(0, 0))}Z`;
  const rib = `M${P(f(len * 0.06, 0))}Q${P(f(len * 0.5, -w * 0.12))} ${P(f(len * 0.86, 0))}`;
  return { blade, rib };
}

export type Leaf = readonly [x: number, y: number, len: number, w: number, deg: number];

/** Many leaves in one go: a lit blade gradient and soft midribs. */
export function leaves(k: Kit, list: readonly Leaf[], color: string, opts: { rib?: boolean; key?: string } = {}) {
  const parts = list.map(([x, y, len, w, deg]) => leafPath(x, y, len, w, deg));
  return (
    <g>
      <path d={parts.map((p) => p.blade).join("")} fill={k.lin(`lf${opts.key ?? color.slice(1)}`, [
        [0, lit(color, 0.28)],
        [0.5, color],
        [1, dim(color, 0.3)],
      ])} />
      {opts.rib !== false ? <path d={parts.map((p) => p.rib).join("")} fill="none" stroke={lit(color, 0.45)} strokeOpacity={0.8} strokeWidth={0.45} strokeLinecap="round" /> : null}
    </g>
  );
}

/** Flecks (dried herbs, pepper, chilli, cocoa…): round-capped dots scattered in an ellipse. */
export function flecks(k: Kit, n: number, cx: number, cy: number, rx: number, ry: number, color: string, width = 0.8, opacity = 1, len = 0) {
  if (!k.fine && n > 6) n = Math.ceil(n / 3);
  const pts = scatter(k.rng, n, cx, cy, rx, ry).map(([x, y]) => {
    const a = k.rng.next() * Math.PI;
    return [x, y, Math.cos(a) * len, Math.sin(a) * len] as const;
  });
  return <path d={dashes(pts)} stroke={color} strokeOpacity={opacity} strokeWidth={width} strokeLinecap="round" fill="none" />;
}

/** Soft white highlights (gloss) at the given ellipses. */
export function gloss(k: Kit, list: readonly (readonly [number, number, number, number])[], opacity = 0.8) {
  return (
    <g fill={k.hl()} opacity={opacity}>
      {list.map(([x, y, rx, ry], i) => (
        <ellipse key={i} cx={r1(x)} cy={r1(y)} rx={r1(rx)} ry={r1(ry)} />
      ))}
    </g>
  );
}

/**
 * Persian chelo: a dome of long-grain rice with its saffron cap. (cx, cy) is the centre of the base ellipse,
 * `s` the view squash (1 = straight overhead).
 */
export function riceDome(k: Kit, cx: number, cy: number, rx: number, h: number, s: number) {
  const ry = rx * s;
  const top = cy - h;
  const d = `M${nums(cx - rx, cy)}C${nums(cx - rx * 1.02, cy - h * 0.7, cx - rx * 0.55, top, cx, top)}C${nums(cx + rx * 0.55, top, cx + rx * 1.02, cy - h * 0.7, cx + rx, cy)}A${nums(rx, ry)} 0 0 1 ${nums(cx - rx, cy)}Z`;
  const grains = (n: number, area: readonly [number, number, number, number], len = 1.7) =>
    dashes(
      scatter(k.rng, k.fine ? n : Math.ceil(n / 3), area[0], area[1], area[2], area[3], 1.2).map(([x, y]) => {
        const a = (k.rng.next() - 0.5) * 2.4;
        return [x, y, Math.cos(a) * len, Math.sin(a) * len * 0.5] as const;
      }),
    );
  const body = [cx, cy - h * 0.42, rx * 0.74, h * 0.4] as const;
  const capY = top + Math.max(h * 0.22, ry * 0.32);
  const capR = rx * 0.48;
  return (
    <g>
      <path d={d} fill={k.rad("rice", [
        [0, "#FFFFFC"],
        [0.5, "#F7F1E4"],
        [0.82, "#E6D9C0"],
        [1, "#CDB993"],
      ], [0.36, 0.26, 0.9])} />
      <path d={grains(30, body, 1.3)} stroke="#D3C3A3" strokeOpacity={0.6} strokeWidth={0.7} strokeLinecap="round" />
      <path d={grains(20, [cx - rx * 0.22, cy - h * 0.55, rx * 0.48, h * 0.28], 1.3)} stroke="#FFFFFF" strokeWidth={0.75} strokeLinecap="round" />
      <ellipse cx={r1(cx + rx * 0.03)} cy={r1(capY)} rx={r1(capR)} ry={r1(Math.max(h * 0.2, capR * s * 0.9))} fill={k.rad("saf", [
        [0, "#FFC44E"],
        [0.55, "#F5A12A", 0.95],
        [1, "#EE9420", 0]
      ], [0.45, 0.42, 0.55])} />
      <path d={grains(14, [cx + rx * 0.03, capY, capR * 0.62, Math.max(h * 0.12, capR * s * 0.55)], 1.3)} stroke="#E38515" strokeOpacity={0.7} strokeWidth={0.7} strokeLinecap="round" />
      <path d={grains(10, [cx - rx * 0.05, capY - 0.6, capR * 0.55, Math.max(h * 0.1, capR * s * 0.45)], 1.3)} stroke="#FFE6A8" strokeOpacity={0.85} strokeWidth={0.7} strokeLinecap="round" />
    </g>
  );
}

/** Golden tahdig shards (the crisp crust from the bottom of the pot), leaning on the rice. */
export function tahdig(k: Kit, pieces: readonly (readonly [x: number, y: number, w: number, h: number, deg: number])[]) {
  const shapes = pieces.map(([x, y, w, h, deg]) => {
    const f = frame(x, y, deg);
    return `M${P(f(-w / 2, 0))}Q${P(f(-w * 0.45, -h * 0.9))} ${P(f(0, -h))}Q${P(f(w * 0.45, -h * 0.9))} ${P(f(w / 2, 0))}Q${P(f(0, h * 0.28))} ${P(f(-w / 2, 0))}Z`;
  });
  const dots = pieces.flatMap(([x, y, w, h]) => scatter(k.rng, k.fine ? 7 : 3, x, y - h * 0.5, w * 0.36, h * 0.36).map(([px, py]) => [px, py, 0.6, 0.3] as const));
  return (
    <g>
      <path d={shapes.join("")} fill={k.lin("tah", [
        [0, "#F8C766"],
        [0.5, "#E39A31"],
        [1, "#B1631B"],
      ])} />
      <path d={dashes(dots)} stroke="#A35512" strokeOpacity={0.65} strokeWidth={0.8} strokeLinecap="round" />
    </g>
  );
}

/** A charcoal-grilled tomato: glossy red, blistered and charred on one side, its green calyx on top. */
export function grilledTomato(k: Kit, cx: number, cy: number, r: number, s = 0.86) {
  const ry = r * s;
  const char = [
    [cx + r * 0.42, cy + ry * 0.38, r * 0.42, ry * 0.3],
    [cx + r * 0.66, cy - ry * 0.05, r * 0.26, ry * 0.36],
    [cx - r * 0.05, cy + ry * 0.66, r * 0.34, ry * 0.2],
  ] as const;
  const calyx = [0, 72, 144, 216, 288].map((deg) => {
    const a = ((deg + 20) * Math.PI) / 180;
    return [cx, cy - ry * 0.78, Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.18] as const;
  });
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx={r} ry={r1(ry)} fill={k.dome("#DB3A20", 0.45)} />
      {spots(char, k.rad("tch", [
        [0, "#2A0E05", 0.55],
        [0.5, "#2A0E05", 0.3],
        [1, "#2A0E05", 0],
      ], [0.5, 0.5, 0.5]))}
      <ellipse cx={r1(cx - r * 0.36)} cy={r1(cy - ry * 0.38)} rx={r1(r * 0.3)} ry={r1(ry * 0.22)} fill={k.hl()} />
      <path d={dashes(calyx)} stroke="#3E7A2C" strokeWidth={0.9} strokeLinecap="round" />
    </g>
  );
}

/** A lemon wedge seen from the side: rind arc, pale flesh with segment lines. */
export function lemonWedge(k: Kit, x: number, y: number, len: number, deg: number, color = "#F2C73A") {
  const f = frame(x, y, deg);
  const h = len * 0.42;
  const flesh = `M${P(f(0, 0))}L${P(f(len, 0))}Q${P(f(len * 0.5, -h * 0.12))} ${P(f(0, 0))}Z`;
  const rind = `M${P(f(0, 0))}Q${P(f(len * 0.5, h * 1.25))} ${P(f(len, 0))}Q${P(f(len * 0.5, h * 0.25))} ${P(f(0, 0))}Z`;
  const pulp = `M${P(f(len * 0.06, h * 0.06))}Q${P(f(len * 0.5, h * 0.9))} ${P(f(len * 0.94, h * 0.06))}Z`;
  return (
    <g>
      <path d={rind} fill={k.shade(color, 0.25)} />
      <path d={pulp} fill={k.lin(`lp${color.slice(1)}`, [
        [0, lit(color, 0.75)],
        [1, lit(color, 0.35)],
      ])} />
      <path d={flesh} fill={lit(color, 0.8)} />
      <path d={`M${P(f(len * 0.5, h * 0.05))}L${P(f(len * 0.5, h * 0.6))}M${P(f(len * 0.25, h * 0.05))}L${P(f(len * 0.32, h * 0.45))}M${P(f(len * 0.75, h * 0.05))}L${P(f(len * 0.68, h * 0.45))}`} stroke="#FFFBEA" strokeWidth={0.4} />
    </g>
  );
}

/** Flatbread (lavash / sangak) folded loosely, with toasted spots. */
export function flatbread(k: Kit, cx: number, cy: number, rx: number, ry: number, deg = 0) {
  const f = frame(cx, cy, deg);
  const d = `M${P(f(-rx, ry * 0.2))}Q${P(f(-rx * 0.9, -ry * 1.1))} ${P(f(-rx * 0.1, -ry))}Q${P(f(rx * 0.8, -ry * 1.05))} ${P(f(rx, -ry * 0.1))}Q${P(f(rx * 1.05, ry * 0.8))} ${P(f(rx * 0.2, ry))}Q${P(f(-rx * 0.9, ry * 1.1))} ${P(f(-rx, ry * 0.2))}Z`;
  const fold = `M${P(f(-rx * 0.85, ry * 0.1))}Q${P(f(0, -ry * 0.25))} ${P(f(rx * 0.9, -ry * 0.05))}`;
  const spots = scatter(k.rng, k.fine ? 16 : 6, cx, cy, rx * 0.8, ry * 0.75).map(([x, y]) => [x, y, k.rng.next() * 1.2, k.rng.next() * 0.6] as const);
  return (
    <g>
      <path d={d} fill={k.lin("brd", [
        [0, "#F6E3BC"],
        [0.6, "#E8C88E"],
        [1, "#C99A55"],
      ])} />
      <path d={fold} fill="none" stroke="#B98446" strokeOpacity={0.45} strokeWidth={0.9} strokeLinecap="round" />
      <path d={dashes(spots)} stroke="#A86B2C" strokeOpacity={0.55} strokeWidth={1.3} strokeLinecap="round" />
    </g>
  );
}

/** Parallel char marks across a shape (pass the clip from the caller when needed). */
export function grillMarks(x0: number, y0: number, x1: number, y1: number, n: number, deg: number, len: number, width = 1.4, color = "#3A1A0B", opacity = 0.6) {
  const a = (deg * Math.PI) / 180;
  const dx = Math.cos(a) * len;
  const dy = Math.sin(a) * len;
  const marks = [] as [number, number, number, number][];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    marks.push([x - dx / 2, y - dy / 2, dx, dy]);
  }
  return <path d={dashes(marks)} stroke={color} strokeOpacity={opacity} strokeWidth={width} strokeLinecap="round" />;
}
