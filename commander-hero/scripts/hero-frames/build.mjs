#!/usr/bin/env node
/**
 * Turns the hero video into the frame sequence the page scrubs.
 *
 *   npm run hero:frames -- --input "C:/path with spaces/cat.mp4"
 *
 * Every frame ships as two layers:
 *   - a plate: the whole frame, tiny and blurred, packed with the others into one sprite. It carries the
 *     background's light exactly as the video has it, frame by frame, and is what the page shows round the cat;
 *   - a crop: the cat, sharp, with a soft alpha feather baked into every edge that lies inside the frame, so it
 *     melts into its own plate and no seam can show.
 *
 * Node only (no shell), paths may contain spaces. See README.md, "Regenerating the frames".
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import ffmpegStatic from "ffmpeg-static";
import sharp from "sharp";
import { writeManifestModule } from "./module.mjs";

// ---------------------------------------------------------------------------------------------------------------
// Options

const DEFAULTS = {
  frames: 90,
  desktop: 1600,
  mobile: 800,
  quality: 71,
  "mobile-quality": 0, // 0 = quality - 4
  out: "public/hero",
  "public-path": "", // "" = derived from --out when it sits in public/
  plate: 160,
  "plate-quality": 72,
  feather: 0.05,
  pad: 0.04,
  "poster-at": 0.35,
  "poster-quality": 82,
  threshold: 10,
  module: "components/hero/hero-manifest.ts",
};

function parseArgs(argv) {
  const opts = { ...DEFAULTS, reverse: false, debug: false, "keep-temp": false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith("--") || arg === "--") continue;
    const eq = arg.indexOf("=");
    const key = eq > 0 ? arg.slice(2, eq) : arg.slice(2);
    if (["reverse", "debug", "keep-temp"].includes(key) && eq < 0) {
      opts[key] = true;
      continue;
    }
    const value = eq > 0 ? arg.slice(eq + 1) : argv[++i];
    if (value === undefined) fail(`--${key} needs a value`);
    opts[key] = typeof DEFAULTS[key] === "number" ? Number(value) : value;
    if (typeof DEFAULTS[key] === "number" && !Number.isFinite(opts[key])) fail(`--${key} must be a number`);
  }
  if (!opts.input) fail('Missing --input "<path to the hero video>.mp4"');
  if (!opts["mobile-quality"]) opts["mobile-quality"] = Math.max(40, opts.quality - 4);
  return opts;
}

function pair(value, name) {
  if (value === undefined) return undefined;
  const parts = String(value).split(",").map(Number);
  if (parts.length !== 2 || parts.some((n) => !Number.isFinite(n))) fail(`--${name} takes two numbers: x,y`);
  return parts;
}

function fail(message) {
  console.error(`\n  hero:frames — ${message}\n`);
  process.exit(1);
}

// ---------------------------------------------------------------------------------------------------------------
// ffmpeg

const FFMPEG = process.env.FFMPEG_PATH || ffmpegStatic || "ffmpeg";

function run(args, { collect = false } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(FFMPEG, args, { windowsHide: true });
    const chunks = [];
    let stderr = "";
    child.stdout.on("data", (c) => collect && chunks.push(c));
    child.stderr.on("data", (c) => (stderr += c));
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0 || (!collect && args.length === 3)) resolve({ stdout: Buffer.concat(chunks), stderr });
      else reject(new Error(`ffmpeg exited with ${code}\n${stderr.slice(-2000)}`));
    });
  });
}

async function probe(input) {
  // `ffmpeg -i file` with no output exits non-zero but prints the stream info we need.
  const { stderr } = await run(["-hide_banner", "-i", input]);
  const video = stderr.match(/Stream #\d+:\d+[^\n]*Video:[^\n]*?(\d{2,5})x(\d{2,5})/);
  if (!video) fail(`Could not read a video stream from ${input}`);
  const fps = stderr.match(/(\d+(?:\.\d+)?) fps/);
  const dur = stderr.match(/Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/);
  return {
    width: Number(video[1]),
    height: Number(video[2]),
    fps: fps ? Number(fps[1]) : 0,
    duration: dur ? Number(dur[1]) * 3600 + Number(dur[2]) * 60 + Number(dur[3]) : 0,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Small image maths

/** Separable box blur on a single-channel float image. */
function boxBlur(src, w, h, r) {
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  const span = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    let acc = 0;
    for (let x = -r; x <= r; x++) acc += src[y * w + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[y * w + x] = acc / span;
      acc += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / span;
      acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
    }
  }
  return out;
}

