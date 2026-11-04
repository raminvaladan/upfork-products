import "server-only"

import { destinationsApi, toursApi } from "@/lib/api/catalog"
import { contentApi } from "@/lib/api/operations"
import { partnersApi } from "@/lib/api/people"
import { photoAlt, photoCredit } from "@/lib/api/photos.server"
import { JOURNAL_TAGS, POST_TAGS } from "@/lib/content/journal-tags"
import type { Locale } from "@/lib/i18n/locales"
import { readingMinutes } from "@/lib/reading-time"
import type { ArticleBlock } from "@/lib/schemas/content"
import type { LocalizedText } from "@/lib/schemas/common"
import { FAQ_TOPICS } from "@/lib/schemas/vocabulary"

import type { JournalCardData } from "./journal"
import { foldText } from "./text-search"
import { toTourCardData, type TourCardData } from "./tour-card-data"

/** What the journal and help pages read, for one language, on the server. A block's photos, places and tours are resolved here, so the components get strings and the browser gets no book. */

const other = (locale: Locale): Locale => (locale === "fa" ? "en" : "fa")

export type ResolvedBlock =
  | { type: "paragraph" | "tip"; text: string }
  | { type: "heading"; text: string; id: string }
  | { type: "list"; items: string[] }
  | { type: "quote"; text: string; by: string | null }
  | { type: "gallery"; photos: { id: string; alt: string; caption: null; credit: string | null }[]; caption: string }
  | { type: "map"; stops: { name: string; lat: number; lng: number }[]; caption: string; name: string }
  | { type: "tours"; tours: TourCardData[]; title: string }

export type TocEntry = { id: string; text: string }

/** Headings get a number for an id: stable, and short in a shared link, in both languages. */
export const headingId = (index: number) => `section-${index + 1}`

async function resolveMap(destinationIds: readonly string[], locale: Locale) {
  const places = await destinationsApi.cards()
  const chosen = destinationIds.flatMap((id) => places.filter((place) => place.id === id))
  if (chosen.length === 1) {
    const place = chosen[0] as (typeof chosen)[number]
    const body = await toursApi.destinationBody(place.id)
    const stops = body?.stops.map((stop) => ({ name: stop.name[locale], lat: stop.coords.lat, lng: stop.coords.lng })) ?? []
    if (stops.length > 0) return { stops, name: place.name[locale] }
  }
  return { stops: chosen.map((place) => ({ name: place.name[locale], lat: place.coords.lat, lng: place.coords.lng })), name: chosen.map((place) => place.name[locale]).join(locale === "fa" ? "، " : ", ") }
}

export async function resolveBlocks(blocks: readonly ArticleBlock[], locale: Locale): Promise<ResolvedBlock[]> {
  const cards = blocks.some((block) => block.type === "tours") ? await toursApi.cards() : []
  let heading = 0
  // A tour's first photograph is often the place's best-known one, which the story's gallery has just shown, and two tours from one city open on the same picture. A card opens on the first of its own that this page hasn't used.
  const shown = new Set(blocks.flatMap((block) => (block.type === "gallery" ? block.photoIds : [])))
  const freshCard = (card: TourCardData): TourCardData => {
    const at = Math.max(0, card.photos.findIndex((id) => !shown.has(id)))
    const photos = [...card.photos.slice(at), ...card.photos.slice(0, at)]
    if (photos[0]) shown.add(photos[0])
    return { ...card, photos }
  }
  return Promise.all(
    blocks.map(async (block): Promise<ResolvedBlock> => {
      switch (block.type) {
        case "paragraph":
        case "tip":
          return { type: block.type, text: block.text[locale] }
        case "heading":
          return { type: "heading", text: block.text[locale], id: headingId(heading++) }
        case "list":
          return { type: "list", items: block.items.map((item) => item[locale]) }
        case "quote":
          return { type: "quote", text: block.text[locale], by: block.by?.[locale] ?? null }
        case "gallery":
          return {
            type: "gallery",
            caption: block.caption[locale],
            photos: block.photoIds.map((id) => ({ id, alt: photoAlt(id, locale), caption: null, credit: photoCredit(id)?.author ?? null })),
          }
        case "map":
          return { type: "map", caption: block.caption[locale], ...(await resolveMap(block.destinationIds, locale)) }
        case "tours":
          return {
            type: "tours",
            title: block.title[locale],
            tours: block.tourSlugs.flatMap((slug) => {
              const card = cards.find((item) => item.slug === slug)
              return card ? [freshCard(toTourCardData(card, locale))] : []
            }),
          }
      }
    }),
  )
}

export const tocOf = (blocks: readonly ResolvedBlock[]): TocEntry[] => blocks.flatMap((block) => (block.type === "heading" ? [{ id: block.id, text: block.text }] : []))

// ---- Journal -------------------------------------------------------------------------------------------------------

type Post = Awaited<ReturnType<typeof contentApi.journal>>[number]

async function authorsById() {
  const staff = await partnersApi.staff()
  return new Map(staff.map((person) => [person.id, person]))
}

