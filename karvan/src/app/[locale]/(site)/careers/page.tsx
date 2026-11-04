import type { Metadata } from "next"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"
import { Suspense } from "react"

import { CareersRoles } from "@/components/site/editorial/careers-roles"
import { FailureGate } from "@/components/site/failure-gate"
import { LazyIntl } from "@/components/site/lazy"
import { PageHead } from "@/components/site/page-head"
import { siteConfig } from "@/config/site"
import { careersContent } from "@/lib/content/careers"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { JsonLd } from "@/lib/seo/json-ld"
import { pageMeta } from "@/lib/seo/page-meta"

import "@/styles/sections.css"
import "@/styles/editorial.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/careers">): Promise<Metadata> {
  const locale = (await params).locale as Locale
  const t = await getTranslations({ locale, namespace: "careers.meta" })
  return pageMeta({ locale, path: "/careers", title: t("title"), description: t("description") })
}

/** Static. A role's own address is a query the browser reads after hydration, so the page is one file per language. */
export default async function CareersPage({ params }: PageProps<"/[locale]/careers">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const [messages, t] = await Promise.all([getMessages(), getTranslations("careers")])
  const absolute = (to: string) => new URL(to, siteConfig.url).toString()
  const roles = careersContent.roles.map((role) => ({
    slug: role.slug,
    team: role.team,
    kind: role.kind,
    where: role.where,
    title: role.title[locale],
    summary: role.summary[locale],
    about: role.about[locale],
    doing: role.doing.map((item) => item[locale]),
    need: role.need.map((item) => item[locale]),
    offer: role.offer.map((item) => item[locale]),
  }))
  return (
    <LazyIntl messages={{ careers: { ui: messages.careers.ui }, editorial: { share: messages.editorial.share } }}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: t("crumbHome"), item: absolute(locale === "fa" ? "/fa" : "/") },
            { "@type": "ListItem", position: 2, name: t("heading"), item: absolute(locale === "fa" ? "/fa/careers" : "/careers") },
          ],
        }}
      />
      <FailureGate href="/about" labels={{ title: t("error.title"), body: t("error.body"), retry: t("error.retry"), link: t("error.link") }}>
        <div className="pb-16" data-careers-page="">
          <PageHead title={t("heading")} lead={careersContent.lead[locale]} />
          <section aria-labelledby="careers-culture" className="container-marketing mt-10">
            <h2 id="careers-culture" className="type-h2">
              {t("cultureTitle")}
            </h2>
            <ol className="about-values mt-6">
              {careersContent.culture.map((item, index) => (
                <li key={item.id} className="about-value">
                  <span aria-hidden="true" className="about-value-number">
                    {formatNumber(locale, index + 1)}
                  </span>
                  <h3 className="type-h5">{item.title[locale]}</h3>
                  <p className="type-body-sm text-muted-foreground">{item.body[locale]}</p>
                </li>
              ))}
            </ol>
          </section>
          <section aria-labelledby="careers-roles" className="container-marketing mt-14" id="roles">
            <h2 id="careers-roles" className="type-h1">
              {t("rolesTitle")}
            </h2>
            <div className="mt-6">
              <Suspense>
                <CareersRoles roles={roles} afterApplying={careersContent.afterApplying[locale]} />
              </Suspense>
            </div>
          </section>
        </div>
      </FailureGate>
    </LazyIntl>
  )
}
