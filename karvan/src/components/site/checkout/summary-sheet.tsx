"use client"

import { useTranslations } from "next-intl"
import type { RefObject } from "react"

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"

import { HoldClock, OrderSummary } from "./order-summary"

/** The phone's order, over the form rather than pushing it: nothing under it moves, and closing it puts focus back on the bar that opened it. On the first touch. */
export function SummarySheet({ open, onOpenChange, returnFocus }: { open: boolean; onOpenChange: (open: boolean) => void; returnFocus: RefObject<HTMLElement | null> }) {
  const t = useTranslations("checkout.summary")
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" data-summary-sheet="" className="checkout-sheet gap-0 p-4" finalFocus={returnFocus}>
        <SheetTitle className="mb-3">{t("title")}</SheetTitle>
        <SheetDescription className="sr-only">{t("sheetLead")}</SheetDescription>
        <div className="min-h-0 flex-1 overflow-y-auto" data-lenis-prevent="">
          <HoldClock />
          <div className="mt-3">
            <OrderSummary />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
