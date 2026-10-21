#!/usr/bin/env node
// The photo kit: assets/photos/raw/plate-<cut>.png and slice-<doneness>.png → keyed, trimmed WebP cut-outs in
// public/maple/plates/ and square slices in public/maple/doneness/, plus the generated photo-manifest.ts.
//
//   pnpm photos:build [--review]
//
// Plates are keyed like Maple (scripts/maple-frames/keyer.mjs), their baked shadow grown away from the background
// across the whole picture; the hero draws its own shadows. Slices keep their dark slate: only a centred square crop.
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
const SLICE_WIDTHS = [240, 480];
const WEBP = { quality: 80, alphaQuality: 90, effort: 6, smartSubsample: true };

const hash = (buf) => createHash("sha1").update(buf).digest("hex").slice(0, 8);
const round4 = (v) => Math.round(v * 10000) / 10000;

async function readRgb(file) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { rgb: data, w: info.width, h: info.height };
}

async function plate(id, file) {
  const { rgb, w, h } = await readRgb(file);
  const s = Math.max(1, Math.round(h / 720));
  const bg = K.medianBorder(rgb, w, h, 24 * s);
  // The whole picture is "floor" for a top-down plate: its shadow falls round it, not under it.
  const k = K.keyFrame(rgb, w, h, bg, { shadowZone: 0, band: 3 * s, edgeDepth: 3 * s });
  const fg = K.decontaminate(rgb, k.alpha, w, h, bg);
  let x0 = w;
  let y0 = h;
  let x1 = 0;
  let y1 = 0;
  let sx = 0;
  let sy = 0;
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
      if (a > 0.5) {
        sx += x;
        sy += y;
        area++;
      }
    }
  }
  if (!area) throw new Error(`${path.basename(file)}: nothing left after keying (is the background flat?)`);
  const padX = Math.round(0.03 * (x1 - x0 + 1));
  const padY = Math.round(0.03 * (y1 - y0 + 1));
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
    // The plate's centre (the opaque mass) and its radius, as fractions of the cut-out's width.
    focal: [round4((sx / area - box.left) / box.width), round4((sy / area - box.top) / box.height)],
    radius: round4(Math.sqrt(area / Math.PI) / box.width),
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
    const webp = await sharp(square).resize({ width, kernel: "lanczos3" }).webp({ quality: 78, effort: 6, smartSubsample: true }).toBuffer();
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

const plates = {};
const slices = {};
const missing = [];
for (const id of CUTS) {
  const file = path.join(rawDir, `plate-${id}.png`);
  if (!fs.existsSync(file)) {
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
  const file = path.join(rawDir, `slice-${key}.png`);
  if (!fs.existsSync(file)) {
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
