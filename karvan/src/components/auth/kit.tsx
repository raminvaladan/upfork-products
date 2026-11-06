"use client"

import { AlertCircle, CheckCircle2, Eye, EyeOff } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useId, useState, useSyncExternalStore, type ReactNode } from "react"

import { FieldError, FieldLabel } from "@/components/site/checkout/fields"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { safeNext } from "@/lib/auth/next"
import { cooldownEnd, readFlow, startCooldown, type Flow } from "@/lib/auth/tokens"
import { useSecondNow } from "@/lib/clock-react"
import { nowMs } from "@/lib/clock"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

/** This tab's sign-in flow (`karvan-auth-flow`), read without a hydration difference: nothing on the server, the stored one after. */
const subscribe = (listener: () => void) => {
  window.addEventListener("auth:flow", listener)
  return () => window.removeEventListener("auth:flow", listener)
}
let cachedRaw = ""
let cached: Flow = {}
const snapshot = () => {
  const flow = readFlow()
  const raw = JSON.stringify(flow)
  if (raw !== cachedRaw) {
    cachedRaw = raw
    cached = flow
  }
  return cached
}
const EMPTY: Flow = {}
export function useFlow(): Flow | null {
  const flow = useSyncExternalStore(subscribe, snapshot, () => EMPTY)
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )
  return hydrated ? flow : null
}

/** Moves focus to the first field with a problem, in the form's order, and brings it into view. */
export function focusFirst(problems: Record<string, string | undefined>, ids: Record<string, string>) {
  const first = Object.keys(problems).find((field) => problems[field] && ids[field])
  if (!first) return
  const target = document.getElementById(ids[first] as string)
  // Base UI's checkbox gives its id to a hidden input: the box people see is the role="checkbox" beside it.
  const focusable = "[role='checkbox'], input:not([type='hidden']):not([aria-hidden='true']), button, textarea"
  const control = target?.matches(focusable) ? target : target?.querySelector<HTMLElement>(focusable)
  control?.focus({ preventScroll: true })
  target?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
}

/**
 * A password, never in React's state as a controlled value: React writes a controlled input's value into its `value` attribute, where
 * anything that reads the page's HTML would find it (LESSONS P5b). The field is uncontrolled, the form reads it on submit, and
 * `onValue` only tells the strength meter. Show and hide keeps the caret where it was.
 */
export function PasswordField({
  id,
  name,
  label,
  autoComplete,
  problem,
  onValue,
  describedBy,
  action,
  placeholder,
}: {
  id: string
  name: string
  label: string
  autoComplete: "current-password" | "new-password"
  problem?: string
  onValue?: (value: string) => void
  describedBy?: string
  action?: ReactNode
  placeholder?: string
}) {
  const t = useTranslations("auth.fields")
  const [shown, setShown] = useState(false)
  const errorId = `${id}-error`
  return (
    <div className="min-w-0" id={`${id}-field`}>
      <div className="flex items-baseline justify-between gap-3">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {action}
      </div>
      <div className="relative">
        <Input
          id={id}
          name={name}
          type={shown ? "text" : "password"}
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          dir="ltr"
          placeholder={placeholder}
          aria-invalid={problem ? true : undefined}
          aria-describedby={[problem ? errorId : null, describedBy ?? null].filter(Boolean).join(" ") || undefined}
          onInput={(event) => onValue?.(event.currentTarget.value)}
          className="checkout-ltr pe-12"
          data-password-field={name}
        />
        <button
          type="button"
          aria-pressed={shown}
          aria-controls={id}
          aria-label={shown ? t("hide") : t("show")}
          onClick={() => {
            const input = document.getElementById(id) as HTMLInputElement | null
            const caret = input ? [input.selectionStart, input.selectionEnd] : null
            setShown(!shown)
            requestAnimationFrame(() => {
              if (!input || !caret || document.activeElement !== input) return
              input.setSelectionRange(caret[0], caret[1])
            })
          }}
          className="auth-reveal"
        >
          {shown ? <EyeOff aria-hidden="true" className="size-4.5" /> : <Eye aria-hidden="true" className="size-4.5" />}
        </button>
      </div>
      <FieldError id={errorId} problem={problem ? { code: problem } : undefined} scope="auth.errors" />
    </div>
  )
}

