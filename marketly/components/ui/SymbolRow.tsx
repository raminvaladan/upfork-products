import Link from "next/link";
import type { Symbol } from "@/data/types";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format";
import { Change } from "./Change";
import { SymbolLogo } from "./SymbolLogo";
import { TickerChip } from "./TickerChip";

type Props = {
  symbol: Symbol;
  /** Show price and change on the end side (the gainers / losers lists). */
  quote?: boolean;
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
        <span className="truncate text-body">{symbol.name}</span>
        <TickerChip className="self-start">{symbol.ticker}</TickerChip>
      </span>
      {quote && (
        <span className="flex shrink-0 items-center gap-6 tnum">
          <span className="w-20 text-end text-body">{formatPrice(symbol.price)}</span>
          <Change value={symbol.changePct ?? 0} className="w-20 text-end text-body" />
        </span>
      )}
    </Link>
  );
}
