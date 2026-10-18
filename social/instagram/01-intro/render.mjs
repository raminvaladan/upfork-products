#!/usr/bin/env node
/**
 * Renders stage.html into UpFork's intro reel: every frame drawn by render(t) in the installed Chrome and
 * screenshotted, then H.264 at a constant 30 fps (imageio-ffmpeg's build), 1080×1920, with a silent stereo track
 * (some uploaders refuse a video without one).
 *
 *   node render.mjs                 → reel.mp4 + cover.jpg
 *   node render.mjs --at=1.6,9,15   → stills/t1.6.png … for checking a moment without rendering it all
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(resolve(here, "../../../sofreh/package.json"))("playwright-core");
const FFMPEG = "C:/Users/RAMIN/AppData/Local/Programs/Python/Python313/Lib/site-packages/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v7.1.exe";
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const FPS = 30, DURATION = 16.5, COVER_AT = 1.6;

const at = process.argv.find((a) => a.startsWith("--at="))?.slice(5);
const browser = await chromium.launch({ executablePath: CHROME, args: ["--allow-file-access-from-files", "--force-color-profile=srgb"] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(join(here, "stage.html")).href);
await page.evaluate(() => window.ready);
const [viewBox, d] = readFileSync(join(here, "wordmark.txt"), "utf8").trim().split("|");
await page.evaluate(([v, p]) => window.setWordmark(v, p), [viewBox, d]);

const shoot = async (t, path) => {
  await page.evaluate((x) => window.render(x), t);
  await page.screenshot({ path, type: "png" });
};

if (at) {
  mkdirSync(join(here, "stills"), { recursive: true });
  for (const t of at.split(",").map(Number)) await shoot(t, join(here, "stills", `t${t}.png`));
  await browser.close();
  console.log(`stills: ${at}`);
} else {
  const frames = join(here, ".frames");
  rmSync(frames, { recursive: true, force: true });
  mkdirSync(frames, { recursive: true });
  const n = Math.round(DURATION * FPS), started = Date.now();
  for (let f = 0; f < n; f++) {
    await shoot(f / FPS, join(frames, `${String(f).padStart(4, "0")}.png`));
    if (f % 60 === 0) console.log(`frame ${f}/${n} (${((Date.now() - started) / 1000).toFixed(0)} s)`);
  }
  await shoot(COVER_AT, join(here, "cover.png"));
  await browser.close();

  execFileSync(FFMPEG, [
    "-hide_banner", "-loglevel", "error", "-y",
    "-framerate", String(FPS), "-i", join(frames, "%04d.png"),
    "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
    "-map", "0:v", "-map", "1:a", "-shortest",
    "-vf", "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p",
    "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-profile:v", "high", "-level", "4.2",
    "-x264-params", "colorprim=bt709:transfer=bt709:colormatrix=bt709",
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
    "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart",
    join(here, "reel.mp4"),
  ], { stdio: "inherit" });
  execFileSync(FFMPEG, ["-hide_banner", "-loglevel", "error", "-y", "-i", join(here, "cover.png"), "-q:v", "2", join(here, "cover.jpg")], { stdio: "inherit" });
  rmSync(join(here, "cover.png"));
  console.log(`reel.mp4 + cover.jpg in ${((Date.now() - started) / 1000).toFixed(0)} s`);
}
