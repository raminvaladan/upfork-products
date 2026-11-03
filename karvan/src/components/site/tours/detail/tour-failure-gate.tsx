"use client"

import { RotateCcw } from "lucide-react"
import { useTranslations } from "next-intl"
import { useEffect, useState, type ReactNode } from "react"

import { Illustration } from "@/components/media/illustrations"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { networkOptions } from "@/lib/api/client"

/** The Demo Navigator's error switch on the tour page: a designed failure with a way on, in place of what couldn't load. Off, this is nothing but its children. */
export function TourFailureGate({ children }: { children: ReactNode }) {
  const t = useTranslations("tour.error")
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const check = () => setFailed(networkOptions().errorRate > 0)
    check()
    window.addEventListener("karvan:network-changed", check)
    return () => window.removeEventListener("karvan:network-changed", check)
  }, [])
  if (!failed) return children
  return (
    <div
      role="alert"
      className="container-marketing flex flex-col items-center gap-4 py-24 text-center"
      data-tour-error=""
    >
      <Illustration name="tent" className="size-28" />
      <div>
        <h1 className="type-h2">{t("title")}</h1>
        <p className="type-body mx-auto mt-2 max-w-[48ch] text-muted-foreground">{t("body")}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button className="h-11 gap-2" onClick={() => setFailed(networkOptions().errorRate > 0)}>
          <RotateCcw aria-hidden="true" className="size-4" />
          {t("retry")}
        </Button>
        <Button variant="outline" className="h-11" render={<IntentLink href="/tours" />} nativeButton={false}>
          {t("allTours")}
        </Button>
      </div>
    </div>
  )
}
