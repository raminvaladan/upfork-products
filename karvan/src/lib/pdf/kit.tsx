import { Document, Font, Image, Link, Page, Path, Svg, Text, View, pdf, type DocumentProps } from "@react-pdf/renderer"
import type { ReactElement, ReactNode } from "react"

import { siteConfig } from "@/config/site"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { resolvePhoto } from "@/lib/mock/photos"

/**
 * Karvan's PDF kit: fonts, brand, RTL, and a download. P4b's itinerary, P5a's voucher and invoice build on this. `@react-pdf/renderer` is about 450 KB, so **only ever import this file through a
 * dynamic `import()` on a click**. Persian in a PDF: a plain TTF joins its letters by itself, but every Persian `Text` needs `direction: "rtl"` (`textAlign` isn't enough, docs/LESSONS.md P4b.1), a
 * flex row has to be reversed by hand, and react-pdf's hyphenation must stay off or it breaks words mid-letter. `kit(locale)` does all three.
 */

/** Print colours: one palette, whatever theme or preset the visitor has on screen. */
export const INK = {
  text: "#23201c",
  muted: "#6b655c",
  line: "#e4dfd6",
  soft: "#f6f3ee",
  primary: "#0f6f6a",
  accent: "#b5532f",
  white: "#ffffff",
}

let registered = false
export function registerFonts() {
  if (registered) return
  registered = true
  Font.register({
    family: "Vazirmatn",
    fonts: [
      { src: "/fonts/pdf/Vazirmatn-Regular.ttf", fontWeight: 400 },
      { src: "/fonts/pdf/Vazirmatn-Medium.ttf", fontWeight: 500 },
      { src: "/fonts/pdf/Vazirmatn-Bold.ttf", fontWeight: 700 },
    ],
  })
  Font.register({ family: "InstrumentSerif", src: "/fonts/pdf/InstrumentSerif-Regular.woff" })
  // Whole words only: the default hyphenator would cut a Persian word in the middle of its joined letters.
  Font.registerHyphenationCallback((word) => [word])
}

export type Kit = ReturnType<typeof kit>

/** Everything that depends on the language: text direction, row direction, alignment, and the display face for titles. */
export function kit(locale: Locale) {
  const rtl = locale === "fa"
  const direction = rtl ? ("rtl" as const) : ("ltr" as const)
  const row = { flexDirection: rtl ? ("row-reverse" as const) : ("row" as const) }
  const body = { fontFamily: "Vazirmatn", direction, textAlign: rtl ? ("right" as const) : ("left" as const) }
  const titleFace = rtl ? { fontFamily: "Vazirmatn", fontWeight: 700 } : { fontFamily: "InstrumentSerif" }
  return {
    locale,
    rtl,
    row,
    alignStart: { alignItems: rtl ? ("flex-end" as const) : ("flex-start" as const) },
    H1: ({ children }: { children: ReactNode }) => (
      <Text style={{ ...body, ...titleFace, fontSize: rtl ? 25 : 34, lineHeight: rtl ? 1.45 : 1.1, color: INK.text }}>
        {children}
      </Text>
    ),
    H2: ({ children }: { children: ReactNode }) => (
      <Text
        style={{
          ...body,
          ...titleFace,
          fontSize: rtl ? 15 : 20,
          lineHeight: rtl ? 1.5 : 1.15,
          color: INK.text,
          marginBottom: 6,
        }}
      >
        {children}
      </Text>
    ),
    H3: ({ children }: { children: ReactNode }) => (
      <Text style={{ ...body, fontWeight: 700, fontSize: 11, lineHeight: 1.5, color: INK.text }}>{children}</Text>
    ),
    P: ({ children, muted, size = 9.5 }: { children: ReactNode; muted?: boolean; size?: number }) => (
      <Text style={{ ...body, fontSize: size, lineHeight: rtl ? 1.75 : 1.5, color: muted ? INK.muted : INK.text }}>
        {children}
      </Text>
    ),
    Label: ({ children }: { children: ReactNode }) => (
      <Text
        style={{
          ...body,
          fontSize: 7.5,
          fontWeight: 500,
          color: INK.muted,
          letterSpacing: rtl ? 0 : 0.6,
          textTransform: rtl ? "none" : "uppercase",
        }}
      >
        {children}
      </Text>
    ),
    /** A row of label and value, the way an invoice lays them out. */
    Line: ({ label, value, strong }: { label: string; value: string; strong?: boolean }) => (
      <View style={{ ...row, justifyContent: "space-between", paddingVertical: 2.5 }}>
        <Text style={{ ...body, fontSize: 9.5, color: strong ? INK.text : INK.muted, fontWeight: strong ? 700 : 400 }}>
          {label}
        </Text>
        <Text style={{ ...body, fontSize: 9.5, color: INK.text, fontWeight: strong ? 700 : 500 }}>{value}</Text>
      </View>
    ),
    Bullet: ({ children, tone = INK.primary }: { children: ReactNode; tone?: string }) => (
      <View style={{ ...row, gap: 6, paddingVertical: 1.5 }}>
        <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: tone, marginTop: 5 }} />
        <Text style={{ ...body, fontSize: 9.5, lineHeight: rtl ? 1.7 : 1.45, color: INK.text, flex: 1 }}>
          {children}
        </Text>
      </View>
    ),
  }
}

