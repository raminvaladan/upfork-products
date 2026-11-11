"use client"

import dynamic from "next/dynamic"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useState, useSyncExternalStore } from "react"

import { FailureGate } from "@/components/site/failure-gate"
import { hasOverlayChanges, subscribeOverlay } from "@/lib/api/overlay-store"
import type { ISODate } from "@/lib/clock"
import type { Locale } from "@/lib/i18n/locales"
import type { CheckoutState } from "@/lib/site/checkout"

import { CheckoutHeader } from "./checkout-header"
import { CheckoutProblemView } from "./checkout-problem"
import { CheckoutSkeleton } from "./checkout-skeleton"
import { TourCheckout } from "./tour-checkout"

const GiftCheckout = dynamic(() => import("./gift-checkout").then((module) => module.GiftCheckout), { ssr: false, loading: () => <CheckoutSkeleton /> })

/**
 * The state as this browser's book sees it (DECISIONS P7c.3). The server reads the seed; once the visitor has changes of their own (a booking, a
 * price, an extra or a whole tour made in the console), the same `getCheckoutState` runs here on the book with them, once, and its answer takes
 * over: the price on screen is the price `createCheckoutBooking` will write. Until it arrives a "no such tour" answer waits behind the skeleton,
 * since the tour may be one this browser made.
 */
function useLiveState(state: CheckoutState, search: string): { state: CheckoutState; waiting: boolean } {
  const dirty = useSyncExternalStore(subscribeOverlay, hasOverlayChanges, () => false)
  const locale = useLocale() as Locale
  const [live, setLive] = useState<{ search: string; state: CheckoutState } | null>(null)
  const askable = state.kind !== "gift"
  useEffect(() => {
    if (!dirty || !askable) return
    let cancelled = false
    void import("@/lib/site/checkout-state")
      .then(({ getCheckoutState }) => getCheckoutState(new URLSearchParams(search), locale))
      .then((next) => {
        if (!cancelled) setLive({ search, state: next })
      })
      .catch(() => {
        if (!cancelled) setLive({ search, state })
      })
    return () => {
      cancelled = true
    }
    // Once per page: a booking made here changes the overlay too, and the offer must not be swapped under a payment in flight.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, askable, search, locale])
  if (live?.search === search) return { state: live.state, waiting: false }
  const unknown = state.kind === "problem" && state.problem.kind === "tour"
  return { state, waiting: dirty && askable && unknown }
}

/** Which of the checkout's three pages this address is: a tour, a gift card, or a designed answer to a link that can't be booked. The Demo Navigator's error switch stops any of them. */
export function CheckoutPage({ state: served, search, seedDay, giftLines }: { state: CheckoutState; search: string; seedDay: ISODate; giftLines: Record<string, string> | null }) {
  const t = useTranslations("checkout.failure")
  const labels = { title: t("title"), body: t("body"), retry: t("retry"), link: t("link") }
  const { state, waiting } = useLiveState(served, search)
  return (
    <FailureGate href="/help" labels={labels}>
      {state.kind === "offer" ? (
        <TourCheckout offer={state.offer} search={search} seedDay={seedDay} />
      ) : state.kind === "gift" ? (
        <GiftCheckout lines={giftLines ?? {}} />
      ) : waiting ? (
        <CheckoutSkeleton />
      ) : (
        <>
          <CheckoutHeader />
          <main id="main-content" tabIndex={-1} className="checkout-main outline-hidden">
            <CheckoutProblemView problem={state.problem} />
          </main>
        </>
      )}
    </FailureGate>
  )
}
