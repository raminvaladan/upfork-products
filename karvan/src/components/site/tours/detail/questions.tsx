"use client"

import { MessageCirclePlus } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useSyncExternalStore } from "react"

import { readOverlay, subscribeOverlay } from "@/lib/api/overlay-store"
import type { Locale } from "@/lib/i18n/locales"

import { openTourPanel, preloadTourPanel, TourPanels } from "../listing/tour-panels"

type Asked = { id: string; tourId: string; name: string; question: string; createdAt: string }
const NONE: Asked[] = []
let cache: { source: unknown; list: Asked[] } = { source: null, list: NONE }

/** The visitor's own questions, straight from the overlay's rows: they survive a reload with no book on the page. */
function readAsked() {
  const created = readOverlay().collections.tourQuestions?.created
  if (!created) return NONE
  if (cache.source !== created) cache = { source: created, list: Object.values(created) as unknown as Asked[] }
  return cache.list
}

/** Questions from travelers (§8.3), with what you asked yourself shown as waiting: nobody's pretending to have answered it. */
export function TourQuestions({
  tourId,
  title,
  questions,
}: {
  tourId: string
  title: string
  questions: { q: string; a: string }[]
}) {
  const t = useTranslations("tour.questions")
  const locale = useLocale() as Locale
  const asked = useSyncExternalStore(subscribeOverlay, readAsked, () => NONE).filter((item) => item.tourId === tourId)
  return (
    <div data-questions="">
      <ul className="flex flex-col">
        {questions.map((item) => (
          <li key={item.q} className="question-row">
            <h3 className="text-[0.9375rem] font-medium">{item.q}</h3>
            <p className="mt-1 type-body-sm text-muted-foreground">{item.a}</p>
          </li>
        ))}
        {asked.map((item) => (
          <li key={item.id} className="question-row" data-asked={item.id}>
            <h3 className="text-[0.9375rem] font-medium">{item.question}</h3>
            <p className="mt-1 type-body-sm text-muted-foreground">{t("waiting", { name: item.name })}</p>
          </li>
        ))}
      </ul>
      <button
        type="button"
        aria-haspopup="dialog"
        data-ask-question=""
        onPointerEnter={() => preloadTourPanel("ask", locale)}
        onFocus={() => preloadTourPanel("ask", locale)}
        onClick={(event) => void openTourPanel("ask", locale, { tourId, title }, event.currentTarget)}
        className="mt-4 flex h-11 items-center gap-2 rounded-control border border-input-strong/60 px-4 text-sm font-medium transition-colors duration-150 hover:bg-muted"
      >
        <MessageCirclePlus aria-hidden="true" className="size-4 text-primary-text" />
        {t("ask")}
      </button>
      <TourPanels />
    </div>
  )
}
