"use client"

import dynamic from "next/dynamic"

import { FailureGate } from "@/components/site/failure-gate"
import type { ISODate } from "@/lib/clock"
import type { CheckoutState } from "@/lib/site/checkout"
import { useTranslations } from "next-intl"

import { CheckoutHeader } from "./checkout-header"
import { CheckoutProblemView } from "./checkout-problem"
import { CheckoutSkeleton } from "./checkout-skeleton"
import { TourCheckout } from "./tour-checkout"

const GiftCheckout = dynamic(() => import("./gift-checkout").then((module) => module.GiftCheckout), { ssr: false, loading: () => <CheckoutSkeleton /> })

/** Which of the checkout's three pages this address is: a tour, a gift card, or a designed answer to a link that can't be booked. The Demo Navigator's error switch stops any of them. */
export function CheckoutPage({ state, search, seedDay, giftLines }: { state: CheckoutState; search: string; seedDay: ISODate; giftLines: Record<string, string> | null }) {
  const t = useTranslations("checkout.failure")
  const labels = { title: t("title"), body: t("body"), retry: t("retry"), link: t("link") }
  return (
    <FailureGate href="/help" labels={labels}>
      {state.kind === "offer" ? (
        <TourCheckout offer={state.offer} search={search} seedDay={seedDay} />
      ) : state.kind === "gift" ? (
        <GiftCheckout lines={giftLines ?? {}} />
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
