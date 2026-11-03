import type { Metadata } from "next"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"

import { DestinationsIndex, type RegionChoice } from "@/components/site/destinations/destinations-index"
import { FailureGate } from "@/components/site/failure-gate"
import { LazyIntl } from "@/components/site/lazy"
import { PageHead } from "@/components/site/page-head"
import { siteConfig } from "@/config/site"
import type { Locale } from "@/lib/i18n/locales"
import { REGIONS } from "@/lib/schemas/vocabulary"
import { JsonLd } from "@/lib/seo/json-ld"
import { pageMeta } from "@/lib/seo/page-meta"
import { parseMonth } from "@/lib/site/destination-page"
import { getDestinationIndex } from "@/lib/site/destination-page.server"

import "@/styles/sections.css"
import "@/styles/discover.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/destinations">): Promise<Metadata> {
  const locale = (await params).locale as Locale
  const t = await getTranslations({ locale, namespace: "destinations.meta" })
  return pageMeta({ locale, path: "/destinations", title: t("indexTitle"), description: t("indexDescription") })
}

/** Reads the URL on the server, so a link to a region paints that region first: no flash of all 31 (DECISIONS P4c). The rest is computed once per language and day. */
export default async function DestinationsPage({ params, searchParams }: PageProps<"/[locale]/destinations">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const query = await searchParams
  const [data, messages, t] = await Promise.all([getDestinationIndex(locale), getMessages(), getTranslations("destinations")])
  const region = REGIONS.includes(query.region as never) ? (query.region as RegionChoice) : "all"
  const home = new URL(locale === "fa" ? "/fa" : "/", siteConfig.url).toString()
  const url = new URL(locale === "fa" ? "/fa/destinations" : "/destinations", siteConfig.url).toString()
  return (
    <LazyIntl messages={{ destinations: { ui: { index: messages.destinations.ui.index } } }}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: t("breadcrumb.home"), item: home },
            { "@type": "ListItem", position: 2, name: t("breadcrumb.destinations"), item: url },
          ],
        }}
      />
      <FailureGate href="/" labels={{ title: t("error.title"), body: t("error.body"), retry: t("error.retry"), link: t("error.home") }}>
        <div className="dest-index" data-destinations-index="">
          <PageHead title={t("index.title")} lead={t("index.lead")} />
          <DestinationsIndex data={data} initialRegion={region} initialMonth={parseMonth(typeof query.month === "string" ? query.month : null)} />
        </div>
      </FailureGate>
    </LazyIntl>
  )
}
