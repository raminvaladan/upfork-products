import { ArrowUpRight } from "lucide-react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"

import { ArticleToc } from "@/components/site/editorial/article-toc"
import { HelpfulVote } from "@/components/site/editorial/helpful-vote"
import { LongForm } from "@/components/site/editorial/long-form"
import { FailureGate } from "@/components/site/failure-gate"
import { IntentLink } from "@/components/site/intent-link"
import { LazyIntl } from "@/components/site/lazy"
import { siteConfig } from "@/config/site"
import { LOCALES, type Locale } from "@/lib/i18n/locales"
import { JsonLd } from "@/lib/seo/json-ld"
import { pageMeta } from "@/lib/seo/page-meta"
import { getHelpArticle, helpPaths } from "@/lib/site/editorial.server"

import "@/styles/sections.css"
import "@/styles/editorial.css"

export const revalidate = 86_400
export const dynamicParams = false

export async function generateStaticParams() {
  const paths = await helpPaths()
  return LOCALES.flatMap((locale) => paths.map((path) => ({ locale, ...path })))
}

export async function generateMetadata({ params }: PageProps<"/[locale]/help/[category]/[article]">): Promise<Metadata> {
  const { locale: raw, category, article } = await params
  const locale = raw as Locale
  const data = await getHelpArticle(locale, category, article)
  if (!data) return {}
  return pageMeta({ locale, path: `/help/${category}/${article}`, title: data.title, description: data.summary })
}

export default async function HelpArticlePage({ params }: PageProps<"/[locale]/help/[category]/[article]">) {
  const { locale: raw, category, article } = await params
  const locale = raw as Locale
  setRequestLocale(locale)
  const [data, messages, t] = await Promise.all([getHelpArticle(locale, category, article), getMessages(), getTranslations("help")])
  if (!data) notFound()
  const absolute = (to: string) => new URL(to, siteConfig.url).toString()
  const prefix = locale === "fa" ? "/fa" : ""
  return (
    <LazyIntl messages={{ help: { ui: messages.help.ui } }}>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: data.title,
            description: data.summary,
            inLanguage: locale,
            mainEntityOfPage: absolute(`${prefix}/help/${category}/${article}`),
            publisher: { "@type": "Organization", name: siteConfig.company.legalName[locale], url: siteConfig.url },
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: t("crumbHome"), item: absolute(prefix || "/") },
              { "@type": "ListItem", position: 2, name: t("heading"), item: absolute(`${prefix}/help`) },
              { "@type": "ListItem", position: 3, name: data.categoryName, item: absolute(`${prefix}/help#${category}`) },
              { "@type": "ListItem", position: 4, name: data.title, item: absolute(`${prefix}/help/${category}/${article}`) },
            ],
          },
        ]}
      />
      <FailureGate href="/help" labels={{ title: t("error.title"), body: t("error.body"), retry: t("error.retry"), link: t("error.articleLink") }}>
        <article data-help-article={data.slug} className="pb-16">
          <header className="container-marketing dest-index-head">
            <nav aria-label={t("crumbLabel")} className="text-[0.8125rem] text-muted-foreground">
              <ol className="flex flex-wrap items-center gap-1.5">
                <li>
                  <IntentLink href="/" className="underline-offset-4 hover:underline">
                    {t("crumbHome")}
                  </IntentLink>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <IntentLink href="/help" className="underline-offset-4 hover:underline">
                    {t("heading")}
                  </IntentLink>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <IntentLink href={`/help#${category}`} className="underline-offset-4 hover:underline">
                    {data.categoryName}
                  </IntentLink>
                </li>
              </ol>
            </nav>
            <h1 className="type-display-lg article-title">{data.title}</h1>
            <p className="type-body-lg article-dek text-muted-foreground">{data.summary}</p>
          </header>
          <div className="container-marketing article-grid" data-has-toc={data.toc.length >= 2 ? "" : undefined}>
            <aside className="article-side">
              <ArticleToc entries={data.toc} label={t("toc")} />
            </aside>
            <div className="article-main" data-article-body="">
              <LongForm blocks={data.blocks} />
              <div className="article-foot">
                <HelpfulVote articleId={data.id} />
              </div>
              <section aria-labelledby="help-related" className="mt-12">
                <h2 id="help-related" className="type-h3">
                  {t("related")}
                </h2>
                <ul className="mt-4 flex flex-col">
                  {data.related.map((item) => (
                    <li key={item.slug}>
                      <IntentLink href={`/help/${item.category}/${item.slug}`} className="help-popular-row">
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium">{item.title}</span>
                          <span className="block text-sm text-muted-foreground">{item.summary}</span>
                        </span>
                        <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground rtl:-scale-x-100" />
                      </IntentLink>
                    </li>
                  ))}
                </ul>
              </section>
              <div className="dest-plan topo mt-10">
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
        </article>
      </FailureGate>
    </LazyIntl>
  )
}
