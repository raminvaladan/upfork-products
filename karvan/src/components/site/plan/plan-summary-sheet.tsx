"use client"

import { useTranslations } from "next-intl"
import type { RefObject } from "react"

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import type { PlanAnswers } from "@/lib/site/plan-trip"

import { PlanSummary } from "./plan-summary"

/** A phone's summary: the bar in P3's dock opens this, on the first touch. */
export function PlanSummarySheet({ open, onOpenChange, returnFocus, answers, step, onGo }: { open: boolean; onOpenChange: (open: boolean) => void; returnFocus: RefObject<HTMLButtonElement | null>; answers: PlanAnswers; step: number; onGo: (target: number) => void }) {
  const t = useTranslations("plan.ui.summary")
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" data-plan-sheet="" className="plan-sheet gap-0 p-4 pe-4" finalFocus={returnFocus}>
        <SheetTitle className="sr-only">{t("title")}</SheetTitle>
        <SheetDescription className="sr-only">{t("lead")}</SheetDescription>
        <div className="overflow-y-auto" data-lenis-prevent="">
          <PlanSummary answers={answers} step={step} onGo={onGo} onNavigate={() => onOpenChange(false)} />
        </div>
      </SheetContent>
    </Sheet>
  )
}
