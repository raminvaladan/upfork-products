"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * A whole-or-decimal number field ("12", "0.0834", "15") with its unit after it ("shares", "h", "%"): digits and one
 * point only, the decimals capped. Spreads FormControl's id and aria-* onto the input (lesson 6.2).
 */
export function NumberInput({
  value,
  onChange,
  onBlur,
  invalid,
  decimals,
  unit,
  className,
  ...props
}: Omit<React.ComponentProps<"input">, "value" | "onChange" | "onBlur"> & { value: number | null; onChange: (value: number | null) => void; onBlur: () => void; invalid: boolean; decimals: number; unit: string }) {
  const [raw, setRaw] = React.useState(value === null ? "" : String(value))
  const [last, setLast] = React.useState(value)
  if (value !== last) {
    setLast(value)
    if ((raw === "" ? null : Number(raw)) !== value) setRaw(value === null ? "" : String(value))
  }
  return (
    <div
      className={cn(
        "flex h-9 w-full min-w-0 items-center gap-1.5 rounded-md border border-input bg-card px-3 shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/40",
        invalid && "border-negative",
        className,
      )}
    >
      {/* the form's id, aria-describedby and aria-invalid (FormControl) land on the input, so its label is its name */}
      <input
        {...props}
        inputMode="decimal"
        autoComplete="off"
        value={raw}
        placeholder="0"
        onBlur={onBlur}
        aria-invalid={invalid || undefined}
        onChange={(event) => {
          const digits = event.target.value.replace(/[^\d.]/g, "")
          const [whole = "", ...rest] = digits.split(".")
          const next = decimals === 0 || !rest.length ? whole : `${whole || "0"}.${rest.join("").slice(0, decimals)}`
          setRaw(next)
          onChange(next === "" ? null : Number(next))
        }}
        className="w-full min-w-0 bg-transparent text-sm tabular-nums outline-none placeholder:text-muted-foreground"
      />
      <span aria-hidden className="shrink-0 text-caption text-muted-foreground">
        {unit}
      </span>
    </div>
  )
}
