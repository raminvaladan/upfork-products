/**
 * `pnpm images:header`: can the header's light text be read over every photograph a page might start with? Each of the stored photographs
 * is cropped the way a hero crops it (cover, at its focal point, at 1440 x 800 and 390 x 720), and the header's row is cut out where
 * the text sits. The row goes through the real backdrop-filter (blur, saturate) and the real scrim from src/styles/shell.css, in the
 * night colour of every preset and mode, and its brightest 5% is measured against night-foreground and night-muted's stand-in.
 *
 * It prints the lowest ratio and, for a range of scrim strengths, how many photographs fall under 4.5:1. The strength in shell.css
 * (`--header-scrim`) is the lowest one with none (docs/LESSONS.md, P3).
 */
import sharp from "sharp"
import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"

const BAND = { top: 22, height: 28 } // the row of text inside a 72 px header (a 64 px one on a phone is close enough: its text is centred too)
const BLUR_PX = 14
const SATURATE = 1.35
const SIZES = [
  { name: "1440", width: 1440, height: 800 },
  { name: "390", width: 390, height: 720 },
]

const lin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const lum = (r: number, g: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
const hex = (value: string) => [1, 3, 5].map((at) => parseInt(value.slice(at, at + 2), 16)) as [number, number, number]

type Theme = { name: string; night: [number, number, number]; foreground: [number, number, number] }

/** Every preset and mode, from the generated theme files: each night and its text colour are written there as a hex comment. */
function themes(): Theme[] {
  const list: Theme[] = []
  for (const file of readdirSync("src/styles/themes")) {
    const css = readFileSync(path.join("src/styles/themes", file), "utf8")
    const nights = [...css.matchAll(/--night:[^;]*;\s*\/\* (#[0-9A-Fa-f]{6}) \*\//g)].map((match) => match[1] as string)
    const foregrounds = [...css.matchAll(/--night-foreground:[^;]*;\s*\/\* (#[0-9A-Fa-f]{6}) \*\//g)].map((match) => match[1] as string)
    nights.forEach((night, index) => list.push({ name: `${file.replace(".css", "")}-${index === 0 ? "light" : "dark"}`, night: hex(night), foreground: hex(foregrounds[index] as string) }))
  }
  return list
}

/** The focal point in the lock file, like `object-position`. */
const lite = JSON.parse(readFileSync("src/lib/mock/image-lite.json", "utf8")) as Record<string, [number, number, string, string, number, number]>

/** The band of pixels behind the header's text, for one photograph at one hero size, after the backdrop filter. */
async function bandPixels(file: string, id: string, size: (typeof SIZES)[number]) {
  const row = lite[id]
  const [fx, fy] = row ? [row[4], row[5]] : [50, 50]
  const image = sharp(file)
  const { width = 1, height = 1 } = await image.metadata()
  const scale = Math.max(size.width / width, size.height / height)
  const shown = { width: Math.round(width * scale), height: Math.round(height * scale) }
  const left = Math.round(Math.max(0, (shown.width - size.width) * (fx / 100)))
  const top = Math.round(Math.max(0, (shown.height - size.height) * (fy / 100)))
  const { data, info } = await sharp(file)
    .resize(shown.width, shown.height, { fit: "fill" })
    .extract({ left, top, width: size.width, height: Math.min(size.height, 140) })
    .blur(BLUR_PX / 2)
    .modulate({ saturation: SATURATE })
    .extract({ left: 0, top: BAND.top, width: size.width, height: BAND.height })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  // Every 8th pixel is plenty after a blur.
  const pixels: [number, number, number][] = []
  for (let at = 0; at < info.width * info.height; at += 8) pixels.push([data[at * 3] as number, data[at * 3 + 1] as number, data[at * 3 + 2] as number])
  return pixels
}

const brightest5 = (values: number[]) => values.sort((a, b) => a - b)[Math.floor(values.length * 0.95)] as number

async function main() {
  const files: { id: string; file: string }[] = []
  for (const dir of readdirSync("public/images", { withFileTypes: true })) {
    if (!dir.isDirectory()) continue
    for (const name of readdirSync(path.join("public/images", dir.name))) if (name.endsWith(".webp")) files.push({ id: name.replace(".webp", ""), file: path.join("public/images", dir.name, name) })
  }
  const bands: { id: string; size: string; pixels: [number, number, number][] }[] = []
  for (const { id, file } of files) for (const size of SIZES) bands.push({ id, size: size.name, pixels: await bandPixels(file, id, size) })

  const palette = themes()
  console.log(`${files.length} photographs x ${SIZES.length} crops x ${palette.length} themes`)
  const measure = (alpha: number, theme: Theme, band: (typeof bands)[number]) => {
    const fg = lum(...theme.foreground)
    const bright = brightest5(band.pixels.map(([r, g, b]) => lum(alpha * theme.night[0] + (1 - alpha) * r, alpha * theme.night[1] + (1 - alpha) * g, alpha * theme.night[2] + (1 - alpha) * b)))
    return ratio(fg, bright)
  }
  for (const percent of [40, 45, 50, 55, 58, 60, 62, 65, 70]) {
    const alpha = percent / 100
    let lowest = Infinity
    let worst = ""
    let under = 0
    for (const theme of palette) {
      for (const band of bands) {
        const value = measure(alpha, theme, band)
        if (value < 4.5) under++
        if (value < lowest) {
          lowest = value
          worst = `${band.id} @${band.size}, ${theme.name}`
        }
      }
    }
    console.log(`scrim ${percent}%: lowest ${lowest.toFixed(2)}:1 (${worst}), ${under} of ${palette.length * bands.length} under 4.5:1`)
  }
  // The brightest tops, to open them in a browser and see for ourselves.
  const firstTheme = palette[0] as Theme
  const ranked = bands.map((band) => ({ id: band.id, size: band.size, value: measure(0, firstTheme, band) })).sort((a, b) => a.value - b.value)
  console.log(`brightest tops: ${ranked.slice(0, 10).map((row) => `${row.id}@${row.size}`).join(", ")}`)
}

void main().catch((error) => {
  console.error(error)
  process.exit(1)
})
