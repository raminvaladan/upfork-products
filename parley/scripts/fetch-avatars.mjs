#!/usr/bin/env node
/**
 * Downloads the demo workspace's profile photos from Unsplash and writes public/images/avatars/<slug>.webp
 * (256 × 256, face centred).
 *
 *   node scripts/fetch-avatars.mjs              (or: npm run avatars)  writes only the files that are missing
 *   node scripts/fetch-avatars.mjs --force      rewrites every file
 *   node scripts/fetch-avatars.mjs --credits    also rewrites public/images/avatars/CREDITS.md from the table below
 *
 * The people who also appear in the Mail app (Sarah, Michael, Emma, David, Jessica, Alex and the signed-in user)
 * use the very same photos as Mail's avatars folder, so a person has one face across the dashboard. Every photo is
 * hard-coded, so a re-run gives the same pictures, and all are free photos under the Unsplash License (no
 * Unsplash+ / premium images). Swap a person by changing their `photo` (the images.unsplash.com id, without the
 * "photo-" prefix), `page` and photographer, then run the script with --force --credits.
 *
 * Each photo is fetched as a 512 × 512 crop around the face (imgix `fit=facearea`, so every face fills the circle
 * the same way whatever the original framing) and scaled down to 256 × 256 with sharp at quality 80.
 * `pad` is how much room is left around the face (imgix `facepad`): raise it if a face looks too close.
 */
import fs from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import sharp from "sharp"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const outDir = path.join(root, "public", "images", "avatars")

const DEFAULT_PAD = 2.2

/** slug → name, Unsplash photo, photographer. */
const PEOPLE = [
  {
    slug: "john-admin",
    name: "John Admin (signed-in user)",
    photo: "1651684215020-f7a5b6610f23",
    page: "a-man-smiling-for-the-camera-N8lRH2uxih4",
    by: "The Connected Narrative",
    user: "theconnectednarrative",
    shared: true,
  },
  {
    slug: "sarah-johnson",
    name: "Sarah Johnson",
    photo: "1685760259914-ee8d2c92d2e0",
    page: "a-woman-with-her-arms-crossed-standing-in-front-of-a-building-KmRM8RkL2ZI",
    by: "DarceyStone Photography",
    user: "darceystone",
    shared: true,
  },
  {
    slug: "michael-chen",
    name: "Michael Chen",
    photo: "1741675121621-df90e3195f9d",
    page: "a-man-in-a-suit-poses-confidently-cZPouvekO-I",
    by: "Let hho",
    user: "let_hho",
    shared: true,
  },
  {
    slug: "emma-wilson",
    name: "Emma Wilson",
    photo: "1699899657680-421c2c2d5064",
    page: "a-woman-with-long-blonde-hair-wearing-a-black-shirt-VzusBjHlKM8",
    by: "Giorgio Trovato",
    user: "giorgiotrovato",
    shared: true,
  },
  {
    slug: "david-park",
    name: "David Park",
    photo: "1741675122554-586b770395a8",
    page: "a-man-smiles-dressed-in-a-blazer-MYMEeE1_1V4",
    by: "Let hho",
    user: "let_hho",
    shared: true,
  },
  {
    slug: "jessica-martinez",
    name: "Jessica Martinez",
    photo: "1573497019940-1c28c88b4f3e",
    page: "woman-on-focus-photography-SJvDxw0azqw",
    by: "Christina @ wocintechchat.com M",
    user: "wocintechchat",
    shared: true,
  },
  {
    slug: "alex-thompson",
    name: "Alex Thompson",
    photo: "1560250097-0b93528c311a",
    page: "man-standing-beside-wall-pAtA8xe_iVM",
    by: "LinkedIn Sales Solutions",
    user: "linkedinsalesnavigator",
    pad: 2.5,
    shared: true,
  },
  {
    slug: "lisa-nguyen",
    name: "Lisa Nguyen",
    photo: "1581065178047-8ee15951ede6",
    page: "woman-in-black-blazer-smiling-RIt88XBR3G0",
    by: "Annika Palmari",
    user: "palmariannika",
  },
  {
    slug: "priya-patel",
    name: "Priya Patel",
    photo: "1759840278511-f73a3d62fb9f",
    page: "a-smiling-woman-in-a-red-outfit-stands-outdoors-oMfyxkpV0vY",
    by: "Subhra Jyoti Paul",
    user: "sjpaul",
  },
  {
    slug: "nora-kim",
    name: "Nora Kim",
    photo: "1695757002354-8bca71d087c7",
    page: "a-woman-in-a-pink-shirt-posing-for-a-picture-_JAAQZ2wt5I",
    by: "Dynamic Wang",
    user: "dynamicwang",
  },
  {
    slug: "ryan-obrien",
    name: "Ryan O'Brien",
    photo: "1758598307313-bae7b2d84255",
    page: "a-smiling-red-haired-man-in-a-plaid-shirt-G284UU48CYk",
    by: "Vitaly Gariev",
    user: "silverkblack",
  },
  {
    slug: "marcus-webb",
    name: "Marcus Webb",
    photo: "1595211877493-41a4e5f236b3",
    page: "man-in-black-crew-neck-long-sleeve-shirt-Ft4p5E9HjTQ",
    by: "Ryan Hoffman",
    user: "ryanhoffman007",
  },
  {
    slug: "tom-bradley",
    name: "Tom Bradley",
    photo: "1738566061874-2160e9f4a064",
    page: "a-man-with-grey-hair-and-beard-wearing-a-suit-hc7owNH-O2k",
    by: "Vitaly Gariev",
    user: "silverkblack",
  },
]

