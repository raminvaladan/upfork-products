// --review: look at what the pipeline exported, decoded back from the WebP atlases, over every palette.
// Writes contact sheets per clip and palette, 400% crops of the delicate edges, and the scarf mask, to
// .review/maple-frames/. It also measures the edge: the mean colour of half-transparent pixels against the palette,
// which shows a grey halo (pixels lighter than the subject's own edge colour) as a number.

import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

/** Regions to inspect, as fractions of the crop: [x, y, w, h]. Wide enough to hold the part in every pose. */
const REGIONS = {
  ears: [0.0, 0.08, 1.0, 0.22],
  horns: [0.18, 0.0, 0.64, 0.16],
  hooves: [0.12, 0.88, 0.76, 0.12],
  tail: [0.0, 0.7, 0.32, 0.22],
  fringe: [0.2, 0.5, 0.6, 0.18],
};

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

async function atlasFrames(clip, frameSize) {
  const out = [];
  const sheets = [];
  for (const a of clip.atlases) {
    const file = path.join(process.cwd(), "public", a.url);
    sheets.push(await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true }));
  }
  for (const [ai, x, y] of clip.rects) {
    const { data, info } = sheets[ai];
    const buf = Buffer.alloc(frameSize.width * frameSize.height * 4);
    for (let yy = 0; yy < frameSize.height; yy++) {
      data.copy(buf, yy * frameSize.width * 4, ((y + yy) * info.width + x) * 4, ((y + yy) * info.width + x + frameSize.width) * 4);
    }
    out.push(buf);
  }
  return out;
}

function over(rgba, w, h, bg) {
  const out = Buffer.alloc(w * h * 3);
  for (let p = 0; p < w * h; p++) {
    const a = rgba[p * 4 + 3] / 255;
    for (let c = 0; c < 3; c++) out[p * 3 + c] = Math.round(rgba[p * 4 + c] * a + bg[c] * (1 - a));
  }
  return out;
}

