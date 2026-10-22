#!/usr/bin/env node
/**
 * Fetches the demo photos from Unsplash and cuts them into what the demos use, in public/duet/ (WebP):
 *
 *   {slug}-avatar.webp   96 × 96, cut round the face (accounts)        {slug}-channel.webp  64 × 64 (channels)
 *   {slug}.webp          640 × 360, 16:9 (video thumbnails)            {slug}-short.webp    360 × 640, 9:16 (Shorts)
 *
 *   node scripts/photos.mjs        (or: pnpm photos)
 *
 * All photos are under the Unsplash License (free to use, commercial included). CREDITS.md lists each one; this
 * script rewrites its photo table. Swap a photo by changing its id below and running the script again.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "public", "duet");

/** People and channels. cx, cy = centre of the cut (0..1 of the photo), side = the square's side as a share of the short edge. */
const FACES = {
  sami: { id: "1652138786102-e6c578948857", by: "Kyle Williamson", page: "a-man-with-red-hair-msvYQRg2hpY", cx: 0.48, cy: 0.42, side: 0.7, sizes: ["avatar"] },
  mina: { id: "1675790991952-4006c7a67cad", by: "Amin Alizadeh", page: "a-woman-with-long-hair-is-posing-for-a-picture-79xeVoi-NmI", cx: 0.48, cy: 0.36, side: 0.6, sizes: ["avatar"] },
  wren: { id: "1723717275425-eb4a16b5d2da", by: "Marlis Trio Akbar", page: "a-woman-is-working-on-a-pottery-wheel-2_1pezL2DPQ", cx: 0.56, cy: 0.33, side: 0.7, sizes: ["avatar", "channel"] },
  northbound: { id: "1600565193348-f74bd3c7ccdf", by: "Johnathan Macedo", page: "man-in-white-chef-uniform-cooking-4NQEvxW2_4w", cx: 0.64, cy: 0.38, side: 0.5, sizes: ["channel"] },
  ada: { id: "1616769402452-267817d74fba", by: "Douglas Fehr", page: "woman-in-black-framed-eyeglasses-using-macbook-NPy59VPyYYg", cx: 0.48, cy: 0.34, side: 0.5, sizes: ["channel"] },
  fieldnotes: { id: "1587050265310-1a2d98ccce5f", by: "Kyle Loftus", page: "man-in-black-knit-cap-holding-black-video-camera-tn9tmUmQA4A", cx: 0.56, cy: 0.32, side: 0.55, sizes: ["channel"] },
  lofi: { id: "1603048588665-791ca8aea617", by: "Andrea Cipriani", page: "vinyl-record-spinning-on-turntable-GTIutdltrkA", cx: 0.5, cy: 0.48, side: 0.62, sizes: ["channel"] },
  tidewater: { id: "1508624217470-5ef0f947d8be", by: "Andrzej Kryszpiniuk", page: "birds-eye-view-of-sea-waves-4wFqHZ1ONnM", cx: 0.5, cy: 0.5, side: 0.8, sizes: ["channel"] },
  deepfield: { id: "1778336110797-0deff0dd4b39", by: "Steve Busch", page: "the-rosette-nebula-in-vibrant-red-and-pink-hues-MXEEjQ4iCsg", cx: 0.5, cy: 0.5, side: 0.7, sizes: ["channel"] },
};

/** Video thumbnails (16:9). fx, fy = where the subject sits. */
const THUMBS = {
  tagliatelle: { id: "1447279506476-3faec8071eee", by: "Jorge Zapata", page: "person-sheeting-dough-4nXkhLCrkLo" },
  "glacier-lakes": { id: "1448518340475-e3c680e9b4be", by: "Roberto Nickson", page: "calm-mountain-lake-reflecting-snowy-peaks-vZ1JAXUO3-0" },
  "command-palette": { id: "1605379399642-870262d3d051", by: "Fotis Fotopoulos", page: "smartphone-and-computer-monitors-with-code-6sAl6aQ4OWI" },
  "night-drive": { id: "1642177192159-f76c78e07690", by: "Panagiotis Falcos", page: "a-keyboard-and-a-speaker-in-a-dark-room-9ZRqoZoyCPs" },
  "lantern-alley": { id: "1573455494060-c5595004fb6c", by: "Denys Nevozhai", page: "alleyway-with-red-lanterns-in-tokyo-D68ADLeMh5Q", fy: 0.45 },
  "atlantic-swell": { id: "1508624217470-5ef0f947d8be", by: "Andrzej Kryszpiniuk", page: "birds-eye-view-of-sea-waves-4wFqHZ1ONnM" },
  "rosette": { id: "1778336110797-0deff0dd4b39", by: "Steve Busch", page: "the-rosette-nebula-in-vibrant-red-and-pink-hues-MXEEjQ4iCsg" },
  "forest-rain": { id: "1500673922987-e212871fec22", by: "Johannes Plenio", page: "yellow-lights-between-trees-hvrpOmuMrAI" },
  "desk-setup": { id: "1510519138101-570d1dca3d66", by: "Nikita Kachanovsky", page: "a-desk-with-a-computer-monitor-and-keyboard-on-it-OVbeSXRk_9E" },
  "moon-jar": { id: "1762628727567-250080e7e9a3", by: "Reine Decazelles", page: "woman-working-with-clay-in-an-art-studio-ocwO784njzo" },
  "crossing": { id: "1542051841857-5f90071e7989", by: "Jezael Melgoza", page: "cars-in-neon-shibuya-intersection-alY6_OpdwRQ" },
  "stock-pot": { id: "1653855395080-74f7d63b009a", by: "Sonia Nadales", page: "a-person-stirring-food-in-a-pot-on-a-stove-fouEwdmKPIg" },
  "grade-on-a-budget": { id: "1612548403247-aa2873e9422d", by: "Sirisvisual", page: "camera-on-tripod-with-zoom-lens-IcwAKUhNGXs" },
  "blue-vinyl": { id: "1542395118-9d95347995bc", by: "Konstantinos Hasandras", page: "black-and-blue-turntable-aivbDhWuFyw" },
  "alpine-dusk": { id: "1720885100919-dba6d4d90cba", by: "Donna Elliot", page: "the-sun-is-setting-over-a-mountain-lake-bRGsLkB2h2I" },
  "orion": { id: "1504333638930-c8787321eee0", by: "Bryan Goff", page: "orion-nebula-astrophotography-f7YQo-eYHdM" },
};

