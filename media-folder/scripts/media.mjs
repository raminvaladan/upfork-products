// Builds the demo's photos, clips and music: `pnpm media`.
//
// Photos come from Unsplash, the two clips from Pexels and the track from the Free Music Archive (CC0); PHOTOS.md
// lists every source and is written by this script from the same tables, so the credits never drift. Each photo is
// cropped to the shape its window needs around a focus point and written as WebP at 640 and 1600 px wide, with a
// tiny blurred placeholder. Each clip is an 8-second loop whose last two seconds dissolve into its first two, so it
// repeats without a jump; the beach clip gets a soft synthesized wave bed (brown noise, no third-party audio) for
// the unmute button. The track is transcoded to a 128 kbps MP3 and its exact length measured. Downloads are cached
// in node_modules/.cache/media-folder, so a second run only re-encodes. Output: public/media/ and
// components/demo/media.ts, which the demo imports.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ffmpeg from "ffmpeg-static";
import sharp from "sharp";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "public", "media");
const cache = path.join(root, "node_modules", ".cache", "media-folder");
mkdirSync(out, { recursive: true });
mkdirSync(cache, { recursive: true });

const WIDTHS = [640, 1600];
const QUALITY = 86;
const UNSPLASH = "https://unsplash.com/license";
const PEXELS = "https://www.pexels.com/license/";
const CC0 = "https://creativecommons.org/publicdomain/zero/1.0/";

/**
 * name, Unsplash photo id, crop [width, height], focus x and y (0 = left/top, 1 = right/bottom), alt text,
 * photographer, Unsplash username, photo page slug.
 */
const PHOTOS = [
  // "My World": airy pastels.
  ["brand-design", "1790861878538-a9dcb8e4d42a", [4, 3], 0.5, 0.5,
    "Loose sheets of lilac, butter-yellow, mint and white paper overlapping on a table",
    "Vitalii Abakumov", "scoutori", "pastel-paper-sheets-in-pile-12ySg9sJ32I"],
  ["golden-hour", "1765813139295-9a53b022fd15", [4, 5], 0.5, 0.3,
    "A woman with long curly hair in silhouette against a warm golden sunset glow",
    "Alef Morais", "alef_visuals", "woman-silhouetted-against-a-warm-sunset-glow-YFFq1c9NdlM"],
  ["flowers", "1712925371825-78e9f8592208", [4, 5], 0.5, 0.5,
    "Pale pink blossoms with yellow centres layered over a soft pink ground",
    "Danielle Suijkerbuijk", "vandaantje", "a-group-of-pink-and-white-flowers-on-a-pink-background-maLQEdDxh8Y"],
  ["peace", "1514477917009-389c76a86b68", [3, 2], 0.5, 0.5,
    "Pink-tinged clouds drifting across a pale blue sky",
    "Guillaume Galtier", "paititi", "white-clouds-3YrppYQPoCI"],
  ["mood", "1618071147329-803bf99d9746", [4, 5], 0.5, 0.3,
    "A long-haired dachshund wearing black cat-eye sunglasses against a yellow wall",
    "Mollie Sivaram", "molliesivaram", "black-white-and-brown-long-coated-dog-wearing-black-sunglasses-ts1zXzsD7xc"],
  ["motion-design", "1720729587534-adff86c53fd4", [1, 1], 0.5, 0.5,
    "A fuzzy pink tennis ball floating in front of a soft pink background",
    "Paris Bilal", "parisbilal", "a-pink-tennis-ball-flying-through-the-air-_1sHyMbRqRA"],
  ["cover", "1730780897906-14c86766f584", [1, 1], 0.42, 0.5,
    "Soft flowing shapes in peach, lilac, pink and pale blue",
    "Plufow Le Studio", "plufow", "a-blurry-image-of-a-pink-and-blue-background-o_kL4fzr0qs"],
  // "Inspiration": warm amber, terracotta and sand.
  ["arches", "1549140600-78c9b8275e9d", [4, 5], 0.5, 0.3,
    "Rows of pointed terracotta arches in the Tinmel Mosque, Morocco, with sunlight striping the floor",
    "Pommelien da Silva Cosme", "pomylka", "arches-of-tinmel-mosque-in-morocco-nnDgdAGoeAE"],
  ["ceramics", "1520408222757-6f9f95d87d5d", [1, 1], 0.4, 0.5,
    "Handmade unglazed clay vases of different sizes grouped on a table in soft light",
    "Oshin Khandelwal", "thebloomintale", "white-clay-vases-on-table-EQpXnijYejQ"],
  ["dune", "1679978677453-9452668cb867", [3, 2], 0.5, 0.5,
    "Layered sand dunes catching warm, low sunlight",
    "Zetong Li", "zetong", "a-group-of-sand-dunes-in-the-desert-HEf0fKgJA1Q"],
  ["sunlit-room", "1516009674556-7eafcc30b75b", [4, 5], 0.45, 0.5,
    "Window light and leafy shadows falling across a warm yellow wall behind a plant",
    "Robert Katzki", "ro_ka", "green-leafed-plant-near-beige-wall-GvxNOKF_9fM"],
];