/** The photo's raw Unsplash URL (it already carries a query string, so options are appended with "&"). */
const rawUrl = (p) => `https://images.unsplash.com/photo-${p.photo}?ixlib=rb-4.1.0`
const downloadUrl = (p) =>
  `${rawUrl(p)}&w=512&h=512&fit=facearea&facepad=${p.pad ?? DEFAULT_PAD}&fm=jpg&q=85`

const args = new Set(process.argv.slice(2))
const force = args.has("--force")

async function exists(file) {
  try {
    await fs.access(file)
    return true
  } catch {
    return false
  }
}

async function download(url, attempts = 3) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return Buffer.from(await res.arrayBuffer())
    } catch (error) {
      if (i >= attempts) throw error
      await new Promise((r) => setTimeout(r, 500 * i))
    }
  }
}

await fs.mkdir(outDir, { recursive: true })
let failed = 0
for (const p of PEOPLE) {
  const file = path.join(outDir, `${p.slug}.webp`)
  const rel = path.relative(root, file).replaceAll("\\", "/")
  if (!force && (await exists(file))) {
    const { size } = await fs.stat(file)
    console.log(`${rel}  ${size.toLocaleString("en-US")} bytes  (kept; --force rewrites it)`)
    continue
  }
  try {
    const source = await download(downloadUrl(p))
    await sharp(source).rotate().resize(256, 256, { fit: "cover" }).webp({ quality: 80 }).toFile(file)
    const { size } = await fs.stat(file)
    console.log(`${rel}  ${size.toLocaleString("en-US")} bytes`)
  } catch (error) {
    failed++
    console.error(`${rel}  FAILED: ${error.message}`)
  }
}

if (args.has("--credits")) {
  const rows = PEOPLE.map(
    (p) =>
      `| ${p.name} | \`${p.slug}.webp\` | [${p.by}](https://unsplash.com/@${p.user}) | ` +
      `https://unsplash.com/photos/${p.page} | ${downloadUrl(p)} | Unsplash License |`
  )
  const md = `# Avatar credits

The profile photos of the demo workspace are free photos from [Unsplash](https://unsplash.com), used under the
[Unsplash License](https://unsplash.com/license): free to use, including commercially, no permission or
attribution required (credited here anyway). None is an Unsplash+ (premium) photo.

The names, e-mail addresses, roles and messages they appear with are invented. The people pictured have no
connection to them and do not endorse this product. Replace them with your own people's photos (and their
permission) before you use the component with real data.

Each file is a 512 × 512 crop around the face from the URL below, scaled down to 256 × 256 WebP (quality 80) by
\`scripts/fetch-avatars.mjs\`, which holds the same list (run it with \`--force\` to fetch them again). People who
also appear in the Mail app use the same photos as Mail, so everyone has one face across the dashboard. Group
chats have no photo of their own: their avatar is drawn from the members' photos.

| Person | File | Photographer | Source page | Image URL downloaded | Licence |
| --- | --- | --- | --- | --- | --- |
${rows.join("\n")}
`
  await fs.writeFile(path.join(outDir, "CREDITS.md"), md)
  console.log("public/images/avatars/CREDITS.md written")
}

if (failed) {
  console.error(`${failed} photo(s) failed; run the script again.`)
  process.exit(1)
}
