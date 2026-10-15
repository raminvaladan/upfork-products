"use client";

import { AlertTriangle, Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { Allergen } from "@/mock/types";

export const ALLERGENS: Allergen[] = ["gluten", "crustaceans", "eggs", "fish", "peanuts", "soy", "milk", "nuts", "celery", "mustard", "sesame", "sulphites", "lupin", "molluscs"];
export type AllergyEntry = { allergen: Allergen; severity: "mild" | "severe" };

/** Allergies as chips: tap a chip to switch mild/severe, × to remove, + to add from the EU-14 list. */
export function AllergyEditor({ value, onChange, disabled }: { value: AllergyEntry[]; onChange: (v: AllergyEntry[]) => void; disabled?: boolean }) {
  const t = useTranslations("guests.profile");
  const ta = useTranslations("data.allergen");
  const left = ALLERGENS.filter((a) => !value.some((v) => v.allergen === a));
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {value.map((a) => (
        <span key={a.allergen} className={cn("inline-flex h-8 items-center gap-1 rounded-full ps-2.5 pe-1 text-[0.8125rem] font-medium", a.severity === "severe" ? "bg-chip-danger text-chip-danger-foreground" : "bg-chip-warning text-chip-warning-foreground")}>
          <button type="button" disabled={disabled} onClick={() => onChange(value.map((v) => (v.allergen === a.allergen ? { ...v, severity: v.severity === "severe" ? "mild" : "severe" } : v)))} className="inline-flex items-center gap-1 outline-none focus-visible:underline" title={t(`severity.${a.severity === "severe" ? "mild" : "severe"}`)}>
            <AlertTriangle className="size-3.5" />
            {ta(a.allergen)}
            <span className="text-[11px] opacity-75">· {t(`severity.${a.severity}`)}</span>
          </button>
          {!disabled ? (
            <button type="button" onClick={() => onChange(value.filter((v) => v.allergen !== a.allergen))} className="grid size-6 place-items-center rounded-full hover:bg-black/10" aria-label={`${ta(a.allergen)} ×`}>
              <X className="size-3.5" />
            </button>
          ) : null}
        </span>
      ))}
      {!disabled && left.length ? (
        <Popover>
          <PopoverTrigger asChild>
            <Button type="button" size="sm" variant="outline" className="h-8 rounded-full border-dashed">
              <Plus />
              {t("addAllergy")}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-64 p-2">
            <div className="grid grid-cols-2 gap-1">
              {left.map((a) => (
                <button key={a} type="button" onClick={() => onChange([...value, { allergen: a, severity: "mild" }])} className="rounded-md px-2 py-1.5 text-start text-sm hover:bg-muted">
                  {ta(a)}
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>
      ) : null}
    </div>
  );
}