/** Loops cut from Pexels clips: start (s into the source), loop length and dissolve length. */
const CLIPS = [
  {
    name: "beach",
    url: "https://videos.pexels.com/video-files/6859482/6859482-hd_1920_1080_30fps.mp4",
    start: 2, // a near-still drone over turquoise surf and pale sand
    length: 8,
    fade: 2,
    sound: true,
    alt: "Aerial view of turquoise waves rolling onto a pale sandy beach",
    author: "MissDeena Travels",
    authorUrl: "https://www.pexels.com/@missdeena-travels-3748297/",
    page: "https://www.pexels.com/video/aerial-footage-of-sea-waves-rushing-to-the-shore-6859482/",
  },
  {
    name: "sunlight",
    url: "https://videos.pexels.com/video-files/5732088/5732088-hd_1920_1080_30fps.mp4",
    start: 1, // palm-leaf shadows swaying on a sunlit wall
    length: 8,
    fade: 2,
    sound: false,
    alt: "Palm-leaf shadows swaying slowly on a warm, sunlit wall",
    author: "Thiago José Amaral",
    authorUrl: "https://www.pexels.com/@thiago-jose-amaral-3362454/",
    page: "https://www.pexels.com/video/video-of-a-plant-shadow-on-the-wall-5732088/",
  },
];
const CLIP_WIDTH = 960;
const CLIP_MAX_BYTES = 2.5 * 1024 * 1024;

