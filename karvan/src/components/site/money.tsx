"use client"

import { useCurrency, useMoney } from "@/components/site/use-money"

/** A price in the visitor's currency, for a server component: the switcher changes it with every other price on the page. `compact="toman"` shortens only tomans, the one currency that doesn't fit a narrow place (docs/LESSONS.md, P3.13). */
export function Money({ cents, compact, className }: { cents: number; compact?: boolean | "toman"; className?: string }) {
  const money = useMoney()
  const currency = useCurrency()
  return <span className={className}>{money(cents, { compact: compact === "toman" ? currency === "IRT" : compact })}</span>
}