const percentile = (values, p) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(p * (sorted.length - 1))))];
};

const smoothstep = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

const hex = (r, g, b) =>
  "#" + [r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");

async function pool(items, size, fn) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        results[i] = await fn(items[i], i);
      }
    }),
  );
  return results;
}

// ---------------------------------------------------------------------------------------------------------------
// Steps

/** Decodes the whole video small and measures how much the subject moves between neighbouring frames. */
async function measureMotion(input, src) {
  const w = 96;
  const h = Math.max(2, Math.round((w * src.height) / src.width / 2) * 2);
  const { stdout } = await run(
    ["-v", "error", "-i", input, "-an", "-vf", `scale=${w}:${h}:flags=area`, "-f", "rawvideo", "-pix_fmt", "gray", "pipe:1"],
    { collect: true },
  );
  const size = w * h;
  const count = Math.floor(stdout.length / size);
  // High-pass each frame: slow light changes in the background (a glow that grows) are not motion.
  const frames = [];
  for (let f = 0; f < count; f++) {
    const g = new Float32Array(size);
    for (let i = 0; i < size; i++) g[i] = stdout[f * size + i];
    const blur = boxBlur(g, w, h, 6);
    for (let i = 0; i < size; i++) g[i] -= blur[i];
    frames.push(g);
  }
  const diffs = [];
  for (let f = 1; f < count; f++) {
    let acc = 0;
    const a = frames[f - 1];
    const b = frames[f];
    for (let i = 0; i < size; i++) acc += Math.abs(b[i] - a[i]);
    diffs.push(acc / size);
  }
  return { count, diffs };
}

/** Drops the still frames AI videos tend to hold at either end, then picks frames at equal motion steps. */
function selectFrames(diffs, total, want) {
  const median = percentile(diffs, 0.5);
  const hold = Math.max(0.02, median * 0.25);
  let first = 0;
  while (first < diffs.length - 1 && diffs[first] < hold) first++;
  let last = diffs.length; // diffs[i] sits between frame i and i + 1
  while (last > first + 1 && diffs[last - 1] < hold) last--;

  // Subtract part of the noise floor so grain does not turn the curve back into plain time.
  const floor = percentile(diffs.slice(first, last), 0.1) * 0.5;
  const cumulative = [0];
  for (let i = first; i < last; i++) cumulative.push(cumulative.at(-1) + Math.max(diffs[i] - floor, 0) + 1e-4);
  const span = cumulative.at(-1);
  const available = last - first + 1;
  const count = Math.min(want, available);

  const picks = [];
  let j = 0;
  for (let k = 0; k < count; k++) {
    const target = count === 1 ? 0 : (k / (count - 1)) * span;
    while (j < cumulative.length - 1 && Math.abs(cumulative[j + 1] - target) <= Math.abs(cumulative[j] - target)) j++;
    picks.push(j);
  }
  // Keep the picks strictly increasing (they can collide where the video barely moves).
  for (let k = 1; k < picks.length; k++) if (picks[k] <= picks[k - 1]) picks[k] = picks[k - 1] + 1;
  for (let k = picks.length - 2; k >= 0; k--) if (picks[k] >= picks[k + 1]) picks[k] = picks[k + 1] - 1;
  return { indices: picks.map((p) => p + first), trimmed: [first, last], total };
}

async function extractFrames(input, indices, dir) {
  const expr = indices.map((n) => `eq(n\\,${n})`).join("+");
  await run([
    "-v", "error", "-i", input, "-an",
    "-vf", `select=${expr}`,
    "-fps_mode", "passthrough",
    "-compression_level", "1",
    path.join(dir, "src_%04d.png"),
  ]);
  const files = indices.map((_, k) => path.join(dir, `src_${String(k + 1).padStart(4, "0")}.png`));
  for (const file of files) if (!existsSync(file)) fail(`ffmpeg did not write ${file}`);
  return files;
}

