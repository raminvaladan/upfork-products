// Pure planning helpers for the frame pipeline: smoothing, equal-motion thinning, coarse-to-fine order and atlas
// packing. No I/O, so the unit tests can check them directly.

/** Median of a small array of numbers. */
export function median(values) {
  const s = [...values].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** A running median over `win` neighbours (shrinking at the ends). Values that are null are skipped. */
export function smoothMedian(values, win = 5) {
  const r = win >> 1;
  return values.map((_, i) => {
    const near = [];
    for (let k = i - r; k <= i + r; k++) if (k >= 0 && k < values.length && values[k] != null) near.push(values[k]);
    return near.length ? median(near) : null;
  });
}

/**
 * Picks `n` of the frames so that the motion between picked neighbours is as even as possible.
 * `cum[i]` is the cumulative motion up to frame i (cum[0] = 0, non-decreasing). Returns sorted, unique indices that
 * always include the first and the last frame. `n >= cum.length` returns every frame.
 */
export function equalMotionPick(cum, n) {
  const count = cum.length;
  if (n >= count) return cum.map((_, i) => i);
  if (n < 2) return [0, count - 1].slice(0, Math.max(1, n));
  const total = cum[count - 1];
  const picked = new Set([0, count - 1]);
  const out = [0];
  let j = 0;
  for (let k = 1; k < n - 1; k++) {
    const target = (total * k) / (n - 1);
    while (j < count - 1 && cum[j + 1] <= target) j++;
    // The nearer of j and j + 1, but never a frame already taken and never past the room left for later picks.
    let best = j + 1 < count && Math.abs(cum[j + 1] - target) < Math.abs(cum[j] - target) ? j + 1 : j;
    const maxIndex = count - 1 - (n - 1 - k);
    best = Math.min(best, maxIndex);
    while (picked.has(best) && best < maxIndex) best++;
    while (picked.has(best) && best > 0) best--;
    if (picked.has(best)) continue;
    picked.add(best);
    out.push(best);
  }
  out.push(count - 1);
  return [...new Set(out)].sort((a, b) => a - b);
}

/** Puts `must` into a sorted pick list, replacing the nearest pick (never the first or the last). */
export function forceInclude(picks, must) {
  if (picks.includes(must)) return picks;
  let nearest = -1;
  let best = Infinity;
  for (let k = 1; k < picks.length - 1; k++) {
    const d = Math.abs(picks[k] - must);
    if (d < best) {
      best = d;
      nearest = k;
    }
  }
  const out = [...picks];
  if (nearest < 0) out.push(must);
  else out[nearest] = must;
  return [...new Set(out)].sort((a, b) => a - b);
}

/** How coarse a frame is in the load order: 0 = every 8th (and the last), 1 = every 4th, 2 = every 2nd, 3 = the rest. */
export function passLevel(i, count) {
  if (i % 8 === 0 || i === count - 1) return 0;
  if (i % 4 === 0) return 1;
  if (i % 2 === 0) return 2;
  return 3;
}

/** Frame indices from coarse to fine; within a level in order. */
export function coarseToFine(count) {
  const out = [];
  for (let level = 0; level <= 3; level++) for (let i = 0; i < count; i++) if (passLevel(i, count) === level) out.push(i);
  return out;
}

/** The smallest grid (columns × rows) for `n` frames of fw × fh px with a gutter, closest to square, within maxSide. */
export function gridFor(n, fw, fh, gutter, maxSide) {
  let best = null;
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols);
    const w = cols * fw + (cols + 1) * gutter;
    const h = rows * fh + (rows + 1) * gutter;
    if (w > maxSide || h > maxSide) continue;
    const waste = cols * rows - n;
    const score = Math.max(w, h) + waste * Math.min(fw, fh) * 0.5;
    if (!best || score < best.score) best = { cols, rows, width: w, height: h, score };
  }
  if (!best) throw new Error(`A ${fw}×${fh} frame does not fit a ${maxSide}px atlas`);
  return { cols: best.cols, rows: best.rows, width: best.width, height: best.height };
}

/**
 * Splits a clip's frames into atlases: frames taken in coarse-to-fine order, at most `maxFrames` an atlas, so the
 * first atlas holds the coarse pass and the clip can be scrubbed as soon as it lands.
 * Returns [{ frames: [index…], level }], level being the finest pass level inside the atlas.
 */
export function planAtlases(count, maxFrames) {
  const order = coarseToFine(count);
  const out = [];
  for (let k = 0; k < order.length; k += maxFrames) {
    const frames = order.slice(k, k + maxFrames);
    out.push({ frames, level: Math.max(...frames.map((i) => passLevel(i, count))) });
  }
  return out;
}

/**
 * The yaw table: muzzle x along the axis, normalised so the first frame is 0 and the last is 1, forced to rise
 * monotonically (a running max) so it can be inverted.
 */
export function monotoneYaw(xs) {
  const first = xs[0];
  const last = xs[xs.length - 1];
  const span = last - first || 1;
  let run = 0;
  return xs.map((x, i) => {
    const u = Math.min(1, Math.max(0, (x - first) / span));
    run = i === 0 ? 0 : Math.max(run, u);
    return i === xs.length - 1 ? 1 : run;
  });
}
