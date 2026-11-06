import { readFile } from "node:fs/promises"
import { join } from "node:path"

import { ImageResponse } from "next/og"

import { siteConfig } from "@/config/site"
import { rtlWords } from "@/lib/og/rtl"

/**
 * The Open Graph picture for a page that has none of its own (§2, §14): the page's title over the hero photograph, with the logo, 1200 by
 * 630. `?title=` (up to 120 characters) and `?locale=en|fa`. Persian is drawn word by word through `rtlWords`, because the renderer gets
 * Persian's word order and spacing wrong on its own (LESSONS P5b). The photograph is `hero-1`, cropped to a JPEG once
 * (`public/og/photo.jpg`), since the renderer reads JPEG and PNG, not WebP.
 */
export const runtime = "nodejs"

/** `hero-1`'s credit, as `docs/CREDITS.md` gives it. */
const PHOTO_CREDIT = "Photo: Endersenkaya, CC BY-SA 4.0"

const read = (path: string) => readFile(join(process.cwd(), "public", path))
const assets = Promise.all([read("og/photo.jpg"), read("icons/icon.svg"), read("fonts/pdf/InstrumentSerif-Regular.woff"), read("fonts/pdf/Vazirmatn-Bold.ttf"), read("fonts/pdf/Vazirmatn-Medium.ttf")])

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const fa = params.get("locale") === "fa"
  const raw = (params.get("title") ?? "").trim().replace(/\s+/g, " ").slice(0, 120)
  const title = raw || siteConfig.tagline[fa ? "fa" : "en"]
  const [photo, icon, serif, vazirBold, vazirMedium] = await assets
  const name = siteConfig.name[fa ? "fa" : "en"]
  const size = title.length > 70 ? 56 : title.length > 40 ? 68 : 80

  /**
   * Persian lines broken here, by length, then each laid out right to left: the renderer's own wrapping of a `row-reverse` row put the
   * first word alone on the second line. About half an em a letter for Vazirmatn's bold.
   */
  const persian = (text: string, fontSize: number, width: number) => {
    const perLine = Math.max(8, Math.floor(width / (fontSize * 0.5)))
    const lines: string[][] = [[]]
    for (const word of text.trim().split(/\s+/)) {
      const line = lines[lines.length - 1] as string[]
      if (line.length > 0 && [...line, word].join(" ").length > perLine) lines.push([word])
      else line.push(word)
    }
    return lines.map((line, row) => (
      <div key={row} style={{ display: "flex", flexDirection: "row-reverse" }}>
        {rtlWords(line.join(" ")).map((word, index) => (
          <div key={index} style={{ display: "flex", flexShrink: 0, paddingLeft: index === line.length - 1 ? 0 : Math.round(fontSize * 0.26) }}>
            {word}
          </div>
        ))}
      </div>
    ))
  }
  const fill = { position: "absolute", top: 0, left: 0, width: 1200, height: 630 } as const

  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: "flex", position: "relative", background: "#081118", color: "#FBF8F3" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the renderer draws plain img elements */}
        <img src={`data:image/jpeg;base64,${photo.toString("base64")}`} width={1200} height={630} alt="" style={fill} />
        <div
          style={{
            ...fill,
            display: "flex",
            backgroundImage: fa
              ? "linear-gradient(255deg, rgba(8,17,24,0.92) 0%, rgba(8,17,24,0.78) 38%, rgba(8,17,24,0.32) 70%, rgba(8,17,24,0.08) 100%)"
              : "linear-gradient(105deg, rgba(8,17,24,0.92) 0%, rgba(8,17,24,0.78) 38%, rgba(8,17,24,0.32) 70%, rgba(8,17,24,0.08) 100%)",
          }}
        />
        <div style={{ ...fill, display: "flex", flexDirection: "column", justifyContent: "space-between", alignItems: fa ? "flex-end" : "flex-start", padding: "64px 72px 72px" }}>
          <div style={{ display: "flex", flexDirection: fa ? "row-reverse" : "row", alignItems: "center", gap: 18 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- the renderer draws plain img elements */}
            <img src={`data:image/svg+xml;base64,${icon.toString("base64")}`} width={56} height={56} alt="" />
            {fa ? <div style={{ display: "flex", fontFamily: "Vazirmatn", fontWeight: 700, fontSize: 40 }}>{rtlWords(name)[0]}</div> : <div style={{ display: "flex", fontFamily: "Instrument Serif", fontSize: 48 }}>{name}</div>}
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: fa ? "flex-end" : "flex-start", gap: 22, maxWidth: 900 }}>
            {fa ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", fontFamily: "Vazirmatn", fontWeight: 700, fontSize: size, lineHeight: 1.45 }}>{persian(title, size, 900)}</div>
            ) : (
              <div style={{ display: "flex", fontFamily: "Instrument Serif", fontSize: size * 1.12, lineHeight: 1.04, letterSpacing: -1, maxWidth: 900 }}>{title}</div>
            )}
            {fa ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", fontFamily: "Vazirmatn", fontWeight: 500, fontSize: 28, opacity: 0.85 }}>{persian(siteConfig.tagline.fa, 28, 900)}</div>
            ) : (
              <div style={{ display: "flex", fontFamily: "Instrument Serif", fontSize: 32, opacity: 0.85 }}>{siteConfig.tagline.en}</div>
            )}
          </div>
        </div>
        {/* The photograph's licence asks for its credit wherever the picture goes, and a social card goes further than the site. */}
        <div style={{ position: "absolute", bottom: 18, display: "flex", fontFamily: "Vazirmatn", fontWeight: 500, fontSize: 15, opacity: 0.72, ...(fa ? { left: 28 } : { right: 28 }) }}>{PHOTO_CREDIT}</div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Instrument Serif", data: serif, weight: 400, style: "normal" },
        { name: "Vazirmatn", data: vazirBold, weight: 700, style: "normal" },
        { name: "Vazirmatn", data: vazirMedium, weight: 500, style: "normal" },
      ],
      headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" },
    },
  )
}
