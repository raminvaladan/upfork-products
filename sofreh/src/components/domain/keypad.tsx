"use client";

import { Delete } from "lucide-react";
import { useEffect } from "react";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";

/**
 * A numeric keypad for PINs and cash. Physical keys work too (digits, Backspace, Enter, the decimal key).
 * Digits render in the active digit set; the values passed back are always Latin.
 */
export function Keypad({
  onDigit,
  onBackspace,
  onEnter,
  decimal,
  extra,
  size = "md",
  listen = true,
  className,
}: {
  onDigit: (d: string) => void;
  onBackspace: () => void;
  onEnter?: () => void;
  /** Show a decimal key (cash entry in currencies with cents) or a "00" key. */
  decimal?: "." | "00" | null;
  /** Replaces the bottom-start key. */
  extra?: { label: string; onClick: () => void };
  size?: "sm" | "md" | "lg";
  listen?: boolean;
  className?: string;
}) {
  const fmt = useFormat();
  useEffect(() => {
    if (!listen) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      const k = e.key.replace(/[۰-۹]/g, (c) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(c)));
      if (/^\d$/.test(k)) {
        e.preventDefault();
        onDigit(k);
      } else if (k === "Backspace") {
        e.preventDefault();
        onBackspace();
      } else if (k === "Enter" && onEnter) {
        e.preventDefault();
        onEnter();
      } else if ((k === "." || k === ",") && decimal === ".") onDigit(".");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listen, onDigit, onBackspace, onEnter, decimal]);

  const h = size === "sm" ? "h-11 text-lg" : size === "lg" ? "h-16 text-2xl" : "h-14 text-xl";
  const key = cn(
    "grid place-items-center rounded-lg border bg-card font-medium tabular-nums shadow-xs transition-[background-color,transform] duration-100 select-none hover:bg-muted active:scale-[0.97] active:bg-accent",
    h,
  );
  const bottomStart = extra ? (
    <button type="button" className={cn(key, "text-sm font-semibold")} onClick={extra.onClick}>
      {extra.label}
    </button>
  ) : decimal ? (
    <button type="button" className={key} onClick={() => onDigit(decimal)}>
      {decimal === "." ? (fmt.locale === "fa" ? "٫" : ".") : fmt.digits("00")}
    </button>
  ) : (
    <span />
  );
  return (
    <div className={cn("grid grid-cols-3 gap-2", className)} dir="ltr">
      {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
        <button key={d} type="button" className={key} onClick={() => onDigit(d)}>
          {fmt.digits(d)}
        </button>
      ))}
      {bottomStart}
      <button type="button" className={key} onClick={() => onDigit("0")}>
        {fmt.digits("0")}
      </button>
      <button type="button" className={cn(key, "text-muted-foreground")} onClick={onBackspace} aria-label="Backspace">
        <Delete className="size-5" />
      </button>
    </div>
  );
}
