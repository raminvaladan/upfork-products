"use client"

import { BellRing, Check } from "lucide-react"
import { useTranslations } from "next-intl"
import { useId, useRef, useState, useSyncExternalStore, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { isEmail, toLatinDigits } from "@/lib/digits"
import { safeStorage } from "@/lib/safe-storage"
import { DEAL_KINDS, type DealKind } from "@/lib/site/deals"

const KEY = "karvan-deal-alerts"
type Alerts = { email: string; kinds: DealKind[] }

const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  window.addEventListener("storage", listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}
const read = () => safeStorage.getItem(KEY)
const parse = (raw: string | null): Alerts | null => {
  try {
    const value = raw ? (JSON.parse(raw) as Alerts) : null
    return value && typeof value.email === "string" && Array.isArray(value.kinds) ? value : null
  } catch {
    return null
  }
}
const write = (value: Alerts | null) => {
  if (value) safeStorage.setItem(KEY, JSON.stringify(value))
  else safeStorage.removeItem(KEY)
  for (const listener of listeners) listener()
}

/** "Deal alerts": real on this device, through `safeStorage`, so it survives a reload and, with storage blocked, the session. Nothing is sent anywhere in the demo, and the form says so after you submit it rather than pretending to have an inbox. */
export function DealAlerts() {
  const t = useTranslations("deals.ui.alerts")
  const k = useTranslations("deals.ui.kinds")
  const stored = parse(useSyncExternalStore(subscribe, read, () => null))
  const [email, setEmail] = useState("")
  const [kinds, setKinds] = useState<DealKind[]>([])
  const [error, setError] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const errorId = useId()
  const toggle = (kind: DealKind) => setKinds((list) => (list.includes(kind) ? list.filter((item) => item !== kind) : [...list, kind]))
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const value = toLatinDigits(email).trim()
    if (!isEmail(value)) {
      setError(true)
      input.current?.focus()
      return
    }
    setError(false)
    write({ email: value, kinds })
  }
  return (
    <div className="deal-alerts topo" data-deal-alerts={stored ? "on" : "off"}>
      <div className="min-w-0">
        <BellRing aria-hidden="true" className="size-6 text-primary-text" />
        <h2 id="deals-alerts" className="type-h2 mt-2">
          {t("title")}
        </h2>
        <p className="type-body-sm mt-1 max-w-[52ch] text-muted-foreground">{t("body")}</p>
      </div>
      {stored ? (
        <div className="flex flex-col items-start gap-3" role="status">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Check aria-hidden="true" className="size-4 text-success-text" />
            <span>
              {t("on")}{" "}
              <span dir="ltr" className="font-semibold" data-alert-email="">
                {stored.email}
              </span>
            </span>
          </p>
          <p className="text-sm text-muted-foreground">{stored.kinds.length > 0 ? t("forKinds", { kinds: stored.kinds.map((kind) => k(`${kind}.name`)).join(t("kindJoin")) }) : t("forAll")}</p>
          <p className="text-xs text-muted-foreground">{t("demo")}</p>
          <button type="button" className="filter-chip" onClick={() => write(null)} data-alert-off="">
            {t("off")}
          </button>
        </div>
      ) : (
        <form noValidate onSubmit={submit} className="flex min-w-0 flex-col gap-3" data-alert-form="">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${errorId}-email`} className="text-sm font-medium">
              {t("email")}
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                ref={input}
                id={`${errorId}-email`}
                type="email"
                inputMode="email"
                autoComplete="email"
                dir="ltr"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  if (error) setError(false)
                }}
                placeholder={t("placeholder")}
                aria-invalid={error || undefined}
                aria-describedby={error ? errorId : undefined}
                className="h-11 min-w-0 flex-1 text-start"
              />
              <Button type="submit" className="h-11 shrink-0">
                {t("submit")}
              </Button>
            </div>
            {error ? (
              <p id={errorId} className="text-sm text-destructive-text" data-alert-error="">
                {t("invalid")}
              </p>
            ) : null}
          </div>
          <div role="group" aria-label={t("kinds")} className="flex flex-wrap gap-1.5">
            {DEAL_KINDS.map((kind) => (
              <button key={kind} type="button" aria-pressed={kinds.includes(kind)} onClick={() => toggle(kind)} className="filter-chip">
                {k(`${kind}.name`)}
              </button>
            ))}
          </div>
        </form>
      )}
    </div>
  )
}
