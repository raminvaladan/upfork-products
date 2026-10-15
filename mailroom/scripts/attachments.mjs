#!/usr/bin/env node
/**
 * Writes the demo attachment the mock messages link to, public/files/notification-settings.png: a screenshot of a
 * settings page, drawn as SVG and rasterised with sharp.
 *
 *   node scripts/attachments.mjs
 *
 * The other sample attachments (PDF, CSV) are cards without a file: UpFork hosts pictures, fonts and media for a
 * listing, not documents, so a link to one would break for buyers.
 */
import fs from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import sharp from "sharp"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const out = path.join(root, "public", "files")
await fs.mkdir(out, { recursive: true })

/* A settings page, drawn in the same neutral palette as the mail client. */
const row = (y, title, note, on) => `
  <text x="96" y="${y}" font-size="17" font-weight="600" fill="#0a0a0a">${title}</text>
  <text x="96" y="${y + 24}" font-size="14" fill="#737373">${note}</text>
  <rect x="1012" y="${y - 16}" width="44" height="24" rx="12" fill="${on ? "#171717" : "#e5e5e5"}"/>
  <circle cx="${on ? 1044 : 1024}" cy="${y - 4}" r="9" fill="#ffffff"/>
  <line x1="96" y1="${y + 50}" x2="1056" y2="${y + 50}" stroke="#e5e5e5"/>`
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1152" height="760" font-family="Segoe UI, Helvetica, Arial, sans-serif">
  <rect width="1152" height="760" fill="#fafafa"/>
  <rect x="48" y="40" width="1056" height="680" rx="16" fill="#ffffff" stroke="#e5e5e5"/>
  <text x="96" y="108" font-size="28" font-weight="700" fill="#0a0a0a">Notifications</text>
  <text x="96" y="140" font-size="15" fill="#737373">Choose how and when we reach you. Changes save automatically.</text>
  <text x="96" y="200" font-size="12" font-weight="600" letter-spacing="1.5" fill="#737373">CHANNELS</text>
  ${row(244, "E-mail", "Mentions, replies and weekly digests", true)}
  ${row(318, "Push", "On your phone, when someone needs you", true)}
  ${row(392, "In-app", "A badge on the bell in the top bar", false)}
  <text x="96" y="476" font-size="12" font-weight="600" letter-spacing="1.5" fill="#737373">QUIET HOURS</text>
  <rect x="96" y="496" width="200" height="44" rx="10" fill="#ffffff" stroke="#e5e5e5"/>
  <text x="116" y="524" font-size="15" fill="#0a0a0a">22:00</text>
  <text x="314" y="524" font-size="15" fill="#737373">to</text>
  <rect x="344" y="496" width="200" height="44" rx="10" fill="#ffffff" stroke="#e5e5e5"/>
  <text x="364" y="524" font-size="15" fill="#0a0a0a">07:30</text>
  <rect x="566" y="496" width="260" height="44" rx="10" fill="#f5f5f5"/>
  <text x="586" y="524" font-size="15" fill="#0a0a0a">Europe/Berlin (UTC+1)</text>
  <text x="96" y="600" font-size="12" font-weight="600" letter-spacing="1.5" fill="#737373">DIGEST</text>
  <rect x="96" y="620" width="132" height="40" rx="10" fill="#171717"/>
  <text x="122" y="646" font-size="15" font-weight="600" fill="#fafafa">Every hour</text>
  <rect x="240" y="620" width="132" height="40" rx="10" fill="#ffffff" stroke="#e5e5e5"/>
  <text x="270" y="646" font-size="15" fill="#0a0a0a">Every day</text>
</svg>`
await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true }).toFile(path.join(out, "notification-settings.png"))

for (const f of await fs.readdir(out)) {
  const { size } = await fs.stat(path.join(out, f))
  console.log(`${f.padEnd(28)} ${(size / 1000).toFixed(1)} kB`)
}
