"use client";

import { Check, X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A toggleable filter pill with an optional count. */
export function FilterChip({
  active,
  onClick,
  children,
  count,
  icon,
  onClear,
  className,
}: {
  active?: boolean;
  onClick?: () => void;
  children: ReactNode;
  count?: number | string;
  icon?: ReactNode;
  onClear?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={!!active}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[0.8125rem] font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-primary/30",
        active ? "border-primary-ink/40 bg-accent text-accent-foreground" : "bg-card text-foreground hover:bg-muted",
        className,
      )}
    >
      {active && !icon ? <Check className="size-3.5" /> : icon}
      {children}
      {count !== undefined ? <span className={cn("tabular-nums", active ? "opacity-80" : "text-muted-foreground")}>{count}</span> : null}
      {active && onClear ? (
        <span
          role="button"
          tabIndex={-1}
          aria-label="Clear"
          onClick={(e) => {
            e.stopPropagation();
            onClear();
          }}
          className="-me-1 grid size-5 place-items-center rounded-full hover:bg-black/10"
        >
          <X className="size-3" />
        </span>
      ) : null}
    </button>
  );
}
