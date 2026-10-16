#!/usr/bin/env node
/**
 * Downloads the demo's photos from Unsplash (free photos under the Unsplash License, no Unsplash+), processes them
 * with sharp and writes:
 *   public/images/people/<slug>.webp          256 × 256, face centred (imgix facearea), quality 80
 *   public/images/generations/<slug>.webp     1600 px wide, quality 78   (the "generated" results)
 *   public/images/generations/<slug>-640.webp 640 px wide, quality 74    (grids)
 *   src/config/media.ts                        the generation list with sizes and blurred placeholders
 *   public/images/CREDITS.md                   every source
 *
 *   node scripts/fetch-media.mjs           only what's missing (media.ts and CREDITS.md are always rewritten)
 *   node scripts/fetch-media.mjs --force   everything again
 *
 * Every photo is hard-coded, so a re-run gives the same pictures; each was checked by eye (faces against names,
 * results against their prompts, no logos or readable text). Swap one by changing its `photo` id, `page` and
 * photographer, then run with --force.
 */
import fs from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import sharp from "sharp"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const force = process.argv.includes("--force")

const PEOPLE = [
  { slug: "john-joe", name: "John Joe", photo: "1549473448-b0acc73629dc", page: "man-in-grey-blazer-near-green-trees-during-daytime-Im9AbWu3EHc", by: "Spencer Russell", user: "spencerrussell" },
  { slug: "sarah-kim", name: "Sarah Kim", photo: "1758600587839-56ba05596c69", page: "a-woman-with-glasses-smiles-against-a-gray-background-s3aDHKxHZSc", by: "Vitaly Gariev", user: "silverkblack" },
  { slug: "daniel-brooks", name: "Daniel Brooks", photo: "1627161684458-a62da52b51c3", page: "man-in-gray-suit-jacket-standing-beside-brown-brick-wall-HfMCgqOLTyM", by: "Clay Elliot", user: "ibidsy" },
  { slug: "amara-okafor", name: "Amara Okafor", photo: "1561406636-b80293969660", page: "womans-portrait-photo-9kQBQqY_xrk", by: "Clive Thibela", user: "_clvrt" },
  { slug: "lucas-moreau", name: "Lucas Moreau", photo: "1599492982656-e7e255be3de5", page: "man-in-blue-crew-neck-t-shirt-W8Ux8HCPIho", by: "Aurélia Dubois", user: "aureliaduboisphotographie" },
  { slug: "mina-rahimi", name: "Mina Rahimi", photo: "1760552069633-c05f246a5d8c", page: "young-woman-with-long-brown-hair-outdoors-FJj9JnT-scY", by: "amin naderloei", user: "aminnaderloei" },
  { slug: "ethan-clarke", name: "Ethan Clarke", photo: "1576558656222-ba66febe3dec", page: "man-wearing-grey-jacket-v7Jja2ChN6s", by: "Ryan Hoffman", user: "ryanhoffman007" },
  { slug: "priya-nair", name: "Priya Nair", photo: "1726156619056-5de67024df67", page: "a-woman-in-a-black-jacket-is-smiling-for-the-camera-xOOAjPS3zX0", by: "Raul Cardona", user: "raulcardona" },
  { slug: "marco-bianchi", name: "Marco Bianchi", photo: "1615851947829-3641ababa187", page: "man-in-brown-and-white-striped-sweater-xZY4N1lu3Tg", by: "Gabriella Clare Marino", user: "gabiontheroad" },
  { slug: "hannah-weber", name: "Hannah Weber", photo: "1592275772614-ec71b19e326f", page: "smiling-woman-in-brown-blazer-9iLbXsMZ6ls", by: "Doug Bagg", user: "dougbagg_" },
]

