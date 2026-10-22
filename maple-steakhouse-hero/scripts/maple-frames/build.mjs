#!/usr/bin/env node
// The frame pipeline: maple-source.mp4 → keyed, cropped, motion-equalised frames packed into WebP atlases for two
// tiers, recoloured posters, and the generated manifest module the hero reads.
//
//   pnpm maple:frames                          (the input path is in package.json)
//   node scripts/maple-frames/build.mjs --input "<video>" [--frames <dir>] [--review] [--fresh]
//
// --frames reads the video's frames from a folder of %03d.png instead of extracting them: the restored frames
// that scripts/maple-frames/restore.mjs makes (the video's compression smear removed by Real-ESRGAN).
// --review writes contact sheets and 400% crops over every palette to .review/maple-frames/ and checks them.
// --fresh ignores the keyed-frame cache in the temp folder.
// Node only, paths through `path`, so it runs the same on Windows and with spaces in paths.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";
import { extractFrames, framesIn } from "./ffmpeg.mjs";
import * as K from "./keyer.mjs";
import { ATLAS, BUDGET, CLIPS, ENCODE, JUNCTION, POSTERS, SOURCE, TIERS } from "./segments.mjs";
import { equalMotionPick, forceInclude, gridFor, monotoneYaw, planAtlases, smoothMedian } from "./plan.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..", "..");
const heroDir = path.join(root, "src", "components", "maple-hero");
// Node strips the types of these two .ts modules itself (no build step): they import nothing.
const { palettes, paletteOrder } = await import(pathToFileURL(path.join(heroDir, "hero-settings.ts")).href);
const scarf = await import(pathToFileURL(path.join(heroDir, "engine", "scarf.ts")).href);

sharp.concurrency(Math.max(1, os.cpus().length - 1));

// ---------------------------------------------------------------------------------------------------------------
// Arguments

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  if (i < 0) return fallback;
  const v = process.argv[i + 1];
  return v && !v.startsWith("--") ? v : true;
}

const input = arg("--input");
if (!input || input === true || !fs.existsSync(input)) {
  console.error('Usage: node scripts/maple-frames/build.mjs --input "<path to maple-source.mp4>" [--review] [--fresh]');
  process.exit(1);
}
const outPublic = path.join(root, "public", "maple");
const review = Boolean(arg("--review", false));
const fresh = Boolean(arg("--fresh", false));
const reviewDir = path.join(root, ".review", "maple-frames");