const TRACK = {
  url: "https://files.freemusicarchive.org/storage-freemusicarchive-org/tracks/hgY8pG5KicULRbUJjUVavqs1h53lNSHdLptPoCwS.mp3",
  title: "One Night In France",
  listedTitle: "One Night In France ( Lofi, Nostalgic, Chill )",
  artist: "HoliznaCC0",
  album: "Public Domain Lofi",
  source: "https://freemusicarchive.org/music/holiznacc0/public-domain-lofi/one-night-in-france-lofi-nostalgic-chill/",
  license: "CC0 1.0",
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

function run(args) {
  return execFileSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", ...args]);
}

/** ffmpeg's description of a file (it exits non-zero when given no output, which is expected here). */
function probe(file) {
  try {
    execFileSync(ffmpeg, ["-hide_banner", "-i", file], { stdio: ["ignore", "pipe", "pipe"] });
  } catch (e) {
    return String(e.stderr);
  }
  return "";
}

/** Length in seconds. */
function duration(file) {
  const m = probe(file).match(/Duration: (\d+):(\d+):([\d.]+)/);
  if (!m) throw new Error(`no duration for ${file}`);
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

function crop(width, height, aspect, fx, fy) {
  if (width / height > aspect) {
    const w = Math.round(height * aspect);
    return { left: Math.round((width - w) * fx), top: 0, width: w, height };
  }
  const h = Math.round(width / aspect);
  return { left: 0, top: Math.round((height - h) * fy), width, height: h };
}

const blurOf = async (image, aspect) =>
  `data:image/webp;base64,${(await image.clone().resize(16, Math.max(1, Math.round(16 / aspect))).webp({ quality: 50 }).toBuffer()).toString("base64")}`;

async function photo([name, id, [aw, ah], fx, fy, alt]) {
  const aspect = aw / ah;
  // Up to 3600 px wide (never upscaled), so even a portrait crop out of a landscape frame keeps 1600 real pixels.
  const source = await download(
    `https://images.unsplash.com/photo-${id}?w=3600&fit=max&q=90&fm=jpg`,
    path.join(cache, `${id}-max3600.jpg`),
  );
  const { data, info } = await sharp(source).rotate().toBuffer({ resolveWithObject: true });
  const region = crop(info.width, info.height, aspect, fx, fy);
  if (region.width < WIDTHS[1]) console.warn(`\n${name}: crop is only ${region.width}px wide, upscaled to ${WIDTHS[1]}`);
  const base = sharp(data).extract(region);
  for (const w of WIDTHS) {
    await base
      .clone()
      .resize(w, Math.round(w / aspect))
      .webp({ quality: QUALITY, effort: 6 })
      .toFile(path.join(out, `${name}-${w}.webp`));
  }
  return {
    name,
    src: `/media/${name}-${WIDTHS[1]}.webp`,
    srcSet: WIDTHS.map((w) => `/media/${name}-${w}.webp ${w}w`).join(", "),
    width: WIDTHS[1],
    height: Math.round(WIDTHS[1] / aspect),
    blurDataURL: await blurOf(base, aspect),
    alt,
  };
}

async function clip(c) {
  const source = await download(c.url, path.join(cache, `${c.name}-${path.basename(c.url)}`), {
    referer: "https://www.pexels.com/",
  });
  const { start, length, fade } = c;
  const file = path.join(out, `${c.name}.mp4`);
  // main = [start + fade, start + fade + length], head = [start, start + fade]; the head dissolves in over the
  // main's last `fade` seconds, so the final frame flows straight into the first one.
  const graph = [
    `[0:v]scale=${CLIP_WIDTH}:-2:flags=lanczos,setsar=1,split[a][b]`,
    `[a]trim=start=${start + fade}:duration=${length},setpts=PTS-STARTPTS[main]`,
    `[b]trim=start=${start}:duration=${fade},setpts=PTS-STARTPTS[head]`,
    `[main][head]xfade=transition=fade:duration=${fade}:offset=${length - fade},format=yuv420p[v]`,
  ].join(";");
  const ambience = path.join(cache, `${c.name}-ambience.wav`);
  if (c.sound) {
    // Low brown-noise surf. The same dissolve as the picture (the noise's first two seconds fade in over its
    // last two) keeps the waveform continuous across the loop point, and the 4-second swell divides the 8-second
    // loop, so nothing fades to silence and nothing clicks when the video repeats. The noise is generated twice
    // with one seed (identical samples) rather than split, because acrossfade starves behind an asplit. It is
    // rendered to a WAV first and muxed in, so a re-encode at a higher CRF does not have to rebuild it.
    const noise = `anoisesrc=color=brown:amplitude=0.6:duration=${length + fade}:seed=11,lowpass=f=700,highpass=f=30`;
    run([
      "-filter_complex",
      [
        `${noise},atrim=start=${fade},asetpts=PTS-STARTPTS[amain]`,
        `${noise},atrim=end=${fade},asetpts=PTS-STARTPTS[ahead]`,
        // Small frames so the per-frame volume steps are too fine to hear (aeval would be smoother, but it
        // segfaults now and then in this build).
        `[amain][ahead]acrossfade=d=${fade}:c1=qsin:c2=qsin,asetnsamples=n=256,volume='0.5+0.4*sin(2*PI*t/4)':eval=frame[aud]`,
      ].join(";"),
      "-map", "[aud]", "-ar", "44100", "-ac", "2", "-c:a", "pcm_s16le",
      ambience,
    ]);
  }
  let crf = 26;
  for (;;) {
    run([
      "-i", source,
      ...(c.sound ? ["-i", ambience] : []),
      "-filter_complex", graph,
      "-map", "[v]",
      ...(c.sound ? ["-map", "1:a", "-c:a", "aac", "-b:a", "64k"] : ["-an"]),
      "-c:v", "libx264", "-preset", "slow", "-crf", String(crf), "-profile:v", "high", "-pix_fmt", "yuv420p",
      "-map_metadata", "-1",
      "-movflags", "+faststart",
      file,
    ]);
    if (statSync(file).size <= CLIP_MAX_BYTES || crf >= 34) break;
    crf += 2;
  }
  const info = probe(file);
  if (c.sound && !/Audio:/.test(info)) throw new Error(`${c.name}.mp4 came out without its sound track`);
  const got = duration(file);
  if (Math.abs(got - length) > 0.1) throw new Error(`${c.name}.mp4 is ${got}s long, not ${length}s`);
  const posterPng = path.join(cache, `${c.name}-poster.png`);
  run(["-i", file, "-frames:v", "1", posterPng]);
  const poster = sharp(posterPng);
  const meta = await poster.metadata();
  await poster.clone().webp({ quality: 82, effort: 6 }).toFile(path.join(out, `${c.name}.webp`));
  return {
    name: c.name,
    src: `/media/${c.name}.mp4`,
    poster: `/media/${c.name}.webp`,
    width: meta.width,
    height: meta.height,
    blurDataURL: await blurOf(poster, meta.width / meta.height),
    alt: c.alt,
    crf,
  };
}

async function track() {
  const source = await download(TRACK.url, path.join(cache, `track-${path.basename(TRACK.url)}`), {
    referer: "https://freemusicarchive.org/",
  });
  const file = path.join(out, "track.mp3");
  run([
    "-i", source,
    "-vn", "-map_metadata", "-1",
    "-c:a", "libmp3lame", "-b:a", "128k", "-ar", "44100", "-ac", "2",
    "-metadata", `title=${TRACK.title}`, "-metadata", `artist=${TRACK.artist}`,
    "-id3v2_version", "3",
    file,
  ]);
  return Math.round(duration(file) * 10) / 10;
}

const photos = [];
for (const p of PHOTOS) {
  photos.push(await photo(p));
  process.stdout.write(".");
}
const clips = [];
for (const c of CLIPS) {
  clips.push(await clip(c));
  process.stdout.write(".");
}
const trackDuration = await track();
console.log(" done");

const q = (v) => JSON.stringify(v);
const union = (items) => items.map((i) => q(i.name)).join(" | ");
const lines = [
  "// Written by scripts/media.mjs (`pnpm media`): the demo's photos, clips and music track. Do not edit by hand.",
  "",
  "export type Photo = { src: string; srcSet: string; width: number; height: number; blurDataURL: string; alt: string };",
  "export type Clip = { src: string; poster: string; width: number; height: number; blurDataURL: string; alt: string };",
  "",
  `export const photos: Record<${union(photos)}, Photo> = {`,
  ...photos.map(
    (p) =>
      `  ${q(p.name)}: { src: ${q(p.src)}, srcSet: ${q(p.srcSet)}, width: ${p.width}, height: ${p.height}, blurDataURL: ${q(p.blurDataURL)}, alt: ${q(p.alt)} },`,
  ),
  "};",
  "",
  `export const clips: Record<${union(clips)}, Clip> = {`,
  ...clips.map(
    (c) =>
      `  ${q(c.name)}: { src: ${q(c.src)}, poster: ${q(c.poster)}, width: ${c.width}, height: ${c.height}, blurDataURL: ${q(c.blurDataURL)}, alt: ${q(c.alt)} },`,
  ),
  "};",
  "",
  `export const track = { src: "/media/track.mp3", title: ${q(TRACK.title)}, artist: ${q(TRACK.artist)}, duration: ${trackDuration}, source: ${q(TRACK.source)}, license: ${q(TRACK.license)} };`,
  "",
];
mkdirSync(path.join(root, "components", "demo"), { recursive: true });
writeFileSync(path.join(root, "components", "demo", "media.ts"), lines.join("\n"));

const credits = [
  "# Demo photos, clips and music",
  "",
  "<!-- Written by scripts/media.mjs (`pnpm media`) from the same tables it downloads from. Edit the script, not this file. -->",
  "",
  `The demo's photographs are from [Unsplash](https://unsplash.com), used under the [Unsplash License](${UNSPLASH})`,
  "(free to use, including commercially, no attribution required). The two clips are from",
  `[Pexels](https://www.pexels.com), used under the [Pexels License](${PEXELS}). The music is`,
  `"${TRACK.listedTitle}" by ${TRACK.artist}, released into the public domain under [CC0 1.0](${CC0}), so it can`,
  "ship inside a paid product.",
  "",
  "`pnpm media` downloads all of it, crops each photo to its window's shape and writes WebP at 640 and 1600 px wide",
  "with a tiny blurred placeholder, cuts each clip to an 8-second loop whose end dissolves into its start, and",
  "transcodes the track to a 128 kbps MP3.",
  "",
  "The people pictured do not endorse anything here; replace the media with your own before you launch.",
  "",
  "| File | Photographer / artist | Source | License |",
  "| --- | --- | --- | --- |",
  ...PHOTOS.map(
    ([name, , , , , , by, user, slug]) =>
      `| ${name} | [${by}](https://unsplash.com/@${user}) | [Unsplash ${slug.slice(-11)}](https://unsplash.com/photos/${slug}) | [Unsplash License](${UNSPLASH}) |`,
  ),
  ...CLIPS.map(
    (c) =>
      `| ${c.name} (clip) | [${c.author}](${c.authorUrl}) | [Pexels ${c.page.match(/(\d+)\/$/)[1]}](${c.page}) | [Pexels License](${PEXELS}) |`,
  ),
  `| track | ${TRACK.artist} | [Free Music Archive: ${TRACK.listedTitle}](${TRACK.source}) | [CC0 1.0](${CC0}) |`,
  "",
  "The beach clip's wave sound is generated with ffmpeg `anoisesrc` (low-passed brown noise with a slow swell); no",
  "third-party audio is used. The sunlight clip has no sound.",
  "",
  "`my-world.mp4` (the glowing orb) and `slider-ui.mp4` (the slider panel) were drawn frame by frame for this product by",
  "`scripts/videos.mjs` from the scenes in `scripts/video-scenes/`: no third-party footage, yours to use with the component.",
  "",
];
writeFileSync(path.join(root, "PHOTOS.md"), credits.join("\n"));

for (const c of clips) console.log(`${c.name}.mp4 at CRF ${c.crf}`);
console.log(`track.mp3 ${trackDuration}s`);
