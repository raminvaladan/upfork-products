#!/usr/bin/env node
// The photo kit: assets/photos/raw/plate-<cut>.png and slice-<doneness>.png (or .jpg / .webp) → plate cut-outs
// in public/maple/plates/ and square slices in public/maple/doneness/, plus the generated photo-manifest.ts.
//
//   pnpm photos:build [--review]
//
// A plate's cut-out is its gold rim, found and fitted as an ellipse (scripts/maple-frames/keyer.mjs: findRim), with
// the white lip under its front edge and, for a tomahawk, a bone past it, both from the key; nothing of the
// background or the baked shadow, since the hero draws its own. Slices keep their dark slate: a centred square crop.
// A cut or doneness without a raw picture keeps the hero's drawn stand-in, and the script says which are missing.

import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as K from "../maple-frames/keyer.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const rawDir = path.join(root, "assets", "photos", "raw");
const outPlates = path.join(root, "public", "maple", "plates");
const outSlices = path.join(root, "public", "maple", "doneness");
const manifestPath = path.join(root, "src", "components", "maple-hero", "photo-manifest.ts");
const review = process.argv.includes("--review");
const reviewDir = path.join(root, ".review", "photos");

const CUTS = ["porterhouse", "ribeye", "strip", "filet", "tomahawk", "wagyu"];
const DONENESS = ["blue", "rare", "medium-rare", "medium", "medium-well", "well-done"];
const PLATE_WIDTHS = [192, 384];
// The porcelain white every plate is balanced to (the warm white of the plates in the set as shot).
const PORCELAIN = [242, 238, 231];
// The lens is 132 px (112 on phones): 360 covers it at 2x, and the photographed slices hold no more detail.
const SLICE_WIDTHS = [240, 360];
const WEBP = { quality: 80, alphaQuality: 90, effort: 6, smartSubsample: true };

const hash = (buf) => createHash("sha1").update(buf).digest("hex").slice(0, 8);
const round4 = (v) => Math.round(v * 10000) / 10000;

async function readRgb(file) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { rgb: data, w: info.width, h: info.height };
}

// Cuts whose bone may reach past the plate's rim (kept from the key there); every other cut is the plate alone.

/** Max minus min channel of the pixel at `i`. */
const chroma = (rgb, i) => Math.max(rgb[i], rgb[i + 1], rgb[i + 2]) - Math.min(rgb[i], rgb[i + 1], rgb[i + 2]);

/** Convex hull of integer points (Andrew's monotone chain), counter-clockwise. */
function convexHull(points) {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const q of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const q = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

/** Whether (x, y) is inside a counter-clockwise convex hull, or within `grow` px of it. */
function insideHull(hull, x, y, grow) {
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i];
    const b = hull[(i + 1) % hull.length];
    const ex = b[0] - a[0];
    const ey = b[1] - a[1];
    if ((ex * (y - a[1]) - ey * (x - a[0])) / Math.hypot(ex, ey) < -grow) return false;
  }
  return true;
}
const OVERHANG = new Set(["tomahawk"]);

