"use client";

import { Minus, Plus } from "lucide-react";
import { useRef } from "react";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";

/** − value +. Holding a button repeats, faster the longer it is held. */
export function NumberStepper({
  value,
  onChange,
  min = 0,
  max = 999,
  step = 1,
  size = "md",
  label,
  className,
  format,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  size?: "sm" | "md" | "lg";
  label?: string;
  className?: string;
  format?: (v: number) => string;
}) {
  const fmt = useFormat();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const current = useRef(value);
  const clamp = (v: number) => Math.min(max, Math.max(min, +v.toFixed(3)));
  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  const start = (dir: 1 | -1) => {
    current.current = value;
    let delay = 380;
    let count = 0;
    const tickOnce = () => {
      const next = clamp(current.current + dir * step * (count > 10 ? 5 : 1));
      if (next === current.current) return stop();
      current.current = next;
      onChange(next);
      count++;
      delay = Math.max(45, delay * 0.82);
      timer.current = setTimeout(tickOnce, delay);
    };
    tickOnce();
  };
  const s = size === "sm" ? "h-8 [&_button]:w-8 text-sm" : size === "lg" ? "h-14 [&_button]:w-14 text-xl" : "h-10 [&_button]:w-10 text-base";
  return (
    <div className={cn("inline-flex items-center overflow-hidden rounded-lg border bg-card shadow-xs", s, className)} role="group" aria-label={label}>
      {([-1, 1] as const).map((dir) => (
        <button
          key={dir}
          type="button"
          aria-label={dir < 0 ? "Decrease" : "Increase"}
          disabled={dir < 0 ? value <= min : value >= max}
          onPointerDown={(e) => {
            e.preventDefault();
            start(dir);
          }}
          onPointerUp={stop}
          onPointerLeave={stop}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onChange(clamp(value + dir * step));
            }
          }}
          className={cn("grid h-full place-items-center text-muted-foreground transition-colors select-none hover:bg-muted hover:text-foreground disabled:opacity-30", dir < 0 ? "order-first" : "order-last")}
        >
          {dir < 0 ? <Minus className="size-4" /> : <Plus className="size-4" />}
        </button>
      ))}
      <output className="min-w-10 px-1 text-center font-semibold tabular-nums" aria-live="polite">
        {format ? format(value) : fmt.number(value)}
      </output>
    </div>
  );
}
