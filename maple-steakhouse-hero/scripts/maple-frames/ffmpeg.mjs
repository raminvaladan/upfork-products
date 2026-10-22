// Frame extraction with ffmpeg-static: every frame as a PNG numbered from 1 (ffmpeg's %03d), in a temp folder.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

export function ffmpegPath() {
  const p = require("ffmpeg-static");
  if (!p || !fs.existsSync(p)) throw new Error("ffmpeg-static has no binary for this platform: run `pnpm install` again.");
  return p;
}

function run(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath(), args, { stdio: ["ignore", "ignore", "pipe"], windowsHide: true });
    let err = "";
    child.stderr.on("data", (b) => (err += b.toString()));
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve(err) : reject(new Error(`ffmpeg exited ${code}\n${err.slice(-2000)}`))));
  });
}

/**
 * Extracts every frame of `input` to `<tmp>/maple-frames-<hash>/%03d.png` and returns that folder and the count.
 * The folder is keyed by the video's size and modification time, so a second run reuses it.
 * The source is untagged H.264 at 720p, so it is decoded with the HD (BT.709) matrix, as browsers do.
 */
export async function extractFrames(input) {
  const stat = fs.statSync(input);
  const key = createHash("sha1").update(`${path.resolve(input)}|${stat.size}|${stat.mtimeMs}`).digest("hex").slice(0, 12);
  const dir = path.join(os.tmpdir(), `maple-frames-${key}`);
  const done = path.join(dir, ".done");
  if (!fs.existsSync(done)) {
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    await run([
      "-hide_banner",
      "-loglevel",
      "error",
      "-i",
      input,
      "-an",
      "-vf",
      "scale=in_color_matrix=bt709:in_range=tv:out_range=pc,format=rgb24",
      "-start_number",
      "1",
      path.join(dir, "%03d.png"),
    ]);
    fs.writeFileSync(done, new Date().toISOString());
  }
  const count = fs.readdirSync(dir).filter((f) => /^\d{3,}\.png$/.test(f)).length;
  return { dir, count, framePath: (n) => path.join(dir, `${String(n).padStart(3, "0")}.png`) };
}

/** A folder of frames already extracted (%03d.png, numbered from 1), in the shape extractFrames returns. */
export function framesIn(dir) {
  if (!fs.existsSync(dir)) throw new Error(`No frames folder at ${dir}`);
  const count = fs.readdirSync(dir).filter((f) => /^\d{3,}\.png$/.test(f)).length;
  return { dir: path.resolve(dir), count, framePath: (n) => path.join(dir, `${String(n).padStart(3, "0")}.png`) };
}
