// Renders the demo's two original video loops: `pnpm videos`.
//
// Each scene is a self-contained page in scripts/video-scenes/ that draws one frame when this script calls
// `window.renderAt(t)`. Nothing in a scene runs on a clock: every pixel is a function of t, and every motion is
// periodic in the loop length, so frame N would equal frame 0 and the clip loops without a seam. The installed
// Google Chrome draws the frames (GPU first, SwiftShader if headless WebGL is missing), ffmpeg-static encodes them
// as H.264, frame 0 becomes the WebP poster, and components/demo/videos.ts records the result for the demo.
//
//   pnpm videos                         render both clips
//   node scripts/videos.mjs slider-ui   render one clip (videos.ts is rebuilt from both posters)
//   node scripts/videos.mjs my-world --stills=0,1.5,3   only write PNG stills to the cache folder, for review
//   node scripts/videos.mjs --reuse     encode again from the frames already in the cache folder
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ffmpeg from "ffmpeg-static";
import { chromium } from "playwright-core";
import sharp from "sharp";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const scenesDir = path.join(root, "scripts", "video-scenes");
const outDir = path.join(root, "public", "media");
const cacheDir = path.join(root, "node_modules", ".cache", "media-folder-videos");
const tsFile = path.join(root, "components", "demo", "videos.ts");
const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const FPS = 30;
const MAX_BYTES = 2 * 1024 * 1024;

// x264 tuning per clip (see encode()): the orb's deep, dark gradients need the dither kept at almost any cost; the
// slider piece is light pastel, where the same settings would mostly spend bytes on keeping the glass grain.
const KEEP_DITHER = "aq-mode=3:aq-strength=1.6:deadzone-inter=0:deadzone-intra=0:no-dct-decimate=1:psy-rd=1.0,0.4:chroma-qp-offset=-3";
const LIGHT_GRADIENTS = "aq-mode=3:aq-strength=1.3:chroma-qp-offset=-2";

/** @type {{ id: "my-world" | "slider-ui"; page: string; width: number; height: number; seconds: number; x264: string; alt: string }[]} */
const CLIPS = [
  {
    id: "my-world",
    page: "my-world.html",
    width: 960,
    height: 720,
    seconds: 6,
    x264: KEEP_DITHER,
    alt: "A glowing iridescent orb in pastel pink, lilac and baby blue, slowly breathing in deep indigo space with drifting specks of light",
  },
  {
    id: "slider-ui",
    page: "slider-ui.html",
    width: 960,
    height: 600,
    seconds: 6,
    x264: LIGHT_GRADIENTS,
    alt: "A frosted-glass control panel on a pastel lilac background: a pointer drags the Brightness, Volume and Warmth sliders, then taps the Evening preset to glide them back",
  },
];

const args = process.argv.slice(2);
const stillsArg = args.find((a) => a.startsWith("--stills="));
const stills = stillsArg ? stillsArg.slice("--stills=".length).split(",").map(Number) : null;
const reuse = args.includes("--reuse");
const wanted = args.filter((a) => !a.startsWith("--"));
for (const id of wanted) {
  if (!CLIPS.some((c) => c.id === id)) throw new Error(`Unknown clip "${id}" (have: ${CLIPS.map((c) => c.id).join(", ")})`);
}
const todo = CLIPS.filter((c) => wanted.length === 0 || wanted.includes(c.id));

mkdirSync(outDir, { recursive: true });
mkdirSync(cacheDir, { recursive: true });

/** GPU flags first; SwiftShader (software WebGL) if the GPU path gives no WebGL in headless mode. */
const LAUNCHES = [
  { name: "GPU (ANGLE D3D11)", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] },
  { name: "SwiftShader", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
];
const COMMON_ARGS = ["--force-color-profile=srgb", "--hide-scrollbars", "--disable-lcd-text"];

async function openScene(clip) {
  const url = pathToFileURL(path.join(scenesDir, clip.page)).href + `?w=${clip.width}&h=${clip.height}&loop=${clip.seconds}`;
  let lastError = "";
  for (const launch of LAUNCHES) {
    const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: [...COMMON_ARGS, ...launch.args] });
    const context = await browser.newContext({ viewport: { width: clip.width, height: clip.height }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    page.on("pageerror", (e) => console.error(`  [${clip.id}] page error: ${e.message}`));
    page.on("console", (m) => m.type() === "error" && console.error(`  [${clip.id}] console: ${m.text()}`));
    await page.goto(url);
    await page.waitForFunction(() => window.sceneReady === true || typeof window.sceneError === "string", null, { timeout: 30000 });
    const state = await page.evaluate(() => ({ error: window.sceneError ?? null, gpu: window.sceneRenderer ?? "n/a" }));
    if (!state.error) return { browser, page, launch: launch.name, gpu: state.gpu };
    lastError = state.error;
    console.warn(`  [${clip.id}] ${launch.name}: ${state.error}; trying the next launch`);
    await browser.close();
  }
  throw new Error(`${clip.id}: no launch could draw the scene (${lastError})`);
}

const frameName = (i) => `f${String(i).padStart(4, "0")}.png`;

