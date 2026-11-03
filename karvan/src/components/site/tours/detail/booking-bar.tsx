"use client"

import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"

import { useCurrency } from "@/components/site/use-money"
import { formatMoney } from "@/lib/currency"
import { formatDayRange } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"

import { useBookingData, useBookingQuote } from "./booking-store"

const BookingSheet = dynamic(() => import("./booking-sheet").then((module) => module.BookingSheet), { ssr: false })

const noSubscribe = () => () => undefined
const findSlot = () => document.getElementById("dock-page-bar")
const noSlot = () => null

/**
 * The phone's way in: a bar inside P3's dock (`.dock-bar`), so it stacks with the tray, the consent card and the corner buttons and lands on none of them. The dock measures it. The sheet's
 * code arrives on the first touch of the button, or when a Select in the dates table asks.
 */
export function BookingBar() {
  const t = useTranslations("tour.booking")
  const locale = useLocale() as Locale
  const currency = useCurrency()
  const { departures } = useBookingData()
  const { departure, price } = useBookingQuote()
  const slot = useSyncExternalStore(noSubscribe, findSlot, noSlot)
  const [wanted, setWanted] = useState(false)
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const opened = () => {
      if (matchMedia("(min-width: 64rem)").matches) return
      setWanted(true)
      setOpen(true)
    }
    window.addEventListener("karvan:open-booking", opened)
    return () => window.removeEventListener("karvan:open-booking", opened)
  }, [])

  const soldOut = departures.every((item) => item.seats === 0)
  return (
    <>
      {slot
        ? createPortal(
            <div className="booking-bar glass" data-booking-bar="">
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-semibold" data-bar-price={price?.totalCents}>
                  {price
                    ? formatMoney(locale, price.totalCents, { currency, compact: currency === "IRT" })
                    : t("noDeparture")}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {departure ? formatDayRange(locale, departure.start, departure.end, "dayMonth") : t("allFullShort")}
                </p>
              </div>
              <button
                ref={button}
                type="button"
                aria-haspopup="dialog"
                data-open-booking=""
                onPointerEnter={() => setWanted(true)}
                onFocus={() => setWanted(true)}
                onClick={() => {
                  setWanted(true)
                  setOpen(true)
                }}
                className="h-12 shrink-0 rounded-control bg-primary px-5 text-sm font-semibold text-primary-foreground"
              >
                {soldOut ? t("seeOptions") : t("barReserve")}
              </button>
            </div>,
            slot,
          )
        : null}
      {wanted ? <BookingSheet open={open} onOpenChange={setOpen} returnFocus={button} /> : null}
    </>
  )
}