/** Per-channel median of a strip along the left edge, over about ten frames. */
async function sampleBackground(files, src) {
  const strip = Math.max(4, Math.round(src.width * 0.1));
  const step = Math.max(1, Math.floor(files.length / 10));
  const hist = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
  let n = 0;
  for (let k = 0; k < files.length; k += step) {
    const { data } = await sharp(files[k])
      .extract({ left: 0, top: 0, width: strip, height: src.height })
      .resize(Math.round(strip / 4))
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    for (let i = 0; i < data.length; i += 3) {
      hist[0][data[i]]++;
      hist[1][data[i + 1]]++;
      hist[2][data[i + 2]]++;
    }
    n += data.length / 3;
  }
  const median = (h) => {
    let acc = 0;
    for (let v = 0; v < 256; v++) if ((acc += h[v]) >= n / 2) return v;
    return 0;
  };
  return hex(median(hist[0]), median(hist[1]), median(hist[2]));
}

/**
 * Where the cat is: the union, over every picked frame, of pixels with fine detail the blurred plate cannot carry
 * (fur, whiskers, edges). A flat colour key would fail here: the background is a vignette with changing light.
 */
async function findSubject(files, src, opts, tmp) {
  const w = 480;
  const h = Math.round((w * src.height) / src.width);
  const union = new Uint8Array(w * h);
  await pool(files, 4, async (file) => {
    const base = sharp(file).resize(w, h).greyscale();
    const [sharpPx, softPx] = await Promise.all([
      base.clone().raw().toBuffer(),
      base.clone().blur(4).raw().toBuffer(),
    ]);
    const hit = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) hit[i] = Math.abs(sharpPx[i] - softPx[i]) > opts.threshold ? 1 : 0;
    // Keep only dense detail: isolated hits are grain and compression noise.
    const r = 3;
    const sat = new Uint32Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) {
      let row = 0;
      for (let x = 0; x < w; x++) {
        row += hit[y * w + x];
        sat[(y + 1) * (w + 1) + x + 1] = sat[y * (w + 1) + x + 1] + row;
      }
    }
    const need = Math.ceil((2 * r + 1) ** 2 * 0.22);
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
        const c = sat[y1 * (w + 1) + x1] - sat[y0 * (w + 1) + x1] - sat[y1 * (w + 1) + x0] + sat[y0 * (w + 1) + x0];
        if (c >= need) union[y * w + x] = 1;
      }
    }
  });

  const minCol = Math.max(2, Math.round(h * 0.006));
  const minRow = Math.max(2, Math.round(w * 0.006));
  const cols = new Array(w).fill(0);
  const rows = new Array(h).fill(0);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!union[y * w + x]) continue;
      cols[x]++;
      rows[y]++;
    }
  }
  let x0 = cols.findIndex((c) => c >= minCol);
  let x1 = w - 1 - [...cols].reverse().findIndex((c) => c >= minCol);
  let y0 = rows.findIndex((c) => c >= minRow);
  let y1 = h - 1 - [...rows].reverse().findIndex((c) => c >= minRow);
  if (x0 < 0 || y0 < 0) [x0, x1, y0, y1] = [0, w - 1, 0, h - 1];

  if (opts.debug) {
    const img = Buffer.alloc(w * h);
    for (let i = 0; i < w * h; i++) img[i] = union[i] ? 255 : 0;
    await sharp(img, { raw: { width: w, height: h, channels: 1 } }).png().toFile(path.join(tmp, "subject-mask.png"));
  }

  // Normalise, pad, and snap edges that nearly touch the frame onto it, so they stay hard.
  const snap = (v) => (v < 0.012 ? 0 : v > 0.988 ? 1 : v);
  const left = snap(Math.max(0, x0 / w - opts.pad));
  const right = snap(Math.min(1, (x1 + 1) / w + opts.pad));
  const top = snap(Math.max(0, y0 / h - opts.pad));
  const bottom = snap(Math.min(1, (y1 + 1) / h + opts.pad));
  // Whole source pixels, then back to fractions so the page draws exactly what was cut.
  const px = {
    left: Math.floor(left * src.width),
    top: Math.floor(top * src.height),
    width: 0,
    height: 0,
  };
  px.width = Math.min(src.width, Math.ceil(right * src.width)) - px.left;
  px.height = Math.min(src.height, Math.ceil(bottom * src.height)) - px.top;
  return {
    px,
    subjectLeft: x0 / w,
    crop: {
      x: px.left / src.width,
      y: px.top / src.height,
      w: px.width / src.width,
      h: px.height / src.height,
    },
  };
}

