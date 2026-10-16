"use client";

import { ChevronsUpDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { matchScore } from "@/lib/search";
import type { Ingredient } from "@/mock/types";
import { useDb } from "@/store/hooks";

/** Searchable ingredient list (English or Persian), with stock on hand and unit cost. */
export function IngredientPicker({
  value,
  onChange,
  exclude = [],
  trigger,
  className,
  invalid,
}: {
  value?: string;
  onChange: (ing: Ingredient) => void;
  exclude?: string[];
  trigger?: ReactNode;
  className?: string;
  invalid?: boolean;
}) {
  const t = useTranslations("menu.recipe");
  const tu = useTranslations("common.units");
  const fmt = useFormat();
  const l = useL();
  const ingredients = useDb((d) => d.ingredients);
  const [open, setOpen] = useState(false);
  const current = value ? ingredients[value] : undefined;
  const list = Object.values(ingredients)
    .filter((i) => !exclude.includes(i.id) || i.id === value)
    .sort((a, b) => l.t(a.name).localeCompare(l.t(b.name), l.locale));
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {trigger ?? (
          <button
            type="button"
            data-invalid={invalid || undefined}
            className={cn("flex h-8 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-input bg-card px-2.5 text-start text-sm shadow-xs outline-none focus-visible:border-primary-ink focus-visible:ring-[3px] focus-visible:ring-primary/30 data-invalid:border-destructive dark:bg-input/30", className)}
          >
            <span className={cn("truncate", !current && "text-muted-foreground")}>{current ? l.t(current.name) : t("pick")}</span>
            <ChevronsUpDown className="size-3.5 shrink-0 opacity-50" />
          </button>
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 p-0">
        <Command filter={(v, s) => matchScore(v, s)}>
          <CommandInput placeholder={t("search")} />
          <CommandList>
            <CommandEmpty>{t("noMatch")}</CommandEmpty>
            <CommandGroup>
              {list.map((i) => (
                <CommandItem
                  key={i.id}
                  value={`${i.name.en} ${i.name.fa} ${i.id}`}
                  onSelect={() => {
                    onChange(i);
                    setOpen(false);
                  }}
                >
                  <span className="min-w-0 flex-1 truncate">{l.t(i.name)}</span>
                  <span className={cn("text-xs tabular-nums", i.onHand < i.min ? "text-warning-ink" : "text-muted-foreground")}>
                    {fmt.number(i.onHand)} {tu(i.unit)}
                  </span>
                  <span className="w-20 text-end text-xs text-muted-foreground tabular-nums">
                    {fmt.money(i.costPerUnit)}/{tu(i.unit)}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
