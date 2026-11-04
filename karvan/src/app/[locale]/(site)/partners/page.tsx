import { Check, Minus } from "lucide-react"
import type { Metadata } from "next"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"

import { PartnerForm } from "@/components/site/editorial/partner-form"
import { FailureGate } from "@/components/site/failure-gate"
import { LazyIntl } from "@/components/site/lazy"
import { PageHead } from "@/components/site/page-head"
import { siteConfig } from "@/config/site"
import { partnerContent } from "@/lib/content/partners"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { JsonLd } from "@/lib/seo/json-ld"
import { pageMeta } from "@/lib/seo/page-meta"
import { getPartnerTiers } from "@/lib/site/company.server"

import "@/styles/sections.css"
import "@/styles/editorial.css"

export const revalidate = 86_400

export async function generateMetadata({ params }: PageProps<"/[locale]/partners">): Promise<Metadata> {
  const locale = (await params).locale as Locale
  const t = await getTranslations({ locale, namespace: "partners.meta" })
  return pageMeta({ locale, path: "/partners", title: t("title"), description: t("description") })
}

export default async function PartnersPage({ params }: PageProps<"/[locale]/partners">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const [tiers, messages, t] = await Promise.all([getPartnerTiers(locale), getMessages(), getTranslations("partners")])
  const absolute = (to: string) => new URL(to, siteConfig.url).toString()
  const range = (commission: { low: number; high: number } | null) =>
    commission === null ? t("commissionNone") : commission.low === commission.high ? t("commissionOne", { value: formatNumber(locale, commission.low) }) : t("commissionRange", { low: formatNumber(locale, commission.low), high: formatNumber(locale, commission.high) })
  return (
    <LazyIntl messages={{ partners: { ui: messages.partners.ui } }}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: t("crumbHome"), item: absolute(locale === "fa" ? "/fa" : "/") },
            { "@type": "ListItem", position: 2, name: t("heading"), item: absolute(locale === "fa" ? "/fa/partners" : "/partners") },
          ],
        }}
      />
      <FailureGate href="/" labels={{ title: t("error.title"), body: t("error.body"), retry: t("error.retry"), link: t("error.link") }}>
        <div className="pb-16" data-partners-page="">
          <PageHead title={t("heading")} lead={partnerContent.lead[locale]} />
          <section aria-labelledby="partners-benefits" className="container-marketing mt-10">
            <h2 id="partners-benefits" className="sr-only">
              {t("benefitsTitle")}
            </h2>
            <ul className="about-values">
              {partnerContent.benefits.map((benefit, index) => (
                <li key={benefit.id} className="about-value">
                  <span aria-hidden="true" className="about-value-number">
                    {formatNumber(locale, index + 1)}
                  </span>
                  <h3 className="type-h5">{benefit.title[locale]}</h3>
                  <p className="type-body-sm text-muted-foreground">{benefit.body[locale]}</p>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="partners-tiers" className="container-marketing mt-14">
            <h2 id="partners-tiers" className="type-h1">
              {t("tiersTitle")}
            </h2>
            <p className="type-body-lg mt-2 max-w-2xl text-muted-foreground">{t("tiersLead")}</p>
            <div className="partners-scroller mt-6" tabIndex={0} role="group" aria-label={t("tiersTitle")} data-partners-table="">
              <table className="partners-table">
                <caption className="sr-only">{t("tiersTitle")}</caption>
                <thead>
                  <tr>
                    <td />
                    {tiers.map((tier) => (
                      <th key={tier.id} scope="col" data-tier={tier.id}>
                        {tier.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr data-row="commission">
                    <th scope="row">{t("rowCommission")}</th>
                    {tiers.map((tier) => (
                      <td key={tier.id} className="partners-commission" data-commission={tier.id}>
                        {range(tier.commission)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th scope="row">{t("rowReach")}</th>
                    {tiers.map((tier) => (
                      <td key={tier.id}>{tier.reach}</td>
                    ))}
                  </tr>
                  {partnerContent.rows.map((row, index) => (
                    <tr key={row.en}>
                      <th scope="row">{row[locale]}</th>
                      {tiers.map((tier) => {
                        const cell = tier.cells[index]
                        return (
                          <td key={tier.id}>
                            {cell === true ? (
                              <Check role="img" aria-label={t("yes")} className="size-4 text-success-text" />
                            ) : cell === false ? (
                              <Minus role="img" aria-label={t("no")} className="size-4 text-muted-foreground" />
                            ) : (
                              cell
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="partners-faq" className="container-marketing mt-14">
            <h2 id="partners-faq" className="type-h2">
              {t("faqTitle")}
            </h2>
            <div className="mt-4 max-w-3xl">
              {partnerContent.questions.map((item) => (
                <details key={item.id} name="partners-faq" className="faq-item">
                  <summary className="faq-question">
                    <span>{item.question[locale]}</span>
                    <span aria-hidden="true" className="faq-plus" />
                  </summary>
                  <p className="type-body-md pb-5 text-muted-foreground">{item.answer[locale]}</p>
                </details>
              ))}
            </div>
          </section>

          <section aria-labelledby="partners-apply" className="container-marketing contact-write mt-14">
            <div>
              <h2 id="partners-apply" className="type-h1">
                {t("applyTitle")}
              </h2>
              <p className="type-body-lg mt-2 text-muted-foreground">{t("applyLead")}</p>
            </div>
            <PartnerForm after={partnerContent.afterApplying[locale]} />
          </section>
        </div>
      </FailureGate>
    </LazyIntl>
  )
}
