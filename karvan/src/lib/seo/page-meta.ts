import type { Metadata } from "next"

import { siteConfig } from "@/config/site"
import type { Locale } from "@/lib/i18n/locales"

/** The OG route's picture for a title (P5b): the page's own words on the hero photograph, for any page without a picture of its own. */
export const ogImage = (title: string, locale: Locale) => `/api/og?title=${encodeURIComponent(title)}&locale=${locale}`

/** A public page's title, description, canonical, hreflang and Open Graph, one way. `noindex` is for a page with nothing a search engine should list (§14): /compare, /track-booking. */

export function pageMeta({ locale, path, title, description, image, noindex }: { locale: Locale; path: string; title: string; description: string; image?: string; noindex?: boolean }): Metadata {
  image ??= ogImage(title, locale)
  return {
    title,
    description,
    alternates: { canonical: locale === "fa" ? `/fa${path}` : path, languages: { en: path, fa: `/fa${path}`, "x-default": path } },
    openGraph: { title, description, type: "website", siteName: siteConfig.name[locale], locale: locale === "fa" ? "fa_IR" : "en_US", images: [{ url: image }] },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  }
}
