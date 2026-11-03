import type { Metadata } from "next"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"

import { DealsPage } from "@/components/site/deals/deals-page"
import { FailureGate } from "@/components/site/failure-gate"
import { LazyIntl } from "@/components/site/lazy"
import { PageHead } from "@/components/site/page-head"
import { photoAlt } from "@/lib/api/photos.server"
import { siteConfig } from "@/config/site"
import type { Locale } from "@/lib/i18n/locales"
import { JsonLd } from "@/lib/seo/json-ld"
import { pageMeta } from "@/lib/seo/page-meta"
import { parseDealKind } from "@/lib/site/deals"
import { getDealsData } from "@/lib/site/deals.server"

import "@/styles/sections.css"
import "@/styles/discover.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/deals">): Promise<Metadata> {
  const locale = (await params).locale as Locale
  const t = await getTranslations({ locale, namespace: "deals.meta" })
  return pageMeta({ locale, path: "/deals", title: t("title"), description: t("description"), image: "/images/deals/deal-1.webp" })
}

const PHOTOS = ["deal-1", "deal-2", "deal-3", "deal-4", "deal-5", "deal-6", "deal-7"]

/** Reads `kind` on the server, so a tile's link paints that kind first (DECISIONS P4c). An unknown word is simply all deals. */
export default async function DealsRoute({ params, searchParams }: PageProps<"/[locale]/deals">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const query = await searchParams
  const [data, messages, t] = await Promise.all([getDealsData(locale), getMessages(), getTranslations("deals")])
  const home = new URL(locale === "fa" ? "/fa" : "/", siteConfig.url).toString()
  const url = new URL(locale === "fa" ? "/fa/deals" : "/deals", siteConfig.url).toString()
  return (
    <LazyIntl messages={{ deals: { ui: messages.deals.ui } }}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: t("breadcrumbHome"), item: home },
            { "@type": "ListItem", position: 2, name: t("heading"), item: url },
          ],
        }}
      />
      <FailureGate href="/tours" labels={{ title: t("error.title"), body: t("error.body"), retry: t("error.retry"), link: t("error.link") }}>
        <div className="deals-page" data-deals-page="">
          <PageHead title={t("heading")} lead={t("lead")} />
          <DealsPage tours={data.tours} coupons={data.coupons} initial={parseDealKind(query.kind) ?? "all"} alts={Object.fromEntries(PHOTOS.map((id) => [id, photoAlt(id, locale)]))} />
        </div>
      </FailureGate>
    </LazyIntl>
  )
}
