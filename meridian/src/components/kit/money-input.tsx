"use client"

import * as React from "react"

import { useCurrency } from "@/components/kit/currency-context"
import { formatMoneyParts } from "@/lib/format"
import { cn } from "@/lib/utils"

/** "12345.6" → "12,345.6" (grouping in the workspace locale, the typed decimals kept as typed). */
function group(raw: string, locale: string) {
  if (!raw) return ""
  const [whole, fraction] = raw.split(".")
  const grouped = whole ? new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Number(whole)) : "0"
  return fraction === undefined ? grouped : `${grouped}.${fraction}`
}

/** Keeps digits and one decimal point, at most `decimals` decimals (2: cents), no leading zeros. */
function clean(text: string, decimals = 2) {
  const digits = text.replace(/[^\d.]/g, "")
  const [whole = "", ...rest] = digits.split(".")
  const fraction = rest.length ? rest.join("").slice(0, decimals) : undefined
  const trimmed = whole.replace(/^0+(?=\d)/, "")
  return fraction === undefined ? trimmed : `${trimmed || "0"}.${fraction}`
}

const toRaw = (value: number | null, decimals = 2) =>
  value === null || !Number.isFinite(value) ? "" : String(Number(value.toFixed(decimals)))

/**
 * An amount field (§11.5): the currency symbol as a prefix, tabular figures, thousand separators while typing (the
 * caret stays after the same digit). `size="lg"` is the 28px figure of create sheets.
 */
export const MoneyInput = React.forwardRef<
  HTMLInputElement,
  Omit<React.ComponentProps<"input">, "value" | "onChange" | "size"> & {
    value: number | null
    onChange: (value: number | null) => void
    currency?: string
    size?: "md" | "lg"
    invalid?: boolean
    /** Decimals allowed while typing: 2 for amounts, more for prices (a sub-cent coin, a fund's NAV). */
    decimals?: number
  }
>(function MoneyInput({ value, onChange, currency, size = "md", invalid, decimals = 2, className, onBlur, ...props }, ref) {
  const contextCurrency = useCurrency()
  const shown = currency ?? contextCurrency
  // typing takes a point for decimals in every number format, so the field groups in en-US whatever Settings says
  const locale = "en-US"
  const symbol = formatMoneyParts(0, { currency: shown }).find((part) => part.type === "currency")?.value ?? shown
  const [raw, setRaw] = React.useState(() => toRaw(value, decimals))
  const inner = React.useRef<HTMLInputElement>(null)
  React.useImperativeHandle(ref, () => inner.current!)

  // An outside change (form reset) replaces the text; typing keeps its own form ("12." stays "12.").
  const [lastValue, setLastValue] = React.useState(value)
  if (value !== lastValue) {
    setLastValue(value)
    const parsed = raw === "" ? null : Number(raw)
    if (parsed !== value) setRaw(toRaw(value, decimals))
  }

  function onInput(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const caret = input.selectionStart ?? input.value.length
    const digitsBeforeCaret = input.value.slice(0, caret).replace(/[^\d.]/g, "").length
    const next = clean(input.value, decimals)
    setRaw(next)
    onChange(next === "" ? null : Number(next))
    // Put the caret back after the same digit once the grouping commas have moved.
    requestAnimationFrame(() => {
      const formatted = group(next, locale)
      let seen = 0
      let position = formatted.length
      for (let index = 0; index < formatted.length; index++) {
        if (seen === digitsBeforeCaret) {
          position = index
          break
        }
        if (/[\d.]/.test(formatted[index])) seen += 1
      }
      inner.current?.setSelectionRange(position, position)
    })
  }

  return (
    <div
      className={cn(
        "flex w-full min-w-0 items-center gap-1.5 rounded-md border border-input bg-card px-3 shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/40",
        size === "lg" ? "h-14" : "h-9",
        invalid && "border-negative",
        className,
      )}
    >
      <span aria-hidden className={cn("shrink-0 text-muted-foreground", size === "lg" ? "text-h2" : "text-body")}>
        {symbol}
      </span>
      <input
        ref={inner}
        inputMode="decimal"
        autoComplete="off"
        value={group(raw, locale)}
        onChange={onInput}
        onBlur={onBlur}
        aria-invalid={invalid || undefined}
        className={cn(
          "w-full min-w-0 bg-transparent tabular-nums outline-none placeholder:text-muted-foreground",
          size === "lg" ? "text-[1.75rem] leading-9 font-semibold tracking-tight" : "text-sm",
        )}
        {...props}
      />
      <span className="sr-only">{shown}</span>
    </div>
  )
})
