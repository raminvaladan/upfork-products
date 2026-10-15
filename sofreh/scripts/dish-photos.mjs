#!/usr/bin/env node
/**
 * Downloads the dish photos listed in src/config/dish-photos.json from the Unsplash CDN, in the three sizes the
 * app uses, and writes PHOTOS.md (credits). Run it after changing a photo in the JSON:
 *
 *   node scripts/dish-photos.mjs            # only missing files
 *   node scripts/dish-photos.mjs --force    # everything again
 *
 * public/images/dishes/<id>.webp      960 × 720, for big views (the guest menu's dish page, the promo screen)
 * public/images/dishes/md/<id>.webp   480 × 360, for cards
 * public/images/dishes/sq/<id>.webp   320 × 320, for round thumbnails
 * The CDN crops around the busiest part of the picture (crop=entropy), which keeps the food in frame.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const force = process.argv.includes("--force");
const photos = JSON.parse(readFileSync(join(root, "src/config/dish-photos.json"), "utf8"));
const out = join(root, "public/images/dishes");
mkdirSync(join(out, "sq"), { recursive: true });
mkdirSync(join(out, "md"), { recursive: true });

const sizes = [
  { file: (id) => join(out, `${id}.webp`), q: "w=960&h=720&fit=crop&crop=entropy&fm=webp&q=58" },
  { file: (id) => join(out, "md", `${id}.webp`), q: "w=480&h=360&fit=crop&crop=entropy&fm=webp&q=62" },
  { file: (id) => join(out, "sq", `${id}.webp`), q: "w=320&h=320&fit=crop&crop=entropy&fm=webp&q=62" },
];

async function get(url, tries = 4) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(90_000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) {
      if (i >= tries) throw e;
      await new Promise((res) => setTimeout(res, 1500 * i));
    }
  }
}

const jobs = Object.entries(photos).flatMap(([id, p]) => sizes.map((s) => ({ id, path: s.file(id), url: `https://images.unsplash.com/photo-${p.photo}?${s.q}` })));
const todo = jobs.filter((j) => force || !existsSync(j.path));
let done = 0;
const workers = Array.from({ length: 6 }, async () => {
  while (todo.length) {
    const j = todo.shift();
    writeFileSync(j.path, await get(j.url));
    done++;
  }
});
await Promise.all(workers);
console.log(`dish photos: ${done} downloaded, ${jobs.length - done} already there`);

const rows = Object.entries(photos).map(
  ([id, p]) => `| ${id} | [@${p.by}](https://unsplash.com/@${p.by}) | [${p.page.split("-").pop()}](https://unsplash.com/photos/${p.page}) |`,
);
writeFileSync(
  join(root, "PHOTOS.md"),
  `# Dish photos

The ${rows.length} dish photos in \`public/images/dishes/\` are demo content from [Unsplash](https://unsplash.com), used under
the [Unsplash License](https://unsplash.com/license): free to use, including commercially, with no attribution required. We
credit the photographers anyway. They are cropped (960 × 720, 480 × 360 and 320 × 320) and saved as WebP.

Replace them with photos of your own food before you launch: guests expect the plate they are served to look like the picture.
To change one, put another Unsplash photo in \`src/config/dish-photos.json\` and run \`node scripts/dish-photos.mjs\`, or drop
your own files with the same names into \`public/images/dishes/\`. A dish without a photo falls back to its drawn illustration.

| Dish | Photographer | Photo on Unsplash |
| --- | --- | --- |
${rows.join("\n")}
`,
);
console.log("PHOTOS.md written");
