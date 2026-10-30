"use client"

import { useQueryClient } from "@tanstack/react-query"
import * as React from "react"

import { applyFormatPreferences, type FormatPreferences } from "@/lib/format"
import { queryRoot } from "@/lib/queries/client"
import { useSettings } from "@/lib/settings-store"

/**
 * Settings → General's date and number formats, applied app-wide through lib/format.ts (§9.1: one formatter). The
 * formatters read module defaults, so a change does three things:
 * - sets the defaults before anything below renders;
 * - remounts the app under a new key, so every page, chart and table formats again (nothing keeps old text);
 * - refetches the queries, whose selectors wrote some labels (insights, "since …") when they resolved.
 *
 * The server and the hydrating render use the defaults (settings live in localStorage), so there is no hydration
 * mismatch; saved formats take over right after hydration — one remount, and only when they differ from the defaults.
 */
export function FormatPreferencesProvider({ children }: { children: React.ReactNode }) {
  const { general } = useSettings()
  const preferences: FormatPreferences = { locale: general.numberFormat, dateFormat: general.dateFormat }
  const key = `${preferences.locale}|${preferences.dateFormat}`
  applyFormatPreferences(preferences)

  const client = useQueryClient()
  const applied = React.useRef(key)
  React.useEffect(() => {
    if (applied.current === key) return
    applied.current = key
    void client.invalidateQueries({ queryKey: [queryRoot] })
  }, [key, client])

  return <React.Fragment key={key}>{children}</React.Fragment>
}