/** Shorts (9:16). */
const SHORTS = {
  "night-ollie": { id: "1763044937746-489a96193362", by: "Juan Pablo", page: "skateboarder-airborne-at-night-with-lights-above-2gwALr2isjM" },
  "latte-art": { id: "1529892485617-25f63cd7b1e9", by: "Nathan Dumlao", page: "aerial-photography-of-cafe-latte-on-table-ikU3J1nr52w" },
  "pink-board": { id: "1609870025624-98b62826e80a", by: "Knut Robinson", page: "woman-surfing-on-pink-board-DTHtjyRuozs", fx: 0.6 },
  "neon-rain": { id: "1608690158878-1a96b29b455b", by: "Soheb Zaidi", page: "people-walking-on-street-during-night-time-AYS2sSAMyhc" },
  "bowl-air": { id: "1597019558926-3eef445fdf60", by: "Tom Morbey", page: "skater-jumping-in-concrete-skatepark-r1SwcagHVG0" },
  "orange-crossing": { id: "1541702467897-41915a07d3a7", by: "Andre Benz", page: "person-in-grey-raincoat-and-orange-car-crossing-the-intersection-lQTf_EUo6Fk" },
};

async function fetchPhoto(id, width = 1600) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(`https://images.unsplash.com/photo-${id}?w=${width}&q=92&fm=jpg&fit=max`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (err) {
      if (attempt === 3) throw new Error(`${id}: ${err.message}`);
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
}

/** The biggest box of the given aspect that fits, centred on (fx, fy) and kept inside the photo. */
function cut(meta, aspect, fx = 0.5, fy = 0.5) {
  let w = meta.width;
  let h = Math.round(w / aspect);
  if (h > meta.height) {
    h = meta.height;
    w = Math.round(h * aspect);
  }
  const left = Math.round(Math.min(Math.max(meta.width * fx - w / 2, 0), meta.width - w));
  const top = Math.round(Math.min(Math.max(meta.height * fy - h / 2, 0), meta.height - h));
  return { left, top, width: w, height: h };
}

await fs.mkdir(outDir, { recursive: true });
const credits = [];
const webp = { quality: 82, effort: 6, smartSubsample: true };

for (const [slug, f] of Object.entries(FACES)) {
  const src = await fetchPhoto(f.id, 1400);
  const meta = await sharp(src).rotate().metadata();
  const side = Math.round(Math.min(meta.width, meta.height) * f.side);
  const left = Math.round(Math.min(Math.max(meta.width * f.cx - side / 2, 0), meta.width - side));
  const top = Math.round(Math.min(Math.max(meta.height * f.cy - side / 2, 0), meta.height - side));
  const box = { left, top, width: side, height: side };
  if (f.sizes.includes("avatar")) await sharp(src).rotate().extract(box).resize(96, 96).webp({ ...webp, quality: 86 }).toFile(path.join(outDir, `${slug}-avatar.webp`));
  if (f.sizes.includes("channel")) await sharp(src).rotate().extract(box).resize(64, 64).webp({ ...webp, quality: 86 }).toFile(path.join(outDir, `${slug}-channel.webp`));
  credits.push({ slug, use: f.sizes.join(", "), ...f });
  console.log(`  face ${slug}`);
}

for (const [slug, t] of Object.entries(THUMBS)) {
  const src = await fetchPhoto(t.id, 1600);
  const meta = await sharp(src).rotate().metadata();
  await sharp(src).rotate().extract(cut(meta, 16 / 9, t.fx, t.fy)).resize(640, 360).webp(webp).toFile(path.join(outDir, `${slug}.webp`));
  credits.push({ slug, use: "thumbnail", ...t });
  console.log(`  thumb ${slug}`);
}

for (const [slug, s] of Object.entries(SHORTS)) {
  const src = await fetchPhoto(s.id, 1600);
  const meta = await sharp(src).rotate().metadata();
  await sharp(src).rotate().extract(cut(meta, 9 / 16, s.fx, s.fy)).resize(360, 640).webp(webp).toFile(path.join(outDir, `${slug}-short.webp`));
  credits.push({ slug, use: "short", ...s });
  console.log(`  short ${slug}`);
}

const table = `| In the demo | Used as | Photographer | Photo |
| --- | --- | --- | --- |
${credits.map((c) => `| ${c.slug} | ${c.use} | ${c.by} | [${c.page.slice(-11)}](https://unsplash.com/photos/${c.page}) |`).join("\n")}
`;
const creditsPath = path.join(root, "CREDITS.md");
let md = "";
try {
  md = await fs.readFile(creditsPath, "utf8");
} catch {}
const start = "<!-- photos:start -->";
const end = "<!-- photos:end -->";
if (md.includes(start)) {
  md = md.slice(0, md.indexOf(start) + start.length) + "\n" + table + md.slice(md.indexOf(end));
} else {
  md += `\n${start}\n${table}${end}\n`;
}
await fs.writeFile(creditsPath, md);
console.log(`wrote ${credits.length} photos into public/duet/ and the table in CREDITS.md`);