/** A text field for the sign-in pages: the checkout's own, with this namespace's error words. */
export function AuthField({
  id,
  label,
  value,
  onValue,
  problem,
  type = "text",
  autoComplete,
  ltr,
  placeholder,
  hint,
  inputMode,
}: {
  id: string
  label: string
  value: string
  onValue: (value: string) => void
  problem?: string
  type?: "text" | "email"
  autoComplete?: string
  ltr?: boolean
  placeholder?: string
  hint?: ReactNode
  inputMode?: "email" | "text"
}) {
  const hintId = `${id}-hint`
  return (
    <div className="min-w-0" id={`${id}-field`}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onValue(event.target.value)}
        autoComplete={autoComplete}
        inputMode={inputMode}
        autoCapitalize={type === "email" ? "none" : undefined}
        spellCheck={type === "email" ? false : undefined}
        dir={ltr ? "ltr" : "auto"}
        placeholder={placeholder}
        aria-invalid={problem ? true : undefined}
        aria-describedby={[problem ? `${id}-error` : null, hint ? hintId : null].filter(Boolean).join(" ") || undefined}
        className={cn(ltr && "checkout-ltr")}
      />
      {hint ? (
        <p id={hintId} className="checkout-hint">
          {hint}
        </p>
      ) : null}
      <FieldError id={`${id}-error`} problem={problem ? { code: problem } : undefined} scope="auth.errors" />
    </div>
  )
}

/** A checkbox whose label is the target too, at 44 px. Never ticked for someone. */
export function CheckRow({ id, checked, onChange, children, problem, hint }: { id: string; checked: boolean; onChange: (checked: boolean) => void; children: ReactNode; problem?: string; hint?: ReactNode }) {
  const labelId = useId()
  return (
    <div id={`${id}-field`}>
      <div className="flex min-h-11 items-start gap-3 py-2">
        <Checkbox id={id} checked={checked} onCheckedChange={(next) => onChange(next === true)} aria-labelledby={labelId} aria-invalid={problem ? true : undefined} aria-describedby={problem ? `${id}-error` : undefined} className="mt-0.5" data-check-row={id} />
        <div className="min-w-0 flex-1 text-sm leading-snug">
          <label id={labelId} htmlFor={id} className="cursor-pointer">
            {children}
          </label>
          {hint ? <p className="checkout-hint mt-1">{hint}</p> : null}
        </div>
      </div>
      <FieldError id={`${id}-error`} problem={problem ? { code: problem } : undefined} scope="auth.errors" />
    </div>
  )
}

/** A problem for the whole form, said once, where the eye already is: above the button. */
export function FormAlert({ children, tone = "error" }: { children: ReactNode; tone?: "error" | "done" }) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={tone === "error" ? "checkout-alert text-sm" : "auth-done text-sm"} data-form-alert={tone}>
      {tone === "error" ? <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" /> : <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}

/** A pause in a demo that a real network would cost, so a loading state is seen, not imagined. */
export const settle = (ms = 450) => new Promise((resolve) => setTimeout(resolve, ms))

const still = () => () => {}
/**
 * `?next=`, checked, read from the address after hydration. Not `useSearchParams`, which would make each static page wait in a Suspense
 * boundary with the form missing from its HTML: the form paints at once, and `next` only matters on a press.
 */
export function useNext(): string | null {
  return useSyncExternalStore(
    still,
    () => safeNext(new URLSearchParams(window.location.search).get("next")),
    () => null,
  )
}

/**
 * "Send again", with a wait that's true: one stored end per kind (`karvan-auth-cooldown`, on a whole second), read again on every tick of
 * the shared clock, so a reload or a second tab shows the same seconds and nobody gets a fresh minute by reloading (LESSONS P5a.27).
 */
export function ResendButton({ purpose, onResend, label, wait }: { purpose: string; onResend: () => void; label: string; wait: (time: string) => string }) {
  const locale = useLocale() as Locale
  const ticked = useSecondNow()
  // A press re-renders at once, so the wait shows on the press, not on the shared clock's next tick (up to a second later, which also let
  // a second press send again). The whole second is the freshest of the two, so it never reads 1:01 (LESSONS P5a.27).
  const [, pressed] = useState(0)
  const now = ticked === null ? null : Math.max(ticked, Math.floor(nowMs() / 1000) * 1000)
  const end = now === null ? null : cooldownEnd(purpose)
  const seconds = end && now !== null ? Math.max(0, Math.round((end - now) / 1000)) : 0
  const two = (value: number) => formatNumber(locale, value, { minimumIntegerDigits: 2, useGrouping: false })
  const time = `${formatNumber(locale, Math.floor(seconds / 60))}:${two(seconds % 60)}`
  return (
    <Button
      type="button"
      variant="outline"
      className="h-11 min-w-48 tabular-nums"
      aria-disabled={seconds > 0 || now === null || undefined}
      data-resend={purpose}
      data-resend-wait={seconds || undefined}
      onClick={() => {
        if (seconds > 0 || now === null) return
        startCooldown(purpose)
        onResend()
        pressed((count) => count + 1)
      }}
    >
      {seconds > 0 ? wait(time) : label}
    </Button>
  )
}
