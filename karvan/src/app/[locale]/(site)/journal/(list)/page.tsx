import type { Metadata } from "next"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"

import { JournalCard } from "@/components/site/editorial/journal-card"
import { JournalBrowser } from "@/components/site/editorial/journal-browser"
import { FailureGate } from "@/components/site/failure-gate"
import { LazyIntl } from "@/components/site/lazy"
import { PageHead } from "@/components/site/page-head"
import { siteConfig } from "@/config/site"
import type { Locale } from "@/lib/i18n/locales"
import { resolvePhoto } from "@/lib/mock/photos"
import { JOURNAL_CATEGORIES } from "@/lib/schemas/vocabulary"
import { JsonLd } from "@/lib/seo/json-ld"
import { pageMeta } from "@/lib/seo/page-meta"
import { getJournalIndex } from "@/lib/site/editorial.server"
import { readFilters, selectPosts, type JournalRow } from "@/lib/site/journal"

import "@/styles/sections.css"
import "@/styles/editorial.css"

export async function generateMetadata({ params }: PageProps<"/[locale]/journal">): Promise<Metadata> {
  const locale = (await params).locale as Locale
  const t = await getTranslations({ locale, namespace: "journal.meta" })
  return pageMeta({ locale, path: "/journal", title: t("indexTitle"), description: t("indexDescription"), image: resolvePhoto("journal-three-days-in-isfahan").src })
}

/** Reads the URL on the server, so a shared filter paints filtered, as /destinations does. Each card is HTML: the browser gets one small row per post and only ever sets `hidden` (DECISIONS P4d.2). */
export default async function JournalPage({ params, searchParams }: PageProps<"/[locale]/journal">) {
  const locale = (await params).locale as Locale
  setRequestLocale(locale)
  const [data, query, messages, t, cats] = await Promise.all([getJournalIndex(locale), searchParams, getMessages(), getTranslations("journal"), getTranslations("home.journal.category")])
  const filters = readFilters(query)
  const rows: JournalRow[] = data.cards.map((card) => ({ slug: card.slug, category: card.category, authorId: card.authorId, tags: card.tags, title: card.title, summary: card.excerpt, text: card.text }))
  const first = selectPosts(rows, filters)
  const shown = new Set(first.shown)
  const [featured] = data.cards
  const categories = JOURNAL_CATEGORIES.map((id) => ({ id, label: cats(id), count: data.cards.filter((card) => card.category === id).length }))
  const home = new URL(locale === "fa" ? "/fa" : "/", siteConfig.url).toString()
  const url = new URL(locale === "fa" ? "/fa/journal" : "/journal", siteConfig.url).toString()
  return (
    <LazyIntl messages={{ journal: { ui: messages.journal.ui } }}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: t("crumbHome"), item: home },
            { "@type": "ListItem", position: 2, name: t("heading"), item: url },
          ],
        }}
      />
      <FailureGate href="/" labels={{ title: t("error.title"), body: t("error.body"), retry: t("error.retry"), link: t("error.link") }}>
        <div data-journal-index="" className="pb-16">
          <PageHead title={t("heading")} lead={t("lead")} />
          <div className="container-marketing mt-6">
            {featured ? (
              <div data-journal-featured="" hidden={first.filtered || first.page > 1} className="mb-10">
                <JournalCard card={featured} variant="feature" priority />
              </div>
            ) : null}
            <JournalBrowser rows={rows} initial={filters} categories={categories} tags={data.tags} authors={data.authors}>
              <ul className="journal-grid">
                {data.cards.map((card) => (
                  <li key={card.slug} data-journal-card={card.slug} hidden={!shown.has(card.slug)}>
                    <JournalCard card={card} />
                  </li>
                ))}
              </ul>
            </JournalBrowser>
          </div>
        </div>
      </FailureGate>
    </LazyIntl>
  )
}
