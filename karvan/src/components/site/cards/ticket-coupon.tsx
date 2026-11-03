"use client"

import { Check, Copy, Info } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useId, useRef, useState } from "react"

import { fireConfetti } from "@/components/motion/confetti"
import { useMoney } from "@/components/site/use-money"
import { useToday } from "@/lib/clock-react"
import { diffDays } from "@/lib/clock"
import { formatDay, formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

export type TicketCouponData = {
  code: string
  kind: "percent" | "fixed"
  /** Percent, or USD cents. */
  value: number
  minSpend: number
  endsAt: string
  firstBookingOnly: boolean
}

type Status = "idle" | "copied" | "failed"

/**
 * Two ways to copy, then an honest failure. `navigator.clipboard` exists only on https or localhost, so on a LAN review link it's undefined and the promise never gets to reject:
 * the old `execCommand` still works there. When both fail (a blocked permission, a policy), the card selects the code and says so, and nothing celebrates.
 */
async function copyText(text: string) {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Falls through to the older way.
  }
  try {
    const area = document.createElement("textarea")
    area.value = text
    area.setAttribute("readonly", "")
    area.style.position = "fixed"
    area.style.opacity = "0"
    document.body.append(area)
    area.select()
    const done = document.execCommand("copy")
    area.remove()
    return done
  } catch {
    return false
  }
}

const HOLD_MS = 3200

/**
 * The ticket coupon (§12 row 12). Two pieces with their own edges, not one shape with a line drawn on it, so tearing the stub off leaves a real perforated edge on both. Each edge is a
 * row of half circles cut with a mask (cards.css). A mask clips a border and leaves a 1 px ring thinning on the curves, so the outline is a `drop-shadow` on the wrapper, which follows
 * every hole. The stub's side comes from `--is-rtl`, and the tear swings from its outer corner, mirrored by `--dir`.
 */
export function TicketCoupon({ coupon, tone = "primary", className }: { coupon: TicketCouponData; tone?: "primary" | "accent" | "lapis" | "highlight"; className?: string }) {
  const locale = useLocale() as Locale
  const t = useTranslations("cards.coupon")
  const money = useMoney()
  const today = useToday()
  const [status, setStatus] = useState<Status>("idle")
  const [terms, setTerms] = useState(false)
  const stub = useRef<HTMLButtonElement>(null)
  const code = useRef<HTMLElement>(null)
  const timer = useRef<number>(undefined)
  const termsId = useId()
  const termsBox = useRef<HTMLDivElement>(null)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  useEffect(() => {
    if (!terms) return
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !termsBox.current?.contains(event.target as Node)) setTerms(false)
    }
    document.addEventListener("keydown", close)
    document.addEventListener("pointerdown", close)
    return () => {
      document.removeEventListener("keydown", close)
      document.removeEventListener("pointerdown", close)
    }
  }, [terms])

  const copy = async () => {
    window.clearTimeout(timer.current)
    if (await copyText(coupon.code)) {
      setStatus("copied")
      const box = stub.current?.getBoundingClientRect()
      if (box) void fireConfetti({ x: (box.left + box.width / 2) / innerWidth, y: (box.top + box.height / 2) / innerHeight, particleCount: 46 })
    } else {
      setStatus("failed")
      if (code.current) getSelection()?.selectAllChildren(code.current)
    }
    timer.current = window.setTimeout(() => setStatus("idle"), HOLD_MS)
  }

  const headline = coupon.kind === "percent" ? t("percentOff", { value: formatNumber(locale, coupon.value) }) : t("amountOff", { amount: money(coupon.value) })
  const daysLeft = diffDays(today, coupon.endsAt)
  const chips = [coupon.firstBookingOnly ? t("firstBooking") : t("anyBooking"), coupon.minSpend > 0 ? t("minSpend", { amount: money(coupon.minSpend) }) : t("noMinimum")]

  return (
    <div data-ticket-coupon={coupon.code} data-status={status} data-tone={tone} className={cn("ticket-coupon", className)}>
      <div className="ticket-coupon-main">
        <p className="font-display text-3xl leading-none font-(--display-weight) tracking-(--display-tracking) sm:text-[2.125rem]">{headline}</p>
        <p className="text-[0.8125rem] text-muted-foreground">{daysLeft <= 0 ? t("endsToday") : t("endsIn", { count: daysLeft })}</p>
        <ul aria-label={t("appliesTo")} className="mt-auto flex flex-wrap gap-1.5">
          {chips.map((chip) => (
            <li key={chip} className="rounded-full bg-muted px-2.5 py-0.5 text-xs whitespace-nowrap text-muted-foreground">
              {chip}
            </li>
          ))}
        </ul>
      </div>
      <button ref={stub} type="button" onClick={() => void copy()} aria-label={t("copyLabel", { code: coupon.code })} className="ticket-coupon-stub">
        <code ref={code} dir="ltr" className="font-mono text-[0.9375rem] font-semibold tracking-wider select-all sm:text-base">
          {coupon.code}
        </code>
        <span className="flex items-center gap-1.5 text-[0.8125rem] font-medium">
          <Copy aria-hidden="true" className="size-3.5" />
          {t("copy")}
        </span>
      </button>
      <div ref={termsBox} className="ticket-coupon-info">
        <button type="button" aria-label={t("termsLabel", { code: coupon.code })} aria-expanded={terms} aria-controls={terms ? termsId : undefined} onClick={() => setTerms((open) => !open)} onPointerEnter={(event) => event.pointerType === "mouse" && setTerms(true)} onPointerLeave={(event) => event.pointerType === "mouse" && setTerms(false)} className="grid size-9 place-items-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground">
          <Info aria-hidden="true" className="size-4" />
        </button>
        {terms ? (
          <div id={termsId} role="tooltip" className="ticket-coupon-terms">
            {t("terms", { date: formatDay(locale, coupon.endsAt) })}
          </div>
        ) : null}
      </div>
      <p role="status" aria-live="polite" className="ticket-coupon-status">
        {status === "copied" ? (
          <>
            <Check aria-hidden="true" className="size-4 shrink-0 text-success-text" />
            <span>{t("copied", { code: coupon.code })}</span>
          </>
        ) : status === "failed" ? (
          <span>{t("copyFailed", { code: coupon.code })}</span>
        ) : null}
      </p>
    </div>
  )
}
