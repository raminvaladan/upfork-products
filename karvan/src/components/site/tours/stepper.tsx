"use client"

import { Minus, Plus } from "lucide-react"
import { useLocale } from "next-intl"

import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"

/** A count with a minus and a plus: the tour widget's party, the checkout's party. Its words come from the caller. */
export function Stepper({
  label,
  hint,
  value,
  min,
  max,
  onChange,
  name,
  limit,
  lessLabel,
  moreLabel,
}: {
  label: string
  hint?: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
  name: string
  limit?: string
  lessLabel: string
  moreLabel: string
}) {
  const locale = useLocale() as Locale
  const atMax = value >= max
  return (
    <div className="flex min-h-11 items-center justify-between gap-3" data-stepper={name}>
      <span className="min-w-0">
        <span className="block text-sm">{label}</span>
        {hint ? <span className="block text-xs text-muted-foreground">{hint}</span> : null}
        {atMax && limit ? <span className="block text-xs text-muted-foreground">{limit}</span> : null}
      </span>
      <span className="flex shrink-0 items-center gap-1">
        <button type="button" aria-label={lessLabel} disabled={value <= min} onClick={() => onChange(value - 1)} className="stepper-button">
          <Minus aria-hidden="true" className="size-4" />
        </button>
        <output className="w-7 text-center text-sm font-medium tabular-nums" aria-live="polite" data-stepper-value={value}>
          {formatNumber(locale, value)}
        </output>
        <button type="button" aria-label={moreLabel} disabled={atMax} onClick={() => onChange(value + 1)} className="stepper-button">
          <Plus aria-hidden="true" className="size-4" />
        </button>
      </span>
    </div>
  )
}
