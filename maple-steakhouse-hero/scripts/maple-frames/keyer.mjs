// Pure helpers that turn a frame shot on a flat background into colour + alpha.
// Every function works on raw interleaved RGB (Uint8Array, 3 bytes a pixel) or on one value a pixel,
// so the unit tests can feed them small synthetic images. The pipeline in build.mjs strings them together.

/** Per-channel median of a border strip: the left, right and top `strip` pixels (the floor carries the shadow). */
export function medianBorder(rgb, w, h, strip = 24) {
  const hist = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
  let n = 0;
  const add = (x, y) => {
    const i = (y * w + x) * 3;
    hist[0][rgb[i]]++;
    hist[1][rgb[i + 1]]++;
    hist[2][rgb[i + 2]]++;
    n++;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < Math.min(strip, w); x++) add(x, y);
    for (let x = Math.max(strip, w - strip); x < w; x++) add(x, y);
  }
  for (let y = 0; y < Math.min(strip, h); y++) for (let x = strip; x < w - strip; x++) add(x, y);
  return hist.map((hc) => {
    let acc = 0;
    for (let v = 0; v < 256; v++) {
      acc += hc[v];
      if (acc * 2 >= n) return v;
    }
    return 255;
  });
}

/** d = the largest per-channel difference from the background colour. */
export function distanceMap(rgb, w, h, bg) {
  const d = new Uint8Array(w * h);
  for (let p = 0, i = 0; p < w * h; p++, i += 3) {
    const a = Math.abs(rgb[i] - bg[0]);
    const b = Math.abs(rgb[i + 1] - bg[1]);
    const c = Math.abs(rgb[i + 2] - bg[2]);
    d[p] = a > b ? (a > c ? a : c) : b > c ? b : c;
  }
  return d;
}

/** Every pixel reachable from the frame border through pixels where `passable` is set (4-connected). */
export function floodFromBorder(passable, w, h) {
  const out = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  const seed = (p) => {
    if (passable[p] && !out[p]) {
      out[p] = 1;
      queue[tail++] = p;
    }
  };
  for (let x = 0; x < w; x++) {
    seed(x);
    seed((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    seed(y * w);
    seed(y * w + w - 1);
  }
  while (head < tail) {
    const p = queue[head++];
    const x = p % w;
    if (x > 0) seed(p - 1);
    if (x < w - 1) seed(p + 1);
    if (p >= w) seed(p - w);
    if (p < w * (h - 1)) seed(p + w);
  }
  return out;
}

/** 4-connected components of `mask`: a label per pixel (0 = none) and, per label, its area and whether it touches the border. */
export function components(mask, w, h) {
  const labels = new Int32Array(w * h);
  const areas = [0];
  const border = [false];
  const queue = new Int32Array(w * h);
  let next = 1;
  for (let s = 0; s < w * h; s++) {
    if (!mask[s] || labels[s]) continue;
    const id = next++;
    let head = 0;
    let tail = 0;
    let area = 0;
    let touches = false;
    labels[s] = id;
    queue[tail++] = s;
    while (head < tail) {
      const p = queue[head++];
      area++;
      const x = p % w;
      const y = (p - x) / w;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) touches = true;
      const visit = (q) => {
        if (mask[q] && !labels[q]) {
          labels[q] = id;
          queue[tail++] = q;
        }
      };
      if (x > 0) visit(p - 1);
      if (x < w - 1) visit(p + 1);
      if (y > 0) visit(p - w);
      if (y < h - 1) visit(p + w);
    }
    areas.push(area);
    border.push(touches);
  }
  return { labels, areas, border };
}

/** Grows `mask` by `r` pixels (square neighbourhood), only into pixels where `allowed` is set (all when omitted). */
export function dilate(mask, w, h, r, allowed) {
  let cur = mask;
  for (let step = 0; step < r; step++) {
    const next = cur.slice();
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        if (cur[p] || (allowed && !allowed[p])) continue;
        if (
          (x > 0 && cur[p - 1]) ||
          (x < w - 1 && cur[p + 1]) ||
          (y > 0 && cur[p - w]) ||
          (y < h - 1 && cur[p + w]) ||
          (x > 0 && y > 0 && cur[p - w - 1]) ||
          (x < w - 1 && y > 0 && cur[p - w + 1]) ||
          (x > 0 && y < h - 1 && cur[p + w - 1]) ||
          (x < w - 1 && y < h - 1 && cur[p + w + 1])
        ) {
          next[p] = 1;
        }
      }
    }
    cur = next;
  }
  return cur;
}

