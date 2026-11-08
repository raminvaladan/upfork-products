"use client"

import { useLocale, useTranslations } from "next-intl"
import { toast } from "sonner"

import type { Tone } from "@/components/data-table/types"
import { useApiMutation } from "@/lib/api/hooks"
import { ApiError } from "@/lib/api/errors"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { BookingStatus } from "@/lib/schemas/commerce"
import { cn } from "@/lib/utils"

export { useStaffId } from "@/components/admin/shell/top-bar"

/** A booking status's chip colour: the same families as the dashboard's pipeline and P7a's table (LESSONS P1.19: never the selection's). */
export const STATUS_TONES: Record<BookingStatus, Tone> = { pending: "warning", confirmed: "lapis", deposit_paid: "accent", fully_paid: "success", completed: "neutral", cancelled: "destructive" }
export const PAY_TONES: Record<string, Tone> = { unpaid: "warning", partial: "accent", paid: "success", refunded: "neutral", partly_refunded: "lapis" }
export const STATUS_ORDER = ["pending", "confirmed", "deposit_paid", "fully_paid", "completed", "cancelled"] as const

/**
 * A tour's colour on the calendars, by its first style (P1.18's six chart tokens, checked under deuteranopia, protanopia and tritanopia in every
 * theme). Eight styles share six colours: beach with wellness, honeymoon with luxury (DECISIONS P7b.6). Colour is never alone: every bar names
 * its tour.
 */
export const STYLE_SLOT: Record<string, 1 | 2 | 3 | 4 | 5 | 6> = { adventure: 1, cultural: 2, beach: 3, wellness: 3, wildlife: 4, family: 5, honeymoon: 6, luxury: 6 }
export const STYLE_GROUPS = [
  { slot: 1, styles: ["adventure"] },
  { slot: 2, styles: ["cultural"] },
  { slot: 3, styles: ["beach", "wellness"] },
  { slot: 4, styles: ["wildlife"] },
  { slot: 5, styles: ["family"] },
  { slot: 6, styles: ["honeymoon", "luxury"] },
] as const
export const styleSlot = (style: string) => STYLE_SLOT[style] ?? 2

/** Up to four travelers' initials, then "+3": no picture, so no address with anyone's name in it (LESSONS P6a.7). */
export function TravelerStack({ names, seats, className }: { names: readonly string[]; seats: number; className?: string }) {
  const locale = useLocale() as Locale
  const t = useTranslations("adminBookings.list")
  const shown = names.slice(0, 4)
  const rest = seats - shown.length
  return (
    <span className={cn("ops-stack", className)} role="img" aria-label={t("travelersLabel", { named: names.length, seats })}>
      {shown.map((name, index) => (
        <span key={index} className="ops-stack-face" aria-hidden="true">
          {initials(name)}
        </span>
      ))}
      {rest > 0 ? (
        <span className="ops-stack-face is-more" aria-hidden="true">
          +{formatNumber(locale, rest)}
        </span>
      ) : null}
    </span>
  )
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()

/** What's paid of the total as a bar, with its share for a screen reader. */
export function PaidBar({ ratio, label }: { ratio: number; label: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, ratio)) * 100)
  return (
    <span className="ops-paid" role="img" aria-label={label}>
      <span className="ops-paid-track" aria-hidden="true">
        <span className="ops-paid-fill" style={{ inlineSize: `${pct}%` }} data-complete={pct === 100 ? "" : undefined} />
      </span>
    </span>
  )
}

/** The API's refusals, in the console's words. */
export function useProblem() {
  const t = useTranslations("adminBookings.problems")
  return (error: unknown) => {
    const message = error instanceof Error ? error.message : ""
    const known: [RegExp, string][] = [
      [/seats/i, "seats"],
      [/can't be booked|has left/i, "date"],
      [/reason/i, "reason"],
      [/amount|paid/i, "amount"],
      [/cancel/i, "cancelled"],
      [/Not a move by hand/i, "move"],
      [/Capacity/i, "capacity"],
      [/bookings first/i, "occupied"],
    ]
    const code = error instanceof ApiError && error.code === "network" ? "network" : (known.find(([pattern]) => pattern.test(message))?.[1] ?? "generic")
    return t(code as "generic")
  }
}

/** A write that refreshes every read when it lands, and says what went wrong in words when it doesn't. */
export function useOpsWrite<Input, Output>(write: (input: Input) => Promise<Output>, done?: (output: Output, input: Input) => void) {
  const problem = useProblem()
  const mutation = useApiMutation(write)
  return {
    ...mutation,
    run: (input: Input) =>
      mutation.mutateAsync(input).then(
        (output) => {
          done?.(output, input)
          return output
        },
        (error: unknown) => {
          toast.error(problem(error))
          throw error
        },
      ),
  }
}