async function renderFrames(clip, page, dir, times) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const started = Date.now();
  for (let i = 0; i < times.length; i++) {
    await page.evaluate((t) => window.renderAt(t), times[i]);
    await page.screenshot({ path: path.join(dir, frameName(i)), type: "png", caret: "hide", animations: "allow", scale: "css" });
    if (i % 30 === 29) process.stdout.write(`  [${clip.id}] ${i + 1}/${times.length} frames\r`);
  }
  console.log(`  [${clip.id}] ${times.length} frames in ${((Date.now() - started) / 1000).toFixed(1)} s      `);
}

function encode(clip, dir, crf) {
  const file = path.join(outDir, `${clip.id}.mp4`);
  // zscale converts RGB to BT.709 limited-range YUV in float and error-diffuses the result back to 8 bits, so the
  // soft gradients keep the scene's own dither instead of picking up new quantisation steps. The x264 settings keep
  // that dither alive through compression, which is what stops banding in dark, flat gradients: aq-mode 3 gives
  // dark flat blocks more bits, zero deadzones and no DCT decimation keep the tiny coefficients the dither lives in,
  // psy-trellis favours keeping grain over smoothing it, and a lower chroma QP stops hue blotches in the glow.
  execFileSync(ffmpeg, [
    "-y", "-hide_banner", "-loglevel", "error",
    "-framerate", String(FPS), "-i", path.join(dir, "f%04d.png"),
    "-vf", "zscale=rangein=full:range=limited:matrix=709:transferin=709:transfer=709:primariesin=709:primaries=709:dither=error_diffusion,format=yuv420p",
    "-c:v", "libx264", "-preset", "slow", "-crf", String(crf), "-pix_fmt", "yuv420p",
    "-x264-params", clip.x264,
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
    "-movflags", "+faststart", "-an", file,
  ]);
  return { file, bytes: statSync(file).size };
}

async function poster(clip, dir) {
  const first = path.join(dir, frameName(0));
  const file = path.join(outDir, `${clip.id}.webp`);
  await sharp(first).webp({ quality: 86, smartSubsample: true, effort: 6 }).toFile(file);
  return { file, bytes: statSync(file).size };
}

const kb = (n) => `${(n / 1024).toFixed(0)} KB`;

for (const clip of todo) {
  const frames = clip.seconds * FPS;
  const dir = path.join(cacheDir, stills ? `${clip.id}-stills` : clip.id);
  const cached = !stills && reuse && existsSync(path.join(dir, frameName(frames - 1)));
  if (cached) {
    console.log(`${clip.id}: encoding the ${frames} cached frames again`);
  } else {
    const { browser, page, launch, gpu } = await openScene(clip);
    console.log(`${clip.id}: ${clip.width}x${clip.height}, ${clip.seconds} s at ${FPS} fps, drawn with ${launch} (${gpu})`);
    try {
      const times = stills ?? Array.from({ length: frames }, (_, i) => i / FPS);
      await renderFrames(clip, page, dir, times);
    } finally {
      await browser.close();
    }
    if (stills) {
      readdirSync(dir).forEach((f, i) => console.log(`  t=${stills[i]} -> ${path.join(dir, f)}`));
      continue;
    }
  }
  let crf = 22;
  let out = encode(clip, dir, crf);
  while (out.bytes > MAX_BYTES && crf < 30) {
    console.log(`  [${clip.id}] ${kb(out.bytes)} at crf ${crf} is over 2 MB; trying crf ${crf + 1}`);
    crf += 1;
    out = encode(clip, dir, crf);
  }
  const still = await poster(clip, dir);
  console.log(`  ${path.relative(root, out.file)} ${kb(out.bytes)} (crf ${crf}), ${path.relative(root, still.file)} ${kb(still.bytes)}`);
}

if (stills) process.exit(0);

// components/demo/videos.ts, rebuilt from the posters on disk so a one-clip run keeps the other entry.
const entries = [];
for (const clip of CLIPS) {
  const posterFile = path.join(outDir, `${clip.id}.webp`);
  const videoFile = path.join(outDir, `${clip.id}.mp4`);
  if (!existsSync(posterFile) || !existsSync(videoFile)) {
    console.warn(`${path.relative(root, tsFile)} not written: ${clip.id} has not been rendered yet`);
    process.exit(0);
  }
  const blur = await sharp(posterFile).resize({ width: 16 }).webp({ quality: 60 }).toBuffer();
  entries.push(
    `  "${clip.id}": {\n` +
      `    src: "/media/${clip.id}.mp4",\n` +
      `    poster: "/media/${clip.id}.webp",\n` +
      `    width: ${clip.width},\n` +
      `    height: ${clip.height},\n` +
      `    blurDataURL: "data:image/webp;base64,${blur.toString("base64")}",\n` +
      `    alt: ${JSON.stringify(clip.alt)},\n` +
      `  },`,
  );
}
mkdirSync(path.dirname(tsFile), { recursive: true });
writeFileSync(
  tsFile,
  `// Generated by scripts/videos.mjs (\`pnpm videos\`); do not edit by hand.\n` +
    `// Two original loops drawn frame by frame in scripts/video-scenes/: each is ${FPS} fps and seamless.\n\n` +
    `export type Clip = { src: string; poster: string; width: number; height: number; blurDataURL: string; alt: string };\n\n` +
    `export const renders: Record<"my-world" | "slider-ui", Clip> = {\n${entries.join("\n")}\n};\n`,
);
console.log(`wrote ${path.relative(root, tsFile)}`);
