"use client";

import { motion } from "motion/react";
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A segmented control with a sliding thumb. Keyboard: arrows move between options. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  size = "md",
  className,
  fill,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode; icon?: ReactNode; count?: number | string; disabled?: boolean }[];
  label: string;
  size?: "sm" | "md" | "lg";
  className?: string;
  fill?: boolean;
}) {
  const id = useId();
  const h = size === "sm" ? "h-7 text-xs" : size === "lg" ? "h-11 text-sm" : "h-8 text-[0.8125rem]";
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("inline-flex items-center gap-0.5 rounded-lg border bg-muted/60 p-0.5", fill && "flex w-full", className)}
      onKeyDown={(e) => {
        const i = options.findIndex((o) => o.value === value);
        const rtl = document.documentElement.dir === "rtl";
        const dir = (e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0) * (rtl ? -1 : 1);
        if (!dir) return;
        e.preventDefault();
        const next = options[(i + dir + options.length) % options.length];
        if (next && !next.disabled) onChange(next.value);
      }}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            disabled={o.disabled}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative inline-flex items-center justify-center gap-1.5 rounded-md px-3 font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-40",
              h,
              fill && "flex-1",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {active ? (
              <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-md bg-card shadow-xs ring-1 ring-border" transition={{ type: "spring", stiffness: 520, damping: 40 }} />
            ) : null}
            <span className="relative flex items-center gap-1.5">
              {o.icon}
              {o.label}
              {o.count !== undefined ? <span className={cn("tabular-nums", active ? "text-primary-ink" : "opacity-70")}>{o.count}</span> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
