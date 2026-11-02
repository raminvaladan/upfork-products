"use client"

import { GitCompareArrows } from "lucide-react"
import { useTranslations } from "next-intl"
import { toast } from "sonner"

import { HeartButton } from "@/components/motion/heart-button"
import { Button } from "@/components/ui/button"
import { COMPARE_LIMIT, useCompareStore, useWishlistStore } from "@/stores/shell"

/** The heart on a tour card or page (P4a, P4b): saves the id, pops with particles, and the header's badge follows. */
export function SaveTourButton({ tourId, name, className }: { tourId: string; name: string; className?: string }) {
  const t = useTranslations("shell.tour")
  const saved = useWishlistStore((state) => state.ids.includes(tourId))
  const toggle = useWishlistStore((state) => state.toggle)
  return <HeartButton saved={saved} label={t(saved ? "unsave" : "save", { name })} onSavedChange={() => toggle(tourId)} className={className} />
}

/** Adds a tour to the compare tray (§7.6). The fourth one is refused out loud, not silently. */
export function CompareTourButton({ tourId, name, className }: { tourId: string; name: string; className?: string }) {
  const t = useTranslations("shell.tour")
  const on = useCompareStore((state) => state.ids.includes(tourId))
  const toggle = useCompareStore((state) => state.toggle)
  return (
    <Button
      variant="outline"
      size="sm"
      aria-pressed={on}
      aria-label={t(on ? "removeCompare" : "addCompare", { name })}
      className={className}
      onClick={() => {
        if (toggle(tourId) === "full") toast.info(t("compareFull", { limit: COMPARE_LIMIT }))
      }}
    >
      <GitCompareArrows aria-hidden="true" />
      {t("compare")}
    </Button>
  )
}
