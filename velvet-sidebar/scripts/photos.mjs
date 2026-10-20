#!/usr/bin/env node
/**
 * Fetches the demo photos from Unsplash and cuts them into what the demos use, in public/velvet/ (WebP):
 *
 *   {slug}-avatar.webp   128 × 128, cut round the face
 *   {slug}-poster.webp   400 × 600 (2:3)
 *   {slug}-thumb.webp    512 × 288 (16:9)
 *   {slug}-wide.webp     1280 × 720 (16:9)
 *   meridian-hero.webp   2400 × 1350, the In-app demo's billboard
 *
 *   node scripts/photos.mjs        (or: pnpm photos)
 *
 * All photos are under the Unsplash License (free to use, commercial included). CREDITS.md lists each one;
 * this script rewrites it. Swap a photo by changing its id below and running the script again.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "public", "velvet");

/** Faces: cx, cy = the face's centre (0..1 of the photo), side = the square's side as a share of the short edge. */
const AVATARS = {
  dorian: { id: "1450133064473-71024230f91b", by: "Christopher Campbell", page: "https://unsplash.com/photos/Xo4YvBp6IBM", cx: 0.45, cy: 0.33, side: 0.62, gray: true },
  mara: { id: "1524550158212-33f2ff985344", by: "Vladislav Nikonov", page: "https://unsplash.com/photos/mRelDTGo3HY", cx: 0.48, cy: 0.43, side: 0.62 },
  theo: { id: "1676989859871-150f3579862a", by: "lucas Favre", page: "https://unsplash.com/photos/A_X5mJK5nJ4", cx: 0.58, cy: 0.3, side: 0.5 },
  kids: { id: "1606391276068-d82696ac76bc", by: "Meghna R", page: "https://unsplash.com/photos/d0Hl1VxpdSI", cx: 0.5, cy: 0.47, side: 0.78 },
};

/** Stills: fx = where the subject sits across the frame (keeps it inside the 2:3 poster cut). */
const STILLS = {
  meridian: { id: "1489419948219-8c6c80617fad", by: "Juan Davila", page: "https://unsplash.com/photos/WBMEwUsMWMQ", fx: 0.68, hero: true },
  "glass-harbor": { id: "1771864618452-0acd1ac75d64", by: "Marcel Zeidler", page: "https://unsplash.com/photos/NQu4TOc1bic", fx: 0.6 },
  "northern-static": { id: "1770629383008-1172096541f2", by: "Anthony Gomez", page: "https://unsplash.com/photos/4Ho0NskeP6U", fx: 0.38 },
  "ember-season": { id: "1553984840-b8cbc34f5215", by: "Johannes Plenio", page: "https://unsplash.com/photos/sPt5RIjKfpk", fx: 0.5 },
  "low-tide": { id: "1790423253415-f2ff395d3f0c", by: "Marie Dehayes", page: "https://unsplash.com/photos/kavLTwBAfLA", fx: 0.5 },
  "paper-satellites": { id: "1709804889528-66d4e8f269f4", by: "Colin Watts", page: "https://unsplash.com/photos/eYXrvDWeJWs", fx: 0.5 },
  "long-corridor": { id: "1497079647518-6080ac21f0db", by: "Veenit Panchal", page: "https://unsplash.com/photos/4kYCGOyMsiQ", fx: 0.5 },
  saltwater: { id: "1514747975201-4715db583da9", by: "Jakob Owens", page: "https://unsplash.com/photos/8tyCOqTqdqg", fx: 0.5 },
  "neon-ward": { id: "1570054677825-e536ba2a7838", by: "Murat Onder", page: "https://unsplash.com/photos/gU11K1nTZmA", fx: 0.42 },
  ashfall: { id: "1784143366202-835952b42f7d", by: "Tom Sutter", page: "https://unsplash.com/photos/HwWpxmRrgqc", fx: 0.5 },
  kestrel: { id: "1647275705266-090f95db1a4c", by: "Renato", page: "https://unsplash.com/photos/DZpWw1V037g", fx: 0.62 },
  "dust-chrome": { id: "1553152531-b98a2fc8d3bf", by: "Johannes Plenio", page: "https://unsplash.com/photos/2TQwrtZnl08", fx: 0.5, saturation: 0.85 },
  orchard: { id: "1726911929617-7921a538b8fd", by: "Annie Spratt", page: "https://unsplash.com/photos/FjXbj0ETMZM", fx: 0.55 },
  "second-sun": { id: "1729799886592-42820707fe53", by: "Eli Abejo", page: "https://unsplash.com/photos/ckCPXMiKx7o", fx: 0.32 },
  arcade: { id: "1771945701672-70e9be57c6a9", by: "Evan Marvell", page: "https://unsplash.com/photos/O-ncpQ2a-IE", fx: 0.5 },
  "controller-glow": { id: "1759692788195-b95da1f4a04c", by: "Nahmar Saeed", page: "https://unsplash.com/photos/rAEKMtziCSI", fx: 0.5 },
};