/** The wordmark and its route line, drawn: no font or file to fail. */
export function Brand({ locale, invert }: { locale: Locale; invert?: boolean }) {
  const color = invert ? INK.white : INK.primary
  return (
    <View style={{ flexDirection: locale === "fa" ? "row-reverse" : "row", alignItems: "center", gap: 6 }}>
      <Svg viewBox="0 0 24 24" width={16} height={16}>
        <Path d="M3 18 C 8 6, 16 18, 21 6" stroke={color} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      </Svg>
      <Text
        style={{
          fontFamily: "Vazirmatn",
          fontWeight: 700,
          fontSize: 12,
          color,
          direction: locale === "fa" ? "rtl" : "ltr",
          // Not decoration: in a row, a Persian word with `direction: "rtl"` and no `textAlign` draws nothing at all (docs/LESSONS.md P4b.13).
          textAlign: locale === "fa" ? "right" : "left",
        }}
      >
        {siteConfig.name[locale]}
      </Text>
    </View>
  )
}

/** The page furniture every Karvan PDF has: the brand, a line, the operator's details and the page count, in the page's digits. */
export function KarvanPage({
  locale,
  footer,
  children,
  padding = 36,
}: {
  locale: Locale
  footer?: string
  children: ReactNode
  padding?: number
}) {
  const rtl = locale === "fa"
  const row = { flexDirection: rtl ? ("row-reverse" as const) : ("row" as const) }
  return (
    <Page
      size="A4"
      style={{
        fontFamily: "Vazirmatn",
        backgroundColor: INK.white,
        paddingHorizontal: padding,
        paddingTop: padding,
        paddingBottom: padding + 22,
        color: INK.text,
      }}
    >
      {children}
      <View
        fixed
        style={{
          ...row,
          position: "absolute",
          left: padding,
          right: padding,
          bottom: 20,
          justifyContent: "space-between",
          alignItems: "center",
          borderTopWidth: 0.5,
          borderTopColor: INK.line,
          paddingTop: 7,
        }}
      >
        <Link
          src={`mailto:${siteConfig.company.email}`}
          style={{ fontSize: 7.5, color: INK.muted, textDecoration: "none", direction: "ltr" }}
        >
          {`${siteConfig.company.email}  ·  ${siteConfig.company.phone}`}
        </Link>
        {footer ? (
          <Text style={{ flex: 1, paddingHorizontal: 12, fontSize: 7.5, color: INK.muted, textAlign: "center", direction: rtl ? "rtl" : "ltr" }}>{footer}</Text>
        ) : null}
        <Text
          style={{ fontSize: 7.5, color: INK.muted }}
          render={({ pageNumber, totalPages }) =>
            `${formatNumber(locale, pageNumber)} / ${formatNumber(locale, totalPages)}`
          }
        />
      </View>
    </Page>
  )
}

/**
 * A photograph as a JPEG data URL: react-pdf takes no WebP, which is what the book stores. Next's optimizer gives the width, a canvas the format, and a failure null: a PDF without one picture is
 * better than no PDF. `width` must be one of the optimizer's own sizes, or it answers 400: 256, 640, 1080, 1920.
 */
export async function photoForPdf(id: string, width: number, ratio?: number) {
  try {
    const photo = resolvePhoto(id)
    const response = await fetch(`/_next/image?url=${encodeURIComponent(photo.src)}&w=${width}&q=75`)
    if (!response.ok) return null
    const bitmap = await createImageBitmap(await response.blob())
    const height = ratio ? Math.round(width / ratio) : Math.round((bitmap.height / bitmap.width) * width)
    const canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext("2d")
    if (!context) return null
    // Cover, around the photo's own focal point, as the page does.
    const scale = Math.max(width / bitmap.width, height / bitmap.height)
    const drawWidth = bitmap.width * scale
    const drawHeight = bitmap.height * scale
    const [fx, fy] = photo.focal
    context.drawImage(
      bitmap,
      (width - drawWidth) * (fx / 100),
      (height - drawHeight) * (fy / 100),
      drawWidth,
      drawHeight,
    )
    bitmap.close()
    return canvas.toDataURL("image/jpeg", 0.82)
  } catch {
    return null
  }
}

export { Image as PdfImage, Path, Svg, Text, View }

/**
 * Fresh copies of our own faces for each document: a second one in the same tab, on the fonts the first left behind, lost letters with no error («صورتحساب» came out «ورتحساب», docs/LESSONS.md P5a.8). The browser has the files already.
 * Not `Font.clear()`: it takes react-pdf's built-in Courier and Helvetica too, and then every document fails. Not `Font.reset()`: it empties each source and keeps its finished load, so nothing loads again.
 */
function freshFonts() {
  const families = Font.getRegisteredFonts()
  delete families.Vazirmatn
  delete families.InstrumentSerif
  registered = false
  registerFonts()
}

/** Renders and saves. The whole cost of a PDF sits behind this one call. */
export async function downloadPdf(document_: ReactElement<DocumentProps>, filename: string) {
  freshFonts()
  const blob = await pdf(document_).toBlob()
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export { Document }
