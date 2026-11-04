"use client"

import { ChevronLeft, ChevronRight, Search, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"

import { Illustration } from "@/components/media/illustrations"
import { IntentLink } from "@/components/site/intent-link"
import { MiniSelect } from "@/components/site/tours/mini-select"
import { Button } from "@/components/ui/button"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { JOURNAL_KEYS, selectPosts, type JournalChoice, type JournalFilters, type JournalRow } from "@/lib/site/journal"
import { useUrlFilters } from "@/lib/site/use-url-filters"

/**
 * The journal's filters over the server's cards. The cards' words and photographs are HTML that never reaches this file: it holds one small row per post and sets `hidden`. A hidden lazy picture isn't fetched, so 18 cards in the document cost six cards' photos.
 * Chips and pages are history entries, so Back walks through them; each letter of a search replaces the current one, so Back doesn't step through a word.
 */
export function JournalBrowser({
  rows,
  initial,
  categories,
  tags,
  authors,
  children,
}: {
  rows: readonly JournalRow[]
  initial: JournalFilters
  categories: readonly JournalChoice[]
  tags: readonly JournalChoice[]
  authors: readonly JournalChoice[]
  children: ReactNode
}) {
  const t = useTranslations("journal.ui")
  const locale = useLocale() as Locale
  const [filters, set] = useUrlFilters(JOURNAL_KEYS, initial)
  const [typed, setTyped] = useState(filters.q ?? "")
  const grid = useRef<HTMLDivElement>(null)
  const top = useRef<HTMLDivElement>(null)
  const result = useMemo(() => selectPosts(rows, filters), [rows, filters])

  // Back to a state with other words in the box: the box follows the address.
  useEffect(() => {
    const follow = () => setTyped(new URLSearchParams(window.location.search).get("q") ?? "")
    queueMicrotask(follow)
    window.addEventListener("popstate", follow)
    return () => window.removeEventListener("popstate", follow)
  }, [])

  useEffect(() => {
    const box = grid.current
    if (!box) return
    const shown = new Set(result.shown)
    for (const card of box.querySelectorAll<HTMLElement>("[data-journal-card]")) card.hidden = !shown.has(card.dataset.journalCard as string)
    const featured = document.querySelector<HTMLElement>("[data-journal-featured]")
    if (featured) featured.hidden = result.filtered || result.page > 1
  }, [result])

  const choose = (change: Partial<JournalFilters>) => set({ page: null, ...change })
  const clear = () => {
    setTyped("")
    set({ category: null, tag: null, author: null, q: null, page: null })
  }
  const goToPage = (page: number) => {
    set({ page: page === 1 ? null : String(page) })
    top.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
  }
  const pageHref = (page: number) => {
    const params = new URLSearchParams()
    for (const key of ["category", "tag", "author", "q"] as const) if (filters[key]) params.set(key, filters[key] as string)
    if (page > 1) params.set("page", String(page))
    const query = params.toString()
    return query ? `/journal?${query}` : "/journal"
  }
  const authorOptions = [{ id: "all", label: t("allAuthors") }, ...authors.map((author) => ({ id: author.id, label: author.label }))]

  return (
    <div className="journal-browser" data-journal-browser="" data-page={result.page}>
      <div ref={top} className="journal-controls">
        <div className="relative min-w-0 flex-[1_1_18rem]">
          <Search aria-hidden="true" className="pointer-events-none absolute start-3.5 top-1/2 size-[1.125rem] -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={typed}
            data-journal-search=""
            aria-label={t("search")}
            placeholder={t("searchPlaceholder")}
            onChange={(event) => {
              setTyped(event.target.value)
              set({ q: event.target.value.trim() || null, page: null }, "replace")
            }}
            className="h-12 w-full rounded-control border border-input bg-card ps-11 pe-4 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </div>
        <MiniSelect label={t("author")} prefix={t("author")} value={filters.author ?? "all"} options={authorOptions} onChange={(id) => choose({ author: id === "all" ? null : id })} />
      </div>

      <div role="group" aria-label={t("categories")} className="mt-4 flex flex-wrap gap-2" data-journal-categories="">
        <button type="button" aria-pressed={!filters.category} className="filter-chip" onClick={() => choose({ category: null })}>
          {t("allCategories")}
        </button>
        {categories.map((category) => (
          <button key={category.id} type="button" aria-pressed={filters.category === category.id} data-category={category.id} className="filter-chip" onClick={() => choose({ category: filters.category === category.id ? null : category.id })}>
            {category.label}
          </button>
        ))}
      </div>
      <div role="group" aria-label={t("tags")} className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1" data-journal-tags="">
        <span className="text-[0.8125rem] text-muted-foreground">{t("tags")}</span>
        {tags.map((tag) => (
          <button key={tag.id} type="button" aria-pressed={filters.tag === tag.id} data-tag={tag.id} className="journal-tag" onClick={() => choose({ tag: filters.tag === tag.id ? null : tag.id })}>
            {tag.label}
          </button>
        ))}
      </div>

      <p role="status" aria-live="polite" className="mt-5 flex min-h-11 flex-wrap items-center gap-x-3 text-sm text-muted-foreground" data-journal-count="">
        {result.filtered ? t("count", { count: result.total, shown: formatNumber(locale, result.total) }) : null}
        {result.filtered ? (
          <button type="button" onClick={clear} className="inline-flex min-h-11 items-center gap-1 font-medium text-primary-text underline-offset-4 hover:underline" data-journal-clear="">
            <X aria-hidden="true" className="size-3.5" />
            {t("clear")}
          </button>
        ) : null}
      </p>

      <div ref={grid}>{children}</div>

      {result.total === 0 ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center" data-journal-empty="">
          <Illustration name="compass" className="size-24" />
          <h2 className="type-h3">{filters.q ? t("emptyWords", { words: filters.q }) : t("emptyTitle")}</h2>
          <p className="type-body-md max-w-prose text-muted-foreground">{t("emptyBody")}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button type="button" className="h-11" onClick={clear}>
              {t("clear")}
            </Button>
            <Button variant="outline" className="h-11" render={<IntentLink href="/help" />} nativeButton={false}>
              {t("emptyHelp")}
            </Button>
          </div>
        </div>
      ) : null}

      {result.pages > 1 ? (
        <nav aria-label={t("pagination")} className="mt-10 flex flex-wrap items-center justify-center gap-2" data-journal-pagination="">
          <PageLink disabled={result.page === 1} href={pageHref(result.page - 1)} onGo={() => goToPage(result.page - 1)} label={t("previous")} className="journal-page-step">
            <ChevronLeft aria-hidden="true" className="size-4 rtl:-scale-x-100" />
          </PageLink>
          {Array.from({ length: result.pages }, (_, index) => index + 1).map((page) => (
            <PageLink key={page} current={page === result.page} href={pageHref(page)} onGo={() => goToPage(page)} label={t("page", { number: formatNumber(locale, page) })}>
              {formatNumber(locale, page)}
            </PageLink>
          ))}
          <PageLink disabled={result.page === result.pages} href={pageHref(result.page + 1)} onGo={() => goToPage(result.page + 1)} label={t("next")} className="journal-page-step">
            <ChevronRight aria-hidden="true" className="size-4 rtl:-scale-x-100" />
          </PageLink>
        </nav>
      ) : null}
    </div>
  )
}

/** A real link, so a page has an address and a crawler can follow it. A plain click stays on the page and writes the address itself. */
function PageLink({ href, onGo, label, current, disabled, className, children }: { href: string; onGo: () => void; label: string; current?: boolean; disabled?: boolean; className?: string; children: ReactNode }) {
  if (disabled) {
    return (
      <span aria-disabled="true" aria-label={label} role="link" className={`journal-page journal-page-off ${className ?? ""}`}>
        {children}
      </span>
    )
  }
  return (
    <a
      href={href}
      aria-label={label}
      aria-current={current ? "page" : undefined}
      className={`journal-page ${className ?? ""}`}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey) return
        event.preventDefault()
        onGo()
      }}
    >
      {children}
    </a>
  )
}
