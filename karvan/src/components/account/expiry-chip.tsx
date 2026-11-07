import { AlertTriangle } from "lucide-react"
import type { ReactNode } from "react"

import { addDays, addMonths, type ISODate } from "@/lib/clock"
import { EXPIRY_WARN_MONTHS, passportWarning } from "@/lib/site/checkout"
import { cn } from "@/lib/utils"

export type ExpiryState = "ok" | "short" | "expired" | "none"

/**
 * How a passport or a document stands, by the one rule (DECISIONS P6a.9): expired on or before today; "short" when it ends before six
 * months after the next trip's end, or with no trip ahead, within six months of today; a document that doesn't end is "none". A visa
 * or a certificate isn't held to the passport's six months: it's "short" within 30 days.
 */
export function expiryState(expiry: ISODate | null, today: ISODate, kind: "passport" | "document", tripEnd: ISODate | null = null): ExpiryState {
  if (expiry === null) return "none"
  if (expiry <= today) return "expired"
  if (kind === "document") return expiry <= addDays(today, 30) ? "short" : "ok"
  if (tripEnd) return passportWarning(expiry, today, tripEnd) ? "short" : "ok"
  return expiry < addMonths(today, EXPIRY_WARN_MONTHS) ? "short" : "ok"
}

/** The chip a trip's travelers and the vault both show (P6a's, shared since P6b). */
export function ExpiryChip({ state, children, ...data }: { state: ExpiryState; children: ReactNode } & { [key: `data-${string}`]: string | undefined }) {
  return (
    <span className={cn("account-chip", state === "ok" || state === "none" ? "bg-success-soft text-success-text" : state === "short" ? "bg-warning-soft text-warning-text" : "bg-destructive-soft text-destructive-text")} {...data}>
      {state === "short" || state === "expired" ? <AlertTriangle aria-hidden="true" className="size-3.5" /> : null}
      {children}
    </span>
  )
}
