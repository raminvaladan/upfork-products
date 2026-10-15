"use client";

import { forwardRef, useEffect, useState } from "react";
import { currencies } from "@/config/currency";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";

const PERSIAN = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC = "٠١٢٣٤٥٦٧٨٩";

/** Reads what someone typed in any digit set ("۱۲٫۵۰", "1,290.5", "12 900") as minor units. Null = not a number. */
export function parseMoney(raw: string, decimals: number): number | null {
  const latin = raw
    .replace(/[۰-۹]/g, (d) => String(PERSIAN.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ARABIC.indexOf(d)))
    .replace(/[٫]/g, ".")
    .replace(/[,٬\s]/g, "")
    .replace(/[^\d.-]/g, "");
  if (!latin || latin === "-" || latin === ".") return null;
  const n = Number(latin);
  if (!Number.isFinite(n)) return null;
  return Math.round(n * 10 ** decimals);
}

/**
 * Money in the store currency: the symbol on the right side for the currency (before for $, after for Toman),
 * any digit set accepted, formatted with grouping when you leave the field. The value is integer minor units.
 */
export const MoneyInput = forwardRef<
  HTMLInputElement,
  {
    value: number | undefined;
    onChange: (minor: number | undefined) => void;
    className?: string;
    inputClassName?: string;
    size?: "sm" | "md" | "lg";
    placeholder?: string;
    allowNegative?: boolean;
    "aria-label"?: string;
    "aria-invalid"?: boolean;
    id?: string;
    disabled?: boolean;
    autoFocus?: boolean;
    onBlur?: () => void;
    onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  }
>(function MoneyInput({ value, onChange, className, inputClassName, size = "md", placeholder, allowNegative, onBlur, ...rest }, ref) {
  const fmt = useFormat();
  const spec = currencies[fmt.currency];
  const show = (v: number | undefined) => (v === undefined ? "" : fmt.moneyNumber(v));
  const [text, setText] = useState(show(value));
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setText(show(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- re-format only when the value or format changes
  }, [value, focused, fmt]);
  const symbol = fmt.locale === "fa" ? spec.symbolFa : spec.symbol;
  const before = spec.position === "before" && fmt.locale !== "fa";
  const h = size === "sm" ? "h-8 text-sm" : size === "lg" ? "h-11 text-lg font-semibold" : "h-9 text-sm";
  return (
    <div
      className={cn(
        "flex w-full items-center gap-1.5 rounded-md border border-input bg-card px-3 shadow-xs transition-[color,box-shadow] focus-within:border-primary-ink focus-within:ring-[3px] focus-within:ring-primary/30 has-[input[aria-invalid=true]]:border-destructive dark:bg-input/30",
        rest.disabled && "opacity-50",
        h,
        className,
      )}
    >
      {before ? <span className="shrink-0 text-muted-foreground">{symbol}</span> : null}
      <input
        ref={ref}
        inputMode="decimal"
        dir="ltr"
        value={text}
        placeholder={placeholder ?? fmt.moneyNumber(0)}
        onFocus={(e) => {
          setFocused(true);
          requestAnimationFrame(() => e.target.select());
        }}
        onBlur={() => {
          setFocused(false);
          setText(show(value));
          onBlur?.();
        }}
        onChange={(e) => {
          setText(e.target.value);
          const parsed = parseMoney(e.target.value, spec.decimals);
          onChange(parsed === null ? undefined : allowNegative ? parsed : Math.max(0, parsed));
        }}
        className={cn("min-w-0 flex-1 bg-transparent tabular-nums outline-none placeholder:text-muted-foreground", /* the input is dir=ltr, so start = left: the figure sits next to the symbol */ before || fmt.locale === "fa" ? "text-start" : "text-end", inputClassName)}
        {...rest}
      />
      {!before ? <span className="shrink-0 text-xs text-muted-foreground">{symbol}</span> : null}
    </div>
  );
});
