"use client"

import { ArrowPrev } from "@/components/icons/directional"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useState } from "react"

import { readDraft } from "@/components/forms/autosave"
import { TourPageContent, type TourRich, type TourWords } from "@/components/site/tours/detail/tour-page-content"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { hrefFor, routeById } from "@/config/routes"
import { catalogOpsApi, loadPhotoLibrary } from "@/lib/api/catalog-ops"
import type { Locale } from "@/lib/i18n/locales"
import { loadTourPage } from "@/lib/site/tour-page-data"
import type { TourPageData } from "@/lib/site/tour-page"

import { builderKey } from "./builder/keys"
import { toInput, type BuilderValues } from "./builder/values"

type State = { kind: "loading" } | { kind: "missing" } | { kind: "failed" } | { kind: "ready"; data: TourPageData; draft: boolean }

/**
 * The console's "Preview on site" (§10.7 step 8, DECISIONS P7c.6). The server can't see this browser's book, so the draft is drawn here: the
 * builder's draft as it stands (or the saved tour), put into the live book written nowhere, assembled by the tour page's own `loadTourPage`
 * and drawn by its own `TourPageContent`. Admin-only and never indexed; nothing here is on the site.
 */
export function TourPreviewPage({ id }: { id: string }) {
  const t = useTranslations("adminCatalog.preview")
  const tt = useTranslations("tour")
  const tf = useTranslations("tours.filters")
  const locale = useLocale() as Locale
  const [state, setState] = useState<State>({ kind: "loading" })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let cancelled = false
    const selfId = id === "new" ? null : id
    const run = async () => {
      const draft = readDraft(builderKey(selfId))?.values as BuilderValues | undefined
      const library = await loadPhotoLibrary().catch(() => [])
      const alt = (photo: string, lang: Locale) => library.find((item) => item.id === photo)?.alt[lang] ?? ""
      let detail
      if (draft) {
        const [base, source] = await Promise.all([catalogOpsApi.builderBase(), selfId ? catalogOpsApi.tour(selfId) : Promise.resolve(null)])
        const plan = draft.plan.on && draft.plan.weekdays.length ? { rule: { weekdays: draft.plan.weekdays, from: draft.plan.from, to: draft.plan.to, every: draft.plan.every as 1 | 2 | 3 | 4 }, capacity: draft.maxGroup, guideId: draft.plan.guideId || null, priceCents: null } : null
        detail = await catalogOpsApi.previewDraft(selfId, toInput(draft, base, source), plan)
      } else if (selfId) detail = await catalogOpsApi.previewDetail(selfId)
      else detail = null
      const data = await loadTourPage(detail ?? null, locale, { alt })
      if (cancelled) return
      setState(data ? { kind: "ready", data, draft: Boolean(draft) } : { kind: "missing" })
    }
    run().catch(() => {
      if (!cancelled) setState({ kind: "failed" })
    })
    return () => {
      cancelled = true
    }
  }, [id, locale, attempt])
  const back = id === "new" ? hrefFor(routeById("admin.tours.new")) : hrefFor(routeById("admin.tours.edit"), { params: { id } })
  return (
    <div className="tour-preview" data-tour-preview={state.kind}>
      <div className="preview-bar" role="region" aria-label={t("label")}>
        <div className="preview-bar-inner">
          <p className="min-w-0 flex-1 text-[0.8125rem]">
            <span className="preview-chip">{t("chip")}</span>
            <span className="ms-2">{state.kind === "ready" ? t(state.draft ? "draftLine" : "savedLine") : t("loadingLine")}</span>
          </p>
          <Button size="sm" variant="outline" render={<IntentLink href={back as never} />} nativeButton={false} data-preview-back="">
            <ArrowPrev aria-hidden="true" className="size-4" />
            {t("back")}
          </Button>
        </div>
      </div>
      {state.kind === "loading" ? (
        <div className="container-marketing grid gap-4 py-8" aria-hidden="true">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="aspect-[16/7] w-full rounded-card" />
        </div>
      ) : state.kind === "ready" ? (
        <main id="main-content" tabIndex={-1} className="site-main outline-hidden">
          <TourPageContent data={state.data} locale={locale} t={tt as unknown as TourRich} f={tf as unknown as TourWords} preview />
        </main>
      ) : (
        <div className="container-marketing py-16">
          <div className="dt-state" role={state.kind === "failed" ? "alert" : "status"} data-preview-state={state.kind}>
            <p className="text-sm font-semibold">{t(`${state.kind}Title`)}</p>
            <p className="max-w-sm text-[0.8125rem] text-muted-foreground">{t(`${state.kind}Body`)}</p>
            {state.kind === "failed" ? (
              <Button size="sm" variant="outline" onClick={() => setAttempt(attempt + 1)}>
                {t("retry")}
              </Button>
            ) : (
              <Button size="sm" render={<IntentLink href={back as never} />} nativeButton={false}>
                {t("back")}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
