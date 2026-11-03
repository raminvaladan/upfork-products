import type { Metadata } from "next"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"

import { LazyIntl } from "@/components/site/lazy"
import { ToursListing } from "@/components/site/tours/listing/tours-listing"
import { siteConfig } from "@/config/site"
import type { Locale } from "@/lib/i18n/locales"
import { JsonLd } from "@/lib/seo/json-ld"
import { getListingData } from "@/lib/site/tour-listing.server"

import "@/styles/tours.css"

/** Reads the URL on the server, so a shared link's first paint is already the filtered list: no flash of every tour, and no hydration mismatch (DECISIONS P4b.2). */
export async function generateMetadata({ params }: PageProps<"/[locale]/tours">): Promise<Metadata> {
  const { locale: raw } = await params
  const locale = raw as Locale
  const t = await getTranslations({ locale, namespace: "tours.meta" })
  const canonical = locale === "fa" ? "/fa/tours" : "/tours"
  return {
    title: t("title"),
    description: t("description"),
    alternates: { canonical, languages: { en: "/tours", fa: "/fa/tours", "x-default": "/tours" } },
    openGraph: { title: t("title"), description: t("description"), type: "website", siteName: siteConfig.name[locale], locale: locale === "fa" ? "fa_IR" : "en_US", images: [{ url: "/images/heroes/hero-1.webp", width: 2400, height: 1600 }] },
  }
}

export default async function ToursPage({ params, searchParams }: PageProps<"/[locale]/tours">) {
  const { locale: raw } = await params
  const locale = raw as Locale
  setRequestLocale(locale)
  await searchParams
  const [data, messages, t] = await Promise.all([getListingData(locale), getMessages(), getTranslations("tours")])
  const home = new URL(locale === "fa" ? "/fa" : "/", siteConfig.url).toString()
  const url = new URL(locale === "fa" ? "/fa/tours" : "/tours", siteConfig.url).toString()
  return (
    <LazyIntl messages={{ tours: messages.tours }}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: t("breadcrumbHome"), item: home },
            { "@type": "ListItem", position: 2, name: t("meta.heading"), item: url },
          ],
        }}
      />
      <ToursListing data={data} heading={{ title: t("meta.heading"), breadcrumbHome: t("breadcrumbHome"), breadcrumbTours: t("meta.heading") }} />
    </LazyIntl>
  )
}
