#!/usr/bin/env node
/**
 * Renders a reel: compose.html (scene, camera, titles, end card) driven by a reel's config, every frame drawn in the
 * installed Chrome and screenshotted, then H.264 1080×1920 at 30 fps with a silent stereo track, plus a cover.
 *
 *   node compose.mjs instagram/02-infall              → reel.mp4 + cover.jpg in that folder
 *   node compose.mjs instagram/02-infall --at=1,3,6   → stills/ for checking moments without rendering it all
 *
 * The folder holds reel.mjs (the config) and the product's frames from capture.mjs.
 */
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
// playwright-core from whichever product has its dependencies installed (Sofreh's, or any other's).
const { chromium } = (() => {
  for (const p of ["sofreh", "maple-steakhouse-hero", "velvet-sidebar", "duet-sidebar"]) {
    try {
      return createRequire(resolve(here, `../${p}/package.json`))("playwright-core");
    } catch {}
  }
  throw new Error("playwright-core: run pnpm install in one of the products (sofreh, say)");
})();
const FFMPEG = "C:/Users/RAMIN/AppData/Local/Programs/Python/Python313/Lib/site-packages/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v7.1.exe";
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const FPS = 30;

const dir = resolve(here, process.argv[2]);
const at = process.argv.find((a) => a.startsWith("--at="))?.slice(5);
const config = (await import(pathToFileURL(join(dir, "reel.mjs")).href)).default;
const scene = JSON.parse(readFileSync(join(here, "scenes", config.scene, "scene.json"), "utf8"));
const productDir = join(dir, config.product.dir);
const meta = JSON.parse(readFileSync(join(productDir, "frames.json"), "utf8"));
config.product = { ...config.product, ...meta, dir: relative(here, productDir).replaceAll("\\", "/") };
// the camera follows where the pointer is going: its path, smoothed with a centred Gaussian (it looks ahead)
if (meta.pointer?.length) {
  const p = meta.pointer, sigma = 0.42 * FPS, r = Math.ceil(3 * sigma);
  config.product.focus = p.map((_, i) => {
    let sx = 0, sy = 0, sw = 0;
    for (let j = -r; j <= r; j++) {
      const q = p[Math.min(p.length - 1, Math.max(0, i + j))], w = Math.exp(-(j * j) / (2 * sigma * sigma));
      sx += q[0] * w; sy += q[1] * w; sw += w;
    }
    return [sx / sw, sy / sw];
  });
}
const wordmark = readFileSync(join(here, "brand", "wordmark.txt"), "utf8").trim();

const browser = await chromium.launch({ executablePath: CHROME, args: ["--allow-file-access-from-files", "--force-color-profile=srgb"] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on("console", (m) => m.type() === "error" && console.log("page:", m.text()));
await page.goto(pathToFileURL(join(here, "compose.html")).href);
await page.evaluate(([c, s, w]) => window.init(c, s, w), [config, scene, wordmark]);

const shoot = async (t, path) => {
  await page.evaluate((x) => window.render(x), t);
  await page.screenshot({ path, type: "png" });
};

if (at) {
  mkdirSync(join(dir, "stills"), { recursive: true });
  for (const t of at.split(",").map(Number)) await shoot(t, join(dir, "stills", `t${t}.png`));
  await browser.close();
  console.log(`stills: ${at}`);
} else {
  const frames = join(dir, ".frames");
  rmSync(frames, { recursive: true, force: true });
  mkdirSync(frames, { recursive: true });
  const n = Math.round(config.duration * FPS), started = Date.now();
  for (let f = 0; f < n; f++) {
    await shoot(f / FPS, join(frames, `${String(f).padStart(4, "0")}.png`));
    if (f % 60 === 0) console.log(`frame ${f}/${n} (${((Date.now() - started) / 1000).toFixed(0)} s)`);
  }
  await shoot(config.cover, join(dir, "cover.png"));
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
    join(dir, "reel.mp4"),
  ], { stdio: "inherit" });
  execFileSync(FFMPEG, ["-hide_banner", "-loglevel", "error", "-y", "-i", join(dir, "cover.png"), "-q:v", "2", join(dir, "cover.jpg")], { stdio: "inherit" });
  rmSync(join(dir, "cover.png"));
  rmSync(frames, { recursive: true, force: true });
  console.log(`reel.mp4 + cover.jpg in ${((Date.now() - started) / 1000).toFixed(0)} s`);
}