/**
 * Background the border flood cannot reach: the gaps between the legs and under the arms.
 * Components of d < `thr` larger than `minArea` that do not touch the border, grown by `grow` px within d < `within`.
 */
export function enclosedHoles(d, w, h, { thr = 10, minArea = 250, grow = 2, within = 22, reached } = {}) {
  const tight = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) tight[p] = d[p] < thr && !(reached && reached[p]) ? 1 : 0;
  const { labels, areas, border } = components(tight, w, h);
  const holes = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) {
    const id = labels[p];
    if (id && !border[id] && areas[id] > minArea) holes[p] = 1;
  }
  const allowed = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) allowed[p] = d[p] < within ? 1 : 0;
  return dilate(holes, w, h, grow, allowed);
}

/** Rows holding foreground: the first and last row where `fg` is set (-1 when empty). */
export function verticalExtent(fg, w, h) {
  let top = -1;
  let bottom = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (fg[y * w + x]) {
        if (top < 0) top = y;
        bottom = y;
        break;
      }
    }
  }
  return { top, bottom };
}

/**
 * The contact shadow baked into the floor. In the floor zone (below `zone` of the subject's height), pixels whose
 * chromaticity matches the background within `chroma` and whose luminance is `lumMin`–`lumMax` of the background's
 * are shadow when they connect to the background through other such pixels (a region grown from the background
 * inside the zone). Growing from the background, not testing each pixel, keeps the grey sheen on a hoof and the
 * grey mix of white fur over a dark hoof: both match the colour test but sit inside the subject.
 */
export function floorShadow(rgb, w, h, bg, bgMask, { zone = 0.955, chroma = 0.035, lumMin = 0.45, lumMax = 1.0 } = {}) {
  const out = new Uint8Array(w * h);
  const fg = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) fg[p] = bgMask[p] ? 0 : 1;
  const { top, bottom } = verticalExtent(fg, w, h);
  if (top < 0) return { mask: out, from: h };
  const from = Math.floor(top + zone * (bottom - top));
  const bs = bg[0] + bg[1] + bg[2];
  const bc = [bg[0] / bs, bg[1] / bs, bg[2] / bs];
  const bl = luminance(bg[0], bg[1], bg[2]);
  const candidate = new Uint8Array(w * h);
  for (let y = from; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const i = p * 3;
      const s = rgb[i] + rgb[i + 1] + rgb[i + 2];
      if (s === 0) continue;
      const dc = Math.max(
        Math.abs(rgb[i] / s - bc[0]),
        Math.abs(rgb[i + 1] / s - bc[1]),
        Math.abs(rgb[i + 2] / s - bc[2]),
      );
      const l = luminance(rgb[i], rgb[i + 1], rgb[i + 2]) / bl;
      if (dc <= chroma && l >= lumMin && l <= lumMax) candidate[p] = 1;
    }
  }
  // Grow from the background inside the zone, through candidates only.
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  const seen = new Uint8Array(w * h);
  for (let y = from; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      if (bgMask[p]) {
        seen[p] = 1;
        queue[tail++] = p;
      }
    }
  }
  while (head < tail) {
    const p = queue[head++];
    if (!bgMask[p]) out[p] = 1;
    const x = p % w;
    const visit = (q) => {
      if (seen[q] || !candidate[q] || q < from * w) return;
      seen[q] = 1;
      queue[tail++] = q;
    };
    if (x > 0) visit(p - 1);
    if (x < w - 1) visit(p + 1);
    if (p >= w) visit(p - w);
    if (p < w * (h - 1)) visit(p + w);
  }
  // Background pixels in the zone darkened by the shadow (the soft fringe, d < flood) go too, or they would come
  // back as a grey sliver along the soft edge.
  for (let p = from * w; p < w * h; p++) if (bgMask[p] && candidate[p]) out[p] = 1;
  return { mask: out, from };
}

/**
 * A one-pixel anti-aliased edge for the floor zone, where the shadow cut leaves a hard step: alpha on pixels that
 * have both kept and cleared neighbours becomes the 3×3 mean.
 */