const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1).padStart(5)}s]`, ...a);

// ---------------------------------------------------------------------------------------------------------------
// 1. Extract

const framesArg = arg("--frames");
const video = typeof framesArg === "string" ? framesIn(framesArg) : await extractFrames(input);
log(`extracted ${video.count} frames → ${video.dir}`);
if (video.count < CLIPS.rise.to || video.count < POSTERS.smile) {
  throw new Error(`The video has ${video.count} frames; the segment table needs ${Math.max(CLIPS.rise.to, POSTERS.smile)}.`);
}
const probe = await sharp(video.framePath(SOURCE.firstUsable)).metadata();
const W = probe.width;
const H = probe.height;
/** Pixel distances in the keyer were tuned at 720 lines; a 2× upscale scales them. */
const px = (v) => Math.max(1, Math.round((v * H) / 720));

// ---------------------------------------------------------------------------------------------------------------
// 2. Key every frame we keep (and its neighbours, for the temporal smoothing), cached in the temp folder

const keep = new Set();
for (const c of Object.values(CLIPS)) for (let n = c.from; n <= c.to; n++) keep.add(n);
for (const n of Object.values(POSTERS)) keep.add(n);
for (const n of keep) if (n < SOURCE.firstUsable) throw new Error(`Frame ${n} is part of the conditioning still`);

/** Contiguous runs of kept frames, each grown by one neighbour on both sides for the temporal median. */
function runs(frames) {
  const sorted = [...frames].sort((a, b) => a - b);
  const out = [];
  for (const n of sorted) {
    const last = out[out.length - 1];
    if (last && n === last.to + 1) last.to = n;
    else out.push({ from: n, to: n });
  }
  return out.map((r) => ({
    from: Math.max(SOURCE.firstUsable, r.from - 1),
    to: Math.min(video.count, r.to + 1),
  }));
}

const keyerSource = fs.readFileSync(path.join(here, "keyer.mjs"), "utf8");
const keyOpts = { band: px(3), edgeDepth: px(3) };
const cacheKey = createHash("sha1")
  .update(video.dir)
  .update(keyerSource)
  .update(JSON.stringify(keyOpts))
  .update("v6")
  .digest("hex")
  .slice(0, 12);
const cacheDir = path.join(os.tmpdir(), `maple-keyed-${cacheKey}`);
if (fresh) fs.rmSync(cacheDir, { recursive: true, force: true });
fs.mkdirSync(cacheDir, { recursive: true });
const keyedPath = (n) => path.join(cacheDir, `${String(n).padStart(3, "0")}.png`);
const metaPath = path.join(cacheDir, "meta.json");
const meta = fs.existsSync(metaPath) ? JSON.parse(fs.readFileSync(metaPath, "utf8")) : {};

async function readRgb(n) {
  const { data } = await sharp(video.framePath(n)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return data;
}

/**
 * The muzzle's blobs. The pink-by-RGB test from the brief (R > 185, R-G > 28, B > 125, R-B > 25, 125 < G < 200) also
 * takes the cream face in warm light on these frames, which pulled the "muzzle" up to the forehead. The nose is
 * told apart by hue instead: pink sits at hue 4–23.5° with saturation 0.22–0.5 and value ≥ 0.72; the cream face is
 * hue 26–28° and less saturated, the chestnut fur and the ear insides far more saturated. Only solid pixels in the
 * head area (the upper 45% of the subject) count; the pixels are grouped into blobs.
 */
function pinkBlobs(rgb, alpha, box) {
  const top = box.y0;
  const bottom = box.y0 + Math.round(0.45 * (box.y1 - box.y0));
  const mask = new Uint8Array(W * H);
  for (let y = top; y <= bottom; y++) {
    for (let x = box.x0; x <= box.x1; x++) {
      const p = y * W + x;
      if (alpha[p] < 0.99) continue;
      const [h, sat, v] = scarf.rgbToHsv(rgb[p * 3] / 255, rgb[p * 3 + 1] / 255, rgb[p * 3 + 2] / 255);
      if (h >= 4 && h <= 23.5 && sat >= 0.22 && sat <= 0.5 && v >= 0.72) mask[p] = 1;
    }
  }
  const joined = K.dilate(mask, W, H, px(2));
  const { labels } = K.components(joined, W, H);
  const blobs = new Map();
  for (let p = 0; p < W * H; p++) {
    if (!mask[p]) continue;
    const id = labels[p];
    const b = blobs.get(id) ?? { n: 0, sx: 0, sy: 0 };
    b.n++;
    b.sx += p % W;
    b.sy += Math.floor(p / W);
    blobs.set(id, b);
  }
  return [...blobs.values()].filter((b) => b.n > px(12)).map((b) => ({ x: b.sx / b.n, y: b.sy / b.n, n: b.n }));
}

/**
 * Follows the muzzle through a run of frames: the largest blob is the nose; when the largest jumps far from where
 * the nose was (a lit cheek winning for a frame), the blob nearest the last position is taken instead.
 */
function trackMuzzle(frames) {
  const out = [];
  let prev = null;
  for (const blobs of frames) {
    if (!blobs?.length) {
      out.push(prev);
      continue;
    }
    let pick = blobs.reduce((a, b) => (b.n > a.n ? b : a));
    if (prev && Math.hypot(pick.x - prev.x, pick.y - prev.y) > px(45)) {
      const near = blobs.reduce((a, b) => (Math.hypot(b.x - prev.x, b.y - prev.y) < Math.hypot(a.x - prev.x, a.y - prev.y) ? b : a));
      if (Math.hypot(near.x - prev.x, near.y - prev.y) <= px(45) && near.n >= pick.n * 0.3) pick = near;
    }
    prev = { x: pick.x, y: pick.y };
    out.push(prev);
  }
  return out;
}

function boxOf(alpha, min = 0.02) {
  let x0 = W;
  let y0 = H;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (alpha[y * W + x] > min) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  return { x0, y0, x1, y1 };
}

const toKey = [...keep].filter((n) => !meta[n] || !fs.existsSync(keyedPath(n)));
if (toKey.length) {
  log(`keying ${toKey.length} frames (cache ${cacheDir})`);
  for (const run of runs(toKey)) {
    // A sliding window of three keyed frames: previous, current, next.
    const load = async (n) => {
      if (n < run.from || n > run.to) return null;
      const rgb = await readRgb(n);
      const bg = K.medianBorder(rgb, W, H, px(24));
      const k = K.keyFrame(rgb, W, H, bg, keyOpts);
      return { n, rgb, bg, alpha: k.alpha };
    };
    let prev = null;
    let cur = await load(run.from);
    let next = await load(run.from + 1);
    for (let n = run.from; n <= run.to; n++) {
      if (keep.has(n)) {
        const alpha = K.temporalAlpha(prev, cur, next, prev?.rgb, cur.rgb, next?.rgb, W, H);
        const fg = K.decontaminate(cur.rgb, alpha, W, H, cur.bg);
        const rgba = Buffer.alloc(W * H * 4);
        for (let p = 0; p < W * H; p++) {
          rgba[p * 4] = fg[p * 3];
          rgba[p * 4 + 1] = fg[p * 3 + 1];
          rgba[p * 4 + 2] = fg[p * 3 + 2];
          rgba[p * 4 + 3] = Math.round(alpha[p] * 255);
        }
        await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).png({ compressionLevel: 1 }).toFile(keyedPath(n));
        const box = boxOf(alpha);
        meta[n] = { bg: cur.bg, box, blobs: pinkBlobs(cur.rgb, alpha, box) };
      }
      prev = cur;
      cur = next;
      next = await load(n + 2);
      if (!cur) break;
    }
    fs.writeFileSync(metaPath, JSON.stringify(meta));
    log(`  keyed ${run.from}–${run.to}`);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// 3. Measure: background, union crop, muzzle track, figure

const keptList = [...keep].sort((a, b) => a - b);
const bgAvg = [0, 1, 2].map((c) => Math.round(keptList.reduce((s, n) => s + meta[n].bg[c], 0) / keptList.length));
const background = "#" + bgAvg.map((v) => v.toString(16).padStart(2, "0")).join("");

const u = keptList.reduce(
  (a, n) => ({
    x0: Math.min(a.x0, meta[n].box.x0),
    y0: Math.min(a.y0, meta[n].box.y0),
    x1: Math.max(a.x1, meta[n].box.x1),
    y1: Math.max(a.y1, meta[n].box.y1),
  }),
  { x0: W, y0: H, x1: 0, y1: 0 },
);
const padX = Math.round(0.03 * (u.x1 - u.x0 + 1));
const padY = Math.round(0.03 * (u.y1 - u.y0 + 1));
const crop = {
  x: Math.max(0, u.x0 - padX),
  y: Math.max(0, u.y0 - padY),
};
crop.width = Math.min(W, u.x1 + 1 + padX) - crop.x;
crop.height = Math.min(H, u.y1 + 1 + padY) - crop.y;
// Even sizes keep the tiers' scaled sizes whole.
crop.width -= crop.width % 2;
crop.height -= crop.height % 2;
log(`background ${background}; union box ${u.x0},${u.y0}–${u.x1},${u.y1}; crop ${crop.width}×${crop.height} at ${crop.x},${crop.y}`);

// Muzzle per kept frame: tracked through each contiguous run, then smoothed with a 5-frame median.
const muzzle = {};
for (const r of runs(keptList)) {
  const ns = [];
  for (let n = r.from; n <= r.to; n++) if (keep.has(n)) ns.push(n);
  const track = trackMuzzle(ns.map((n) => meta[n].blobs));
  const xs = smoothMedian(track.map((m) => m?.x ?? null));
  const ys = smoothMedian(track.map((m) => m?.y ?? null));
  ns.forEach((n, i) => (muzzle[n] = xs[i] == null ? null : { x: xs[i], y: ys[i] }));
}
const missingMuzzle = keptList.filter((n) => !muzzle[n]);
if (missingMuzzle.length) log(`  no muzzle found in frames ${missingMuzzle.join(", ")} (neighbours stand in)`);
const fillMuzzle = (n) => {
  if (muzzle[n]) return muzzle[n];
  for (let d = 1; d < 40; d++) for (const m of [n - d, n + d]) if (muzzle[m]) return muzzle[m];
  return { x: crop.x + crop.width / 2, y: crop.y + crop.height * 0.25 };
};
const norm = (m) => [round4((m.x - crop.x) / crop.width), round4((m.y - crop.y) / crop.height)];

function round4(v) {
  return Math.round(v * 10000) / 10000;
}

async function keyedRaw(n) {
  const { data } = await sharp(keyedPath(n)).raw().toBuffer({ resolveWithObject: true });
  return data;
}

/**
 * Her head in frame `n` (source px): its edges beside the mouth (the cheeks) and over the whole head down to the
 * mouth (the ears stick out further), left and right, and its top (the horns). The hero places her speech beside
 * her head, clear of her face, on whichever side has room.
 */
const headEdges = new Map();
async function headEdgeOf(n) {
  if (headEdges.has(n)) return headEdges.get(n);
  const rgba = await keyedRaw(n);
  const m = fillMuzzle(n);
  const on = (x, y) => rgba[(y * W + x) * 4 + 3] > 128;
  const rows = (ya, yb) => [Math.max(0, Math.round(ya)), Math.min(H - 1, Math.round(yb))];
  const left = (ya, yb) => {
    const [a, b] = rows(ya, yb);
    let edge = W;
    for (let y = a; y <= b; y++) for (let x = 0; x < edge; x++) if (on(x, y)) { edge = x; break; }
    return edge;
  };
  const right = (ya, yb) => {
    const [a, b] = rows(ya, yb);
    let edge = -1;
    for (let y = a; y <= b; y++) for (let x = W - 1; x > edge; x--) if (on(x, y)) { edge = x; break; }
    return edge;
  };
  const e = {
    cheekL: left(m.y - px(20), m.y + px(25)),
    headL: left(m.y - px(140), m.y + px(25)),
    cheekR: right(m.y - px(20), m.y + px(25)),
    headR: right(m.y - px(140), m.y + px(25)),
    top: H,
  };
  for (let y = 0; y < Math.round(m.y) && e.top === H; y++) for (let x = e.headL; x <= e.headR; x++) if (on(x, y)) { e.top = y; break; }
  headEdges.set(n, e);
  return e;
}
const normHead = (e) => [
  round4((e.cheekL - crop.x) / crop.width),
  round4((e.headL - crop.x) / crop.width),
  round4((e.cheekR - crop.x) / crop.width),
  round4((e.headR - crop.x) / crop.width),
  round4((e.top - crop.y) / crop.height),
];

/** The figure in the neutral poster: horns' top, hooves' line, and where the hooves stand. */
async function figureOf(n) {
  const rgba = await keyedRaw(n);
  const box = meta[n].box;
  const band = Math.max(2, Math.round(0.03 * (box.y1 - box.y0)));
  let fx0 = W;
  let fx1 = 0;
  for (let y = box.y1 - band; y <= box.y1; y++) {
    for (let x = box.x0; x <= box.x1; x++) {
      if (rgba[(y * W + x) * 4 + 3] > 128) {
        fx0 = Math.min(fx0, x);
        fx1 = Math.max(fx1, x);
      }
    }
  }
  return {
    top: round4((box.y0 - crop.y) / crop.height),
    feet: round4((box.y1 + 1 - crop.y) / crop.height),
    stanceX: round4(((fx0 + fx1) / 2 - crop.x) / crop.width),
    stanceWidth: round4((fx1 - fx0) / crop.width),
  };
}
const figure = await figureOf(POSTERS.neutral);
log(`figure (neutral): top ${figure.top}, feet ${figure.feet}, stance ${figure.stanceX} ± ${figure.stanceWidth / 2}`);

// ---------------------------------------------------------------------------------------------------------------
// 4. Motion curves, junction, tier selection

/** A small premultiplied copy of a keyed frame inside the crop, for comparisons. */
const smallCache = new Map();
async function small(n, region = null) {
  const key = `${n}|${region ? region.join(",") : ""}`;
  if (smallCache.has(key)) return smallCache.get(key);
  const ext = region
    ? { left: crop.x, top: crop.y, width: crop.width, height: Math.round(crop.height * region[1]) }
    : { left: crop.x, top: crop.y, width: crop.width, height: crop.height };
  const { data } = await sharp(keyedPath(n))
    .extract(ext)
    .resize({ width: Math.round(ext.width / 4) })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const out = new Float32Array(data.length / 4 * 3);
  for (let p = 0, q = 0; p < data.length; p += 4, q += 3) {
    const a = data[p + 3] / 255;
    out[q] = data[p] * a;
    out[q + 1] = data[p + 1] * a;
    out[q + 2] = data[p + 2] * a;
  }
  smallCache.set(key, out);
  return out;
}

function mad(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
  return s / a.length;
}

const motion = {};
for (const [name, c] of Object.entries(CLIPS)) {
  const cum = [0];
  for (let n = c.from + 1; n <= c.to; n++) cum.push(cum[cum.length - 1] + mad(await small(n - 1), await small(n)));
  motion[name] = cum;
}
log(`motion: ${Object.entries(motion).map(([k, v]) => `${k} ${v[v.length - 1].toFixed(1)}`).join(", ")}`);

// The junction: the axis frame whose head region looks most like the end of `lower`.
const head91 = await small(JUNCTION.from, [0, JUNCTION.headRegion]);
let junction = CLIPS.axis.from;
let junctionScore = Infinity;
const junctionScores = [];
for (let n = CLIPS.axis.from; n <= CLIPS.axis.to; n++) {
  const s = mad(head91, await small(n, [0, JUNCTION.headRegion]));
  junctionScores.push([n, s]);
  if (s < junctionScore) {
    junctionScore = s;
    junction = n;
  }
}
log(`junction: lower ends at ${JUNCTION.from}; closest axis frame ${junction} (head MAD ${junctionScore.toFixed(2)})`);

const selection = {};
for (const [tier, spec] of Object.entries(TIERS)) {
  selection[tier] = {};
  for (const [name, c] of Object.entries(CLIPS)) {
    const total = c.to - c.from + 1;
    const want = spec.counts[name] === "all" ? total : spec.counts[name];
    let picks = equalMotionPick(motion[name], want);
    if (name === "axis") picks = forceInclude(picks, junction - c.from);
    selection[tier][name] = picks.map((i) => c.from + i);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// 5. Scarf mean luma (measured once, used by the shader to keep the knit's shading)

async function scarfMeanLuma(frames) {
  let sum = 0;
  let wsum = 0;
  for (const n of frames) {
    const { data } = await sharp(keyedPath(n))
      .extract({ left: crop.x, top: crop.y, width: crop.width, height: crop.height })
      .raw()
      .toBuffer({ resolveWithObject: true });
    for (let p = 0; p < data.length; p += 4) {
      if (data[p + 3] < 250) continue;
      const r = data[p] / 255;
      const g = data[p + 1] / 255;
      const b = data[p + 2] / 255;
      const m = scarf.scarfMask(r, g, b);
      if (m < 0.5) continue;
      sum += scarf.luma(r, g, b) * m;
      wsum += m;
    }
  }
  return wsum ? sum / wsum : 0.6;
}
const meanLuma = round4(await scarfMeanLuma([POSTERS.neutral, 150, junction, CLIPS.axis.to, CLIPS.rise.to]));
log(`scarf mean luma ${meanLuma}`);

// ---------------------------------------------------------------------------------------------------------------
// 6. Encode atlases per tier

function tierSize(spec) {
  const s = (spec.scale * 720) / H;
  const w = Math.round((crop.width * s) / 2) * 2;
  const h = Math.round((crop.height * s) / 2) * 2;
  return { width: w, height: h };
}

async function frameRgba(n, size) {
  const { data } = await sharp(keyedPath(n))
    .extract({ left: crop.x, top: crop.y, width: crop.width, height: crop.height })
    .resize({ width: size.width, height: size.height, fit: "fill", kernel: "lanczos3" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  return data;
}

function shortHash(buf) {
  return createHash("sha1").update(buf).digest("hex").slice(0, 8);
}

async function encodeTier(tier, spec, quality) {
  const size = tierSize(spec);
  const clips = {};
  const files = [];
  let bytes = 0;
  for (const name of Object.keys(CLIPS)) {
    const src = selection[tier][name];
    const plan = planAtlases(src.length, ATLAS.maxFrames);
    const rects = new Array(src.length);
    const atlases = [];
    for (let a = 0; a < plan.length; a++) {
      const grid = gridFor(plan[a].frames.length, size.width, size.height, ATLAS.gutter, ATLAS.maxSide);
      const sheet = Buffer.alloc(grid.width * grid.height * 4);
      for (let k = 0; k < plan[a].frames.length; k++) {
        const i = plan[a].frames[k];
        const col = k % grid.cols;
        const row = Math.floor(k / grid.cols);
        const x = ATLAS.gutter + col * (size.width + ATLAS.gutter);
        const y = ATLAS.gutter + row * (size.height + ATLAS.gutter);
        const rgba = await frameRgba(src[i], size);
        for (let yy = 0; yy < size.height; yy++) {
          rgba.copy(sheet, ((y + yy) * grid.width + x) * 4, yy * size.width * 4, (yy + 1) * size.width * 4);
        }
        rects[i] = [a, x, y];
      }
      const webp = await sharp(sheet, { raw: { width: grid.width, height: grid.height, channels: 4 } })
        .webp({ quality, alphaQuality: ENCODE.alphaQuality, effort: ENCODE.effort, smartSubsample: true })
        .toBuffer();
      const file = `${name}-${a}-${shortHash(webp)}.webp`;
      files.push({ file, webp });
      bytes += webp.length;
      atlases.push({ url: `/maple/frames/${tier}/${file}`, width: grid.width, height: grid.height, bytes: webp.length, level: plan[a].level });
    }
    const head = [];
    for (const n of src) head.push(normHead(await headEdgeOf(n)));
    clips[name] = {
      src,
      rects,
      atlases,
      muzzle: src.map((n) => norm(fillMuzzle(n))),
      head,
    };
    if (name === "axis") {
      clips[name].yaw = monotoneYaw(src.map((n) => fillMuzzle(n).x)).map(round4);
    }
  }
  return { size, clips, files, bytes };
}

const tiers = {};
for (const [tier, spec] of Object.entries(TIERS)) {
  let quality = ENCODE.quality;
  let result = await encodeTier(tier, spec, quality);
  while (result.bytes > BUDGET[tier] && quality - 5 >= ENCODE.minQuality) {
    log(`  ${tier}: ${(result.bytes / 1024).toFixed(0)} KB is over ${(BUDGET[tier] / 1024).toFixed(0)} KB at q${quality}; trying q${quality - 5}`);
    quality -= 5;
    result = await encodeTier(tier, spec, quality);
  }
  if (result.bytes > BUDGET[tier]) log(`  ! ${tier} stays over budget at q${quality}: ${(result.bytes / 1024).toFixed(0)} KB`);
  const dir = path.join(outPublic, "frames", tier);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  for (const f of result.files) fs.writeFileSync(path.join(dir, f.file), f.webp);
  tiers[tier] = { scale: spec.scale, quality, frame: result.size, bytes: result.bytes, clips: result.clips };
  log(`${tier}: ${result.size.width}×${result.size.height} frames, q${quality}, ${(result.bytes / 1024).toFixed(0)} KB in ${result.files.length} atlases`);
}

// ---------------------------------------------------------------------------------------------------------------
// 7. Posters: neutral and smile, per tier, native and with each palette's scarf colour baked in

const scarfTargets = [...new Set(paletteOrder.map((k) => palettes[k].scarf).filter(Boolean).map((h) => h.toLowerCase()))];

async function poster(n, size, target) {
  const rgba = await frameRgba(n, size);
  if (target) {
    const t = scarf.hexToRgb(target);
    const mask = scarf.scarfMaskImage(rgba, size.width, size.height);
    for (let p = 0; p < rgba.length; p += 4) {
      if (rgba[p + 3] === 0) continue;
      const [r, g, b] = scarf.recolour([rgba[p] / 255, rgba[p + 1] / 255, rgba[p + 2] / 255], t, meanLuma, 1, mask[p / 4]);
      rgba[p] = Math.round(r * 255);
      rgba[p + 1] = Math.round(g * 255);
      rgba[p + 2] = Math.round(b * 255);
    }
  }
  return sharp(rgba, { raw: { width: size.width, height: size.height, channels: 4 } })
    .webp({ quality: ENCODE.quality, alphaQuality: ENCODE.alphaQuality, effort: ENCODE.effort, smartSubsample: true })
    .toBuffer();
}

const posterDir = path.join(outPublic, "posters");
fs.rmSync(posterDir, { recursive: true, force: true });
fs.mkdirSync(posterDir, { recursive: true });
const posters = { size: {}, neutral: { variants: {}, bytes: {} }, smile: { variants: {}, bytes: {} } };
for (const [tier, spec] of Object.entries(TIERS)) posters.size[tier] = tierSize(spec);
for (const [pose, n] of Object.entries(POSTERS)) {
  for (const variant of ["native", ...scarfTargets]) {
    posters[pose].variants[variant] = {};
    for (const [tier, spec] of Object.entries(TIERS)) {
      const webp = await poster(n, tierSize(spec), variant === "native" ? null : variant);
      const file = `${pose}-${variant === "native" ? "native" : variant.slice(1)}-${tier}-${shortHash(webp)}.webp`;
      fs.writeFileSync(path.join(posterDir, file), webp);
      posters[pose].variants[variant][tier] = `/maple/posters/${file}`;
      if (variant === "native") posters[pose].bytes[tier] = webp.length;
    }
  }
}
{
  const size = tierSize(TIERS.desktop);
  const tiny = await sharp(await frameRgba(POSTERS.neutral, size), { raw: { ...size, channels: 4 } })
    .resize({ width: 16 })
    .webp({ quality: 60, alphaQuality: 60 })
    .toBuffer();
  posters.placeholder = `data:image/webp;base64,${tiny.toString("base64")}`;
}
log(`posters: neutral ${(posters.neutral.bytes.desktop / 1024).toFixed(1)} KB desktop / ${(posters.neutral.bytes.mobile / 1024).toFixed(1)} KB mobile, ${1 + scarfTargets.length} scarf variants each`);

// ---------------------------------------------------------------------------------------------------------------
// 8. The manifest module

const manifest = {
  version: createHash("sha1")
    .update(JSON.stringify(tiers))
    .update(JSON.stringify(posters))
    .digest("hex")
    .slice(0, 10),
  source: { width: W, height: H, fps: SOURCE.fps, frames: video.count },
  crop,
  background,
  figure,
  muzzle: { neutral: norm(fillMuzzle(POSTERS.neutral)), smile: norm(fillMuzzle(POSTERS.smile)) },
  head: { neutral: normHead(await headEdgeOf(POSTERS.neutral)), smile: normHead(await headEdgeOf(POSTERS.smile)) },
  junction: { source: junction, frames: 4 },
  scarf: { meanLuma },
  posters,
  tiers: Object.fromEntries(
    Object.entries(tiers).map(([k, t]) => [k, { scale: t.scale, frame: t.frame, bytes: t.bytes, clips: t.clips }]),
  ),
};

const body = `// Generated by scripts/maple-frames/build.mjs from maple-source.mp4. Do not edit: run \`pnpm maple:frames\`.
// A .ts module (not JSON in public/), so UpFork's importer can see and host every /maple/… path it names.
import type { MapleManifest } from "./engine/types";

