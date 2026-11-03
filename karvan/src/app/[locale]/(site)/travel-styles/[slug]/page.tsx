import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"

import { LazyIntl } from "@/components/site/lazy"
import { StylePageView } from "@/components/site/styles/style-page-view"
import { toUtcMs, demoToday } from "@/lib/clock"
import { LOCALES, type Locale } from "@/lib/i18n/locales"
import { TRAVEL_STYLES } from "@/lib/schemas/vocabulary"
import { pageMeta } from "@/lib/seo/page-meta"
import { getStylePage } from "@/lib/site/style-page.server"

import "@/styles/sections.css"
import "@/styles/discover.css"

export const revalidate = 86_400
export const dynamicParams = false

export function generateStaticParams() {
  return LOCALES.flatMap((locale) => TRAVEL_STYLES.map((slug) => ({ locale, slug })))
}

export async function generateMetadata({ params }: PageProps<"/[locale]/travel-styles/[slug]">): Promise<Metadata> {
  const { locale: raw, slug } = await params
  const locale = raw as Locale
  const data = await getStylePage(slug, locale)
  if (!data) return {}
  const t = await getTranslations({ locale, namespace: "styles" })
  return pageMeta({ locale, path: `/travel-styles/${slug}`, title: t("metaTitle", { name: data.name }), description: data.tagline, image: `/images/styles/${data.photoId}.webp` })
}

export default async function StylePage({ params }: PageProps<"/[locale]/travel-styles/[slug]">) {
  const { locale: raw, slug } = await params
  const locale = raw as Locale
  setRequestLocale(locale)
  const [data, messages] = await Promise.all([getStylePage(slug, locale), getMessages()])
  if (!data) notFound()
  return (
    <LazyIntl messages={{ styles: { error: messages.styles.error } }}>
      <StylePageView data={data} locale={locale} now={toUtcMs(demoToday())} />
    </LazyIntl>
  )
}
