"use client"

import { motion, useReducedMotion } from "motion/react"
import { useLocale } from "next-intl"

import { digitsOf, formatNumber } from "@/lib/i18n/format"
import type { Locale } from "@/lib/i18n/locales"
import { DURATION, EASE } from "@/lib/motion"
import { cn } from "@/lib/utils"

type PriceTickerProps = {
  value: number
  /** Symbol or unit, placed by the caller's locale rules: "$" before, "تومان" after. */
  prefix?: string
  suffix?: string
  fractionDigits?: number
  className?: string
}

/**
 * The price roll when currency or travelers change (brief §5.5). Each digit is a column of the locale's ten digits,
 * sliding behind an edge mask. Numbers run left to right in Persian too, so the run is a dir="ltr" island; the live
 * region reads the whole price once, not each digit. Reduced motion swaps the digit at once.
 */
export function PriceTicker({ value, prefix, suffix, fractionDigits = 0, className }: PriceTickerProps) {
  const locale = useLocale() as Locale
  const reduced = useReducedMotion()
  const digits = digitsOf(locale)
  const text = formatNumber(locale, value, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })
  const chars = Array.from(text)
  const full = [prefix, text, suffix].filter(Boolean).join(" ")

  return (
    <span className={cn("inline-flex items-baseline gap-[0.25em]", className)}>
      {prefix ? <span aria-hidden="true">{prefix}</span> : null}
      <span
        dir="ltr"
        aria-hidden="true"
        className="fade-block inline-flex h-[1.3em] items-baseline overflow-hidden leading-[1.3em] tabular-nums"
      >
        {chars.map((char, index) => {
          const digit = digits.indexOf(char)
          // Keyed from the right, so the units column stays the units column when the number grows.
          const key = chars.length - index
          if (digit < 0) return <span key={key}>{char}</span>
          return (
            <span key={key} className="relative inline-block h-[1.3em] overflow-hidden">
              <span className="invisible">{digits[8]}</span>
              <motion.span
                className="absolute inset-x-0 top-0 flex flex-col items-center"
                initial={false}
                animate={{ y: `${-digit * 1.3}em` }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : { duration: DURATION.cinematic, ease: EASE, delay: Math.min(index, 6) * 0.025 }
                }
              >
                {digits.map((glyph) => (
                  <span key={glyph} className="h-[1.3em] leading-[1.3em]">
                    {glyph}
                  </span>
                ))}
              </motion.span>
            </span>
          )
        })}
      </span>
      {suffix ? <span aria-hidden="true">{suffix}</span> : null}
      <span aria-live="polite" className="sr-only">
        {full}
      </span>
    </span>
  )
}
