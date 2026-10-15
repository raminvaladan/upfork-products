import Link from "next/link";
import type { Symbol } from "@/lib/marketly/data/types";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/marketly/format";
import { Change } from "./Change";
import { SymbolLogo } from "./SymbolLogo";
import { TickerChip } from "./TickerChip";

type Props = {
  symbol: Symbol;
  /** Show the quote on the end side: `stacked` (price over change, as in the summary cards) or `columns` (side by side, as in the movers lists). */
  quote?: "stacked" | "columns" | false;
  /** Ticker first, name under it (the trend cards and calendars use the other order). */
  compact?: boolean;
  className?: string;
};

/**
 * One symbol as a row: 36px logo, name with its ticker chip beneath, a hairline under it except the last. The whole
 * row is a link and tints on hover.
 */
export function SymbolRow({ symbol, quote = false, compact = false, className }: Props) {
  return (
    <Link
      href={symbol.href ?? "/markets"}
      className={cn(
        "group flex min-h-[76px] min-w-0 items-center gap-3 border-b border-border-divider py-3 text-fg-primary no-underline transition-colors duration-150 last:border-b-0 hover:bg-row-hover -mx-2 px-2 rounded-chip",
        compact && "min-h-0 py-2",
        className,
      )}
    >
      <SymbolLogo logo={symbol.logo} name={symbol.name} size={36} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-body font-medium">
          {symbol.name}
          {symbol.delayed && <DelayedMark />}
        </span>
        <TickerChip className="self-start">{symbol.ticker}</TickerChip>
      </span>
      {quote === "stacked" && (
        <span className="flex shrink-0 flex-col items-end gap-0.5 tnum">
          <Price value={symbol.price} unit={symbol.unit} digits={symbol.digits} />
          <Change value={symbol.changePct ?? 0} className="text-body font-medium" />
        </span>
      )}
      {quote === "columns" && (
        <span className="flex shrink-0 items-center gap-6 tnum">
          <span className="w-24 text-end text-body">
            <Price value={symbol.price} unit={symbol.unit} digits={symbol.digits} />
          </span>
          <Change value={symbol.changePct ?? 0} className="w-20 text-end text-body font-medium" />
        </span>
      )}
    </Link>
  );
}

/** A price with its unit in small type after it ("POINT", "USD", "USD / barrel"), written as the data gives it. */
export function Price({ value, unit, digits, className }: { value?: number; unit?: string; digits?: number; className?: string }) {
  return (
    <span className={cn("text-body font-medium tnum", className)}>
      {formatPrice(value, digits)}
      {unit && <span className="ms-1 text-label font-normal text-fg-primary">{unit}</span>}
    </span>
  );
}

/** The small orange "D": delayed data. */
export function DelayedMark() {
  return (
    <sup className="ms-1 text-[10px] font-semibold leading-none text-warn" title="Delayed data" aria-label="Delayed data">
      D
    </sup>
  );
}