async function plate(id, file) {
  const { rgb, w, h } = await readRgb(file);
  const s = Math.max(1, Math.round(h / 720));
  const bg = K.medianBorder(rgb, w, h, 24 * s);
  // The plate is its gold rim, seen from above (a circle) or at the board's 45° (an ellipse), on any background.
  // Keying alone fails here: a white plate in shade is as dark as a grey background, and its shadow clings to it.
  const rim = K.findRim(rgb, w, h);
  if (!rim || rim.inliers < 0.5) throw new Error(`${path.basename(file)}: no plate with a gold rim found (is the whole plate in the picture?)`);
  const alpha = K.ellipseCoverage(w, h, rim.ellipse, 1);
  const [cx, cy] = K.ellipseCentre(rim.ellipse);
  const size = K.ellipseRay(rim.ellipse, cx, cy, 1, 0);
  // The key still matters at the edge: the plate's white lip just under the front of the rim, and a bone past it.
  const k = K.keyFrame(rgb, w, h, bg, { shadowZone: 0, band: 3 * s, edgeDepth: 3 * s });
  const lip = Math.max(2, 0.01 * size);
  const bgLum = K.luminance(bg[0], bg[1], bg[2]);
  const outside = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) {
    const x = p % w;
    const y = (p - x) / w;
    const d = K.ellipseDistance(rim.ellipse, x + 0.5, y + 0.5) - 1;
    if (d <= 0 || k.alpha[p] <= 0) continue;
    const i = p * 3;
    // Porcelain: brighter than the background and near-neutral (a background that lightens across the picture is not).
    if (d <= lip && y > cy && K.luminance(rgb[i], rgb[i + 1], rgb[i + 2]) > bgLum + 6 && chroma(rgb, i) < 16) alpha[p] = Math.max(alpha[p], k.alpha[p]);
    else if (k.alpha[p] > 0.5) outside[p] = 1;
  }
  if (OVERHANG.has(id)) {
    // The key alone also keeps patches of a background that shades across the picture, and the plate's soft
    // shadow. A bone is told apart by its seared parts: far from the background colour and browner (more chroma)
    // than it, where a shadow is only darker. Those seeds, grouped, touching the rim and big enough,
    // each give a convex outline, and the key is kept inside it.
    const d = K.distanceMap(rgb, w, h, bg);
    const bgChroma = chroma(bg, 0);
    const seed = new Uint8Array(w * h);
    for (let p = 0; p < w * h; p++) seed[p] = outside[p] && d[p] > 34 && chroma(rgb, p * 3) > bgChroma + 25 ? 1 : 0;
    const grouped = K.dilate(seed, w, h, Math.round(0.012 * size), outside);
    const { labels, areas } = K.components(grouped, w, h);
    const touching = new Set();
    for (let p = 0; p < w * h; p++) {
      if (!labels[p]) continue;
      const x = p % w;
      const y = (p - x) / w;
      if (K.ellipseDistance(rim.ellipse, x + 0.5, y + 0.5) - 1 <= lip + 3) touching.add(labels[p]);
    }
    const minArea = 0.002 * Math.PI * size * size;
    const groups = new Map();
    for (let p = 0; p < w * h; p++) {
      const l = labels[p];
      if (!l || !seed[p] || !touching.has(l) || areas[l] < minArea) continue;
      if (!groups.has(l)) groups.set(l, []);
      groups.get(l).push([p % w, Math.floor(p / w)]);
    }
    for (const pts of groups.values()) {
      const hull = convexHull(pts);
      if (hull.length < 3) continue;
      const xs = hull.map((q) => q[0]);
      const ys = hull.map((q) => q[1]);
      for (let y = Math.max(0, Math.min(...ys) - 2); y <= Math.min(h - 1, Math.max(...ys) + 2); y++) {
        for (let x = Math.max(0, Math.min(...xs) - 2); x <= Math.min(w - 1, Math.max(...xs) + 2); x++) {
          const p = y * w + x;
          if (k.alpha[p] > 0 && insideHull(hull, x, y, 2)) alpha[p] = Math.max(alpha[p], k.alpha[p]);
        }
      }
    }
  }
  k.alpha = alpha;
  const fg = K.decontaminate(rgb, k.alpha, w, h, bg);
  // One porcelain for the set: the plate's own white (the brightest quarter of its near-neutral pixels, clear of
  // the rim) is brought to PORCELAIN, and the food with it, so a plate shot in cooler or dimmer light matches.
  const whites = [];
  for (let p = 0; p < w * h; p++) {
    if (k.alpha[p] < 0.999) continue;
    const x = p % w;
    const y = (p - x) / w;
    if (K.ellipseDistance(rim.ellipse, x + 0.5, y + 0.5) > -0.06 * size) continue;
    const i = p * 3;
    if (chroma(fg, i) < 24) whites.push([K.luminance(fg[i], fg[i + 1], fg[i + 2]), fg[i], fg[i + 1], fg[i + 2]]);
  }
  if (whites.length > 500) {
    whites.sort((a, b) => b[0] - a[0]);
    const top = whites.slice(Math.floor(whites.length * 0.05), Math.floor(whites.length * 0.3));
    const gain = [1, 2, 3].map((c, ch) => Math.min(1.2, Math.max(0.85, PORCELAIN[ch] / (top.reduce((a, q) => a + q[c], 0) / top.length))));
    for (let p = 0; p < w * h; p++) for (let c = 0; c < 3; c++) fg[p * 3 + c] = Math.min(255, Math.round(fg[p * 3 + c] * gain[c]));
    console.log(`plate ${id.padEnd(12)} white balance ×${gain.map((g) => g.toFixed(3)).join(" ")}`);
  }
  let x0 = w;
  let y0 = h;
  let x1 = 0;
  let y1 = 0;
  let area = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = k.alpha[y * w + x];
      if (a > 0.02) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
      if (a > 0.5) area++;
    }
  }
  if (!area) throw new Error(`${path.basename(file)}: nothing left after keying (is the background flat?)`);
  // The rim's box: the ellipse's extremes (rays every degree), plus the lip below.
  const rimBox = { x0: w, y0: h, x1: 0, y1: 0 };
  for (let a = 0; a < 360; a++) {
    const ux = Math.cos((a * Math.PI) / 180);
    const uy = Math.sin((a * Math.PI) / 180);
    const r = K.ellipseRay(rim.ellipse, cx, cy, ux, uy) + 1;
    rimBox.x0 = Math.min(rimBox.x0, cx + ux * r);
    rimBox.x1 = Math.max(rimBox.x1, cx + ux * r);
    rimBox.y0 = Math.min(rimBox.y0, cy + uy * r);
    rimBox.y1 = Math.max(rimBox.y1, cy + uy * r + lip);
  }
  const padX = 2;
  const padY = 2;
  const box = { left: Math.max(0, x0 - padX), top: Math.max(0, y0 - padY) };
  box.width = Math.min(w, x1 + 1 + padX) - box.left;
  box.height = Math.min(h, y1 + 1 + padY) - box.top;
  const rgba = Buffer.alloc(w * h * 4);
  for (let p = 0; p < w * h; p++) {
    rgba[p * 4] = fg[p * 3];
    rgba[p * 4 + 1] = fg[p * 3 + 1];
    rgba[p * 4 + 2] = fg[p * 3 + 2];
    rgba[p * 4 + 3] = Math.round(k.alpha[p] * 255);
  }
  const cut = sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).extract(box);
  const trimmed = await cut.png().toBuffer();
  const sources = {};
  let bytes = 0;
  for (const width of PLATE_WIDTHS) {
    const webp = await sharp(trimmed).resize({ width, kernel: "lanczos3" }).webp(WEBP).toBuffer();
    const name = `${id}-${width}-${hash(webp)}.webp`;
    fs.writeFileSync(path.join(outPlates, name), webp);
    sources[width] = `/maple/plates/${name}`;
    bytes = Math.max(bytes, webp.length);
  }
  return {
    src: sources[PLATE_WIDTHS[0]],
    src2x: sources[PLATE_WIDTHS[1]],
    aspect: round4(box.width / box.height),
    // The rim's centre, as fractions of the cut-out.
    focal: [round4((cx - box.left) / box.width), round4((cy - box.top) / box.height)],
    // The rim's bounding box (with the lip under its front), as fractions of the cut-out: the hero sizes every
    // plate by its rim, so a bone past it does not shrink the plate.
    rim: [round4((rimBox.x0 - box.left) / box.width), round4((rimBox.y0 - box.top) / box.height), round4((rimBox.x1 - rimBox.x0) / box.width), round4((rimBox.y1 - rimBox.y0) / box.height)],
    bytes,
    trimmed,
  };
}

