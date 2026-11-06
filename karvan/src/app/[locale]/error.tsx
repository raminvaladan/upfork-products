"use client"

import { useLocale, useTranslations } from "next-intl"
import { lazy, Suspense, useEffect } from "react"

import { useErrorId } from "@/components/system/error-id"
import type { Locale } from "@/lib/i18n/locales"

import "@/styles/system.css"

/**
 * The designed error page arrives when an error does: an error boundary is part of every page's first load, and the full view (photograph,
 * logo, copy button) would add about 3 KB gzipped to each (shell.spec's budget). While it loads, or if it can't, the sentence and Try again.
 */
const ErrorView = lazy(() => import("@/components/system/error-view").then((module) => ({ default: module.ErrorView })))

function Plain({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations("common.error")
  return (
    <main id="main-content" className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="flex max-w-md flex-col items-center gap-4">
        <h1 className="type-h2">{t("title")}</h1>
        <button type="button" onClick={onRetry} className="h-11 rounded-control bg-primary px-5 text-sm font-medium text-primary-foreground">
          {t("retry")}
        </button>
      </div>
    </main>
  )
}

/** A thrown page lands here (§8.17): the designed answer, with an id that's also in the console for whoever reads the logs. */
export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const locale = useLocale() as Locale
  const id = useErrorId(error.digest)
  useEffect(() => {
    if (id !== "–––") console.error(`[${id}]`, error)
  }, [error, id])
  return (
    <Suspense fallback={<Plain onRetry={reset} />}>
      <ErrorView id={id} onRetry={reset} locale={locale} />
    </Suspense>
  )
}
