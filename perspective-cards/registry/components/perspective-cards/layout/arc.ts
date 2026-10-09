import type { LayoutInput, Placement } from "../types";
import { between, clamp, lerp, mulberry32 } from "./prng";
import { BLEED, CAPTION_ROOM, defaultInset, depthFactor, depthScale, finish, sizeCards, stageUnit, tiltToward, type Work } from "./shared";

/**
 * "arc": one wide arc round the headline, above it (side "above", for shorter sections) or below it (side "below",
 * how tablets show the gallery under a headline at the top). Big and small cards alternate along the arc, the big ones
 * near and the small ones far, so neighbours may overlap at different depths; a slight zig-zag keeps it from looking
 * ruled. Card sizes adapt so the set fills the arc's length.
 */
export function arc(input: LayoutInput): Placement[] {
  const { items, stage, keepOut } = input;
  const n = items.length;
  if (!n) return [];
  const side = input.side ?? "above";
  if (side === "below") return arcBelow(input);
  const rand = mulberry32(input.seed * 15485863 + n * 13 + 5);
  const pad = input.pad ?? 48;
  const inset = input.inset ?? defaultInset(stage.w);
  const k = depthFactor(input.depth);
  const sized = sizeCards(items, stageUnit(stage.w, stage.h, n), rand);
  const cx = keepOut.x + keepOut.w / 2;
  const cy = keepOut.y + keepOut.h / 2;

  // Positions 0…n-1 run from the right end to the left. Even positions take the big cards (biggest in the middle) and
  // sit near; odd positions take the small ones and sit far.
  const mid = (n - 1) / 2;
  const byMiddle = (ps: number[]) => ps.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid) || a - b);
  const even = byMiddle(Array.from({ length: n }, (_, p) => p).filter((p) => p % 2 === 0));
  const odd = byMiddle(Array.from({ length: n }, (_, p) => p).filter((p) => p % 2 === 1));
  const byRank = [...sized].sort((a, b) => a.rank - b.rank).map((c) => c.index);
  const atPos: number[] = new Array(n);
  even.forEach((p, j) => (atPos[p] = byRank[j]));
  odd.forEach((p, j) => (atPos[p] = byRank[even.length + j]));
  const zs: number[] = new Array(n);
  for (let p = 0; p < n; p++) zs[atPos[p]] = p % 2 === 0 ? between(rand, 0.4, 1) : between(rand, -1, -0.45);

  // Fit the sizes to the arc: a few passes, since the arc's radii depend on the card sizes. Above the headline the
  // arc is centred on it (its ends come down beside it when there is room); below it, the arc hangs from just under
  // the headline, ends high and middle low, filling the band.
  let g = 1;
  let geo = { rx: 0, ry: 0, a0: 0, ey: cy };
  for (let pass = 0; pass < 3; pass++) {
    const scaled = sized.map((c) => depthScale(zs[c.index], k) * g);
    const avgHw = sized.reduce((s, c, i) => s + (c.w * scaled[i]) / 2, 0) / n;
    const avgHh = sized.reduce((s, c, i) => s + (c.h * scaled[i]) / 2, 0) / n;
    const vy = avgHh * (1 - 2 * BLEED);
    const rx = Math.max(40, stage.w / 2 - inset.x - avgHw);
    const beside = rx * Math.cos(0.24) > keepOut.w / 2 + pad + avgHw;
    let ey: number;
    let ry: number;
    let a0: number;
    // The band the arc lives in when it can't wrap round the headline: above or below it, minus caption room.
    const bandTop = side === "above" ? inset.y : keepOut.y + keepOut.h + pad;
    const bandBottom = side === "above" ? keepOut.y - pad : stage.h - inset.y;
    const bandH = Math.max(80, bandBottom - bandTop);
    if (side === "above" && beside) {
      ey = cy;
      ry = Math.max(40, cy - inset.y - vy);
      a0 = 0.24;
    } else {
      // A shallow smile (below) or frown (above): ends near the headline, middle a little farther.
      ry = clamp(bandH - 2 * avgHh - CAPTION_ROOM, 24, 130);
      ey = side === "above" ? bandBottom - avgHh - CAPTION_ROOM : bandTop + avgHh;
      a0 = 0.12;
    }
    let len = 0;
    for (let s = 0, px = rx * Math.cos(a0), py = ry * Math.sin(a0); s < 48; s++) {
      const t = a0 + ((Math.PI - 2 * a0) * (s + 1)) / 48;
      const qx = rx * Math.cos(t);
      const qy = ry * Math.sin(t);
      len += Math.hypot(qx - px, qy - py);
      px = qx;
      py = qy;
    }
    const widths = sized.reduce((s, c, i) => s + c.w * scaled[i], 0);
    // Neighbours overlap a little (they sit at different depths); no card grows taller than its band.
    const band = side === "above" && beside ? ry * 0.62 : (bandH - CAPTION_ROOM) * 0.78;
    const tallest = Math.max(...sized.map((c, i) => c.h * scaled[i]));
    const fill = side === "above" && beside ? 1 : 1.22;
    g = clamp(g * Math.min((len * fill) / widths, band / tallest), 0.5, 1.6);
    geo = { rx, ry, a0, ey };
  }

  const step = (Math.PI - 2 * geo.a0) / n;
  const sign = side === "above" ? -1 : 1;
  const cards: Work[] = [];
  for (let p = 0; p < n; p++) {
    const i = atPos[p];
    const t = geo.a0 + step * (p + 0.5) + (rand() - 0.5) * step * 0.24;
    const zig = 1 + (p % 2 === 0 ? 0.06 : -0.08) + (rand() - 0.5) * 0.04;
    const x = cx + geo.rx * Math.cos(t);
    const y = geo.ey + sign * geo.ry * Math.sin(t) * zig;
    cards.push({ index: i, x, y, w: sized[i].w * g, h: sized[i].h * g, z: zs[i], ...tiltToward(x, y, cx, cy, stage, k, rand) });
  }
  cards.sort((a, b) => a.index - b.index);
  return finish(input, cards, k, { overlap: 0.3, gap: 12 });
}

