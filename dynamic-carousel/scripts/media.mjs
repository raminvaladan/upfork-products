// Builds the demo's pictures and video: `pnpm media`.
//
// Photos come from Unsplash (see PHOTOS.md), are cropped to the shape an image card's frame needs (the card's
// 8:11 plus the 16% of extra width the parallax slides through), and are written as WebP at two widths with a
// tiny blurred placeholder. The video is a 12-second loop cut from a Pexels clip; its last two seconds dissolve
// into its first two, so it loops without a jump. Everything lands in public/carousel/ and
// components/demo/media.ts, which the demo imports.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ffmpeg from "ffmpeg-static";
import sharp from "sharp";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "public", "carousel");
const cache = path.join(root, "node_modules", ".cache", "carousel-media");
mkdirSync(cache, { recursive: true });

/** Frame shape: an 8:11 card that is 116% wide inside (the parallax travel). */
const ASPECT = (8 / 11) * 1.16;
const WIDTHS = [640, 1280];

/** name, Unsplash photo id, horizontal and vertical focus (0 = left/top, 1 = right/bottom). */
const PHOTOS = [
  ["editorial/night-shift", "1762964191355-d88f05a2c3a4", 0.5, 0.25],
  ["editorial/open-late", "1563107488-d5849549fb40", 0.62, 0.45],
  ["editorial/match-point", "1667756814604-3cda8ee86ebf", 0.5, 0.5],
  ["editorial/knit-red", "1779399153772-5c0d069fba74", 0.5, 0.3],
  ["glass/ember-ring", "1714911463721-193701866e58", 0.5, 0.5],
  ["glass/rosewater", "1714911463647-c3150ce15ad1", 0.5, 0.5],
  ["glass/orbit-chain", "1717579502808-6ad908b23ec4", 0.5, 0.5],
  ["glass/delta", "1717579502736-7e28e27eef64", 0.5, 0.5],
  ["glass/aurora-loop", "1771599940657-f9f151abed45", 0.5, 0.5],
  ["glass/undertow", "1709990740078-05aa8ee5b9b7", 0.5, 0.5],
  ["glass/nightfall", "1700403984066-57dbaaaa2509", 0.5, 0.5],
  ["rooms/landing", "1601993957728-1e56ab70c5a8", 0.5, 0.5],
  ["rooms/arcade", "1524230572899-a752b3835840", 0.5, 0.5],
  ["rooms/ribs", "1567201864585-6baec9110dac", 0.5, 0.5],
  ["rooms/three-jars", "1631125915973-e0d155a14e4e", 0.5, 0.55],
  ["rooms/loop-vase", "1643569556871-91ec60671ed7", 0.5, 0.5],
  ["rooms/linen", "1572853566597-b83cde546912", 0.5, 0.6],
  ["rooms/dune", "1785963643514-ef6667f201d0", 0.5, 0.5],
  ["rooms/edge", "1622396481322-3b83d186701b", 0.5, 0.5],
];

const VIDEO = {
  name: "editorial/ink-study",
  url: "https://videos.pexels.com/video-files/7565898/7565898-hd_720_1280_25fps.mp4",
  start: 21, // seconds into the clip: orange and black ink over white
  length: 12,
  fade: 2,
  focusY: 0.35,
};

const BROWSER = {
  "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36",
};

async function download(url, file, headers = {}) {
  if (existsSync(file)) return file;
  const res = await fetch(url, { headers: { ...BROWSER, ...headers } });
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  return file;
}

function crop(width, height, fx, fy) {
  if (width / height > ASPECT) {
    const w = Math.round(height * ASPECT);
    return { left: Math.round((width - w) * fx), top: 0, width: w, height };
  }
  const h = Math.round(width / ASPECT);
  return { left: 0, top: Math.round((height - h) * fy), width, height: h };
}

async function photo([name, id, fx, fy]) {
  const source = await download(
    `https://images.unsplash.com/photo-${id}?w=1800&q=90&fm=jpg`,
    path.join(cache, `${id}.jpg`),
  );
  const meta = await sharp(source).metadata();
  const region = crop(meta.width, meta.height, fx, fy);
  const base = sharp(source).rotate().extract(region);
  mkdirSync(path.dirname(path.join(out, name)), { recursive: true });
  for (const w of WIDTHS) {
    await base
      .clone()
      .resize(w, Math.round(w / ASPECT))
      .webp({ quality: w > 800 ? 74 : 78, effort: 6 })
      .toFile(path.join(out, `${name}-${w}.webp`));
  }
  const blur = await base.clone().resize(16, Math.round(16 / ASPECT)).webp({ quality: 50 }).toBuffer();
  return {
    name,
    src: `/carousel/${name}-${WIDTHS[1]}.webp`,
    srcSet: WIDTHS.map((w) => `/carousel/${name}-${w}.webp ${w}w`).join(", "),
    width: WIDTHS[1],
    height: Math.round(WIDTHS[1] / ASPECT),
    blur: `data:image/webp;base64,${blur.toString("base64")}`,
  };
}