async function fetchPhoto(id, width = 2400) {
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

for (const [slug, a] of Object.entries(AVATARS)) {
  const src = await fetchPhoto(a.id, 1600);
  const img = sharp(src).rotate();
  const meta = await img.metadata();
  const side = Math.round(Math.min(meta.width, meta.height) * a.side);
  const left = Math.round(Math.min(Math.max(meta.width * a.cx - side / 2, 0), meta.width - side));
  const top = Math.round(Math.min(Math.max(meta.height * a.cy - side / 2, 0), meta.height - side));
  let pipe = sharp(src).rotate().extract({ left, top, width: side, height: side }).resize(128, 128);
  if (a.gray) pipe = pipe.grayscale().modulate({ brightness: 1.04 });
  await pipe.webp({ quality: 86, effort: 6 }).toFile(path.join(outDir, `${slug}-avatar.webp`));
  credits.push({ slug, use: "avatar", ...a });
  console.log(`  avatar ${slug}`);
}

for (const [slug, s] of Object.entries(STILLS)) {
  const src = await fetchPhoto(s.id, s.hero ? 3000 : 2000);
  const meta = await sharp(src).rotate().metadata();
  const base = () => {
    let p = sharp(src).rotate();
    if (s.saturation) p = p.modulate({ saturation: s.saturation });
    return p;
  };
  const wide = cut(meta, 16 / 9, 0.5, 0.5);
  await base().extract(wide).resize(1280, 720).webp({ quality: 84, effort: 6, smartSubsample: true }).toFile(path.join(outDir, `${slug}-wide.webp`));
  await base().extract(wide).resize(512, 288).webp({ quality: 82, effort: 6, smartSubsample: true }).toFile(path.join(outDir, `${slug}-thumb.webp`));
  const poster = cut(meta, 2 / 3, s.fx ?? 0.5, 0.5);
  await base().extract(poster).resize(400, 600).webp({ quality: 84, effort: 6, smartSubsample: true }).toFile(path.join(outDir, `${slug}-poster.webp`));
  if (s.hero) {
    // Fog and dusk band easily: a high quality keeps the billboard smooth.
    await base().extract(wide).resize(2400, 1350, { withoutEnlargement: true }).webp({ quality: 88, effort: 6, smartSubsample: true }).toFile(path.join(outDir, `${slug}-hero.webp`));
  }
  credits.push({ slug, use: s.hero ? "hero, poster, thumbnails" : "poster, thumbnails", ...s });
  console.log(`  still ${slug}`);
}

const md = `# Photo credits

The demo photos are from [Unsplash](https://unsplash.com), used under the [Unsplash License](https://unsplash.com/license):
free to use, commercial use included, no permission needed. \`pnpm photos\` (scripts/photos.mjs) fetches them and cuts them
into \`public/velvet/\`. They are demo content only: swap in your own before you launch.

The show titles, the people's names and the brand Kinora are made up; a photo's subject has nothing to do with the title
it illustrates.

| In the demo | Used as | Photographer | Photo |
| --- | --- | --- | --- |
${credits.map((c) => `| ${c.slug} | ${c.use} | ${c.by} | [${c.page.split("/").pop()}](${c.page}) |`).join("\n")}
`;
await fs.writeFile(path.join(root, "CREDITS.md"), md);
console.log(`wrote ${credits.length} photos and CREDITS.md`);
