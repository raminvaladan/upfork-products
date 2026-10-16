#!/usr/bin/env node
/**
 * Downloads the address book's profile photos from Unsplash and writes public/images/avatars/<slug>.webp
 * (256 × 256, face centred).
 *
 *   node scripts/fetch-avatars.mjs              (or: npm run avatars)  writes only the files that are missing
 *   node scripts/fetch-avatars.mjs --force      rewrites every file
 *   node scripts/fetch-avatars.mjs --credits    also rewrites public/images/avatars/CREDITS.md from the table below
 *
 * People who also appear in the Mail and Chat apps (John Doe, Emma Wilson, Rachel Green, the signed-in user Alex
 * Thompson and the teammate Sarah Johnson) use the very same photos as those apps, so a person has one face across
 * the dashboard. Every photo is hard-coded, so a re-run gives the same pictures, and all are free photos under the
 * Unsplash License (no Unsplash+ / premium images). Each was checked by eye against the name (gender, a plausible
 * age). Swap a person by changing their `photo` (the images.unsplash.com id, without the "photo-" prefix), `page`
 * and photographer, then run the script with --force --credits.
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
  { slug: "alex-thompson", name: "Alex Thompson (signed-in user)", photo: "1560250097-0b93528c311a", page: "man-standing-beside-wall-pAtA8xe_iVM", by: "LinkedIn Sales Solutions", user: "linkedinsalesnavigator", pad: 2.5, shared: true },
  { slug: "sarah-johnson", name: "Sarah Johnson (teammate)", photo: "1685760259914-ee8d2c92d2e0", page: "a-woman-with-her-arms-crossed-standing-in-front-of-a-building-KmRM8RkL2ZI", by: "DarceyStone Photography", user: "darceystone", shared: true },
  { slug: "john-doe", name: "John Doe", photo: "1651684215020-f7a5b6610f23", page: "a-man-smiling-for-the-camera-N8lRH2uxih4", by: "The Connected Narrative", user: "theconnectednarrative", shared: true },
  { slug: "emma-wilson", name: "Emma Wilson", photo: "1699899657680-421c2c2d5064", page: "a-woman-with-long-blonde-hair-wearing-a-black-shirt-VzusBjHlKM8", by: "Giorgio Trovato", user: "giorgiotrovato", shared: true },
  { slug: "rachel-green", name: "Rachel Green", photo: "1627161683077-e34782c24d81", page: "woman-in-red-cardigan-smiling-mpDV4xaFP8c", by: "Clay Elliot", user: "ibidsy", shared: true },
  { slug: "alice-johnson", name: "Alice Johnson", photo: "1701096374092-bb70915fdc5c", page: "a-woman-with-long-hair-wearing-a-blue-blazer-EV8PPQG6zxY", by: "Troy Spoelma", user: "spoelee4" },
  { slug: "charlotte-lee", name: "Charlotte Lee", photo: "1604904612715-47bf9d9bc670", page: "woman-in-grey-blazer-business-portrait-QGr6H7pri-Q", by: "Phạm Duy Quang", user: "phamduyquang" },
  { slug: "grace-hall", name: "Grace Hall", photo: "1696960190591-60d693f4d50d", page: "a-woman-in-a-business-suit-holding-a-laptop-XtM2iFUcmLs", by: "Julia Potter", user: "juliapotter" },
  { slug: "isabella-young", name: "Isabella Young", photo: "1791232776234-083dddacf26a", page: "woman-in-white-satin-halter-top-0ZyDJJyzH14", by: "DIEGO SÁNCHEZ", user: "ediegosanchez" },
  { slug: "kelly-king", name: "Kelly King", photo: "1765005204058-10418f5123c5", page: "a-young-professional-woman-smiling-against-a-white-background-1l6UeCc9P9o", by: "Joecalih", user: "joecalih", pad: 2.4 },
  { slug: "mia-taylor", name: "Mia Taylor", photo: "1582896911227-c966f6e7fb93", page: "woman-in-gray-cardigan-and-black-and-white-striped-dress-nkWnc-W_GP8", by: "Laura Chouette", user: "laurachouette", pad: 2.4 },
  { slug: "nora-adams", name: "Nora Adams", photo: "1573497161161-c3e73707e25c", page: "smiling-woman-sitting-on-black-chair-kXmKqYOGA4Y", by: "Christina @ wocintechchat.com M", user: "wocintechchat" },
  { slug: "olivia-brown", name: "Olivia Brown", photo: "1614786269829-d24616faf56d", page: "woman-in-black-long-sleeve-shirt-and-black-pants-A3MleA0jtoE", by: "Olga Zhuravleva", user: "zabegina" },
  { slug: "paula-reed", name: "Paula Reed", photo: "1612476929092-26a78fd1ea89", page: "woman-in-black-coat-wearing-eyeglasses-87d56FlCOyI", by: "Nickolas Nikolic", user: "nickolasnikolic" },
  { slug: "samantha-brooks", name: "Samantha Brooks", photo: "1611432579699-484f7990b127", page: "woman-in-white-scoop-neck-shirt-smiling-WYE2UhXsU1Y", by: "alex starnes", user: "alexstarnes" },
  { slug: "sarah-doe", name: "Sarah Doe", photo: "1652226825940-46ad2a55d132", page: "a-woman-with-dark-hair-0NDVW4wO1Ms", by: "Davide Aracri", user: "davieees" },
  { slug: "sophia-garcia", name: "Sophia Garcia", photo: "1745434159123-5b99b94206ca", page: "a-smiling-woman-poses-for-a-portrait-cdZcNIca4w0", by: "Brooke Balentine", user: "brookebalentine" },
  { slug: "uma-patel", name: "Uma Patel", photo: "1768221677463-191fc4e15690", page: "a-young-woman-with-dark-wavy-hair-smiles-brightly-smiling-HVbaH3p9B8k", by: "IMANA", user: "imanaindia" },
  { slug: "aron-thompson", name: "Aron Thompson", photo: "1652471943570-f3590a4e52ed", page: "a-man-in-a-suit-posing-for-a-picture-bbOOTiq-EPA", by: "Tony Luginsland", user: "tonyluginsland" },
  { slug: "benjamin-white", name: "Benjamin White", photo: "1590086782957-93c06ef21604", page: "man-in-gray-button-up-shirt-EZ4TYgXPNWk", by: "Ludovic Migneault", user: "dargonesti" },
  { slug: "ethan-moore", name: "Ethan Moore", photo: "1718209881007-c0ecdfc00f9d", page: "a-man-in-a-suit-standing-with-his-arms-crossed-tmwHp7-5LP4", by: "Filip Rankovic Grobgaard", user: "filipgrobgaard" },
  { slug: "henry-clark", name: "Henry Clark", photo: "1649705433263-5c80d699b5f5", page: "a-man-with-a-beard-and-glasses-posing-for-a-picture-h0_elok-uKI", by: "Christian Buehner", user: "christianbuehner", pad: 2.4 },
  { slug: "james-martinez", name: "James Martinez", photo: "1771898343647-bd979ad8cca5", page: "smiling-man-in-white-shirt-with-arms-crossed-VkdH0Eemwqs", by: "Diego Suarez", user: "diegoesr", pad: 2.6 },
  { slug: "liam-anderson", name: "Liam Anderson", photo: "1624797432677-6f803a98acb3", page: "man-in-gray-suit-jacket-smiling-ehUYU820lcA", by: "Danny Ocean", user: "d_ocean", pad: 2.4 },
  { slug: "noah-davis", name: "Noah Davis", photo: "1580411415491-a672219c801b", page: "man-in-black-suit-smiling-7vaV4w6dYmo", by: "Gregory Gill", user: "deborah318" },
  { slug: "owen-baker", name: "Owen Baker", photo: "1618088044996-29f175e9d672", page: "man-in-gray-crew-neck-sweater-cKpgIQ40kL4", by: "M. Brauer", user: "mebradus", pad: 2.6 },
  { slug: "ryan-cooper", name: "Ryan Cooper", photo: "1500648767791-00dcc994a43e", page: "man-wearing-henley-top-portrait-7YVZYZeITc8", by: "Jurica Koletić", user: "juricakoletic" },
  { slug: "tyler-foster", name: "Tyler Foster", photo: "1695927621677-ec96e048dce2", page: "a-man-with-a-goatee-smiles-at-the-camera-72TE8cWKXRY", by: "Wellington Ferreira", user: "wtonfers" },
  { slug: "victor-nguyen", name: "Victor Nguyen", photo: "1579420593648-0deba81fd762", page: "man-in-blue-button-up-shirt-smiling-jIM8kVsFKlM", by: "Dylan Ferreira", user: "dylanferreira", pad: 2.5 },
  { slug: "david-kim", name: "David Kim", photo: "1701980889802-55ff39e2e973", page: "a-man-with-glasses-smiling-for-the-camera-iQLqpFqzwnc", by: "Divyank Sachdeva", user: "divyanksachdeva" },
  { slug: "jack-wright", name: "Jack Wright", photo: "1568316674077-d72ee56de61c", page: "a-man-in-a-suit-and-tie-posing-for-a-picture-aChQUTPMhkI", by: "David Mumma", user: "dmumma" },
  { slug: "quinn-turner", name: "Quinn Turner", photo: "1531750026848-8ada78f641c2", page: "smiling-man-wearing-blue-denim-jacket-AR9mvykzSOA", by: "Jackson Schaal", user: "jackson_schaal" },
  { slug: "daniel-scott", name: "Daniel Scott", photo: "1688120320226-a73ed520c8b7", page: "a-man-wearing-a-blue-suit-and-white-shirt-xbB9xhLOc0I", by: "Samson Balogun", user: "baselinks" },
  { slug: "lucas-hill", name: "Lucas Hill", photo: "1568602471122-7832951cc4c5", page: "smiling-man-with-glasses-and-beard-portrait-DItYlc26zVI", by: "Christian Buehner", user: "christianbuehner" },
  { slug: "michael-smith", name: "Michael Smith", photo: "1757620765404-a1ee66df5e27", page: "a-smiling-man-with-arms-crossed-on-gray-background-vhj1DvszLZU", by: "Christoph Aigner", user: "christophaigner" },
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

The profile photos of the demo address book are free photos from [Unsplash](https://unsplash.com), used under the
[Unsplash License](https://unsplash.com/license): free to use, including commercially, no permission or
attribution required (credited here anyway). None is an Unsplash+ (premium) photo.

The names, e-mail addresses, roles and messages they appear with are invented. The people pictured have no
connection to them and do not endorse this product. Replace them with your own people's photos (and their
permission) before you use the component with real data.

Each file is a 512 × 512 crop around the face from the URL below, scaled down to 256 × 256 WebP (quality 80) by
\`scripts/fetch-avatars.mjs\`, which holds the same list (run it with \`--force\` to fetch them again). People who
also appear in the Mail and Chat apps use the same photos there, so everyone has one face across the dashboard.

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
