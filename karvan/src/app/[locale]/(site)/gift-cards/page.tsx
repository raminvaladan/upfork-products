import type { Metadata } from "next"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"

import { GiftComposer } from "@/components/site/editorial/gift-composer"
import { FailureGate } from "@/components/site/failure-gate"
import { IntentLink } from "@/components/site/intent-link"
import { LazyIntl } from "@/components/site/lazy"
import { PageHead } from "@/components/site/page-head"
import { siteConfig } from "@/config/site"
import { giftContent } from "@/lib/content/gift-cards"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { JsonLd } from "@/lib/seo/json-ld"
import { pageMeta } from "@/lib/seo/page-meta"

import "@/styles/sections.css"
import "@/styles/cards.css"
import "@/styles/editorial.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/gift-cards">): Promise<Metadata> {
  const locale = (await params).locale as Locale
  const t = await getTranslations({ locale, namespace: "gift.meta" })
  return pageMeta({ locale, path: "/gift-cards", title: t("title"), description: t("description") })
}

export default async function GiftCardsPage({ params }: PageProps<"/[locale]/gift-cards">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const [messages, t] = await Promise.all([getMessages(), getTranslations("gift")])
  const absolute = (to: string) => new URL(to, siteConfig.url).toString()
  return (
    <LazyIntl messages={{ gift: { ui: messages.gift.ui } }}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: t("crumbHome"), item: absolute(locale === "fa" ? "/fa" : "/") },
            { "@type": "ListItem", position: 2, name: t("heading"), item: absolute(locale === "fa" ? "/fa/gift-cards" : "/gift-cards") },
          ],
        }}
      />
      <FailureGate href="/" labels={{ title: t("error.title"), body: t("error.body"), retry: t("error.retry"), link: t("error.link") }}>
        <div className="pb-16" data-gift-page="">
          <PageHead title={t("heading")} lead={giftContent.lead[locale]} />
          <div className="container-marketing mt-8">
            <GiftComposer designs={giftContent.designs.map((design) => ({ id: design.id, name: design.name[locale], line: design.line[locale] }))} />
          </div>
          <section aria-labelledby="gift-how" className="container-marketing mt-14">
            <h2 id="gift-how" className="type-h2">
              {t("howTitle")}
            </h2>
            <ol className="gift-steps mt-6">
              {giftContent.steps.map((step, index) => (
                <li key={step.id} className="about-value">
                  <span aria-hidden="true" className="about-value-number">
                    {formatNumber(locale, index + 1)}
                  </span>
                  <h3 className="type-h5">{step.title[locale]}</h3>
                  <p className="type-body-sm text-muted-foreground">{step.body[locale]}</p>
                </li>
              ))}
            </ol>
            <ul className="gift-terms mt-6">
              {giftContent.terms.map((term) => (
                <li key={term.en}>{term[locale]}</li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-muted-foreground">
              {t("termsMore")}{" "}
              <IntentLink href="/help/payments/gift-cards-and-coupons" className="font-medium text-primary-text underline underline-offset-2">
                {t("termsLink")}
              </IntentLink>
            </p>
          </section>
        </div>
      </FailureGate>
    </LazyIntl>
  )
}
