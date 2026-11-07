"use client"

import { Compass } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useState, type ComponentType, type RefObject } from "react"

import { createLoader, LazyIntl, type Loaded } from "@/components/site/lazy"
import { openPanel, preloadPanel } from "@/components/site/panels/open"
import type { Locale } from "@/lib/i18n/locales"
import { useConsentStore } from "@/stores/shell"

const consentLoader = createLoader("dock", () => import("./cookie-consent").then((module) => module.CookieConsent as ComponentType))

/** Loads a dock part only once it has something to show. Most visits never pay for the tray; a return visit never pays for consent. */
export function useLazyPart<C>(loader: ReturnType<typeof createLoader<C>>, wanted: boolean) {
  const locale = useLocale() as Locale
  const [loaded, setLoaded] = useState<Loaded<C> | undefined>(() => loader.peek(locale))
  useEffect(() => {
    if (!wanted || loader.peek(locale)) return
    let cancelled = false
    void loader
      .load(locale)
      .then((value) => {
        if (!cancelled) setLoaded(value)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [loader, locale, wanted])
  return wanted ? loaded : undefined
}

/**
 * After the load event and a moment's quiet, not a fixed time after the dock wakes: on a slow phone the page's own bar reaches the dock later than that, under a card that's already there, and carries
 * it up 70 px as the visitor reaches for it (docs/LESSONS.md, P5a.25).
 */
function whenSettled(done: () => void) {
  const later = window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 200))
  const cancel = window.cancelIdleCallback ?? window.clearTimeout
  let timer = 0
  let idle = 0
  const begin = () => {
    timer = window.setTimeout(() => {
      idle = later(done, { timeout: 2500 })
    }, 1200)
  }
  if (document.readyState === "complete") begin()
  else window.addEventListener("load", begin, { once: true })
  return () => {
    window.removeEventListener("load", begin)
    window.clearTimeout(timer)
    cancel(idle)
  }
}

export function ConsentSlot() {
  const decided = useConsentStore((state) => state.decided)
  // Not during the first paint: it waits until the page is settled, and it never moves the page, because the dock floats.
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    const ready = () => setSettled(true)
    if (useConsentStore.persist.hasHydrated()) return whenSettled(ready)
    let stop: (() => void) | undefined
    const unsubscribe = useConsentStore.persist.onFinishHydration(() => {
      stop = whenSettled(ready)
    })
    return () => {
      unsubscribe()
      stop?.()
    }
  }, [])
  const part = useLazyPart(consentLoader, settled && !decided)
  if (!part) return null
  return (
    <LazyIntl messages={part.messages}>
      <part.Component />
    </LazyIntl>
  )
}

export function DemoPill() {
  const t = useTranslations("shell.dock")
  const locale = useLocale() as Locale
  return (
    <button
      type="button"
      data-demo-trigger=""
      aria-haspopup="dialog"
      className="glass flex h-11 items-center gap-2 rounded-full ps-3.5 pe-4 text-sm font-medium shadow-lg"
      onPointerEnter={() => preloadPanel("demo", locale)}
      onFocus={() => preloadPanel("demo", locale)}
      onClick={() => void openPanel("demo", locale)}
    >
      <Compass aria-hidden="true" className="size-4 text-primary-text" />
      {t("demo")}
    </button>
  )
}

/** Measures what floats, into `--dock-lift` for the corner buttons and `--dock-h` for the footer and the toasts. */
export function useDockMeasure(dock: RefObject<HTMLDivElement | null>, column: RefObject<HTMLDivElement | null>, corners: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const root = document.documentElement
    const wide = matchMedia("(min-width: 48rem)")
    const measure = () => {
      if (!column.current || !corners.current) return
      const stacked = wide.matches ? 0 : column.current.offsetHeight
      const beside = wide.matches ? Math.max(column.current.offsetHeight, ...[...column.current.querySelectorAll<HTMLElement>("[data-cookie-consent]")].map((card) => card.offsetHeight + 72)) : 0
      // The corners already stand on the tab bar's height in CSS (`--dock-base`, shell.css): lift them by the rest of the column only.
      const base = wide.matches ? 0 : Number.parseFloat(getComputedStyle(corners.current).insetBlockEnd) || 0
      root.style.setProperty("--dock-lift", `${stacked - base}px`)
      root.style.setProperty("--dock-h", `${Math.ceil(Math.max(beside, stacked + corners.current.offsetHeight))}px`)
    }
    const observer = new ResizeObserver(measure)
    if (column.current) {
      observer.observe(column.current)
      // The consent card sits outside the column's flow from 768 up, so it has to be watched on its own.
      for (const slot of column.current.children) observer.observe(slot)
    }
    if (corners.current) observer.observe(corners.current)
    wide.addEventListener("change", measure)
    dock.current?.setAttribute("data-ready", "")
    return () => {
      observer.disconnect()
      wide.removeEventListener("change", measure)
      root.style.removeProperty("--dock-lift")
      root.style.removeProperty("--dock-h")
    }
  }, [dock, column, corners])
}