/**
 * The arc under a headline (tablets): two shallow smiles, an amphitheatre. The near row runs the full width; the far
 * row sits higher, in the near row's gaps, a little smaller. Rows never overlap, so every caption stays readable.
 */
function arcBelow(input: LayoutInput): Placement[] {
  const { items, stage, keepOut } = input;
  const n = items.length;
  const rand = mulberry32(input.seed * 15485863 + n * 13 + 7);
  const pad = input.pad ?? 48;
  const inset = input.inset ?? defaultInset(stage.w);
  const k = depthFactor(input.depth);
  const sized = sizeCards(items, 1, rand);
  const cx = keepOut.x + keepOut.w / 2;
  const cy = keepOut.y + keepOut.h / 2;

  const nNear = Math.ceil(n / 2);
  const nFar = n - nNear;
  const byRank = [...sized].sort((a, b) => a.rank - b.rank).map((c) => c.index);
  // Big cards near, small far; within a row, a seeded shuffle so neighbours differ.
  const shuffle = (a: number[]) => a.map((v) => ({ v, r: rand() })).sort((p, q) => p.r - q.r).map((x) => x.v);
  const near = shuffle(byRank.slice(0, nNear));
  const far = shuffle(byRank.slice(nNear));

  const top = keepOut.y + keepOut.h + pad * 0.7;
  const bottom = stage.h - inset.y;
  const span = stage.w - 2 * inset.x;
  const slot = span / nNear;
  // Both rows curve like seats in an amphitheatre round the headline; the near row deeper.
  const sagNear = clamp(span * 0.085, 30, 72);
  const sagFar = sagNear * 0.55;
  const budget = Math.max(120, bottom - top - 2 * CAPTION_ROOM - sagNear - sagFar);
  const farH = budget / 2.12;
  const nearH = farH * 1.12;

  const cards: Work[] = [];
  let farBottom = top;
  const place = (row: number[], isNear: boolean, rowTop: number) => {
    row.forEach((i, j) => {
      const c = sized[i];
      const z = isNear ? between(rand, 0.25, 1) : between(rand, -1, -0.3);
      const s = depthScale(z, k);
      const variety = lerp(1, 0.86, c.rank / Math.max(1, n - 1));
      const fit = Math.min((slot * (isNear ? 0.86 : 0.78)) / s / c.w, (isNear ? nearH : farH) / s / c.h) * variety;
      const w = c.w * fit;
      const h = c.h * fit;
      // Near row: slots across the full width. Far row: the gaps between them, centred.
      const x = isNear ? inset.x + slot * (j + 0.5) : stage.w / 2 + (j - (row.length - 1) / 2) * slot;
      const u = (x - stage.w / 2) / (span / 2);
      const curve = (1 - u * u) * (isNear ? sagNear : sagFar);
      const y = rowTop + (h * s) / 2 + curve + (j % 2 ? -1 : 1) * 4;
      if (!isNear) farBottom = Math.max(farBottom, y + (h * s) / 2);
      cards.push({ index: i, x, y, w, h, z, ...tiltToward(x, y, cx, cy, stage, k * 1.15, rand) });
    });
  };
  place(far, false, top);
  place(near, true, (nFar ? farBottom : top) + CAPTION_ROOM + 4);
  cards.sort((a, b) => a.index - b.index);
  return finish(input, cards, k, { overlap: 0, gap: 10 });
}
