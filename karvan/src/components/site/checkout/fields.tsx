"use client"

import { AlertCircle, TriangleAlert } from "lucide-react"
import { useTranslations } from "next-intl"
import type { InputHTMLAttributes, ReactNode } from "react"

import { Input } from "@/components/ui/input"
import type { FieldProblem } from "@/lib/site/checkout"
import { cn } from "@/lib/utils"

/** Moves focus to a field by the id on its wrapper, whichever control is inside. */
export function focusField(id: string) {
  const box = document.getElementById(id)
  const target = box?.matches("input, button, textarea") ? box : box?.querySelector<HTMLElement>("input:not([type='hidden']), button, textarea")
  target?.focus({ preventScroll: true })
  box?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
}

/** Where a problem's code is worded: the checkout's messages, the sign-in pages' (P5b), or the console form kit's (P7a). */
export type ErrorScope = "checkout.errors" | "auth.errors" | "admin.form.errors"

/** A problem, beside its field, in words that say what to do. Values are ready to print: a number passes through `formatNumber` first. */
export function FieldError({ id, problem, scope = "checkout.errors" }: { id: string; problem: FieldProblem | undefined; scope?: ErrorScope }) {
  const t = useTranslations(scope as "checkout.errors")
  if (!problem) return null
  return (
    <p id={id} className="checkout-error" data-field-error={problem.code}>
      <AlertCircle aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
      <span>{t(problem.code as "title", problem.values as never)}</span>
    </p>
  )
}

/** A warning doesn't stop anything, and doesn't look like it does. */
export function FieldWarning({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="checkout-warning" data-field-warning="">
      <TriangleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
      <span>{children}</span>
    </p>
  )
}

export function FieldLabel({ htmlFor, children, optional }: { htmlFor?: string; children: ReactNode; optional?: string }) {
  return (
    <label htmlFor={htmlFor} className="checkout-label">
      {children}
      {optional ? <span className="ms-1 font-normal text-muted-foreground">{optional}</span> : null}
    </label>
  )
}

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "id"> & {
  id: string
  label: string
  value: string
  onValue: (value: string) => void
  problem?: FieldProblem
  hint?: ReactNode
  warning?: ReactNode
  /** Numbers, codes and addresses read left to right inside a Persian page. */
  ltr?: boolean
  optional?: string
  className?: string
  /** Where the problem's code is worded (`ErrorScope`). */
  errorScope?: ErrorScope
}

export function TextField({ id, label, value, onValue, problem, hint, warning, ltr, optional, className, errorScope, ...rest }: TextFieldProps) {
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  const describedBy = [problem ? errorId : null, hint ? hintId : null, warning ? `${id}-warning` : null].filter(Boolean).join(" ") || undefined
  return (
    <div className={cn("min-w-0", className)}>
      <FieldLabel htmlFor={id} optional={optional}>
        {label}
      </FieldLabel>
      <Input id={id} value={value} onChange={(event) => onValue(event.target.value)} aria-invalid={problem ? true : undefined} aria-describedby={describedBy} dir={ltr ? "ltr" : undefined} className={cn(ltr && "checkout-ltr")} {...rest} />
      {hint ? (
        <p id={hintId} className="checkout-hint">
          {hint}
        </p>
      ) : null}
      <FieldError id={errorId} problem={problem} scope={errorScope} />
      {warning ? <FieldWarning id={`${id}-warning`}>{warning}</FieldWarning> : null}
    </div>
  )
}
