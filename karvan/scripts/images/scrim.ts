/**
 * `pnpm images:scrim`: white text over Karvan's bottom scrim, measured on every stored photograph (docs/LESSONS.md P2b.10). The scrim is composited
 * with the real mask from src/styles/utilities.css; the contrast is night-foreground against the brightest 5% of the pixels a heading would sit on.
 * Where a page may put its titles depends on the answer: see the lesson.
 */
import sharp from "sharp"
import { readdirSync } from "node:fs"
import path from "node:path"

const NIGHT = [11, 22, 32] // --night, firouzeh light (#0B1620)
const FG = [238, 245, 244] // --night-foreground (#EEF5F4)
const lin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const L = (r: number, g: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
const ratio = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
const fg = L(FG[0], FG[1], FG[2])
// the mask of .scrim-bottom, height 60% of the box: alpha at a given fraction of the box height from the bottom
const stops: [number, number][] = [[0, 1], [0.081, 0.987], [0.155, 0.951], [0.225, 0.896], [0.29, 0.825], [0.353, 0.741], [0.412, 0.648], [0.471, 0.55], [0.529, 0.45], [0.588, 0.352], [0.647, 0.259], [0.71, 0.175], [0.775, 0.104], [0.845, 0.049], [0.919, 0.013], [1, 0]]
const mask = (fromBottom: number) => {
  const t = fromBottom / 0.6
  if (t >= 1) return 0
  for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) { const [a, b] = [stops[i - 1], stops[i]]; return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]) }
  return 0
}
async function main() {
  const rows: { id: string; atBand: number }[] = []
  const bands = [0.1, 0.2, 0.3, 0.4]
  const perBand: Record<string, number[]> = {}
  for (const dir of readdirSync("public/images", { withFileTypes: true })) {
    if (!dir.isDirectory()) continue
    for (const f of readdirSync(path.join("public/images", dir.name))) {
      const { data, info } = await sharp(path.join("public/images", dir.name, f)).resize(64, 40, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
      for (const band of bands) {
        // the heading is about 12% of the height tall: take the pixels in [band-0.06, band+0.06] from the bottom
        const lums: number[] = []
        for (let y = 0; y < info.height; y++) {
          const fromBottom = 1 - (y + 0.5) / info.height
          if (Math.abs(fromBottom - band) > 0.06) continue
          const a = mask(fromBottom) * 0.72
          for (let x = 0; x < info.width; x++) {
            const i = (y * info.width + x) * 3
            const c = [0, 1, 2].map((k) => a * NIGHT[k] + (1 - a) * data[i + k])
            lums.push(L(c[0], c[1], c[2]))
          }
        }
        lums.sort((p, q) => p - q)
        const p95 = lums[Math.floor(lums.length * 0.95)]
        ;(perBand[band] ??= []).push(ratio(fg, p95))
        if (band === 0.2) rows.push({ id: f.replace(".webp", ""), atBand: ratio(fg, p95) })
      }
    }
  }
  for (const band of bands) {
    const v = perBand[band]
    console.log(`heading centred ${band * 100}% up: min ${Math.min(...v).toFixed(2)}, ${v.filter((x) => x < 4.5).length} of ${v.length} under 4.5:1, ${v.filter((x) => x < 3).length} under 3:1`)
  }
  console.log(rows.sort((a, b) => a.atBand - b.atBand).slice(0, 8).map((r) => `${r.id} ${r.atBand.toFixed(2)}`).join("\n"))
}
void main().catch((error) => {
  console.error(error)
  process.exit(1)
})
