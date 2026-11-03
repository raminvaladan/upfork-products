import { mkdirSync, readFileSync, existsSync, writeFileSync } from "node:fs"
import { basename, join, resolve } from "node:path"

import { chromium } from "@playwright/test"

/**
 * Renders a PDF's pages to PNG in the installed Chrome through pdf.js, to look at what a PDF really came out as (P4b, P5a). Text extraction can't show whether
 * Persian letters join. pdf.js isn't a dependency: `npm pack pdfjs-dist@5.4.296` and put `pdf.min.mjs` and `pdf.worker.min.mjs` in `.cache/tools/pdfjs` (gitignored).
 *
 *   node scripts/qa/pdf-png.mjs <file.pdf> [outDir] [scale]
 */
const [file, outDir = ".cache/qa/pdf", scale = "1.4"] = process.argv.slice(2)
if (!file) {
  console.error("usage: pdf-png.mjs <file.pdf> [outDir] [scale]")
  process.exit(1)
}
const tools = resolve(process.env.PDFJS_DIR ?? ".cache/tools/pdfjs")
if (!existsSync(join(tools, "pdf.min.mjs"))) {
  console.error(`no pdf.js in ${tools}: see the comment at the top of this file`)
  process.exit(1)
}
mkdirSync(outDir, { recursive: true })

const browser = await chromium.launch({ channel: "chrome" })
const page = await browser.newPage()
await page.route("http://pdf.local/**", (route) => {
  const name = new URL(route.request().url()).pathname.slice(1)
  if (name === "") return route.fulfill({ contentType: "text/html", body: "<!doctype html><body></body>" })
  return route.fulfill({ contentType: "text/javascript", body: readFileSync(join(tools, name)) })
})
await page.goto("http://pdf.local/")
const data = readFileSync(file).toString("base64")
const images = await page.evaluate(
  async ({ data, scale }) => {
    const pdfjs = await import("http://pdf.local/pdf.min.mjs")
    pdfjs.GlobalWorkerOptions.workerSrc = "http://pdf.local/pdf.worker.min.mjs"
    const bytes = Uint8Array.from(atob(data), (char) => char.charCodeAt(0))
    const doc = await pdfjs.getDocument({ data: bytes }).promise
    const out = []
    for (let number = 1; number <= doc.numPages; number++) {
      const pdfPage = await doc.getPage(number)
      const viewport = pdfPage.getViewport({ scale })
      const canvas = document.createElement("canvas")
      canvas.width = viewport.width
      canvas.height = viewport.height
      await pdfPage.render({ canvas, canvasContext: canvas.getContext("2d"), viewport }).promise
      out.push(canvas.toDataURL("image/png"))
    }
    return out
  },
  { data, scale: Number(scale) },
)
const stem = basename(file).replace(/\.pdf$/i, "")
images.forEach((image, index) => {
  const path = join(outDir, `${stem}-${index + 1}.png`)
  writeFileSync(path, Buffer.from(image.split(",")[1], "base64"))
  console.log(path)
})
await browser.close()