const GENERATIONS = [
  { slug: "workspace-1", theme: "workspace", prompt: "Cozy home office with warm lighting", alt: "Wooden writing desk with a green desk lamp, a model sailing ship and a vintage chair, low warm sun striping through wooden blinds", photo: "1766431015004-315aa01141f9", page: "wooden-desk-with-model-ship-and-lamp-by-window-Rjp8UxEIJ38", by: "Annie Spratt", user: "anniespratt" },
  { slug: "workspace-2", theme: "workspace", prompt: "Cozy home office with warm lighting", alt: "Dim, cosy room at dusk: a desk under a glowing lamp, string lights, houseplants and bookshelves, shot on film", photo: "1730154838429-642ab631e311", page: "a-dimly-lit-room-with-a-desk-and-shelves-zHT9jQZ6iTs", by: "Dina Badamshina", user: "dinaamazing" },
  { slug: "workspace-3", theme: "workspace", prompt: "Cozy home office with warm lighting", alt: "Glowing yellow mushroom lamp beside a potted succulent on a wooden desk against a dark background", photo: "1761083042130-3875fe970bd5", page: "a-yellow-lamp-and-potted-plant-on-a-wooden-table-3rxzTYESssI", by: "Nathan Bailly", user: "nbailly" },
  { slug: "workspace-4", theme: "workspace", prompt: "Cozy home office with warm lighting", alt: "Vintage desk lamp casting warm light by a window full of green leaves, with a small bud vase on the desk", photo: "1773313754008-1f606949bd33", page: "desk-lamp-illuminates-a-surface-by-a-window-5_HbwtAALw8", by: "Phước Sang", user: "phuocsangvn" },
  { slug: "product-1", theme: "product", prompt: "Minimal product shot of a ceramic mug on a pastel background", alt: "Sage-green ribbed ceramic mug on a pale grey-blue studio surface with a soft shadow", photo: "1711915534479-1528c78e918b", page: "a-white-coffee-cup-sitting-on-top-of-a-table-pDTEZJqyHf8", by: "John Vid", user: "vanvid" },
  { slug: "product-2", theme: "product", prompt: "Minimal product shot of a ceramic mug on a pastel background", alt: "Top-down shot of a white ceramic cup of pink latte on a saucer with roses and a chrysanthemum on a blush-pink background", photo: "1528696892704-5e1122852276", page: "white-glazed-cup-with-saucer-on-pink-surface-qNhe2QXzLuo", by: "Liana Mikah", user: "lianamikah" },
  { slug: "mountain-1", theme: "mountain", prompt: "Mountain sunrise over a misty valley", alt: "Snow-dusted mountain range under a golden sunrise sky, rising above a sea of low cloud and mist", photo: "1765126124763-1b0fd60d6418", page: "majestic-mountain-range-at-sunrise-above-clouds-sWtc-R-fS1A", by: "Radomir Moysia", user: "radomir456" },
  { slug: "mountain-2", theme: "mountain", prompt: "Mountain sunrise over a misty valley", alt: "Layered forested hills at sunrise with pink-gold mist drifting through the valleys", photo: "1758637689126-2598f5b17ceb", page: "misty-mountains-at-sunrise-with-soft-golden-light-nQc_EMhuRUA", by: "志远 杨", user: "yangzhiyuan" },
  { slug: "mountain-3", theme: "mountain", prompt: "Mountain sunrise over a misty valley", alt: "Low sun breaking over mountains, golden haze and fog filling a river valley below autumn-coloured slopes", photo: "1776158830577-9525fc4168a5", page: "sunlight-streams-through-misty-mountains-at-dawn-UkN-xXvCzYQ", by: "Erik Fabian", user: "fabianerik" },
  { slug: "city-1", theme: "city", prompt: "Futuristic city skyline at night with neon light", alt: "Upward view into a dense futuristic megacity in fog, towers glowing magenta, orange and teal", photo: "1672872476232-da16b45c9001", page: "a-futuristic-city-at-night-with-neon-lights-dA0-qxdbyyY", by: "Nat", user: "nattgw" },
  { slug: "city-2", theme: "city", prompt: "Futuristic city skyline at night with neon light", alt: "Low-angle night view between high-tech glass and steel towers lit in blue and red against a hazy violet sky", photo: "1643923720645-291598f51fe1", page: "a-view-of-a-city-at-night-from-the-ground-oXbwjJpkDwI", by: "Andrea De Santis", user: "santesson89" },
  { slug: "city-3", theme: "city", prompt: "Futuristic city skyline at night with neon light", alt: "Dark glass tower outlined in blue light with a single red neon stripe under a starry night sky", photo: "1585349781000-d086e113b2a2", page: "blue-and-red-glass-building-during-night-time-DgfCD2GFvic", by: "Oskar Kadaksoo", user: "oskark" },
]

const raw = (id) => `https://images.unsplash.com/photo-${id}?ixlib=rb-4.1.0`
const faceUrl = (p) => `${raw(p.photo)}&w=512&h=512&fit=facearea&facepad=${p.pad ?? 2.2}&fm=jpg&q=85`
const wideUrl = (g) => `${raw(g.photo)}&w=2000&fm=jpg&q=85`

