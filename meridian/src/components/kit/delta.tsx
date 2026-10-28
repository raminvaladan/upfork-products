import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react"

import { Money } from "@/components/kit/money"
import { formatNumber, formatPercent } from "@/lib/format"
import { deltaTone, type DeltaTone, type Intent } from "@/lib/intent"
import { cn } from "@/lib/utils"

const toneClass: Record<DeltaTone, string> = {
  positive: "bg-positive-soft text-positive-text",
  negative: "bg-negative-soft text-negative-text",
  neutral: "bg-muted text-muted-foreground",
}

const meaning: Record<DeltaTone, string> = { positive: "favourable", negative: "unfavourable", neutral: "" }

export type DeltaProps = {
  /** The change: percent points for "percent" (−8.4 → "−8.4%"), an amount for "money", a count for "number". */
  value: number
  /** Whether up is good (§9.3). Look it up with intentOf(metric) from lib/intent.ts. */
  intent?: Intent
  format?: "percent" | "money" | "number"
  decimals?: number
  currency?: string
  /** Muted comparison text after the pill, e.g. "vs last month". */
  suffix?: string
  className?: string
}

/** A change pill (§9.3, fixes D6): the arrow shows the sign, the colour shows whether the change is good. */
export function Delta({
  value,
  intent = "higher-is-better",
  format = "percent",
  decimals = format === "number" ? 0 : 1,
  currency,
  suffix,
  className,
}: DeltaProps) {
  // Judge the change as displayed: something that rounds to 0.0% is neither good nor bad.
  const scale = 10 ** (format === "money" ? 2 : decimals)
  const shown = Math.round(value * scale) / scale
  const tone = deltaTone(shown, intent)
  const Icon = shown > 0 ? ArrowUpRight : shown < 0 ? ArrowDownRight : Minus

  return (
    <span className={cn("inline-flex flex-wrap items-center gap-x-1.5 gap-y-1", className)}>
      <span
        className={cn(
          "inline-flex h-5 items-center gap-0.5 rounded-full pr-2 pl-1.5 text-caption whitespace-nowrap tabular-nums",
          toneClass[tone],
        )}
      >
        <Icon aria-hidden className="size-3.5 shrink-0" strokeWidth={2} />
        {format === "money" ? (
          <Money value={value} currency={currency} sign compact />
        ) : format === "number" ? (
          formatNumber(value, { sign: true, decimals })
        ) : (
          formatPercent(value, { sign: true, decimals })
        )}
        {meaning[tone] && <span className="sr-only">, {meaning[tone]}</span>}
      </span>
      {suffix && <span className="text-caption whitespace-nowrap text-muted-foreground">{suffix}</span>}
    </span>
  )
}
