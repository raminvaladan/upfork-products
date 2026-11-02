"use client"

import { animate, useInView, useReducedMotion } from "motion/react"
import { useLocale } from "next-intl"
import { useEffect, useRef } from "react"

import { formatNumber } from "@/lib/i18n/format"
import type { Locale } from "@/lib/i18n/locales"

type CountUpProps = {
  to: number
  from?: number
  format?: Intl.NumberFormatOptions
  duration?: number
  className?: string
}

/**
 * A stat that counts up when it comes into view (brief §5.5), in the locale's digits. The server renders the final
 * number, so it is right without JavaScript and for assistive tech; reduced motion leaves it there.
 */
export function CountUp({ to, from = 0, format, duration = 1.4, className }: CountUpProps) {
  const locale = useLocale() as Locale
  const reduced = useReducedMotion()
  const element = useRef<HTMLSpanElement>(null)
  const inView = useInView(element, { once: true, margin: "-8% 0px" })

  useEffect(() => {
    if (!inView || reduced) return
    const controls = animate(from, to, {
      duration,
      ease: [0.2, 0.8, 0.2, 1],
      onUpdate: (value) => {
        if (element.current)
          element.current.textContent = formatNumber(locale, value, { maximumFractionDigits: 0, ...format })
      },
    })
    return () => controls.stop()
  }, [inView, reduced, from, to, duration, locale, format])

  return (
    <span ref={element} className={className} style={{ fontVariantNumeric: "tabular-nums" }}>
      {formatNumber(locale, to, { maximumFractionDigits: 0, ...format })}
    </span>
  )
}
