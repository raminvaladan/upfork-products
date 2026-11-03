"use client"

import { useTranslations } from "next-intl"
import type { ReactNode } from "react"

import { FailureGate } from "@/components/site/failure-gate"

/** The tour page's words on the shared failure. */
export function TourFailureGate({ children }: { children: ReactNode }) {
  const t = useTranslations("tour.error")
  return (
    <FailureGate href="/tours" labels={{ title: t("title"), body: t("body"), retry: t("retry"), link: t("allTours") }}>
      {children}
    </FailureGate>
  )
}
