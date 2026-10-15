"use client";

import { Check, ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";

export type FilterOption = { value: string; label: ReactNode; icon?: ReactNode; count?: number };

/** A filter pill that opens a checklist (multi-select), with live counts per option. */
export function FilterPopover({
  label,
  options,
  value,
  onChange,
  icon,
  className,
  width = "w-60",
}: {
  label: string;
  options: FilterOption[];
  value: string[];
  onChange: (v: string[]) => void;
  icon?: ReactNode;
  className?: string;
  width?: string;
}) {
  const t = useTranslations("common.actions");
  const fmt = useFormat();
  const active = value.length > 0;
  const first = active ? options.find((o) => o.value === value[0]) : undefined;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[0.8125rem] font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-primary/30",
            active ? "border-primary-ink/40 bg-accent text-accent-foreground" : "border-dashed bg-card text-foreground hover:bg-muted",
            className,
          )}
        >
          {icon}
          {label}
          {active ? (
            <>
              <span className="h-3.5 w-px bg-current opacity-25" />
              <span className="max-w-28 truncate font-normal">{value.length === 1 && first ? first.label : fmt.integer(value.length)}</span>
            </>
          ) : null}
          <ChevronDown className="size-3.5 opacity-60" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className={cn("p-1.5", width)}>
        <p className="px-2 pt-1 pb-1.5 text-xs font-medium text-muted-foreground">{label}</p>
        <div className="max-h-72 overflow-y-auto" role="listbox" aria-multiselectable aria-label={label}>
          {options.map((o) => {
            const on = value.includes(o.value);
            return (
              <button
                key={o.value}
                type="button"
                role="option"
                aria-selected={on}
                onClick={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])}
                className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-start text-sm hover:bg-muted"
              >
                <span className={cn("grid size-4 shrink-0 place-items-center rounded-[4px] border", on ? "border-primary-ink bg-primary-ink text-background" : "border-input")}>{on ? <Check className="size-3" strokeWidth={3} /> : null}</span>
                {o.icon}
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
                {o.count !== undefined ? <span className={cn("text-xs tabular-nums", o.count ? "text-muted-foreground" : "text-muted-foreground/50")}>{fmt.integer(o.count)}</span> : null}
              </button>
            );
          })}
        </div>
        {active ? (
          <button type="button" onClick={() => onChange([])} className="mt-1 w-full rounded-md border-t px-2 pt-2 pb-1 text-start text-xs font-medium text-primary-ink hover:underline">
            {t("clear")}
          </button>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
