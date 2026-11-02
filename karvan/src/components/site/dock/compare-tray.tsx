"use client"

import { ChevronDown, GitCompareArrows, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"

import { KarvanImage } from "@/components/media/karvan-image"
import { IntentLink } from "@/components/site/intent-link"
import { useTourIndex } from "@/components/site/tour-index"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"
import { COMPARE_LIMIT, useCompareStore } from "@/stores/shell"

/** Up to three tours, rising from the bottom (§7.6). The store keeps ids; names and photos come from the tour index when it opens. */
export function CompareTray() {
  const t = useTranslations("dock.compare")
  const locale = useLocale() as Locale
  const { ids, trayOpen, remove, clear, setTrayOpen } = useCompareStore()
  const { data } = useTourIndex({ enabled: ids.length > 0 && trayOpen })

  if (!trayOpen) {
    return (
      <div className="flex justify-center pb-3">
        <button type="button" onClick={() => setTrayOpen(true)} className="glass dock-slide flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium shadow-lg">
          <GitCompareArrows aria-hidden="true" className="size-4 text-primary-text" />
          {t("collapsed", { count: formatNumber(locale, ids.length), total: formatNumber(locale, COMPARE_LIMIT) })}
        </button>
      </div>
    )
  }

  return (
    <section aria-label={t("label")} data-compare-tray="" className="dock-slide mx-3 mb-3 rounded-card border bg-popover p-3 text-popover-foreground shadow-xl md:mx-0">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{t("title", { count: formatNumber(locale, ids.length), total: formatNumber(locale, COMPARE_LIMIT) })}</h2>
        <div className="flex items-center gap-0.5">
          <button type="button" onClick={clear} className="flex h-11 items-center rounded-control px-2.5 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:bg-muted">
            {t("clear")}
          </button>
          <button type="button" aria-label={t("collapse")} onClick={() => setTrayOpen(false)} className="grid size-11 place-items-center rounded-control transition-colors duration-150 hover:bg-muted">
            <ChevronDown aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>
      <div className="flex items-stretch gap-2.5 max-sm:flex-col">
        <ul className="grid min-w-0 flex-1 grid-cols-3 gap-2">
          {Array.from({ length: COMPARE_LIMIT }, (_, slot) => {
            const id = ids[slot]
            const tour = id ? data?.tours.find((item) => item.id === id) : undefined
            if (!id) {
              return (
                <li key={`empty-${slot}`} className="grid min-h-16 place-items-center rounded-control border border-dashed p-2 text-center text-xs text-muted-foreground">
                  {t("addAnother")}
                </li>
              )
            }
            return (
              <li key={id} className="relative flex min-h-16 min-w-0 flex-col gap-1.5">
                {tour ? (
                  <>
                    <KarvanImage id={tour.photoId} alt="" sizes="160px" ratio="16 / 9" className="rounded-control" />
                    <span className="line-clamp-2 text-xs leading-snug font-medium">{tour.title}</span>
                  </>
                ) : (
                  <Skeleton className="aspect-video w-full rounded-control" />
                )}
                <button type="button" aria-label={t("remove", { name: tour?.title ?? "" })} onClick={() => remove(id)} className="absolute end-1 top-1 grid size-6 place-items-center rounded-full bg-night/70 text-night-foreground transition-colors duration-150 hover:bg-night pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5">
                  <X aria-hidden="true" className="size-3.5" />
                </button>
              </li>
            )
          })}
        </ul>
        <IntentLink href={`/compare?tours=${ids.join(",")}`} className={cn(buttonVariants(), "shrink-0 self-center max-sm:w-full", ids.length < 2 && "pointer-events-none opacity-50")} aria-disabled={ids.length < 2 || undefined} tabIndex={ids.length < 2 ? -1 : undefined}>
          {t("compare")}
        </IntentLink>
      </div>
    </section>
  )
}
