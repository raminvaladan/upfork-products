"use client"

import { ChevronLeft, ChevronRight, Search } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"

import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { foldText } from "@/lib/site/text-search"
import { useUrlFilters } from "@/lib/site/use-url-filters"

export const CREDITS_PAGE_SIZE = 24
const KEYS = ["family", "q", "page"] as const

/**
 * Over the server's list, which holds every credit as HTML so the licence's obligation is met with script off and for a crawler too. A row off this page is `hidden`, and a hidden lazy picture isn't fetched, so a load is at most 24 thumbnails however long the list is. Stylesheet: `.credit-row:nth-child(n+25)` keeps the first paint to the first page, with a `<noscript>` undoing it.
 */
export function CreditsFilter({ families, total, children }: { families: readonly { id: string; label: string; count: number }[]; total: number; children: ReactNode }) {
  const t = useTranslations("credits.ui")
  const locale = useLocale() as Locale
  const [filters, set] = useUrlFilters(KEYS, { family: null, q: null, page: null })
  const [typed, setTyped] = useState("")
  const box = useRef<HTMLDivElement>(null)
  const top = useRef<HTMLDivElement>(null)
  const [rows, setRows] = useState<{ key: string; family: string; text: string }[]>([])

  useEffect(() => {
    const found = [...(box.current?.querySelectorAll<HTMLElement>("[data-credit]") ?? [])].map((el) => ({ key: el.dataset.credit ?? "", family: el.dataset.family ?? "", text: foldText(el.textContent ?? "") }))
    queueMicrotask(() => {
      setRows(found)
      setTyped(new URLSearchParams(window.location.search).get("q") ?? "")
    })
  }, [])

  const words = foldText(filters.q ?? "")
    .split(" ")
    .filter(Boolean)
  const matches = useMemo(() => rows.filter((row) => (!filters.family || row.family === filters.family) && words.every((word) => row.text.includes(word))), [rows, filters.family, words])
  const pages = Math.max(1, Math.ceil(matches.length / CREDITS_PAGE_SIZE))
  const page = Math.min(pages, Math.max(1, Number.parseInt(filters.page ?? "1", 10) || 1))

  useEffect(() => {
    if (rows.length === 0) return
    const shown = new Set(matches.slice((page - 1) * CREDITS_PAGE_SIZE, page * CREDITS_PAGE_SIZE).map((row) => row.key))
    for (const el of box.current?.querySelectorAll<HTMLElement>("[data-credit]") ?? []) el.hidden = !shown.has(el.dataset.credit ?? "")
    box.current?.setAttribute("data-paged", "")
  }, [rows, matches, page])

  const go = (next: number) => {
    set({ page: next === 1 ? null : String(next) })
    top.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
  }
  return (
    <div data-credits-filter="">
      <div ref={top} className="journal-controls">
        <div className="relative min-w-0 flex-[1_1_18rem]">
          <Search aria-hidden="true" className="pointer-events-none absolute start-3.5 top-1/2 size-[1.125rem] -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={typed}
            data-credits-search=""
            aria-label={t("search")}
            placeholder={t("searchPlaceholder")}
            onChange={(event) => {
              setTyped(event.target.value)
              set({ q: event.target.value.trim() || null, page: null }, "replace")
            }}
            className="h-12 w-full rounded-control border border-input bg-card ps-11 pe-4 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </div>
      </div>
      <div role="group" aria-label={t("families")} className="mt-3 flex flex-wrap gap-2" data-credits-families="">
        <button type="button" aria-pressed={!filters.family} className="filter-chip" onClick={() => set({ family: null, page: null })}>
          {t("all", { count: formatNumber(locale, total) })}
        </button>
        {families.map((family) => (
          <button key={family.id} type="button" aria-pressed={filters.family === family.id} data-family={family.id} className="filter-chip gap-1.5" onClick={() => set({ family: filters.family === family.id ? null : family.id, page: null })}>
            <bdi>{family.label}</bdi> <span className="opacity-75">{formatNumber(locale, family.count)}</span>
          </button>
        ))}
      </div>
      <p role="status" aria-live="polite" className="mt-4 min-h-6 text-sm text-muted-foreground" data-credits-count="">
        {rows.length > 0 ? t("count", { count: matches.length, shown: formatNumber(locale, matches.length) }) : " "}
      </p>
      <div ref={box} className="mt-2">
        {children}
      </div>
      {rows.length > 0 && matches.length === 0 ? (
        <p className="py-10 text-center" data-credits-empty="">
          {t("empty")}
        </p>
      ) : null}
      {pages > 1 ? (
        <nav aria-label={t("pagination")} className="mt-8 flex items-center justify-center gap-3" data-credits-pagination="">
          <button type="button" className="journal-page journal-page-step" aria-label={t("previous")} disabled={page === 1} onClick={() => go(page - 1)}>
            <ChevronLeft aria-hidden="true" className="size-4 rtl:-scale-x-100" />
          </button>
          <span className="text-sm" data-credits-at={page}>
            {t("pageOf", { page: formatNumber(locale, page), pages: formatNumber(locale, pages) })}
          </span>
          <button type="button" className="journal-page journal-page-step" aria-label={t("next")} disabled={page === pages} onClick={() => go(page + 1)}>
            <ChevronRight aria-hidden="true" className="size-4 rtl:-scale-x-100" />
          </button>
        </nav>
      ) : null}
    </div>
  )
}

