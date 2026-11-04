import type { ISODate } from "@/lib/clock"

import { scoreRow } from "./text-search"

/** The journal index's cards and filter, in one language. Pure, so the server's first paint and the browser's every change come from the same function. Types only for the rest of the client. */

export type JournalCardData = {
  slug: string
  category: string
  title: string
  excerpt: string
  photoId: string
  alt: string
  minutes: number
  author: string
  authorId: string
  avatarSeed: string
  publishedOn: ISODate
  tags: string[]
  /** The other language's words, folded, so a Persian reader typing a Latin name still finds it. */
  text: string
}

export type JournalChoice = { id: string; label: string; count: number }

export type JournalFilters = { category: string | null; tag: string | null; author: string | null; q: string | null; page: string | null }

export const JOURNAL_KEYS = ["category", "tag", "author", "q", "page"] as const
/** Two rows of three. */
export const JOURNAL_PAGE_SIZE = 6

/** A row of what the browser needs to filter: the card's words live in the HTML. */
export type JournalRow = Pick<JournalCardData, "slug" | "category" | "authorId" | "tags" | "title" | "text"> & { summary: string }

export function readFilters(query: Record<string, string | string[] | undefined>): JournalFilters {
  const one = (key: string) => (typeof query[key] === "string" && query[key] ? (query[key] as string) : null)
  return { category: one("category"), tag: one("tag"), author: one("author"), q: one("q"), page: one("page") }
}

export const isFiltered = (filters: JournalFilters) => Boolean(filters.category || filters.tag || filters.author || filters.q?.trim())

/**
 * What a filter state shows. Unfiltered, the newest post is the featured story and the grid is the rest. Filtered, the grid is everything that matches, the featured story among them, because a reader asking for
 * Food shouldn't lose its newest post to a banner they've scrolled past. A page number that has run off the end (a shared link, a changed filter) lands on the last page instead of a blank one.
 */
export function selectPosts(rows: readonly JournalRow[], filters: JournalFilters) {
  const filtered = isFiltered(filters)
  const pool = filtered ? rows : rows.slice(1)
  const q = filters.q?.trim() ?? ""
  const matches = pool.filter(
    (row) =>
      (!filters.category || row.category === filters.category) &&
      (!filters.tag || row.tags.includes(filters.tag)) &&
      (!filters.author || row.authorId === filters.author) &&
      (!q || scoreRow({ title: row.title, summary: row.summary, text: row.text }, q) > 0),
  )
  const pages = Math.max(1, Math.ceil(matches.length / JOURNAL_PAGE_SIZE))
  const wanted = Number.parseInt(filters.page ?? "1", 10)
  const page = Math.min(pages, Math.max(1, Number.isNaN(wanted) ? 1 : wanted))
  const shown = matches.slice((page - 1) * JOURNAL_PAGE_SIZE, page * JOURNAL_PAGE_SIZE).map((row) => row.slug)
  return { filtered, total: matches.length, pages, page, shown }
}
