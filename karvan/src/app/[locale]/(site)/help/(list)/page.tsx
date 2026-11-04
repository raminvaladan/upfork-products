import { ArrowUpRight, BookOpen, CreditCard, FileCheck, LifeBuoy, MapPinned, Repeat, UserRound, type LucideIcon } from "lucide-react"
import type { Metadata } from "next"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"

import { FaqTopics } from "@/components/site/editorial/faq-topics"
import { HelpSearch } from "@/components/site/editorial/help-search"
import { FailureGate } from "@/components/site/failure-gate"
import { IntentLink } from "@/components/site/intent-link"
import { LazyIntl } from "@/components/site/lazy"
import { siteConfig } from "@/config/site"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { JsonLd } from "@/lib/seo/json-ld"
import { pageMeta } from "@/lib/seo/page-meta"
import { getHelpHome } from "@/lib/site/editorial.server"

import "@/styles/sections.css"
import "@/styles/editorial.css"

const ICONS: Record<string, LucideIcon> = { booking: BookOpen, payments: CreditCard, changes: Repeat, documents: FileCheck, "on-the-road": MapPinned, account: UserRound }

export async function generateMetadata({ params }: PageProps<"/[locale]/help">): Promise<Metadata> {
  const locale = (await params).locale as Locale
  const t = await getTranslations({ locale, namespace: "help.meta" })
  return pageMeta({ locale, path: "/help", title: t("indexTitle"), description: t("indexDescription") })
}

/** Search first, and no fetch until someone reaches for it. Categories, popular articles and every FAQ are the server's HTML. The FAQPage data holds exactly the questions on this page, from the same list. */
export default async function HelpPage({ params }: PageProps<"/[locale]/help">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const [data, messages, t, faqT] = await Promise.all([getHelpHome(locale), getMessages(), getTranslations("help"), getTranslations("home.faq")])
  const absolute = (to: string) => new URL(to, siteConfig.url).toString()
  return (
    <LazyIntl messages={{ help: { ui: messages.help.ui } }}>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: data.faqGroups.flatMap((group) => group.items.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } }))),
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: t("crumbHome"), item: absolute(locale === "fa" ? "/fa" : "/") },
              { "@type": "ListItem", position: 2, name: t("heading"), item: absolute(locale === "fa" ? "/fa/help" : "/help") },
            ],
          },
        ]}
      />
      <FailureGate href="/contact" labels={{ title: t("error.title"), body: t("error.body"), retry: t("error.retry"), link: t("error.link") }}>
        <div className="help-page" data-help-page="">
          <section className="help-hero topo">
            <div className="container-marketing help-hero-inner">
              <nav aria-label={t("crumbLabel")} className="text-[0.8125rem]">
                <ol className="flex items-center justify-center gap-1.5">
                  <li>
                    <IntentLink href="/" className="underline-offset-4 hover:underline">
                      {t("crumbHome")}
                    </IntentLink>
                  </li>
                  <li aria-hidden="true">/</li>
                  <li aria-current="page">{t("heading")}</li>
                </ol>
              </nav>
              <h1 className="type-display-lg text-center">{t("title")}</h1>
              <HelpSearch />
            </div>
          </section>

          <section aria-labelledby="help-categories" className="container-marketing mt-12">
            <h2 id="help-categories" className="type-h2">
              {t("categories")}
            </h2>
            <ul className="help-categories mt-6">
              {data.categories.map((category) => {
                const Icon = ICONS[category.id] ?? LifeBuoy
                return (
                  <li key={category.id} id={category.id} className="help-category" data-help-category={category.id}>
                    <span className="help-category-icon">
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <h3 className="type-h4">{category.name}</h3>
                    <p className="type-body-sm text-muted-foreground">{category.description}</p>
                    <ul className="mt-auto flex flex-col pt-2">
                      {category.articles.map((article) => (
                        <li key={article.slug}>
                          <IntentLink href={`/help/${category.id}/${article.slug}`} className="help-category-link">
                            {article.title}
                          </IntentLink>
                        </li>
                      ))}
                    </ul>
                  </li>
                )
              })}
            </ul>
          </section>

          <section aria-labelledby="help-popular" className="container-marketing mt-14">
            <h2 id="help-popular" className="type-h2">
              {t("popular")}
            </h2>
            <ul className="help-popular mt-6">
              {data.popular.map((article, index) => (
                <li key={article.slug}>
                  <IntentLink href={`/help/${article.category}/${article.slug}`} className="help-popular-row">
                    <span aria-hidden="true" className="help-popular-number">
                      {formatNumber(locale, index + 1)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{article.title}</span>
                      <span className="block text-sm text-muted-foreground">{article.summary}</span>
                    </span>
                    <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground rtl:-scale-x-100" />
                  </IntentLink>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="help-faq" className="container-marketing mt-14" id="faq">
            <h2 id="help-faq" className="type-h2">
              {t("faqTitle")}
            </h2>
            <noscript>
              <style dangerouslySetInnerHTML={{ __html: "[data-faq-group]{display:block!important}" }} />
            </noscript>
            <FaqTopics first={data.faqGroups[0]?.topic ?? null} labels={{ all: faqT("allTopics"), group: faqT("categories") }} topics={data.faqGroups.map((group) => ({ id: group.topic, label: faqT(`topic.${group.topic}` as "topic.booking") }))}>
              <div className="mt-6 flex flex-col gap-8">
                {data.faqGroups.map((group) => (
                  <section key={group.topic} data-faq-group={group.topic} hidden={group.topic !== data.faqGroups[0]?.topic} aria-labelledby={`faq-${group.topic}`}>
                    <h3 id={`faq-${group.topic}`} className="type-overline mb-1 text-muted-foreground">
                      {faqT(`topic.${group.topic}` as "topic.booking")}
                    </h3>
                    {group.items.map((item) => (
                      <details key={item.id} name="help-faq" className="faq-item">
                        <summary className="faq-question">
                          <span>{item.question}</span>
                          <span aria-hidden="true" className="faq-plus" />
                        </summary>
                        <p className="type-body-md pb-5 text-muted-foreground">{item.answer}</p>
                      </details>
                    ))}
                  </section>
                ))}
              </div>
            </FaqTopics>
          </section>

          <div className="container-marketing mt-14 pb-16">
            <div className="dest-plan topo">
              <div className="flex-[1_1_16rem]">
                <h2 className="type-h3">{t("contactTitle")}</h2>
                <p className="type-body-md mt-1">{t("contactBody")}</p>
              </div>
              <IntentLink href="/contact" className="dest-plan-button">
                {t("contactButton")}
              </IntentLink>
            </div>
          </div>
        </div>
      </FailureGate>
    </LazyIntl>
  )
}
