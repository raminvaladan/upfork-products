import { Clock, MapPin, Phone } from "lucide-react"
import type { Metadata } from "next"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"

import { ContactForm } from "@/components/site/editorial/contact-form"
import { ContactOptions, ResponseLine } from "@/components/site/editorial/contact-options"
import { DestinationMap } from "@/components/site/destinations/destination-map"
import { FailureGate } from "@/components/site/failure-gate"
import { IntentLink } from "@/components/site/intent-link"
import { LazyIntl } from "@/components/site/lazy"
import { PageHead } from "@/components/site/page-head"
import { siteConfig } from "@/config/site"
import { contentApi } from "@/lib/api/operations"
import type { Locale } from "@/lib/i18n/locales"
import { JsonLd } from "@/lib/seo/json-ld"
import { pageMeta } from "@/lib/seo/page-meta"

import "@/styles/sections.css"
import "@/styles/tours.css"
import "@/styles/discover.css"
import "@/styles/editorial.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const locale = (await params).locale as Locale
  const t = await getTranslations({ locale, namespace: "contact.meta" })
  return pageMeta({ locale, path: "/contact", title: t("title"), description: t("description") })
}

const SHORTCUT_TOPICS = ["booking", "changes", "payments"] as const

/** One source for the facts: every address, number and hour here comes from `siteConfig.company`, and the footer's line is the same. The form and the video slots write real rows through the overlay, for P7d. */
export default async function ContactPage({ params }: PageProps<"/[locale]/contact">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const [messages, t, footer, faqs] = await Promise.all([getMessages(), getTranslations("contact"), getTranslations("footer"), contentApi.faqs()])
  const { company } = siteConfig
  const absolute = (to: string) => new URL(to, siteConfig.url).toString()
  const shortcuts = SHORTCUT_TOPICS.flatMap((topic) => faqs.filter((faq) => faq.topic === topic).sort((a, b) => a.order - b.order).slice(0, 1))
  return (
    <LazyIntl
      messages={{
        contact: { ui: messages.contact.ui },
        destinations: { ui: { map: messages.destinations.ui.map } },
      }}
    >
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "ContactPage",
            name: t("meta.title"),
            url: absolute(locale === "fa" ? "/fa/contact" : "/contact"),
            mainEntity: {
              "@type": "Organization",
              name: company.legalName[locale],
              url: siteConfig.url,
              email: company.email,
              telephone: company.phone,
              address: company.address[locale],
            },
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: t("crumbHome"), item: absolute(locale === "fa" ? "/fa" : "/") },
              { "@type": "ListItem", position: 2, name: t("heading"), item: absolute(locale === "fa" ? "/fa/contact" : "/contact") },
            ],
          },
        ]}
      />
      <FailureGate href="/help" labels={{ title: t("error.title"), body: t("error.body"), retry: t("error.retry"), link: t("error.link") }}>
        <div className="pb-16" data-contact-page="">
          <PageHead title={t("heading")} lead={t("lead")} />
          <div className="container-marketing mt-3">
            <ResponseLine />
          </div>
          <section aria-labelledby="contact-ways" className="container-marketing mt-8">
            <h2 id="contact-ways" className="sr-only">
              {t("waysTitle")}
            </h2>
            <ContactOptions />
          </section>

          <section aria-labelledby="contact-write" className="container-marketing contact-write mt-14">
            <div>
              <h2 id="contact-write" className="type-h1">
                {t("writeTitle")}
              </h2>
              <p className="type-body-lg mt-2 text-muted-foreground">{t("writeLead")}</p>
              <div className="mt-8" id="faq-shortcut">
                <h3 className="type-overline text-muted-foreground">{t("faqTitle")}</h3>
                {shortcuts.map((faq) => (
                  <details key={faq.id} name="contact-faq" className="faq-item">
                    <summary className="faq-question">
                      <span>{faq.question[locale]}</span>
                      <span aria-hidden="true" className="faq-plus" />
                    </summary>
                    <p className="type-body-md pb-5 text-muted-foreground">{faq.answer[locale]}</p>
                  </details>
                ))}
                <IntentLink href="/help" className="link-arrow mt-2">
                  {t("faqAll")}
                </IntentLink>
              </div>
            </div>
            <ContactForm />
          </section>

          <section aria-labelledby="contact-offices" className="container-marketing mt-14">
            <h2 id="contact-offices" className="type-h1">
              {t("officesTitle")}
            </h2>
            <div className="contact-offices mt-6">
              <DestinationMap stops={company.offices.map((office) => ({ name: office.name[locale], lat: office.lat, lng: office.lng }))} name={t("officesTitle")} ahead="0px" />
              <ul className="flex flex-col gap-3">
                {company.offices.map((office) => (
                  <li key={office.id} className="contact-office" data-office={office.id}>
                    <h3 className="type-h5">{office.name[locale]}</h3>
                    <p className="flex items-start gap-2 text-sm text-muted-foreground">
                      <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                      {office.address[locale]}
                    </p>
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Phone aria-hidden="true" className="size-4 shrink-0" />
                      <a href={`tel:${office.phone.replace(/\s/g, "")}`} dir="ltr" className="underline-offset-4 hover:underline">
                        {office.phone}
                      </a>
                    </p>
                    <p className="flex items-start gap-2 text-sm text-muted-foreground" data-office-hours="">
                      <Clock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                      {footer("hours")}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      </FailureGate>
    </LazyIntl>
  )
}
