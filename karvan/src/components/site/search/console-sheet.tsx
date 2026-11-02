"use client"

import { useTranslations } from "next-intl"

import type { PanelProps } from "@/components/site/panels/open"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"

import { TripSearchClient } from "./trip-search-console"

/** The header's compact pill opens the same console, in a sheet from the top. */
export function ConsoleSheet({ open, onOpenChange }: PanelProps) {
  const t = useTranslations("search")
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="top" data-search-sheet="" className="gap-1 p-3 sm:p-4">
        <SheetHeader className="p-1 pe-12">
          <SheetTitle>{t("sheetTitle")}</SheetTitle>
          <SheetDescription className="sr-only">{t("sheetDescription")}</SheetDescription>
        </SheetHeader>
        <div className="container-marketing px-0!">
          <TripSearchClient embedded onSearched={() => onOpenChange(false)} />
        </div>
      </SheetContent>
    </Sheet>
  )
}
