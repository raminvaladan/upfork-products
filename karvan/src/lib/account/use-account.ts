"use client"

import { useQuery } from "@tanstack/react-query"
import { useLocale } from "next-intl"
import { useMemo, useSyncExternalStore } from "react"

import { useSessionReady } from "@/components/auth/route-guard"
import { overlayVersion, readOverlay, subscribeOverlay } from "@/lib/api/overlay-store"
import type { Locale } from "@/lib/i18n/locales"
import type { TripResource } from "@/lib/site/tour-page.server"
import { SARA_ID } from "@/lib/mock/ids"
import { useRoleStore } from "@/stores/shell"

import type { TripCatalog } from "./catalog"
import { accountRows, EMPTY_SLICE, type AccountRows, type AccountSlice } from "./rows"

async function json<T>(url: string): Promise<T> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} ${response.status}`)
  return (await response.json()) as T
}

export type AccountState =
  | { kind: "reading" }
  | { kind: "staff" }
  | { kind: "loading" }
  | { kind: "failed"; retry: () => void }
  | { kind: "ready"; rows: AccountRows; customerId: string }

/**
 * The signed-in traveler's rows, from the session and nothing else (DECISIONS P6a.1). Reads the session, then the demo traveler's file
 * (only for that traveler), then lays this browser's overlay on top, and does it again whenever the overlay changes: a payment, a
 * cancellation or a new traveler shows on every account page at once. An admin passes the guard and gets `staff` (P6a.2), never a
 * customer's rows.
 */
export function useAccount(): AccountState {
  const ready = useSessionReady()
  const role = useRoleStore((state) => state.role)
  const account = useRoleStore((state) => state.account)
  const traveler = role === "traveler" && account ? account : null
  const version = useSyncExternalStore(subscribeOverlay, overlayVersion, () => -1)
  const slice = useQuery({
    queryKey: ["karvan", "account", "me", traveler],
    enabled: ready && traveler !== null,
    staleTime: Infinity,
    retry: 1,
    queryFn: () => (traveler === SARA_ID ? json<AccountSlice>("/api/account/me") : Promise.resolve(EMPTY_SLICE)),
  })
  const rows = useMemo(() => (slice.data && traveler && version >= 0 ? accountRows(slice.data, readOverlay(), traveler) : null), [slice.data, traveler, version])
  if (!ready) return { kind: "reading" }
  if (role === "admin") return { kind: "staff" }
  if (slice.isError) return { kind: "failed", retry: () => void slice.refetch() }
  if (!rows || !traveler) return { kind: "loading" }
  return { kind: "ready", rows, customerId: traveler }
}

/** The public facts trips are drawn with, one file per language. */
export function useTripCatalog(enabled = true) {
  const locale = useLocale() as Locale
  return useQuery({ queryKey: ["karvan", "account", "catalog", locale], enabled, staleTime: Infinity, retry: 1, queryFn: () => json<TripCatalog>(`/api/account/${locale}/catalog`) })
}

/** A booked tour's days, stays, dates and extras (`/api/tours/<locale>/<slug>/trip`), when a trip's page or the overview's hero needs them. */
export function useTripResource(slug: string | null) {
  const locale = useLocale() as Locale
  return useQuery({
    queryKey: ["karvan", "account", "trip", locale, slug],
    enabled: slug !== null,
    staleTime: Infinity,
    retry: 1,
    queryFn: () => json<TripResource>(`/api/tours/${locale}/${slug}/trip`),
  })
}
