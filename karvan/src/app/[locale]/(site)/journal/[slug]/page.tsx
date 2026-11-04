import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server"

import { KarvanImage } from "@/components/media/karvan-image"
import { PersonAvatar } from "@/components/media/person-avatar"
import { ArticleToc } from "@/components/site/editorial/article-toc"
import { JournalCard } from "@/components/site/editorial/journal-card"
import { LongForm } from "@/components/site/editorial/long-form"
import { ReadingProgress } from "@/components/site/editorial/reading-progress"
import { ShareButton } from "@/components/site/editorial/share-button"
import { FailureGate } from "@/components/site/failure-gate"
import { Newsletter } from "@/components/site/footer/footer-bits"
import { IntentLink } from "@/components/site/intent-link"
import { LazyIntl } from "@/components/site/lazy"
import { siteConfig } from "@/config/site"
import { formatDay } from "@/lib/format"
import { LOCALES, type Locale } from "@/lib/i18n/locales"
import { resolvePhoto } from "@/lib/mock/photos"
import { JsonLd } from "@/lib/seo/json-ld"
import { pageMeta } from "@/lib/seo/page-meta"
import { getJournalArticle, journalSlugs } from "@/lib/site/editorial.server"

import "@/styles/sections.css"
import "@/styles/cards.css"
import "@/styles/tours.css"
import "@/styles/discover.css"
import "@/styles/editorial.css"

/** Every story in both languages, built ahead, read again once a day: dates count from today (DECISIONS P2a.1). */
export const revalidate = 86_400
export const dynamicParams = false

export async function generateStaticParams() {
  const slugs = await journalSlugs()
  return LOCALES.flatMap((locale) => slugs.map((slug) => ({ locale, slug })))
}

export async function generateMetadata({ params }: PageProps<"/[locale]/journal/[slug]">): Promise<Metadata> {
  const { locale: raw, slug } = await params
  const locale = raw as Locale
  const post = await getJournalArticle(locale, slug)
  if (!post) return {}
  return pageMeta({ locale, path: `/journal/${slug}`, title: post.title, description: post.excerpt, image: resolvePhoto(post.photoId).src })
}

export default async function JournalArticlePage({ params }: PageProps<"/[locale]/journal/[slug]">) {
  const { locale: raw, slug } = await params
  const locale = raw as Locale
  setRequestLocale(locale)
  const [post, messages, t, cats] = await Promise.all([getJournalArticle(locale, slug), getMessages(), getTranslations("journal"), getTranslations("home.journal")])
  if (!post) notFound()
  const path = `${locale === "fa" ? "/fa" : ""}/journal/${slug}`
  const absolute = (to: string) => new URL(to, siteConfig.url).toString()
  const hasMap = post.blocks.some((block) => block.type === "map")
  return (
    <LazyIntl
      messages={{
        editorial: { share: messages.editorial.share },
        destinations: { ui: { map: messages.destinations.ui.map, gallery: messages.destinations.ui.gallery } },
        tour: { gallery: messages.tour.gallery },
      }}
    >
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: post.title,
            description: post.excerpt,
            image: [absolute(resolvePhoto(post.photoId).src)],
            datePublished: post.publishedOn,
            dateModified: post.publishedOn,
            inLanguage: locale,
            mainEntityOfPage: absolute(path),
            author: { "@type": "Person", name: post.author.name, jobTitle: post.author.title },
            publisher: { "@type": "Organization", name: siteConfig.company.legalName[locale], url: siteConfig.url },
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: t("crumbHome"), item: absolute(locale === "fa" ? "/fa" : "/") },
              { "@type": "ListItem", position: 2, name: t("heading"), item: absolute(locale === "fa" ? "/fa/journal" : "/journal") },
              { "@type": "ListItem", position: 3, name: post.title, item: absolute(path) },
            ],
          },
        ]}
      />
      <FailureGate href="/journal" labels={{ title: t("error.title"), body: t("error.body"), retry: t("error.retry"), link: t("error.link") }}>
        <ReadingProgress label={t("progress")} />
        <article className="article-page" data-article-page={slug} data-has-map={hasMap ? "" : undefined}>
          <header className="container-marketing article-head">
            <nav aria-label={t("crumbLabel")} className="text-[0.8125rem] text-muted-foreground">
              <ol className="flex flex-wrap items-center gap-1.5">
                <li>
                  <IntentLink href="/" className="underline-offset-4 hover:underline">
                    {t("crumbHome")}
                  </IntentLink>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <IntentLink href="/journal" className="underline-offset-4 hover:underline">
                    {t("heading")}
                  </IntentLink>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <IntentLink href={`/journal?category=${post.category}`} className="underline-offset-4 hover:underline">
                    {cats(`category.${post.category}` as "category.guides")}
                  </IntentLink>
                </li>
              </ol>
            </nav>
            <h1 className="type-display-lg article-title">{post.title}</h1>
            <p className="type-body-lg article-dek text-muted-foreground">{post.excerpt}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <div className="flex items-center gap-3">
                <PersonAvatar seed={post.author.seed} name={post.author.name} />
                <div className="text-sm">
                  <p className="font-medium">{post.author.name}</p>
                  <p className="text-muted-foreground">{post.author.title}</p>
                </div>
              </div>
              <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <time dateTime={post.publishedOn}>{formatDay(locale, post.publishedOn, "long")}</time>
                <span aria-hidden="true" className="size-0.5 rounded-full bg-muted-foreground" />
                <span data-read-time={post.minutes}>{cats("minutes", { count: post.minutes })}</span>
              </p>
            </div>
          </header>
          <div className="container-marketing mt-6">
            <KarvanImage id={post.photoId} alt={post.alt} ratio="21 / 9" priority sizes="(min-width: 1520px) 1456px, 100vw" className="article-hero rounded-media" caption={post.credit ?? undefined} />
          </div>
          <div className="container-marketing article-grid">
            <aside className="article-side">
              <ArticleToc entries={post.toc} label={t("toc")} />
            </aside>
            <div className="article-main" data-article-body="">
              <LongForm blocks={post.blocks} dropCap={locale === "en"} />
              <footer className="article-foot">
                {post.tags.length > 0 ? (
                  <ul aria-label={t("tagsLabel")} className="flex flex-wrap gap-2">
                    {post.tags.map((tag) => (
                      <li key={tag.id}>
                        <IntentLink href={`/journal?tag=${tag.id}`} className="filter-chip">
                          {tag.label}
                        </IntentLink>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <ShareButton title={post.title} url={path} />
              </footer>
            </div>
          </div>
        </article>
        <section aria-labelledby="article-related" className="container-marketing mt-14">
          <h2 id="article-related" className="type-h2">
            {t("related")}
          </h2>
          <ul className="journal-grid mt-6">
            {post.related.map((card) => (
              <li key={card.slug}>
                <JournalCard card={card} />
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="article-news" className="band-night article-news">
          <div className="container-marketing grid gap-6 py-12 lg:grid-cols-2 lg:gap-12">
            <div>
              <h2 id="article-news" className="type-h2">
                {t("newsTitle")}
              </h2>
              <p className="mt-2 max-w-md text-sm text-night-muted">{t("newsBody")}</p>
            </div>
            <Newsletter />
          </div>
        </section>
      </FailureGate>
    </LazyIntl>
  )
}