export function featherZone(alpha, w, h, from) {
  const out = alpha.slice();
  for (let y = Math.max(1, from); y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      let sum = 0;
      let lo = 1;
      let hi = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const a = alpha[p + dy * w + dx];
          sum += a;
          if (a < lo) lo = a;
          if (a > hi) hi = a;
        }
      }
      if (hi - lo > 0.5 && alpha[p] > 0) out[p] = Math.min(alpha[p], sum / 9);
    }
  }
  return out;
}

function smooth(e0, e1, x) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/** Rec. 709 luma of 0–255 values. */
export function luminance(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Alpha from the background mask: 1 outside it; inside it a soft edge, clamp((d - lo) / span), for pixels within
 * `depth` px of the subject; 0 deeper in. `forced` pixels (the keyed shadow) are always 0.
 */
export function alphaFromMask(d, bgMask, w, h, { lo = 6, span = 16, depth = 3, forced } = {}) {
  const alpha = new Float32Array(w * h);
  const subject = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) subject[p] = bgMask[p] ? 0 : 1;
  const near = dilate(subject, w, h, depth);
  for (let p = 0; p < w * h; p++) {
    if (forced && forced[p]) alpha[p] = 0;
    else if (!bgMask[p]) alpha[p] = 1;
    else if (near[p]) alpha[p] = Math.min(1, Math.max(0, (d[p] - lo) / span));
    else alpha[p] = 0;
  }
  return alpha;
}

/**
 * Sharper coverage at the silhouette. clamp((d - 6) / 16) saturates as soon as a pixel is ~15% chestnut fur, so the
 * outermost pixels keep the light background mixed into them and show as a pale rim on dark palettes. Near the
 * boundary (the subject's outer `inner` px and the soft ring outside it), coverage is instead the pixel's position
 * on the line from the background to F, the colour of the nearest solid interior pixel:
 *   α = (C - bg) · (F - bg) / |F - bg|².
 * Where F is too close to the background to tell (cream fur, contrast < `minContrast`), the plain formula stays:
 * there a mixed pixel looks like the fur anyway.
 */
export function refineEdgeAlpha(rgb, alpha, bgMask, forced, w, h, bg, { inner = 2, minContrast = 48, reach = 6 } = {}) {
  const out = alpha.slice();
  const nearBg = dilate(bgMask, w, h, inner);
  // Solid interior: subject pixels more than `inner` px from any background.
  const interior = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) interior[p] = !bgMask[p] && !nearBg[p] ? 1 : 0;
  // F for every pixel within `reach` of the interior: a breadth-first colour fill.
  const F = new Int16Array(w * h * 3).fill(-1);
  const dist = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  for (let p = 0; p < w * h; p++) {
    if (!interior[p]) continue;
    F[p * 3] = rgb[p * 3];
    F[p * 3 + 1] = rgb[p * 3 + 1];
    F[p * 3 + 2] = rgb[p * 3 + 2];
    queue[tail++] = p;
  }
  while (head < tail) {
    const p = queue[head++];
    if (dist[p] >= reach) continue;
    const x = p % w;
    const spread = (q) => {
      if (F[q * 3] >= 0) return;
      F[q * 3] = F[p * 3];
      F[q * 3 + 1] = F[p * 3 + 1];
      F[q * 3 + 2] = F[p * 3 + 2];
      dist[q] = dist[p] + 1;
      queue[tail++] = q;
    };
    if (x > 0) spread(p - 1);
    if (x < w - 1) spread(p + 1);
    if (p >= w) spread(p - w);
    if (p < w * (h - 1)) spread(p + w);
  }
  for (let p = 0; p < w * h; p++) {
    if (interior[p] || (forced && forced[p]) || alpha[p] === 0 || F[p * 3] < 0) continue;
    const fr = F[p * 3] - bg[0];
    const fg = F[p * 3 + 1] - bg[1];
    const fb = F[p * 3 + 2] - bg[2];
    const contrast = Math.max(Math.abs(fr), Math.abs(fg), Math.abs(fb));
    if (contrast < minContrast) continue;
    const cr = rgb[p * 3] - bg[0];
    const cg = rgb[p * 3 + 1] - bg[1];
    const cb = rgb[p * 3 + 2] - bg[2];
    const a = (cr * fr + cg * fg + cb * fb) / (fr * fr + fg * fg + fb * fb);
    out[p] = Math.min(alpha[p], Math.max(0, Math.min(1, a)));
  }
  return out;
}