function featherMask(width, height, edges, feather) {
  const alpha = Buffer.alloc(width * height);
  const fx = Math.max(1, feather * width);
  const fy = Math.max(1, feather * height);
  for (let y = 0; y < height; y++) {
    let ay = 1;
    if (edges.top) ay *= smoothstep((y + 0.5) / fy);
    if (edges.bottom) ay *= smoothstep((height - y - 0.5) / fy);
    for (let x = 0; x < width; x++) {
      let a = ay;
      if (edges.left) a *= smoothstep((x + 0.5) / fx);
      if (edges.right) a *= smoothstep((width - x - 0.5) / fx);
      alpha[y * width + x] = Math.round(a * 255);
    }
  }
  return alpha;
}

async function exportCrops(files, src, cut, set, edges, opts, dir) {
  const scale = set.width / src.width;
  const width = Math.round(cut.px.width * scale);
  const height = Math.round(cut.px.height * scale);
  const alpha = featherMask(width, height, edges, opts.feather);
  const sizes = await pool(files, 4, async (file, k) => {
    const rgb = await sharp(file)
      .extract(cut.px)
      .resize(width, height, { kernel: "lanczos3" })
      .removeAlpha()
      .raw()
      .toBuffer();
    const rgba = Buffer.alloc(width * height * 4);
    for (let i = 0, j = 0; i < width * height; i++, j += 3) {
      rgba[i * 4] = rgb[j];
      rgba[i * 4 + 1] = rgb[j + 1];
      rgba[i * 4 + 2] = rgb[j + 2];
      rgba[i * 4 + 3] = alpha[i];
    }
    const out = path.join(dir, `${String(k + 1).padStart(4, "0")}.webp`);
    const info = await sharp(rgba, { raw: { width, height, channels: 4 } })
      .webp({ quality: set.quality, alphaQuality: 90, effort: 6, smartSubsample: true, preset: "photo" })
      .toFile(out);
    return info.size;
  });
  // The page's first pass loads every 8th frame: that is what has to arrive quickly.
  const coarse = sizes.filter((_, k) => k % 8 === 0);
  return { width, height, bytes: sizes.reduce((a, b) => a + b, 0), coarse: coarse.reduce((a, b) => a + b, 0) };
}

async function exportPlates(files, src, opts, file) {
  const tileW = opts.plate;
  const tileH = Math.round((tileW * src.height) / src.width);
  const gutter = 1;
  const cols = 10;
  const rows = Math.ceil(files.length / cols);
  const cellW = tileW + gutter * 2;
  const cellH = tileH + gutter * 2;
  const tiles = await pool(files, 6, (f) =>
    sharp(f)
      .resize(tileW, tileH, { kernel: "cubic" })
      .blur(1.1)
      .extend({ top: gutter, bottom: gutter, left: gutter, right: gutter, extendWith: "copy" })
      .removeAlpha()
      .raw()
      .toBuffer(),
  );
  const info = await sharp({ create: { width: cols * cellW, height: rows * cellH, channels: 3, background: "#000" } })
    .composite(
      tiles.map((input, k) => ({
        input,
        raw: { width: cellW, height: cellH, channels: 3 },
        left: (k % cols) * cellW,
        top: Math.floor(k / cols) * cellH,
      })),
    )
    .webp({ quality: opts["plate-quality"], effort: 6, smartSubsample: true })
    .toFile(file);
  return { cols, rows, tileWidth: tileW, tileHeight: tileH, gutter, width: cols * cellW, height: rows * cellH, bytes: info.size };
}

