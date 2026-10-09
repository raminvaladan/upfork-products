import type { LayoutInput, Placement } from "../types";
import { between, mulberry32 } from "./prng";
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
 * "scatter": no ring, only the keep-out and the stage. Biggest first, each card tries a few dozen seeded spots and
 * keeps the one farthest from the cards already placed (best-candidate sampling), then the separation tidies up.
 */
export function scatter(input: LayoutInput): Placement[] {
  const { items, stage, keepOut } = input;
  const n = items.length;
  if (!n) return [];
  const rand = mulberry32(input.seed * 104729 + n * 17 + 3);
  const pad = input.pad ?? 48;
  const inset = input.inset ?? defaultInset(stage.w);
  const k = depthFactor(input.depth);
  const sized = sizeCards(items, stageUnit(stage.w, stage.h, n) * 0.9, rand);
  const zs = assignDepth(sized, rand);
  const cx = keepOut.x + keepOut.w / 2;
  const cy = keepOut.y + keepOut.h / 2;
  const ko = { x0: keepOut.x - pad, y0: keepOut.y - pad, x1: keepOut.x + keepOut.w + pad, y1: keepOut.y + keepOut.h + pad };

  const placed: { x: number; y: number; r: number }[] = [];
  const cards: Work[] = [];
  for (const c of [...sized].sort((a, b) => a.rank - b.rank)) {
    const s = depthScale(zs[c.index], k) * 1.04;
    const hw = (c.w * s) / 2;
    const hh = (c.h * s) / 2;
    const vy = hh * (1 - 2 * BLEED);
    const r = (hw + hh) / 2;
    let best = { x: cx, y: inset.y + vy, score: -Infinity };
    for (let t = 0; t < 48; t++) {
      const x = between(rand, inset.x + hw, Math.max(inset.x + hw + 1, stage.w - inset.x - hw));
      const y = between(rand, inset.y + vy, Math.max(inset.y + vy + 1, stage.h - inset.y - vy));
      // Inside the padded keep-out: a heavy penalty rather than a rejection, so small stages still place every card.
      const inside = x + hw > ko.x0 && x - hw < ko.x1 && y + hh > ko.y0 && y - hh < ko.y1;
      let score = inside ? -1e5 : 0;
      let nearest = Infinity;
      for (const p of placed) nearest = Math.min(nearest, Math.hypot(p.x - x, p.y - y) - p.r - r);
      score += placed.length ? nearest : 0;
      // A mild pull toward the headline keeps the cloud round it rather than in the corners.
      score -= Math.hypot((x - cx) / stage.w, (y - cy) / stage.h) * 60;
      if (score > best.score) best = { x, y, score };
    }
    placed.push({ x: best.x, y: best.y, r });
    cards.push({ index: c.index, x: best.x, y: best.y, w: c.w, h: c.h, z: zs[c.index], ...tiltToward(best.x, best.y, cx, cy, stage, k, rand) });
  }
  cards.sort((a, b) => a.index - b.index);
  return finish(input, cards, k, {});
}