export const mapleManifest: MapleManifest = ${JSON.stringify(manifest)};
`;
const manifestPath = path.join(heroDir, "maple-manifest.ts");
fs.writeFileSync(manifestPath, body);
log(`manifest ${(Buffer.byteLength(body) / 1024).toFixed(1)} KB → ${path.relative(root, manifestPath)}`);

// ---------------------------------------------------------------------------------------------------------------
// 9. Summary (and the review sheets)

console.log("\nSummary");
console.log(`  source      ${W}×${H}, ${video.count} frames; background ${background}`);
console.log(`  crop        ${crop.width}×${crop.height} at (${crop.x}, ${crop.y})`);
console.log(`  junction    axis frame ${junction} (lower ends at ${JUNCTION.from})`);
for (const [tier, t] of Object.entries(tiers)) {
  const counts = Object.entries(t.clips).map(([k, c]) => `${k} ${c.src.length}`).join(", ");
  console.log(`  ${tier.padEnd(11)} ${t.frame.width}×${t.frame.height}, ${counts}; ${(t.bytes / 1024).toFixed(0)} KB (q${t.quality})`);
}
const ax = tiers.desktop.clips.axis;
console.log(`  axis muzzle x: first ${fillMuzzle(ax.src[0]).x.toFixed(1)}, junction ${fillMuzzle(junction).x.toFixed(1)}, last ${fillMuzzle(ax.src[ax.src.length - 1]).x.toFixed(1)} (source px; far left → slight right)`);
console.log(`  neutral muzzle ${fillMuzzle(POSTERS.neutral).x.toFixed(1)}, ${fillMuzzle(POSTERS.neutral).y.toFixed(1)}`);

if (review) {
  const { writeReview } = await import("./review.mjs");
  await writeReview({ root, reviewDir, manifest, palettes, paletteOrder, keyedPath, crop, W, H, junctionScores, log });
}
log("done");
