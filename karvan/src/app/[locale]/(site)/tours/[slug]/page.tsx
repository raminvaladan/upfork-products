import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getMessages, setRequestLocale } from "next-intl/server"

import { LazyIntl } from "@/components/site/lazy"
import { TourPageView } from "@/components/site/tours/detail/tour-page-view"
import { toursApi } from "@/lib/api/catalog"
import { siteConfig } from "@/config/site"
import { LOCALES, type Locale } from "@/lib/i18n/locales"
import { getTourPage } from "@/lib/site/tour-page.server"

import "@/styles/tours.css"

/** A public page with book data (DECISIONS P2a.1): every tour in both languages, built ahead, and read again once a day. */
export const revalidate = 86_400
export const dynamicParams = false

export async function generateStaticParams() {
  const slugs = await toursApi.slugs()
  return LOCALES.flatMap((locale) => slugs.map((slug) => ({ locale, slug })))
}

export async function generateMetadata({ params }: PageProps<"/[locale]/tours/[slug]">): Promise<Metadata> {
  const { locale: raw, slug } = await params
  const locale = raw as Locale
  const tour = await getTourPage(slug, locale)
  if (!tour) return {}
  const path = `/tours/${slug}`
    return {
    title: tour.seo.title,
    description: tour.seo.description,
    alternates: { canonical: locale === "fa" ? `/fa${path}` : path, languages: { en: path, fa: `/fa${path}`, "x-default": path } },
    openGraph: { title: tour.seo.title, description: tour.seo.description, type: "website", siteName: siteConfig.name[locale], locale: locale === "fa" ? "fa_IR" : "en_US", images: [{ url: tour.coverSrc }] },
  }
}

export default async function TourPage({ params }: PageProps<"/[locale]/tours/[slug]">) {
  const { locale: raw, slug } = await params
  const locale = raw as Locale
  setRequestLocale(locale)
  const [data, messages] = await Promise.all([getTourPage(slug, locale), getMessages()])
  if (!data) notFound()
  return (
    <LazyIntl messages={{ tour: messages.tour, tours: { map: messages.tours.map, filters: { groups: messages.tours.filters.groups } } }}>
      <TourPageView data={data} locale={locale} />
    </LazyIntl>
  )
}
