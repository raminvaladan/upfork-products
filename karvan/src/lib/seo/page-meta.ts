import type { Metadata } from "next"

import { siteConfig } from "@/config/site"
import type { Locale } from "@/lib/i18n/locales"

/** A public page's title, description, canonical, hreflang and Open Graph, one way. `noindex` is for a page with nothing a search engine should list (§14): /compare, /track-booking. */
export function pageMeta({ locale, path, title, description, image = "/images/heroes/hero-1.webp", noindex }: { locale: Locale; path: string; title: string; description: string; image?: string; noindex?: boolean }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: locale === "fa" ? `/fa${path}` : path, languages: { en: path, fa: `/fa${path}`, "x-default": path } },
    openGraph: { title, description, type: "website", siteName: siteConfig.name[locale], locale: locale === "fa" ? "fa_IR" : "en_US", images: [{ url: image }] },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  }
}
