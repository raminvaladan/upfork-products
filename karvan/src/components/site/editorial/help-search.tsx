"use client"

import { ArrowUpRight, Search, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useMemo, useRef, useState } from "react"

import { IntentLink } from "@/components/site/intent-link"
import { Skeleton } from "@/components/ui/skeleton"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { LocalizedText } from "@/lib/schemas/common"
import { foldText, searchRows } from "@/lib/site/text-search"

type IndexRow = { slug: string; category: string; title: LocalizedText; summary: LocalizedText; text: string }
type Status = "idle" | "loading" | "ready" | "failed"

let index: Promise<IndexRow[]> | null = null

/** One file, asked for once, the first time someone reaches for the box. A failure forgets itself, so the next try asks again. */
function loadIndex() {
  if (!index) {
    index = fetch("/api/help").then((response) => {
      if (!response.ok) throw new Error(`help index ${response.status}`)
      return response.json() as Promise<IndexRow[]>
    })
    index.catch(() => {
      index = null
    })
  }
  return index
}

/**
 * The hero's search: the first thing on the page, narrowing the 30 articles as you type, in either language. It doesn't fetch on mount: the index arrives on focus or on a pointer coming near. Words are folded the same way on both sides (`foldText`), so ی/ي, ک/ك, a half-space and
 * Persian or Latin digits can't lose a match. What's typed stays here and never reaches the address: a search box's words can be someone's own business.
 */
export function HelpSearch() {
  const t = useTranslations("help.ui")
  const locale = useLocale() as Locale
  const [query, setQuery] = useState("")
  const [rows, setRows] = useState<IndexRow[] | null>(null)
  const [status, setStatus] = useState<Status>("idle")
  const input = useRef<HTMLInputElement>(null)

  const ask = () => {
    if (rows || status === "loading") return
    setStatus("loading")
    loadIndex().then(
      (loaded) => {
        setRows(loaded)
        setStatus("ready")
      },
      () => setStatus("failed"),
    )
  }

  const words = foldText(query)
  const results = useMemo(() => {
    if (!rows || !words) return []
    const prepared = rows.map((row) => ({ ...row, title: row.title[locale], summary: row.summary[locale], text: `${foldText(`${row.title.en} ${row.title.fa} ${row.summary.en} ${row.summary.fa}`)} ${row.text}` }))
    return searchRows(prepared, words, 8)
  }, [rows, words, locale])

  return (
    <div className="help-search" data-help-search="" onPointerEnter={ask}>
      <div className="relative">
        <Search aria-hidden="true" className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
        <input
          ref={input}
          type="search"
          value={query}
          data-help-input=""
          autoComplete="off"
          aria-label={t("search")}
          aria-controls="help-results"
          placeholder={t("searchPlaceholder")}
          onFocus={ask}
          onChange={(event) => {
            ask()
            setQuery(event.target.value)
          }}
          className="h-14 w-full rounded-card border border-input bg-card ps-12 pe-12 text-base shadow-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        {query ? (
          <button
            type="button"
            aria-label={t("clear")}
            onClick={() => {
              setQuery("")
              input.current?.focus()
            }}
            className="absolute end-2 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        ) : null}
      </div>
      <div id="help-results" className="help-results" data-help-results="">
        {status === "failed" && words ? (
          <p role="alert" className="p-4 text-sm" data-help-failed="">
            {t("failed")}{" "}
            <button type="button" className="min-h-11 font-medium text-primary-text underline underline-offset-2" onClick={ask}>
              {t("retry")}
            </button>
          </p>
        ) : !words ? null : !rows ? (
          <div className="flex flex-col gap-2 p-3" aria-hidden="true">
            <Skeleton className="h-14 rounded-control" />
            <Skeleton className="h-14 rounded-control" />
          </div>
        ) : results.length === 0 ? (
          <div className="p-4 text-sm" data-help-empty="">
            <p className="font-medium">{t("noResults", { words: query.trim() })}</p>
            <p className="mt-1 text-muted-foreground">
              {t("noResultsBody")}{" "}
              <IntentLink href="/contact" className="font-medium text-primary-text underline underline-offset-2">
                {t("noResultsLink")}
              </IntentLink>
            </p>
          </div>
        ) : (
          <ul>
            {results.map((row) => (
              <li key={row.slug}>
                <IntentLink href={`/help/${row.category}/${row.slug}`} data-help-result={row.slug} className="help-result">
                  <span className="min-w-0">
                    <span className="block font-medium">{row.title}</span>
                    <span className="block text-sm text-muted-foreground">{row.summary}</span>
                  </span>
                  <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground rtl:-scale-x-100" />
                </IntentLink>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {words && rows ? t("resultsCount", { count: results.length, shown: formatNumber(locale, results.length) }) : ""}
      </p>
    </div>
  )
}