async function download(url, attempts = 3) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return Buffer.from(await res.arrayBuffer())
    } catch (error) {
      if (i >= attempts) throw error
      await new Promise((r) => setTimeout(r, 600 * i))
    }
  }
}
const exists = (f) => fs.access(f).then(() => true, () => false)

const peopleDir = path.join(root, "public", "images", "people")
const genDir = path.join(root, "public", "images", "generations")
await fs.mkdir(peopleDir, { recursive: true })
await fs.mkdir(genDir, { recursive: true })

let failed = 0
for (const p of PEOPLE) {
  const file = path.join(peopleDir, `${p.slug}.webp`)
  if (!force && (await exists(file))) continue
  try {
    await sharp(await download(faceUrl(p))).rotate().resize(256, 256, { fit: "cover" }).webp({ quality: 80 }).toFile(file)
    console.log(`people/${p.slug}.webp`)
  } catch (e) {
    failed++
    console.error(`people/${p.slug}: ${e.message}`)
  }
}

const out = []
for (const g of GENERATIONS) {
  const big = path.join(genDir, `${g.slug}.webp`)
  const small = path.join(genDir, `${g.slug}-640.webp`)
  try {
    if (force || !(await exists(big)) || !(await exists(small))) {
      const src = await download(wideUrl(g))
      await sharp(src).rotate().resize({ width: 1600, height: 1200, fit: "cover", position: "attention" }).webp({ quality: 78 }).toFile(big)
      await sharp(src).rotate().resize({ width: 640, height: 480, fit: "cover", position: "attention" }).webp({ quality: 74 }).toFile(small)
      console.log(`generations/${g.slug}.webp (+640)`)
    }
    const blur = await sharp(big).resize(16, 12).webp({ quality: 50 }).toBuffer()
    out.push({ id: g.slug, theme: g.theme, prompt: g.prompt, alt: g.alt, src: `/images/generations/${g.slug}.webp`, thumb: `/images/generations/${g.slug}-640.webp`, blur: `data:image/webp;base64,${blur.toString("base64")}`, width: 1600, height: 1200, credit: `${g.by} on Unsplash` })
  } catch (e) {
    failed++
    console.error(`generations/${g.slug}: ${e.message}`)
  }
}

await fs.writeFile(
  path.join(root, "src", "config", "media.ts"),
  `// Written by scripts/fetch-media.mjs: the image-generation results (1600 w + 640 w WebP, blurred placeholders).
import type { ImageResult } from "@/lib/chat/types"

export type GenerationTheme = "workspace" | "product" | "mountain" | "city"

export const GENERATIONS: (ImageResult & { theme: GenerationTheme; prompt: string })[] = ${JSON.stringify(out, null, 2)}
`
)

const row = (name, file, p, url) => `| ${name} | \`${file}\` | [${p.by}](https://unsplash.com/@${p.user}) | https://unsplash.com/photos/${p.page} | ${url} | Unsplash License |`
await fs.writeFile(
  path.join(root, "public", "images", "CREDITS.md"),
  `# Photo credits

Every photo in the demo is a free photo from [Unsplash](https://unsplash.com), used under the
[Unsplash License](https://unsplash.com/license): free to use, including commercially, no permission or attribution
required (credited here anyway). None is an Unsplash+ (premium) photo. scripts/fetch-media.mjs downloads and
processes them from the URLs below.

The names, roles and quotes the people appear with are invented; the people pictured have no connection to them
and do not endorse this product. The "generated" images are real photographs standing in for a model's output.
Replace them with your own before you use the template with real data.

## People (public/images/people/, 256 × 256 WebP)

| Person | File | Photographer | Source page | Image URL downloaded | Licence |
| --- | --- | --- | --- | --- | --- |
${PEOPLE.map((p) => row(p.name, `${p.slug}.webp`, p, faceUrl(p))).join("\n")}

## Image-generation results (public/images/generations/, 1600 and 640 px WebP)

| Prompt | File | Photographer | Source page | Image URL downloaded | Licence |
| --- | --- | --- | --- | --- | --- |
${GENERATIONS.map((g) => row(g.prompt, `${g.slug}.webp`, g, wideUrl(g))).join("\n")}
`
)
console.log(`media.ts: ${out.length} generations; CREDITS.md written`)
if (failed) process.exit(1)
