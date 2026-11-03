"use client"

import { useTranslations } from "next-intl"
import type { RefObject } from "react"

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"

import { BookingPanel } from "./booking-panel"
import { useBookingData } from "./booking-store"

/** The same panel as the desktop's column, from the bottom edge, with its buttons pinned where a thumb is. Loads on the first reach for it. */
export function BookingSheet({
  open,
  onOpenChange,
  returnFocus,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  returnFocus: RefObject<HTMLButtonElement | null>
}) {
  const t = useTranslations("tour.booking")
  const { facts } = useBookingData()
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" data-booking-sheet="" className="booking-sheet gap-0 p-0" finalFocus={returnFocus}>
        <div className="shrink-0 border-b border-border px-4 py-3 pe-14">
          <SheetTitle className="truncate text-base">{facts.title}</SheetTitle>
          <SheetDescription className="sr-only">{t("sheetDescription")}</SheetDescription>
        </div>
        <BookingPanel variant="sheet" />
      </SheetContent>
    </Sheet>
  )
}
