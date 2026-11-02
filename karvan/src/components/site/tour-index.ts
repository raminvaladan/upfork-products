"use client"

import { useQuery } from "@tanstack/react-query"
import { useLocale } from "next-intl"

import type { Locale } from "@/lib/i18n/locales"
import type { TourIndex } from "@/lib/site/shell-data"

/**
 * The tour index on intent: `enabled: open`. 48 tours, 30 help articles and 18 posts as one static file per language, far lighter than
 * the book, which the palette, the wishlist and the compare tray don't need (figures in DECISIONS P3.2). Its own file, because
 * `useQuery` is several KB that nothing in the first load should carry.
 */
export function useTourIndex({ enabled }: { enabled: boolean }) {
  const locale = useLocale() as Locale
  return useQuery({
    queryKey: ["karvan", "shell", "index", locale],
    enabled,
    staleTime: Infinity,
    queryFn: async () => {
      const response = await fetch(`/api/shell/${locale}/index`)
      if (!response.ok) throw new Error(`index ${response.status}`)
      return (await response.json()) as TourIndex
    },
  })
}
