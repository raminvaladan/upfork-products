"use client"

import { useCurrency } from "@/components/kit/currency-context"
import { usePrivacy } from "@/components/theme/privacy-provider"
import { MINUS, formatMoney, formatMoneyParts, type MoneyOptions } from "@/lib/format"
import { cn } from "@/lib/utils"

type MoneyTone = "default" | "positive" | "negative" | "muted"

const toneClass: Record<MoneyTone, string> = {
  default: "",
  positive: "text-positive-text",
  negative: "text-negative-text",
  muted: "text-muted-foreground",
}

const sizeClass = { inline: "", kpi: "text-kpi", display: "text-display" } as const

export type MoneyProps = Omit<MoneyOptions, "locale"> & {
  value: number
  /** false drops the cents (whole amounts, axis-style). */
  showCents?: boolean
  /** kpi and display sizes render the symbol and cents smaller and lighter (§7.4). */
  size?: keyof typeof sizeClass
  /**
   * Colour by meaning (§7.2): inflows `positive` with `sign`, losses `negative`. Ordinary outflows stay `default`
   * with a minus sign — an expense is not a loss.
   */
  tone?: MoneyTone
  className?: string
}

/**
 * An amount, formatted by lib/format.ts. Compact amounts carry the full value in a tooltip. In privacy mode the
 * figure is blurred in place (so nothing shifts) and announced as hidden.
 */
export function Money({
  value,
  currency,
  compact,
  sign,
  precision,
  showCents = true,
  size = "inline",
  tone = "default",
  className,
}: MoneyProps) {
  const { hidden } = usePrivacy()
  // No currency given: the selected entity's (CurrencyProvider), else the workspace default.
  const contextCurrency = useCurrency()
  const shownCurrency = currency ?? contextCurrency
  const options: MoneyOptions = { currency: shownCurrency, compact, sign, precision: showCents ? precision : 0 }
  const parts = formatMoneyParts(value, options)
  // Compact amounts ($1.1M) keep their decimal at full size: there it is significant, not cents.
  const minorParts = size !== "inline"
  const minorDecimals = minorParts && !parts.some((part) => part.type === "compact")
  const full = compact ? formatMoney(value, { currency: shownCurrency, sign, precision: showCents ? precision : 0 }) : undefined

  return (
    <span
      data-num
      title={hidden ? undefined : full}
      className={cn("whitespace-nowrap tabular-nums", sizeClass[size], toneClass[tone], className)}
    >
      <span aria-hidden={hidden || undefined} className={cn(hidden && "privacy-blur")}>
        {parts.map((part, index) => {
          const text = part.type === "minusSign" ? MINUS : part.value
          const minor =
            (minorParts && part.type === "currency") ||
            (minorDecimals && (part.type === "decimal" || part.type === "fraction"))
          return minor ? (
            <span key={index} className="text-[0.62em] opacity-(--money-minor-opacity)">
              {text}
            </span>
          ) : (
            text
          )
        })}
      </span>
      {hidden && <span className="sr-only">Amount hidden</span>}
    </span>
  )
}