function video() {
  const source = path.join(cache, "ink.mp4");
  return download(VIDEO.url, source, { referer: "https://www.pexels.com/" }).then(async () => {
    const { start, length, fade, focusY } = VIDEO;
    const w = 720;
    const h = Math.round(w / ASPECT / 2) * 2;
    const y = `(ih-${h})*${focusY}`;
    const file = path.join(out, `${VIDEO.name}.mp4`);
    mkdirSync(path.dirname(file), { recursive: true });
    // main = [start + fade, start + fade + length], head = [start, start + fade]; the head dissolves in over the
    // main's last `fade` seconds, so the final frame is the frame before the first one.
    const graph = [
      `[0:v]crop=${w}:${h}:0:${y},setsar=1,split[a][b]`,
      `[a]trim=start=${start + fade}:duration=${length},setpts=PTS-STARTPTS[main]`,
      `[b]trim=start=${start}:duration=${fade},setpts=PTS-STARTPTS[head]`,
      `[main][head]xfade=transition=fade:duration=${fade}:offset=${length - fade},format=yuv420p[v]`,
      // A low, slow wash of water noise, so the sound button has something to play; it loops with the picture.
      `anoisesrc=color=brown:amplitude=0.6:duration=${length}:seed=7,lowpass=f=520,highpass=f=40,` +
        `tremolo=f=0.18:d=0.35,volume=0.55,afade=t=in:d=0.6,afade=t=out:st=${length - 0.6}:d=0.6[aud]`,
    ].join(";");
    execFileSync(ffmpeg, [
      "-hide_banner", "-loglevel", "error", "-y",
      "-i", source,
      "-filter_complex", graph,
      "-map", "[v]", "-map", "[aud]",
      "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-profile:v", "high", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "64k", "-ar", "44100",
      "-movflags", "+faststart",
      file,
    ]);
    const posterPng = path.join(cache, "ink-poster.png");
    execFileSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", "-ss", "0", "-i", file, "-frames:v", "1", posterPng]);
    await sharp(posterPng).webp({ quality: 78 }).toFile(path.join(out, `${VIDEO.name}.webp`));
    const blur = await sharp(posterPng).resize(16).webp({ quality: 50 }).toBuffer();
    return {
      name: VIDEO.name,
      src: `/carousel/${VIDEO.name}.mp4`,
      poster: `/carousel/${VIDEO.name}.webp`,
      width: w,
      height: h,
      blur: `data:image/webp;base64,${blur.toString("base64")}`,
    };
  });
}

const photos = [];
for (const p of PHOTOS) {
  photos.push(await photo(p));
  process.stdout.write(".");
}
const clip = await video();
console.log(" done");

const key = (name) => name.split("/")[1].replace(/-(\w)/g, (_, c) => c.toUpperCase());
const lines = [
  "// Written by scripts/media.mjs (`pnpm media`): the demo's pictures, cropped and sized. Do not edit by hand.",
  "",
  "export type DemoPhoto = { src: string; srcSet: string; width: number; height: number; blur: string };",
  "",
  "export const photos = {",
  ...photos.map(
    (p) =>
      `  ${key(p.name)}: { src: ${JSON.stringify(p.src)}, srcSet: ${JSON.stringify(p.srcSet)}, width: ${p.width}, height: ${p.height}, blur: ${JSON.stringify(p.blur)} },`,
  ),
  "} satisfies Record<string, DemoPhoto>;",
  "",
  `export const inkStudy = { src: ${JSON.stringify(clip.src)}, poster: ${JSON.stringify(clip.poster)}, width: ${clip.width}, height: ${clip.height}, blur: ${JSON.stringify(clip.blur)} };`,
  "",
];
mkdirSync(path.join(root, "components", "demo"), { recursive: true });
writeFileSync(path.join(root, "components", "demo", "media.ts"), lines.join("\n"));