function toCard(post: Post, locale: Locale, people: Awaited<ReturnType<typeof authorsById>>): JournalCardData {
  const author = people.get(post.authorId)
  const away = other(locale)
  return {
    slug: post.slug,
    category: post.category,
    title: post.title[locale],
    excerpt: post.excerpt[locale],
    photoId: post.coverPhotoId,
    alt: photoAlt(post.coverPhotoId, locale),
    minutes: readingMinutes(post.blocks, locale),
    author: author?.name[locale] ?? "",
    authorId: post.authorId,
    avatarSeed: author?.avatarSeed ?? post.authorId,
    publishedOn: post.publishedOn,
    tags: POST_TAGS[post.slug] ?? [],
    text: foldText(`${post.title[away]} ${post.excerpt[away]} ${author?.name[locale] ?? ""}`),
  }
}

export async function getJournalIndex(locale: Locale) {
  const [posts, people] = await Promise.all([contentApi.journal(), authorsById()])
  const cards = posts.map((post) => toCard(post, locale, people))
  const count = (test: (card: JournalCardData) => boolean) => cards.filter(test).length
  const tags = (Object.entries(JOURNAL_TAGS) as [string, LocalizedText][]).map(([id, label]) => ({ id, label: label[locale], count: count((card) => card.tags.includes(id)) }))
  const seen = [...new Set(cards.map((card) => card.authorId))]
  const authors = seen.map((id) => ({ id, label: people.get(id)?.name[locale] ?? id, count: count((card) => card.authorId === id) }))
  return { cards, tags, authors }
}

export async function getJournalArticle(locale: Locale, slug: string) {
  const [posts, people] = await Promise.all([contentApi.journal(), authorsById()])
  const post = posts.find((item) => item.slug === slug)
  if (!post) return null
  const blocks = await resolveBlocks(post.blocks, locale)
  const tags = POST_TAGS[post.slug] ?? []
  // What shares a place reads closest, then a tag, then the category; each tier by newest.
  const related = posts
    .filter((item) => item.slug !== slug)
    .map((item) => ({
      item,
      score: item.destinationIds.filter((id) => post.destinationIds.includes(id)).length * 4 + (POST_TAGS[item.slug] ?? []).filter((tag) => tags.includes(tag)).length * 2 + (item.category === post.category ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score || b.item.publishedOn.localeCompare(a.item.publishedOn))
    .slice(0, 3)
    .map(({ item }) => toCard(item, locale, people))
  const author = people.get(post.authorId)
  return {
    slug,
    category: post.category,
    title: post.title[locale],
    excerpt: post.excerpt[locale],
    photoId: post.coverPhotoId,
    alt: photoAlt(post.coverPhotoId, locale),
    credit: photoCredit(post.coverPhotoId)?.author ?? null,
    publishedOn: post.publishedOn,
    minutes: readingMinutes(post.blocks, locale),
    author: { name: author?.name[locale] ?? "", title: author?.title[locale] ?? "", seed: author?.avatarSeed ?? post.authorId },
    tags: tags.map((id) => ({ id, label: JOURNAL_TAGS[id][locale] })),
    blocks,
    toc: tocOf(blocks),
    related,
  }
}

export async function journalSlugs() {
  return (await contentApi.journal()).map((post) => post.slug)
}

// ---- Help ----------------------------------------------------------------------------------------------------------

/** The articles a person reaches for first. The book has no counts for this, so it's an editor's choice and says so nowhere as a statistic. */
const POPULAR = ["how-to-book-a-tour", "cancellation-and-refunds", "visas-and-entry-rules", "deposit-and-balance-schedule", "change-dates-or-travelers", "reaching-us-while-you-travel"]

export async function getHelpHome(locale: Locale) {
  const [{ categories, articles }, faqs] = await Promise.all([contentApi.help(), contentApi.faqs()])
  const topics = FAQ_TOPICS.filter((topic) => faqs.some((faq) => faq.topic === topic))
  return {
    categories: categories.map((category) => ({
      id: category.id,
      name: category.name[locale],
      description: category.description[locale],
      articles: articles.filter((article) => article.category === category.id).map((article) => ({ slug: article.slug, title: article.title[locale] })),
    })),
    popular: POPULAR.flatMap((slug) => {
      const article = articles.find((item) => item.slug === slug)
      return article ? [{ slug, category: article.category, title: article.title[locale], summary: article.summary[locale] }] : []
    }),
    faqGroups: topics.map((topic) => ({
      topic,
      items: faqs
        .filter((faq) => faq.topic === topic)
        .sort((a, b) => a.order - b.order)
        .map((faq) => ({ id: faq.id, question: faq.question[locale], answer: faq.answer[locale] })),
    })),
  }
}

export async function getHelpArticle(locale: Locale, category: string, slug: string) {
  const { categories, articles } = await contentApi.help()
  const article = articles.find((item) => item.category === category && item.slug === slug)
  if (!article) return null
  const blocks = await resolveBlocks(article.blocks, locale)
  const related = articles
    .filter((item) => item.category === category && item.slug !== slug)
    .slice(0, 3)
    .map((item) => ({ slug: item.slug, category: item.category, title: item.title[locale], summary: item.summary[locale] }))
  return {
    id: article.id,
    slug,
    category,
    categoryName: categories.find((item) => item.id === category)?.name[locale] ?? category,
    title: article.title[locale],
    summary: article.summary[locale],
    minutes: readingMinutes(article.blocks, locale),
    blocks,
    toc: tocOf(blocks),
    related,
  }
}

export async function helpPaths() {
  return (await contentApi.help()).articles.map((article) => ({ category: article.category, article: article.slug }))
}
