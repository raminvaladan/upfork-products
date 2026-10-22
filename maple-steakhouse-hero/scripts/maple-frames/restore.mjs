#!/usr/bin/env node
// Restored frames for the frame pipeline: extracts the video (as build.mjs does), runs Real-ESRGAN (restore.py) on
// every frame the clips and posters use and their neighbours, and fills the rest of the folder with the plain
// extracted frames, so build.mjs --frames reads a complete set.
//
//   node scripts/maple-frames/restore.mjs --input "<video>" --model "<.pth>" [--blend "<.pth>"] [--scale 1]
//
// The models: realesr-general-x4v3.pth, blended half and half with realesr-general-wdn-x4v3.pth, both from
// github.com/xinntao/Real-ESRGAN/releases (v0.2.5.0). About 20 s a frame on a 4-thread laptop CPU, ~75 min for
// the 220 frames; finished frames are kept, so a stopped run carries on. Prints the folder.

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { extractFrames } from "./ffmpeg.mjs";
import { CLIPS, POSTERS, SOURCE } from "./segments.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? fallback : process.argv[i + 1];
};
const input = arg("--input");
const model = arg("--model");
const scale = Number(arg("--scale", "1"));
const blend = arg("--blend");
if (!input || !model || !fs.existsSync(input) || !fs.existsSync(model)) {
  console.error('Usage: node scripts/maple-frames/restore.mjs --input "<video>" --model "<realesr .pth>" [--scale 1]');
  process.exit(1);
}

const video = await extractFrames(input);
const want = new Set();
for (const c of Object.values(CLIPS)) for (let n = c.from - 1; n <= c.to + 1; n++) want.add(n);
for (const n of Object.values(POSTERS)) for (const m of [n - 1, n, n + 1]) want.add(m);
const frames = [...want].filter((n) => n >= SOURCE.firstUsable && n <= video.count).sort((a, b) => a - b);
const ranges = [];
for (const n of frames) {
  const last = ranges[ranges.length - 1];
  if (last && n === last[1] + 1) last[1] = n;
  else ranges.push([n, n]);
}
const spec = ranges.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(",");

const key = createHash("sha1").update(`${video.dir}|${path.basename(model)}|${blend ? path.basename(blend) : ""}|${scale}|v1`).digest("hex").slice(0, 12);
const out = path.join(os.tmpdir(), `maple-restored-${key}`);
fs.mkdirSync(out, { recursive: true });
console.log(`restoring ${frames.length} frames (${spec}) → ${out}`);
const pyArgs = [path.join(here, "restore.py"), "--src", video.dir, "--out", out, "--model", model, "--frames", spec, "--scale", String(scale)];
if (blend) pyArgs.push("--blend", blend, "--strength", "0.5");
const r = spawnSync("python", pyArgs, { stdio: "inherit" });
if (r.status !== 0) process.exit(r.status ?? 1);
// The frames nobody looks at: copied as they are (scaled by the pipeline's own px() if --scale is not 1).
if (scale === 1) {
  for (let n = 1; n <= video.count; n++) {
    const dst = path.join(out, `${String(n).padStart(3, "0")}.png`);
    if (!fs.existsSync(dst)) fs.copyFileSync(video.framePath(n), dst);
  }
}
console.log(out);
