import type { LayoutInput, Placement } from "../types";
import { between, lerp, mulberry32 } from "./prng";
import {
  BLEED,
  assignDepth,
  defaultInset,
  depthFactor,
  depthScale,
  finish,
  sizeCards,
  stageUnit,
  tiltToward,
  type Work,
} from "./shared";

/**
 * "orbit": the cards ring the headline. Slots are spread round an ellipse shaped like the stage (seeded rotation and
 * jitter); the biggest cards take the roomiest slots, never two big ones side by side; each card sits part-way
 * between the headline's keep-out and the stage edge along its ray, tilted to face the headline.
 */
export function orbit(input: LayoutInput): Placement[] {
  const { items, stage, keepOut } = input;
  const n = items.length;
  if (!n) return [];
  const rand = mulberry32(input.seed * 7919 + n * 31 + 1);
  const pad = input.pad ?? 48;
  const inset = input.inset ?? defaultInset(stage.w);
  const k = depthFactor(input.depth);
  const sized = sizeCards(items, stageUnit(stage.w, stage.h, n), rand);
  const zs = assignDepth(sized, rand);
  const cx = keepOut.x + keepOut.w / 2;
  const cy = keepOut.y + keepOut.h / 2;

  const t0 = rand() * Math.PI * 2;
  const slots = Array.from({ length: n }, (_, s) => {
    const theta = t0 + (2 * Math.PI * s) / n + (rand() - 0.5) * ((2 * Math.PI) / n) * 0.36;
    const ux = Math.cos(theta) * (stage.w / 2);
    const uy = Math.sin(theta) * (stage.h / 2);
    const l = Math.hypot(ux, uy) || 1;
    return { ux: ux / l, uy: uy / l };
  });

  /** How far along a ray a card of half size (hw, hh) can sit: from clearing the keep-out to touching the stage. */
  const span = (u: { ux: number; uy: number }, hw: number, hh: number) => {
    const ax = Math.max(Math.abs(u.ux), 1e-6);
    const ay = Math.max(Math.abs(u.uy), 1e-6);
    const dIn = Math.min((keepOut.w / 2 + pad + hw) / ax, (keepOut.h / 2 + pad + hh) / ay);
    const roomX = u.ux > 0 ? stage.w - inset.x - hw - cx : cx - inset.x - hw;
    const vy = hh * (1 - 2 * BLEED);
    const roomY = u.uy > 0 ? stage.h - inset.y - vy - cy : cy - inset.y - vy;
    return { dIn, dOut: Math.min(roomX / ax, roomY / ay) };
  };
  const half = (i: number, f = 1) => {
    const s = depthScale(zs[i], k) * 1.04 * f;
    return { hw: (sized[i].w * s) / 2, hh: (sized[i].h * s) / 2 };
  };

  // Biggest first: each takes the free slot with the most room, keeping big cards apart.
  const big = new Set(sized.filter((c) => c.rank < Math.ceil(n * 0.3)).map((c) => c.index));
  const slotOf: number[] = new Array(n);
  const taken: number[] = new Array(n).fill(-1);
  for (const i of [...sized].sort((a, b) => a.rank - b.rank).map((c) => c.index)) {
    let best = -1;
    let bestFit = -Infinity;
    for (let s = 0; s < n; s++) {
      if (taken[s] >= 0) continue;
      const { hw, hh } = half(i);
      const { dIn, dOut } = span(slots[s], hw, hh);
      let fit = Math.min(dOut - dIn, 400) + rand() * 10;
      if (big.has(i) && n > 4) {
        for (const nb of [(s + 1) % n, (s + n - 1) % n]) if (taken[nb] >= 0 && big.has(taken[nb])) fit -= 1e4;
      }
      if (fit > bestFit) {
        bestFit = fit;
        best = s;
      }
    }
    taken[best] = i;
    slotOf[i] = best;
  }

  const cards: Work[] = sized.map((c) => {
    const i = c.index;
    const u = slots[slotOf[i]];
    // Shrink a card a little when its ray has no room for it.
    let f = 1;
    let { dIn, dOut } = span(u, half(i).hw, half(i).hh);
    while (dOut < dIn && f > 0.74) {
      f -= 0.06;
      ({ dIn, dOut } = span(u, half(i, f).hw, half(i, f).hh));
    }
    // Neighbouring slots alternate between hugging the headline and drifting out, so the ring never reads as a frame.
    const t = slotOf[i] % 2 === 0 ? between(rand, 0.12, 0.45) : between(rand, 0.52, 0.86);
    const r = dOut >= dIn ? lerp(dIn, dOut, t) : dIn;
    const x = cx + u.ux * r;
    const y = cy + u.uy * r;
    return { index: i, x, y, w: c.w * f, h: c.h * f, z: zs[i], ...tiltToward(x, y, cx, cy, stage, k, rand) };
  });

  return finish(input, cards, k, {});
}
