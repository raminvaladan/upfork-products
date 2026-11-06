"use client"

import { useLocale } from "next-intl"

import { useErrorId } from "@/components/system/error-id"
import { ErrorView } from "@/components/system/error-view"
import type { Locale } from "@/lib/i18n/locales"
import { useRouter } from "@/lib/i18n/navigation"

/** `/500`: the error page, shown without throwing, for the Demo Navigator and QA (DECISIONS B8). Try again reloads this route. */
export function ErrorPreview() {
  const locale = useLocale() as Locale
  const router = useRouter()
  const id = useErrorId()
  return <ErrorView id={id} onRetry={() => router.refresh()} locale={locale} preview />
}
