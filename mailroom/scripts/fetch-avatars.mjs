#!/usr/bin/env node
/**
 * Downloads the demo mailbox's profile photos from Unsplash and writes public/images/avatars/<slug>.webp
 * (256 × 256, face centred).
 *
 *   node scripts/fetch-avatars.mjs              (or: pnpm avatars)  writes only the files that are missing
 *   node scripts/fetch-avatars.mjs --force      rewrites every file
 *   node scripts/fetch-avatars.mjs --credits    also rewrites public/images/avatars/CREDITS.md from the table below
 *
 * Every photo is hard-coded, so a re-run gives the same pictures. All are free photos under the Unsplash License
 * (no Unsplash+ / premium images). Swap a person by changing their `photo` (the images.unsplash.com id, without the
 * "photo-" prefix), `page` and photographer, then run the script with --force --credits.
 *
 * Each photo is fetched as a 512 × 512 crop around the face (imgix `fit=facearea`, so every face fills the circle
 * the same way whatever the original framing) and scaled down to 256 × 256 with sharp for a sharper result.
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
    slug: "sarah-johnson",
    name: "Sarah Johnson",
    photo: "1685760259914-ee8d2c92d2e0",
    page: "a-woman-with-her-arms-crossed-standing-in-front-of-a-building-KmRM8RkL2ZI",
    by: "DarceyStone Photography",
    user: "darceystone",
  },
  {
    slug: "michael-chen",
    name: "Michael Chen",
    photo: "1741675121621-df90e3195f9d",
    page: "a-man-in-a-suit-poses-confidently-cZPouvekO-I",
    by: "Let hho",
    user: "let_hho",
  },
  {
    slug: "emma-wilson",
    name: "Emma Wilson",
    photo: "1699899657680-421c2c2d5064",
    page: "a-woman-with-long-blonde-hair-wearing-a-black-shirt-VzusBjHlKM8",
    by: "Giorgio Trovato",
    user: "giorgiotrovato",
  },
  {
    slug: "david-park",
    name: "David Park",
    photo: "1741675122554-586b770395a8",
    page: "a-man-smiles-dressed-in-a-blazer-MYMEeE1_1V4",
    by: "Let hho",
    user: "let_hho",
  },
  {
    slug: "jessica-martinez",
    name: "Jessica Martinez",
    photo: "1573497019940-1c28c88b4f3e",
    page: "woman-on-focus-photography-SJvDxw0azqw",
    by: "Christina @ wocintechchat.com M",
    user: "wocintechchat",
  },
  {
    slug: "rachel-green",
    name: "Rachel Green",
    photo: "1627161683077-e34782c24d81",
    page: "woman-in-red-cardigan-smiling-mpDV4xaFP8c",
    by: "Clay Elliot",
    user: "ibidsy",
  },
  {
    slug: "alex-thompson",
    name: "Alex Thompson",
    photo: "1560250097-0b93528c311a",
    page: "man-standing-beside-wall-pAtA8xe_iVM",
    by: "LinkedIn Sales Solutions",
    user: "linkedinsalesnavigator",
    pad: 2.5,
  },
  {
    slug: "john-doe",
    name: "John Doe",
    photo: "1651684215020-f7a5b6610f23",
    page: "a-man-smiling-for-the-camera-N8lRH2uxih4",
    by: "The Connected Narrative",
    user: "theconnectednarrative",
  },
  {
    slug: "priya-shah",
    name: "Priya Shah",
    photo: "1770627000564-3feb36aecbcd",
    page: "a-woman-in-a-pink-blazer-sits-at-her-desk-H-7Tq6VH6V4",
    by: "Skytech Aviation",
    user: "skytechaviation0",
  },
  {
    slug: "marcus-reed",
    name: "Marcus Reed",
    photo: "1588178454780-441fa5b99fa5",
    page: "man-in-black-suit-jacket-0OczC2-oFsA",
    by: "tekimax",
    user: "tekimax",
  },
  {
    slug: "olivia-bennett",
    name: "Olivia Bennett",
    photo: "1652471949169-9c587e8898cd",
    page: "a-woman-in-a-red-shirt-and-black-jacket-OswNOXPNU1k",
    by: "Tony Luginsland",
    user: "tonyluginsland",
  },
  {
    slug: "daniel-okafor",
    name: "Daniel Okafor",
    photo: "1642257859842-c95f9fa8121d",
    page: "a-man-in-a-suit-and-glasses-posing-for-a-picture-qpyR0WKV_Cs",
    by: "Olawale Munna",
    user: "shattathecreator",
  },
  {
    slug: "sofia-romano",
    name: "Sofia Romano",
    photo: "1589729132389-8f0e0b55b91e",
    page: "woman-in-black-leather-jacket-4BG2yKyCaWg",
    by: "Zoran Borojevic",
    user: "fresh_studio",
  },
  {
    slug: "lucas-meyer",
    name: "Lucas Meyer",
    photo: "1741455620227-3b1c51e01419",
    page: "smiling-man-looks-at-the-camera-for-a-portrait-Lol1HZqfgiA",
    by: "Kam Star",
    user: "kamstar",
  },
]

/** The photo's raw Unsplash URL (it already carries a query string, so options are appended with "&"). */
const rawUrl = (p) => `https://images.unsplash.com/photo-${p.photo}?ixlib=rb-4.1.0`
const downloadUrl = (p) => `${rawUrl(p)}&w=512&h=512&fit=facearea&facepad=${p.pad ?? DEFAULT_PAD}&fm=jpg&q=85`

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
      `https://unsplash.com/photos/${p.page} | ${downloadUrl(p)} | Unsplash License |`,
  )
  const md = [
    "# Avatar credits",
    "",
    "The profile photos of the demo mailbox are free photos from [Unsplash](https://unsplash.com), used under the",
    "[Unsplash License](https://unsplash.com/license): free to use, including commercially, no permission or",
    "attribution required (credited here anyway). None is an Unsplash+ (premium) photo.",
    "",
    "The names, e-mail addresses, roles and messages they appear with are invented. The people pictured have no",
    "connection to them and do not endorse this product. Replace them with your own people's photos (and their",
    "permission) before you use the component with real data.",
    "",
    "Each file is a 512 × 512 crop around the face from the URL below, scaled down to 256 × 256 WebP by",
    "`scripts/fetch-avatars.mjs`, which holds the same list (run it with `--force` to fetch them again).",
    "",
    "| Person | File | Photographer | Source page | Image URL downloaded | Licence |",
    "| --- | --- | --- | --- | --- | --- |",
    ...rows,
    "",
  ].join("\n")
  const file = path.join(outDir, "CREDITS.md")
  await fs.writeFile(file, md)
  const { size } = await fs.stat(file)
  console.log(`${path.relative(root, file).replaceAll("\\", "/")}  ${size.toLocaleString("en-US")} bytes`)
}

if (failed) {
  console.error(`${failed} photo(s) failed.`)
  process.exitCode = 1
}