/** Drops islands of alpha > 0 smaller than `minArea` pixels. */
export function removeSpecks(alpha, w, h, minArea = 40) {
  const mask = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) mask[p] = alpha[p] > 0 ? 1 : 0;
  const { labels, areas } = components(mask, w, h);
  const out = alpha.slice();
  for (let p = 0; p < w * h; p++) if (labels[p] && areas[labels[p]] < minArea) out[p] = 0;
  return out;
}

/**
 * The colour of the nearest solid interior pixel (alpha 1 with alpha 1 all round within `inner` px), for every
 * pixel within `reach` px of one; -1 elsewhere. Three values a pixel.
 */
export function nearestInterior(rgb, alpha, w, h, { inner = 2, reach = 6 } = {}) {
  const soft = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) soft[p] = alpha[p] < 0.999 ? 1 : 0;
  const nearSoft = dilate(soft, w, h, inner);
  const F = new Int16Array(w * h * 3).fill(-1);
  const dist = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  for (let p = 0; p < w * h; p++) {
    if (nearSoft[p]) continue;
    F[p * 3] = rgb[p * 3];
    F[p * 3 + 1] = rgb[p * 3 + 1];
    F[p * 3 + 2] = rgb[p * 3 + 2];
    queue[tail++] = p;
  }
  while (head < tail) {
    const p = queue[head++];
    if (dist[p] >= reach) continue;
    const x = p % w;
    const spread = (q) => {
      if (F[q * 3] >= 0) return;
      F[q * 3] = F[p * 3];
      F[q * 3 + 1] = F[p * 3 + 1];
      F[q * 3 + 2] = F[p * 3 + 2];
      dist[q] = dist[p] + 1;
      queue[tail++] = q;
    };
    if (x > 0) spread(p - 1);
    if (x < w - 1) spread(p + 1);
    if (p >= w) spread(p - w);
    if (p < w * (h - 1)) spread(p + w);
  }
  return F;
}

/**
 * Colour without the background mixed in. Where alpha >= minAlpha: fg = (C - (1 - a) bg) / a. Dividing by a small
 * alpha also multiplies the video's compression noise, and the source render has a rim light baked into the fur's
 * outline (invisible on its light-grey background, a pale speckled halo on oxblood or charcoal). So near the edge
 * the estimate leans on F, the colour of the solid fur right inside: fg = F + (estimate - F) · smoothstep(0.15, 0.6, a),
 * and may be at most `rimAllowance` levels brighter than F. Below minAlpha the colour is F itself, or, past F's
 * reach, the nearest known colour (a breadth-first fill). The hero draws its own, even rim light.
 */
export function decontaminate(rgb, alpha, w, h, bg, { minAlpha = 0.15, rimAllowance = 36 } = {}) {
  const out = new Uint8Array(w * h * 3);
  const known = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  const F = nearestInterior(rgb, alpha, w, h, { reach: 12 });
  // The solid pixels on the outline (within 2 px of a soft one) carry the baked rim too.
  const soft = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) soft[p] = alpha[p] > 0 && alpha[p] < 0.999 ? 1 : 0;
  const outline = dilate(soft, w, h, 2);
  let tail = 0;
  for (let p = 0; p < w * h; p++) {
    const a = alpha[p];
    const i = p * 3;
    const hasF = F[i] >= 0;
    if (a < minAlpha) {
      if (!hasF || a <= 0) continue;
      out[i] = F[i];
      out[i + 1] = F[i + 1];
      out[i + 2] = F[i + 2];
      known[p] = 1;
      queue[tail++] = p;
      continue;
    }
    const lean = a >= 0.999 ? 1 : smooth(minAlpha, 0.6, a);
    for (let c = 0; c < 3; c++) {
      let v = (rgb[i + c] - (1 - a) * bg[c]) / a;
      if (hasF && a < 0.999) v = Math.min(F[i + c] + (v - F[i + c]) * lean, F[i + c] + rimAllowance);
      else if (hasF && outline[p]) v = Math.min(v, F[i + c] + rimAllowance);
      out[i + c] = v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
    }
    known[p] = 1;
    queue[tail++] = p;
  }
  // Breadth-first: every unknown pixel takes the colour of the known neighbour that reached it first.
  let head = 0;
  while (head < tail) {
    const p = queue[head++];
    const x = p % w;
    const spread = (q) => {
      if (known[q]) return;
      known[q] = 1;
      out[q * 3] = out[p * 3];
      out[q * 3 + 1] = out[p * 3 + 1];
      out[q * 3 + 2] = out[p * 3 + 2];
      queue[tail++] = q;
    };
    if (x > 0) spread(p - 1);
    if (x < w - 1) spread(p + 1);
    if (p >= w) spread(p - w);
    if (p < w * (h - 1)) spread(p + w);
  }
  // A frame with no subject at all: fill with the background so nothing is undefined.
  if (tail === 0) for (let p = 0; p < w * h; p++) out.set(bg, p * 3);
  return out;
}

