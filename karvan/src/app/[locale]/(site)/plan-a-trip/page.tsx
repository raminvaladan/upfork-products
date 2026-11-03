import type { Metadata } from "next"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"

import { FailureGate } from "@/components/site/failure-gate"
import { LazyIntl } from "@/components/site/lazy"
import { PageHead } from "@/components/site/page-head"
import { PlanPage } from "@/components/site/plan/plan-page"
import { siteConfig } from "@/config/site"
import type { Locale } from "@/lib/i18n/locales"
import { JsonLd } from "@/lib/seo/json-ld"
import { pageMeta } from "@/lib/seo/page-meta"

import "@/styles/sections.css"
import "@/styles/discover.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/plan-a-trip">): Promise<Metadata> {
  const locale = (await params).locale as Locale
  const t = await getTranslations({ locale, namespace: "plan.meta" })
  return pageMeta({ locale, path: "/plan-a-trip", title: t("title"), description: t("description") })
}

/** Static: everything personal happens in the browser, after hydration, so a reload's first paint is the same as anyone's. */
export default async function PlanTripRoute({ params }: PageProps<"/[locale]/plan-a-trip">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const [messages, t, home] = await Promise.all([getMessages(), getTranslations("plan"), getTranslations("destinations.breadcrumb")])
  return (
    <LazyIntl messages={{ plan: { ui: messages.plan.ui } }}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: home("home"), item: new URL(locale === "fa" ? "/fa" : "/", siteConfig.url).toString() },
            { "@type": "ListItem", position: 2, name: t("heading"), item: new URL(locale === "fa" ? "/fa/plan-a-trip" : "/plan-a-trip", siteConfig.url).toString() },
          ],
        }}
      />
      <FailureGate href="/tours" labels={{ title: t("error.title"), body: t("error.body"), retry: t("error.retry"), link: t("error.link") }}>
        <div className="plan-route-page">
          <PageHead title={t("heading")} lead={t("lead")} size="lg" />
          <PlanPage />
        </div>
      </FailureGate>
    </LazyIntl>
  )
}
