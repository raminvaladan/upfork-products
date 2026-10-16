"use client"

import { useTranslations } from "next-intl"
import { ShoppingBagIcon } from "lucide-react"
import { BRAND } from "@/config/brand"

/** The template's promo button. Floats where it can't cover the composer (wide screens); remove it freely. */
export function BuyNow() {
  const t = useTranslations("shell")
  return (
    <a
      href={BRAND.buyUrl}
      target="_blank"
      rel="noreferrer"
      title={t("buyNowHint")}
      className="fixed end-5 bottom-5 z-40 hidden h-9 items-center gap-2 rounded-full bg-foreground px-4 text-sm font-medium text-background shadow-lg outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 2xl:inline-flex"
    >
      <ShoppingBagIcon className="size-4" />
      {t("buyNow")}
    </a>
  )
}