export async function writeReview({ root, reviewDir, manifest, palettes, paletteOrder, log }) {
  process.chdir(root);
  fs.rmSync(reviewDir, { recursive: true, force: true });
  fs.mkdirSync(reviewDir, { recursive: true });
  const tier = manifest.tiers.desktop;
  const fs2 = tier.frame;
  const scarf = await import(pathToFileURL(path.join(root, "src", "components", "maple-hero", "engine", "scarf.ts")).href);

  // Contact sheets: every exported frame, a third of its size, over each palette's background.
  for (const [name, clip] of Object.entries(tier.clips)) {
    const frames = await atlasFrames(clip, fs2);
    const tw = Math.round(fs2.width / 3);
    const th = Math.round(fs2.height / 3);
    const cols = Math.min(10, frames.length);
    const rows = Math.ceil(frames.length / cols);
    for (const key of paletteOrder) {
      const bg = hexRgb(palettes[key].colors.bg);
      const tiles = [];
      for (let i = 0; i < frames.length; i++) {
        const comp = over(frames[i], fs2.width, fs2.height, bg);
        const tile = await sharp(comp, { raw: { width: fs2.width, height: fs2.height, channels: 3 } }).resize({ width: tw, height: th }).png().toBuffer();
        tiles.push({ input: tile, left: (i % cols) * tw, top: Math.floor(i / cols) * (th + 14) + 14 });
      }
      await sharp({ create: { width: cols * tw, height: rows * (th + 14), channels: 3, background: { r: bg[0], g: bg[1], b: bg[2] } } })
        .composite(tiles)
        .png()
        .toFile(path.join(reviewDir, `sheet-${name}-${key}.png`));
    }
    // Source numbers under the sheet, for finding a frame by eye.
    fs.writeFileSync(path.join(reviewDir, `sheet-${name}-frames.txt`), clip.src.join(" ") + "\n");
    // Faces at half size, for the blink check: the head is the crop's upper 40%.
    {
      const fw = Math.round(fs2.width / 2);
      const fh = Math.round((fs2.height * 0.4) / 2);
      const fcols = 8;
      const tiles = [];
      const bg = hexRgb(palettes.butcher.colors.bg);
      for (let i = 0; i < frames.length; i++) {
        const comp = over(frames[i], fs2.width, fs2.height, bg);
        const tile = await sharp(comp, { raw: { width: fs2.width, height: fs2.height, channels: 3 } })
          .extract({ left: 0, top: 0, width: fs2.width, height: Math.round(fs2.height * 0.4) })
          .resize({ width: fw, height: fh })
          .png()
          .toBuffer();
        tiles.push({ input: tile, left: (i % fcols) * fw, top: Math.floor(i / fcols) * fh });
      }
      await sharp({ create: { width: fcols * fw, height: Math.ceil(frames.length / fcols) * fh, channels: 3, background: { r: bg[0], g: bg[1], b: bg[2] } } })
        .composite(tiles)
        .png()
        .toFile(path.join(reviewDir, `faces-${name}.png`));
    }
  }
  log(`review: contact sheets for ${Object.keys(tier.clips).length} clips × ${paletteOrder.length} palettes`);

  // 400% crops of the delicate parts in five poses, over the three hardest backgrounds.
  const poses = [
    ["axis-first", tier.clips.axis, 0],
    ["junction", tier.clips.axis, tier.clips.axis.src.indexOf(manifest.junction.source)],
    ["axis-last", tier.clips.axis, tier.clips.axis.src.length - 1],
    ["lower-first", tier.clips.lower, 0],
    ["rise-last", tier.clips.rise, tier.clips.rise.src.length - 1],
  ];
  const edgeReport = [];
  for (const [label, clip, index] of poses) {
    const frames = await atlasFrames(clip, fs2);
    const rgba = frames[index];
    for (const key of ["banquette", "butcher", "tribeca"]) {
      const bg = hexRgb(palettes[key].colors.bg);
      const comp = over(rgba, fs2.width, fs2.height, bg);
      for (const [part, [rx, ry, rw, rh]] of Object.entries(REGIONS)) {
        const left = Math.round(rx * fs2.width);
        const top = Math.round(ry * fs2.height);
        const width = Math.min(fs2.width - left, Math.round(rw * fs2.width));
        const height = Math.min(fs2.height - top, Math.round(rh * fs2.height));
        if (part !== "hooves" && part !== "ears" && label !== "axis-first" && label !== "rise-last") continue;
        await sharp(comp, { raw: { width: fs2.width, height: fs2.height, channels: 3 } })
          .extract({ left, top, width, height })
          .resize({ width: width * 4, kernel: "nearest" })
          .png()
          .toFile(path.join(reviewDir, `crop-${label}-${part}-${key}.png`));
      }
    }
    // Edge colour: half-transparent pixels' own colour compared with the opaque pixels right inside them.
    let lighter = 0;
    let edges = 0;
    for (let y = 1; y < fs2.height - 1; y++) {
      for (let x = 1; x < fs2.width - 1; x++) {
        const p = (y * fs2.width + x) * 4;
        const a = rgba[p + 3];
        if (a < 40 || a > 215) continue;
        edges++;
        // A grey halo is an edge pixel that is lighter and greyer than every opaque neighbour.
        let maxL = 0;
        for (const q of [p - 4, p + 4, p - fs2.width * 4, p + fs2.width * 4]) {
          if (rgba[q + 3] > 240) maxL = Math.max(maxL, 0.2126 * rgba[q] + 0.7152 * rgba[q + 1] + 0.0722 * rgba[q + 2]);
        }
        const l = 0.2126 * rgba[p] + 0.7152 * rgba[p + 1] + 0.0722 * rgba[p + 2];
        if (maxL > 0 && l > maxL + 25) lighter++;
      }
    }
    edgeReport.push(`${label}: ${edges} soft edge px, ${lighter} lighter than their opaque neighbours`);
  }
  for (const line of edgeReport) log(`review: ${line}`);

  // The scarf mask on three poses: white where the shader recolours, so eyes, muzzle, horns and ears can be checked.
  for (const [label, clip, index] of poses.slice(0, 3).concat([poses[4]])) {
    const frames = await atlasFrames(clip, fs2);
    const rgba = frames[index];
    const out = Buffer.alloc(fs2.width * fs2.height * 3);
    for (let p = 0; p < fs2.width * fs2.height; p++) {
      const a = rgba[p * 4 + 3] / 255;
      const m = a > 0 ? scarf.scarfMask(rgba[p * 4] / 255, rgba[p * 4 + 1] / 255, rgba[p * 4 + 2] / 255) * a : 0;
      // Mask in white over a dim copy of the frame.
      for (let c = 0; c < 3; c++) out[p * 3 + c] = Math.round(255 * m + rgba[p * 4 + c] * a * 0.25 * (1 - m));
    }
    await sharp(out, { raw: { width: fs2.width, height: fs2.height, channels: 3 } }).png().toFile(path.join(reviewDir, `mask-${label}.png`));
  }
  log(`review: written to ${path.relative(root, reviewDir)}`);
}
