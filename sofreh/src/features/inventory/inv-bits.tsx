"use client";

import { Beef, Carrot, Croissant, CupSoda, Fish, Flame, Milk, Package, Wheat, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Ingredient, Unit } from "@/mock/types";

const icons: Record<Ingredient["category"], LucideIcon> = { produce: Carrot, meat: Beef, seafood: Fish, dairy: Milk, dry: Wheat, bakery: Croissant, beverage: CupSoda, spice: Flame, packaging: Package };
const tints: Record<Ingredient["category"], string> = {
  produce: "bg-chip-success text-chip-success-foreground",
  meat: "bg-chip-danger text-chip-danger-foreground",
  seafood: "bg-chip-info text-chip-info-foreground",
  dairy: "bg-chip-neutral text-chip-neutral-foreground",
  dry: "bg-chip-warning text-chip-warning-foreground",
  bakery: "bg-chip-warning text-chip-warning-foreground",
  beverage: "bg-chip-turquoise text-chip-turquoise-foreground",
  spice: "bg-chip-plum text-chip-plum-foreground",
  packaging: "bg-chip-neutral text-chip-neutral-foreground",
};

export function IngredientIcon({ category, size = "md", className }: { category: Ingredient["category"]; size?: "sm" | "md" | "lg"; className?: string }) {
  const Icon = icons[category];
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-lg", tints[category], size === "sm" ? "size-7" : size === "lg" ? "size-12 rounded-xl" : "size-9", className)} aria-hidden>
      <Icon className={size === "sm" ? "size-3.5" : size === "lg" ? "size-6" : "size-4.5"} />
    </span>
  );
}

/** A quantity with its unit, in the locale's digits (2.5 kg · ۲٫۵ کیلو). */
export function useQty() {
  const fmt = useFormat();
  const tu = useTranslations("common.units");
  return (qty: number, unit: Unit, opts: { sign?: boolean } = {}) => {
    const digits = unit === "pc" || unit === "g" || unit === "ml" ? 0 : Math.abs(qty) < 10 ? 2 : 1;
    const n = fmt.number(Math.abs(qty), { maximumFractionDigits: digits });
    const sign = opts.sign ? (qty > 0 ? "+" : qty < 0 ? "−" : "") : qty < 0 ? "−" : "";
    return `${sign}${n} ${tu(unit)}`;
  };
}

/** On hand against par, with ticks for the minimum and maximum. */
export function LevelBar({ ing, className }: { ing: Pick<Ingredient, "onHand" | "par" | "min" | "max">; className?: string }) {
  const scale = Math.max(ing.max, ing.onHand, 1);
  const pct = (v: number) => `${Math.min(100, (v / scale) * 100)}%`;
  const tone = ing.onHand <= 0 ? "bg-destructive" : ing.onHand < ing.min ? "bg-warning" : ing.onHand < ing.par ? "bg-primary" : "bg-success";
  return (
    <span className={cn("relative block h-2 w-28 rounded-full bg-muted", className)} aria-hidden>
      <span className={cn("absolute inset-y-0 start-0 rounded-full", tone)} style={{ width: pct(ing.onHand) }} />
      <span className="absolute -inset-y-0.5 w-px bg-destructive/70" style={{ insetInlineStart: pct(ing.min) }} />
      <span className="absolute -inset-y-1 w-0.5 rounded bg-foreground/60" style={{ insetInlineStart: pct(ing.par) }} />
    </span>
  );
}
