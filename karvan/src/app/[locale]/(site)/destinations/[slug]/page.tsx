import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"

import { DestinationPageView } from "@/components/site/destinations/destination-page-view"
import { LazyIntl } from "@/components/site/lazy"
import { destinationsApi } from "@/lib/api/catalog"
import { LOCALES, type Locale } from "@/lib/i18n/locales"
import { pageMeta } from "@/lib/seo/page-meta"
import { getDestinationPage } from "@/lib/site/destination-page.server"

import "@/styles/sections.css"
import "@/styles/tours.css"
import "@/styles/discover.css"

/** A public page with book data (DECISIONS P2a.1): every place in both languages, built ahead, and read again once a day. */
export const revalidate = 86_400
export const dynamicParams = false

export async function generateStaticParams() {
  const slugs = await destinationsApi.slugs()
  return LOCALES.flatMap((locale) => slugs.map((slug) => ({ locale, slug })))
}

export async function generateMetadata({ params }: PageProps<"/[locale]/destinations/[slug]">): Promise<Metadata> {
  const { locale: raw, slug } = await params
  const locale = raw as Locale
  const data = await getDestinationPage(slug, locale)
  if (!data) return {}
  const t = await getTranslations({ locale, namespace: "destinations.meta" })
  return pageMeta({ locale, path: `/destinations/${slug}`, title: t("detailTitle", { name: data.name, country: data.country }), description: data.tagline, image: `/images/destinations/dest-${slug}-cover.webp` })
}

export default async function DestinationPage({ params }: PageProps<"/[locale]/destinations/[slug]">) {
  const { locale: raw, slug } = await params
  const locale = raw as Locale
  setRequestLocale(locale)
  const [data, messages] = await Promise.all([getDestinationPage(slug, locale), getMessages()])
  if (!data) notFound()
  return (
    <LazyIntl messages={{ destinations: { ui: { facts: messages.destinations.ui.facts, when: messages.destinations.ui.when, map: messages.destinations.ui.map, tours: messages.destinations.ui.tours, gallery: messages.destinations.ui.gallery } }, tour: { gallery: messages.tour.gallery } }}>
      <DestinationPageView data={data} locale={locale} />
    </LazyIntl>
  )
}
