import type { Metadata } from "next"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"

import { ComparePage } from "@/components/site/compare/compare-page"
import { FailureGate } from "@/components/site/failure-gate"
import { LazyIntl } from "@/components/site/lazy"
import { PageHead } from "@/components/site/page-head"
import type { Locale } from "@/lib/i18n/locales"
import { pageMeta } from "@/lib/seo/page-meta"

import "@/styles/sections.css"
import "@/styles/discover.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/compare">): Promise<Metadata> {
  const locale = (await params).locale as Locale
  const t = await getTranslations({ locale, namespace: "compare.meta" })
  return pageMeta({ locale, path: "/compare", title: t("title"), description: t("description"), noindex: true })
}

/** Static and `noindex`: what's on the table lives in this visitor's browser, or in a shared link read after hydration. */
export default async function CompareRoute({ params }: PageProps<"/[locale]/compare">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const [messages, t] = await Promise.all([getMessages(), getTranslations("compare")])
  return (
    <LazyIntl messages={{ compare: { ui: messages.compare.ui } }}>
      <FailureGate href="/tours" labels={{ title: t("error.title"), body: t("error.body"), retry: t("error.retry"), link: t("error.link") }}>
        <div className="compare-route">
          <PageHead title={t("heading")} size="lg" />
          <ComparePage />
        </div>
      </FailureGate>
    </LazyIntl>
  )
}