/** The frame's left column as a vertical gradient: the page continues the background with it before the canvas runs. */
async function sampleLeftEdge(file, src, stops = 12) {
  const { data, info } = await sharp(file)
    .extract({ left: 0, top: 0, width: Math.max(2, Math.round(src.width * 0.01)), height: src.height })
    .resize(1, stops, { kernel: "cubic", fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const colors = [];
  for (let i = 0; i < info.height; i++) colors.push(hex(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]));
  return colors;
}

// ---------------------------------------------------------------------------------------------------------------

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const input = path.resolve(opts.input);
  if (!existsSync(input)) fail(`No file at ${input}`);
  const outDir = path.resolve(opts.out);
  const rel = path.relative(path.resolve("public"), outDir);
  const publicPath = (
    opts["public-path"] || (rel.startsWith("..") || path.isAbsolute(rel) ? "/hero" : "/" + rel.split(path.sep).join("/"))
  ).replace(/\/$/, "");

  const stat = await fs.stat(input);
  const src = await probe(input);
  console.log(`\n  hero:frames  ${path.basename(input)}  ${src.width}×${src.height}  ${src.fps} fps  ${src.duration.toFixed(2)} s`);

  // Values set by hand after looking at the frames survive a re-run on the same video.
  const manifestFile = path.join(outDir, "manifest.json");
  let previous = null;
  if (existsSync(manifestFile)) {
    try {
      const old = JSON.parse(await fs.readFile(manifestFile, "utf8"));
      if (old?.source?.file === path.basename(input) && old?.source?.bytes === stat.size) previous = old;
    } catch {
      /* a broken manifest is simply replaced */
    }
  }

  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "hero-frames-"));
  try {
    process.stdout.write("  1/7 measuring motion … ");
    const motion = await measureMotion(input, src);
    const sel = selectFrames(motion.diffs, motion.count, opts.frames);
    console.log(`${motion.count} frames, kept ${sel.trimmed[0]}–${sel.trimmed[1]}, picked ${sel.indices.length}`);

    process.stdout.write("  2/7 extracting picked frames at full size … ");
    let files = await extractFrames(input, sel.indices, tmp);
    const reversed = opts.reverse;
    if (opts.reverse) {
      files = [...files].reverse();
      sel.indices.reverse();
    }
    console.log("done");

    process.stdout.write("  3/7 background colour … ");
    const bg = await sampleBackground(files, src);
    console.log(bg);

    process.stdout.write("  4/7 subject crop … ");
    const cut = await findSubject(files, src, opts, tmp);
    const edges = {
      left: cut.px.left > 0,
      top: cut.px.top > 0,
      right: cut.px.left + cut.px.width < src.width,
      bottom: cut.px.top + cut.px.height < src.height,
    };
    const c = cut.crop;
    console.log(`x ${c.x.toFixed(3)}  y ${c.y.toFixed(3)}  w ${c.w.toFixed(3)}  h ${c.h.toFixed(3)}  (feathered: ${Object.entries(edges).filter(([, v]) => v).map(([k]) => k).join(", ") || "none"})`);

    const count = files.length;
    const rescale = (n) =>
      previous && previous.count !== count ? Math.round((n * (count - 1)) / Math.max(1, previous.count - 1)) : n;
    const neutralFrame = Math.min(count - 1, Math.max(0, Math.round(
      opts.neutral !== undefined ? Number(opts.neutral) : previous ? rescale(previous.neutralFrame) : 0.4 * (count - 1),
    )));
    const posterFrame = Math.min(count - 1, Math.max(0, Math.round(
      opts.poster !== undefined ? Number(opts.poster) : previous ? rescale(previous.posterFrame) : opts["poster-at"] * (count - 1),
    )));
    const focal = pair(opts.focal, "focal") ?? (previous ? [previous.focal.x, previous.focal.y] : [0.62, 0.32]);
    const head = pair(opts.head, "head") ?? (previous?.head ? [previous.head.left, previous.head.right] : [cut.subjectLeft, 0.75]);

    const framesDir = path.join(outDir, "frames");
    await fs.rm(framesDir, { recursive: true, force: true });
    const sets = {};
    for (const [name, width, quality] of [
      ["desktop", opts.desktop, opts.quality],
      ["mobile", opts.mobile, opts["mobile-quality"]],
    ]) {
      process.stdout.write(`  5/7 ${name} frames (${width} px, q${quality}) … `);
      const dir = path.join(framesDir, name);
      await fs.mkdir(dir, { recursive: true });
      const r = await exportCrops(files, src, cut, { width, quality }, edges, opts, dir);
      sets[name] = {
        path: `${publicPath}/frames/${name}/`,
        width,
        quality,
        crop: { width: r.width, height: r.height },
        bytes: r.bytes,
        coarse: r.coarse,
      };
      console.log(`${r.width}×${r.height}, ${(r.bytes / 1024).toFixed(0)} KB`);
    }

    process.stdout.write("  6/7 plates … ");
    const plates = await exportPlates(files, src, opts, path.join(outDir, "plates.webp"));
    console.log(`${plates.cols}×${plates.rows} tiles of ${plates.tileWidth}×${plates.tileHeight}, ${(plates.bytes / 1024).toFixed(0)} KB`);

    process.stdout.write("  7/7 posters … ");
    const posterW = opts.desktop;
    const posterH = Math.round((posterW * src.height) / src.width);
    const writePoster = (file, name) =>
      sharp(file)
        .resize(posterW, posterH, { kernel: "lanczos3" })
        .webp({ quality: opts["poster-quality"], effort: 6, smartSubsample: true, preset: "photo" })
        .toFile(path.join(outDir, name));
    const [introInfo, neutralInfo] = await Promise.all([
      writePoster(files[posterFrame], "poster.webp"),
      writePoster(files[neutralFrame], "poster-neutral.webp"),
    ]);
    const blur = await sharp(files[posterFrame]).resize(16).blur(0.6).webp({ quality: 50 }).toBuffer();
    const edgesPoster = await sampleLeftEdge(files[posterFrame], src);
    const edgesNeutral = await sampleLeftEdge(files[neutralFrame], src);
    console.log(`${(introInfo.size / 1024).toFixed(0)} KB + ${(neutralInfo.size / 1024).toFixed(0)} KB`);

    const manifest = {
      version: 1,
      count,
      source: {
        file: path.basename(input),
        bytes: stat.size,
        width: src.width,
        height: src.height,
        fps: src.fps,
        frames: motion.count,
      },
      selection: { trimmed: sel.trimmed, indices: sel.indices },
      crop: { ...cut.crop, feather: opts.feather, edges },
      bg,
      direction: reversed ? "down-to-up" : "up-to-down",
      focal: { x: focal[0], y: focal[1] },
      head: { left: head[0], right: head[1] },
      neutralFrame,
      posterFrame,
      sets: Object.fromEntries(Object.entries(sets).map(([k, v]) => [k, { path: v.path, width: v.width, quality: v.quality, crop: v.crop, bytes: v.bytes }])),
      plates: { path: `${publicPath}/plates.webp`, ...plates },
      posters: {
        intro: `${publicPath}/poster.webp`,
        neutral: `${publicPath}/poster-neutral.webp`,
        width: posterW,
        height: posterH,
      },
      edges: { intro: edgesPoster, neutral: edgesNeutral },
      blurDataURL: `data:image/webp;base64,${blur.toString("base64")}`,
    };
    await fs.writeFile(manifestFile, JSON.stringify(manifest, null, 2) + "\n");
    // The same data as a TypeScript module, which the hero imports (and UpFork reads for the asset paths).
    await writeManifestModule(manifest, path.resolve(opts.module));

    if (opts.debug) {
      const debugDir = path.join(outDir, "..", "..", ".review", "hero-frames");
      await fs.mkdir(debugDir, { recursive: true });
      await fs.copyFile(path.join(tmp, "subject-mask.png"), path.join(debugDir, "subject-mask.png"));
      for (const k of [0, posterFrame, neutralFrame, Math.floor(count / 2), count - 1]) {
        await sharp(files[k]).resize(960).jpeg({ quality: 85 }).toFile(path.join(debugDir, `frame-${String(k).padStart(2, "0")}.jpg`));
      }
      console.log(`  debug images in ${debugDir}`);
    }

    // Summary and budgets.
    const kb = (b) => `${(b / 1024).toFixed(0)} KB`;
    console.log("\n  Summary");
    console.log(`    frames      ${count} (source ${sel.indices[0]} → ${sel.indices.at(-1)}, ${reversed ? "reversed" : "as filmed"})`);
    console.log(`    desktop     ${kb(sets.desktop.bytes)}   coarse pass (every 8th) ${kb(sets.desktop.coarse)}`);
    console.log(`    mobile      ${kb(sets.mobile.bytes)}   coarse pass ${kb(sets.mobile.coarse)}`);
    console.log(`    plates      ${kb(plates.bytes)}`);
    console.log(`    background  ${bg}`);
    console.log(`    crop        x ${c.x.toFixed(3)} y ${c.y.toFixed(3)} w ${c.w.toFixed(3)} h ${c.h.toFixed(3)}`);
    console.log(`    focal       ${focal.join(", ")}   head ${head.map((v) => v.toFixed(3)).join(" → ")}   neutral ${neutralFrame}   poster ${posterFrame}`);
    const over = [];
    if (sets.desktop.bytes > 6 * 1024 * 1024) over.push("desktop set is over 6 MB: lower --quality or --desktop");
    if (sets.mobile.bytes > 2.5 * 1024 * 1024) over.push("mobile set is over 2.5 MB: lower --mobile-quality or --mobile");
    for (const line of over) console.log(`  ! ${line}`);
    console.log(over.length ? "" : "    budgets     within limits\n");
  } finally {
    if (!opts["keep-temp"]) await fs.rm(tmp, { recursive: true, force: true });
    else console.log(`  temp frames kept in ${tmp}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
