"use client"

import { Check, FileDown, RefreshCw, Wifi, WifiOff } from "lucide-react"
import { useTranslations } from "next-intl"
import { useEffect, useId, useState, useSyncExternalStore } from "react"

import { Countdown } from "@/components/site/deals/countdown"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { isEmail, readTyped } from "@/lib/digits"
import { nowMs } from "@/lib/clock"

/**
 * When maintenance ends, on a whole hour, for the demo: two hours after the hour that has just begun, read on the visitor's own clock once
 * the page is awake (DECISIONS P5b.13). A real site sets `NEXT_PUBLIC_MAINTENANCE_UNTIL`, and that moment is used as it is.
 */
export function useMaintenanceEnd(): string | null {
  const [end, setEnd] = useState<string | null>(null)
  useEffect(() => {
    const configured = process.env.NEXT_PUBLIC_MAINTENANCE_UNTIL
    const hour = 3_600_000
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the visitor's clock exists only once the page is awake
    setEnd(configured && !Number.isNaN(Date.parse(configured)) ? configured : new Date(Math.floor(nowMs() / hour) * hour + 2 * hour).toISOString())
  }, [])
  return end
}

export function MaintenanceCountdown({ label, ended }: { label: string; ended: string }) {
  const end = useMaintenanceEnd()
  return <Countdown to={end} label={label} ended={ended} units={["hours", "minutes", "seconds"]} className="system-countdown" />
}

/** "Tell me when it's back": an address and one press. The demo sends nothing and says so. */
export function NotifyForm() {
  const t = useTranslations("system.maintenance.notify")
  const id = useId()
  const [email, setEmail] = useState("")
  const [problem, setProblem] = useState(false)
  const [done, setDone] = useState(false)
  if (done)
    return (
      <p role="status" className="auth-done flex items-start gap-2 text-sm" data-notify-done="">
        <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <span>{t("done")}</span>
      </p>
    )
  return (
    <form
      noValidate
      className="flex flex-col gap-2"
      data-notify-form=""
      onSubmit={(event) => {
        event.preventDefault()
        const value = readTyped(email).trim()
        if (!isEmail(value)) {
          setProblem(true)
          document.getElementById(`${id}-email`)?.focus()
          return
        }
        setDone(true)
      }}
    >
      <label htmlFor={`${id}-email`} className="checkout-label">
        {t("label")}
      </label>
      <div className="flex gap-2 max-sm:flex-col">
        <Input
          id={`${id}-email`}
          type="email"
          dir="ltr"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            setProblem(false)
          }}
          placeholder={t("placeholder")}
          aria-invalid={problem || undefined}
          aria-describedby={problem ? `${id}-error` : `${id}-hint`}
          className="checkout-ltr h-11 flex-1"
        />
        <Button type="submit" className="h-11">
          {t("submit")}
        </Button>
      </div>
      {problem ? (
        <p id={`${id}-error`} className="checkout-error">
          {t("problem")}
        </p>
      ) : (
        <p id={`${id}-hint`} className="checkout-hint">
          {t("hint")}
        </p>
      )}
    </form>
  )
}

const onlineSubscribe = (listener: () => void) => {
  window.addEventListener("online", listener)
  window.addEventListener("offline", listener)
  return () => {
    window.removeEventListener("online", listener)
    window.removeEventListener("offline", listener)
  }
}

/**
 * What the offline page can honestly do here (DECISIONS P5b.14): this template has no service worker, so nothing is saved for offline use,
 * and the page says so. It notices the connection coming back and offers the way on; the trip link waits for that, and the documents a
 * visitor downloaded as PDFs are where they always were, in their downloads.
 */
export function OfflineStatus() {
  const t = useTranslations("system.offline")
  const online = useSyncExternalStore(onlineSubscribe, () => navigator.onLine, () => true)
  return (
    <div className="flex flex-col gap-5" data-offline-status={online ? "online" : "offline"}>
      <p role="status" className="system-connection" data-online={online ? "" : undefined}>
        {online ? <Wifi aria-hidden="true" className="size-4" /> : <WifiOff aria-hidden="true" className="size-4" />}
        {online ? t("online") : t("offline")}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" className="h-11" onClick={() => window.location.reload()} data-offline-retry="">
          <RefreshCw aria-hidden="true" />
          {online ? t("continue") : t("retry")}
        </Button>
      </div>
      <section className="system-card" aria-labelledby="offline-trip">
        <h2 id="offline-trip" className="flex items-center gap-2 text-sm font-semibold">
          <FileDown aria-hidden="true" className="size-4 text-primary-text" />
          {t("tripTitle")}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t("tripBody")}</p>
        {online ? (
          <IntentLink href="/account/trips" className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-primary-text underline underline-offset-4" data-offline-trips="">
            {t("tripLink")}
          </IntentLink>
        ) : (
          <p className="mt-3 text-sm font-medium text-muted-foreground" data-offline-trips-waiting="">
            {t("tripWaiting")}
          </p>
        )}
      </section>
      <p className="text-xs leading-relaxed text-muted-foreground">{t("honest")}</p>
    </div>
  )
}
