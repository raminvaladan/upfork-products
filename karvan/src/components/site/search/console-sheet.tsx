"use client"

import { useTranslations } from "next-intl"

import type { PanelProps } from "@/components/site/panels/open"
import { useShellData } from "@/components/site/shell-context"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"

import { usePathname } from "@/lib/i18n/navigation"
import { parseTripQuery } from "@/lib/site/trip-search"

import { TripSearchClient } from "./trip-search-console"

/** The header's compact pill opens the same console, in a sheet from the top. On /tours it starts from the search you're looking at. */
export function ConsoleSheet({ open, onOpenChange }: PanelProps) {
  const t = useTranslations("search")
  const { destinations, regions } = useShellData()
  const pathname = usePathname()
  const initial =
    pathname === "/tours" && window.location.search
      ? parseTripQuery(new URLSearchParams(window.location.search), {
          destination: (slug) => destinations.find((item) => item.slug === slug)?.name ?? null,
          region: (id) => regions.find((item) => item.id === id)?.name ?? null,
        })
      : undefined
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="top" data-search-sheet="" className="gap-1 p-3 sm:p-4">
        <SheetHeader className="p-1 pe-12">
          <SheetTitle>{t("sheetTitle")}</SheetTitle>
          <SheetDescription className="sr-only">{t("sheetDescription")}</SheetDescription>
        </SheetHeader>
        <div className="container-marketing px-0!">
          <TripSearchClient embedded initial={initial} onSearched={() => onOpenChange(false)} />
        </div>
      </SheetContent>
    </Sheet>
  )
}