/**
 * Calms edge shimmer: where a pixel's colour holds still across t-1, t, t+1 (max channel change <= `still`),
 * its alpha becomes the median of the three frames' alphas.
 */
export function temporalAlpha(prev, cur, next, rgbPrev, rgbCur, rgbNext, w, h, { still = 6 } = {}) {
  const out = cur.alpha.slice();
  if (!prev || !next) return out;
  for (let p = 0, i = 0; p < w * h; p++, i += 3) {
    const a = cur.alpha[p];
    const ap = prev.alpha[p];
    const an = next.alpha[p];
    if (a === ap && a === an) continue;
    let move = 0;
    for (let c = 0; c < 3; c++) {
      move = Math.max(move, Math.abs(rgbCur[i + c] - rgbPrev[i + c]), Math.abs(rgbCur[i + c] - rgbNext[i + c]));
    }
    if (move > still) continue;
    out[p] = Math.max(Math.min(ap, a), Math.min(Math.max(ap, a), an));
  }
  return out;
}

/** Scales an area threshold measured at 1280×720 to this frame's size. */
export function scaledArea(area, w, h) {
  return Math.max(1, Math.round((area * (w * h)) / (1280 * 720)));
}

/**
 * The whole key for one frame. Returns the alpha (0–1 floats), the decontaminated colour and the masks used, so the
 * pipeline can smooth alpha over time and the verification can look at each step.
 */
export function keyFrame(rgb, w, h, bg, opts = {}) {
  const o = {
    flood: 22,
    core: 10,
    band: 3,
    holeThr: 10,
    holeArea: 250,
    edgeLo: 6,
    edgeSpan: 16,
    edgeDepth: 3,
    edgeInner: 2,
    // Projection matting (refineEdgeAlpha) assumes every edge pixel mixes the fur inside with the background; the
    // render's rim-lit outline breaks that and made alpha noisy, so it is off (Infinity) and the colour clamp in
    // decontaminate handles the pale outline instead.
    edgeContrast: Infinity,
    shadowZone: 0.955,
    shadowChroma: 0.035,
    shadowLumMin: 0.45,
    shadowLumMax: 1.0,
    speck: 40,
    ...opts,
  };
  const d = distanceMap(rgb, w, h, bg);
  // The flood runs freely through clear background (d < core) and reaches only `band` px further through the
  // softer d < flood edge: white fur in shade sits at d 15–40, so an unlimited d < 22 flood wanders into it
  // and leaves see-through specks in the tail tuft and fetlocks.
  const core = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) core[p] = d[p] < o.core ? 1 : 0;
  const coreReached = floodFromBorder(core, w, h);
  const soft = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) soft[p] = d[p] < o.flood ? 1 : 0;
  const reached = dilate(coreReached, w, h, o.band, soft);
  const holes = enclosedHoles(d, w, h, {
    thr: o.holeThr,
    minArea: scaledArea(o.holeArea, w, h),
    grow: 2,
    within: o.flood,
    reached,
  });
  const bgMask = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) bgMask[p] = reached[p] || holes[p] ? 1 : 0;

  const shadow = floorShadow(rgb, w, h, bg, bgMask, {
    zone: o.shadowZone,
    chroma: o.shadowChroma,
    lumMin: o.shadowLumMin,
    lumMax: o.shadowLumMax,
  });
  const forced = shadow.mask;
  for (let p = 0; p < w * h; p++) if (forced[p]) bgMask[p] = 1;

  let alpha = alphaFromMask(d, bgMask, w, h, { lo: o.edgeLo, span: o.edgeSpan, depth: o.edgeDepth, forced });
  alpha = refineEdgeAlpha(rgb, alpha, bgMask, forced, w, h, bg, { inner: o.edgeInner, minContrast: o.edgeContrast });
  alpha = featherZone(alpha, w, h, shadow.from);
  alpha = removeSpecks(alpha, w, h, scaledArea(o.speck, w, h));
  return { alpha, d, bgMask, holes, shadow: forced, shadowFrom: shadow.from };
}
