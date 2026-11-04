import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"

import { CreditsView } from "@/components/site/editorial/credits-view"
import { creditsPage } from "@/lib/api/photos.server"
import type { Locale } from "@/lib/i18n/locales"
import { pageMeta } from "@/lib/seo/page-meta"

import "@/styles/sections.css"
import "@/styles/editorial.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/credits">): Promise<Metadata> {
  const locale = (await params).locale as Locale
  const t = await getTranslations({ locale, namespace: "credits.meta" })
  return pageMeta({ locale, path: "/credits", title: t("title"), description: t("description") })
}

export default async function CreditsPage({ params }: PageProps<"/[locale]/credits">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  return <CreditsView locale={locale} data={creditsPage()} />
}
