"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";

const toLatin = (s: string) =>
  s
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[٫,]/g, ".");

/** A number field that accepts Persian or Latin digits and shows the active digit set when not focused. */
export function DecimalInput({
  value,
  onChange,
  suffix,
  className,
  max,
  "aria-label": ariaLabel,
  "aria-invalid": invalid,
}: {
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  suffix?: string;
  className?: string;
  max?: number;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
}) {
  const fmt = useFormat();
  const [focused, setFocused] = useState(false);
  const [text, setText] = useState(value === undefined ? "" : String(value));
  return (
    <div className={cn("relative", className)}>
      <Input
        inputMode="decimal"
        dir="ltr"
        value={focused ? text : value === undefined ? "" : fmt.number(value, { maximumFractionDigits: 4 })}
        onFocus={() => {
          setText(value === undefined ? "" : String(value));
          setFocused(true);
        }}
        onBlur={() => setFocused(false)}
        onChange={(e) => {
          setText(e.target.value);
          const n = Number(toLatin(e.target.value));
          onChange(e.target.value.trim() === "" || !Number.isFinite(n) ? undefined : max !== undefined ? Math.min(max, n) : n);
        }}
        aria-label={ariaLabel}
        aria-invalid={invalid}
        className={cn("h-8 tabular-nums", suffix && "pe-9")}
      />
      {suffix ? <span className="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{suffix}</span> : null}
    </div>
  );
}
