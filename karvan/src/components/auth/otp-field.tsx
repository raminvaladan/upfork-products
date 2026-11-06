"use client"

import { OTPInput, OTPInputContext } from "input-otp"
import { useContext } from "react"

import { FieldError } from "@/components/site/checkout/fields"
import { toLatinDigits } from "@/lib/digits"
import { cn } from "@/lib/utils"

/** Any digit a keyboard can type: Latin, Persian, Arabic-Indic. Spaces and dashes in a pasted code are dropped before this is asked. */
const DIGITS = "^[0-9۰-۹٠-٩]*$"
const clean = (text: string) => toLatinDigits(text).replace(/\D/g, "").slice(0, 6)

function Slot({ index }: { index: number }) {
  const context = useContext(OTPInputContext)
  const slot = context.slots[index]
  return (
    <div className="auth-otp-slot" data-active={slot?.isActive ? "" : undefined} data-filled={slot?.char ? "" : undefined}>
      {slot?.char ?? null}
      {slot?.hasFakeCaret ? <span aria-hidden="true" className="auth-otp-caret" /> : null}
    </div>
  )
}

/**
 * Six boxes on `input-otp` (one real input underneath, so a password manager, `autocomplete="one-time-code"` and a phone's suggestion
 * all work). A pasted code may carry spaces, a dash or Persian digits: it's read as six digits. A Persian keyboard's digits typed one by
 * one become 0–9 too. The code reads left to right inside a Persian page, as a code does. `onComplete` fires once per full code;
 * the page decides what a wrong one does, and clears it through `value`.
 */
export function OtpField({ id, label, value, onValue, onComplete, problem, disabled, describedBy }: { id: string; label: string; value: string; onValue: (value: string) => void; onComplete: (code: string) => void; problem?: string; disabled?: boolean; describedBy?: string }) {
  return (
    <div id={`${id}-field`} className="min-w-0">
      <label htmlFor={id} className="checkout-label">
        {label}
      </label>
      <div dir="ltr" className="auth-otp">
        <OTPInput
          id={id}
          maxLength={6}
          value={value}
          onChange={(next) => onValue(clean(next))}
          onComplete={(code: string) => onComplete(clean(code))}
          pattern={DIGITS}
          pasteTransformer={clean}
          inputMode="numeric"
          autoComplete="one-time-code"
          disabled={disabled}
          aria-invalid={problem ? true : undefined}
          aria-describedby={[problem ? `${id}-error` : null, describedBy ?? null].filter(Boolean).join(" ") || undefined}
          containerClassName={cn("auth-otp-row", problem && "auth-otp-invalid")}
          data-otp=""
        >
          {[0, 1, 2].map((index) => (
            <Slot key={index} index={index} />
          ))}
          <span aria-hidden="true" className="auth-otp-gap" />
          {[3, 4, 5].map((index) => (
            <Slot key={index} index={index} />
          ))}
        </OTPInput>
      </div>
      <FieldError id={`${id}-error`} problem={problem ? { code: problem } : undefined} scope="auth.errors" />
    </div>
  )
}