async function slice(key, file) {
  const meta = await sharp(file).metadata();
  const side = Math.min(meta.width, meta.height);
  const square = await sharp(file)
    .extract({ left: Math.round((meta.width - side) / 2), top: Math.round((meta.height - side) / 2), width: side, height: side })
    .png()
    .toBuffer();
  const sources = {};
  let bytes = 0;
  for (const width of SLICE_WIDTHS) {
    const webp = await sharp(square).resize({ width, kernel: "lanczos3" }).webp({ quality: 76, effort: 6, smartSubsample: true }).toBuffer();
    const name = `${key}-${width}-${hash(webp)}.webp`;
    fs.writeFileSync(path.join(outSlices, name), webp);
    sources[width] = `/maple/doneness/${name}`;
    bytes = Math.max(bytes, webp.length);
  }
  return { src: sources[SLICE_WIDTHS[0]], src2x: sources[SLICE_WIDTHS[1]], bytes, square };
}

for (const dir of [outPlates, outSlices]) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}
if (review) fs.mkdirSync(reviewDir, { recursive: true });

// A picture saved as PNG, JPEG or WebP (image apps download either).
const rawFile = (name) => ["png", "jpg", "jpeg", "webp"].map((ext) => path.join(rawDir, `${name}.${ext}`)).find((f) => fs.existsSync(f));

const plates = {};
const slices = {};
const missing = [];
for (const id of CUTS) {
  const file = rawFile(`plate-${id}`);
  if (!file) {
    missing.push(`plate-${id}.png`);
    continue;
  }
  const p = await plate(id, file);
  if (review) await sharp(p.trimmed).png().toFile(path.join(reviewDir, `plate-${id}.png`));
  delete p.trimmed;
  plates[id] = p;
  console.log(`plate ${id.padEnd(12)} ${(p.bytes / 1024).toFixed(1)} KB (largest)${p.bytes > 30 * 1024 ? "  ! over the 30 KB budget" : ""}`);
}
for (const key of DONENESS) {
  const file = rawFile(`slice-${key}`);
  if (!file) {
    missing.push(`slice-${key}.png`);
    continue;
  }
  const s = await slice(key, file);
  if (review) await sharp(s.square).resize({ width: 480 }).png().toFile(path.join(reviewDir, `slice-${key}.png`));
  delete s.square;
  slices[key] = s;
  console.log(`slice ${key.padEnd(12)} ${(s.bytes / 1024).toFixed(1)} KB (largest)${s.bytes > 25 * 1024 ? "  ! over the 25 KB budget" : ""}`);
}

const body = `// Generated by scripts/photos/build.mjs from assets/photos/raw/. Do not edit: run \`pnpm photos:build\`.
// A cut or doneness missing here is drawn by the hero instead (parts/PlateArt.tsx, parts/SliceArt.tsx).
import type { PhotoManifest } from "./photo-types";

export const photoManifest: PhotoManifest = ${JSON.stringify({ plates, slices })};
`;
fs.writeFileSync(manifestPath, body);
console.log(`\n${Object.keys(plates).length} plates and ${Object.keys(slices).length} slices → ${path.relative(root, manifestPath)}`);
if (missing.length) {
  console.log(`Missing (drawn stand-ins until they exist): ${missing.join(", ")}`);
  console.log("Make them with `node scripts/photos/generate.mjs`, or print the prompts with `node scripts/photos/prompts.mjs`.");
}
