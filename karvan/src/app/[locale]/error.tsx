"use client"

import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"

/** A plain error boundary so a thrown page never shows a blank screen. The designed one arrives in P5b. */
export default function ErrorBoundary({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("common")
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="flex max-w-md flex-col items-center gap-5">
        <h1 className="type-h1">{t("errorTitle")}</h1>
        <p className="type-body-md text-muted-foreground">{t("errorBody")}</p>
        <Button onClick={reset}>{t("retry")}</Button>
      </div>
    </main>
  )
}
