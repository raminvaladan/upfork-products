"use client";

import { Check, Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { forwardRef } from "react";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { ModifierGroup } from "@/mock/types";
import { groupMin, pickedCount, type Selection } from "../lib/lines";

type Props = {
  group: ModifierGroup;
  sel: Selection;
  onToggle: (optionId: string) => void;
  onQty: (optionId: string, qty: number) => void;
  /** Shakes the group (missing choice, or full). */
  shake?: boolean;
  invalid?: boolean;
};

/** One modifier group: large radio tiles (single) or checkbox tiles with a counter (multi); quantity options get steppers. */
export const ModifierGroupTiles = forwardRef<HTMLElement, Props>(function ModifierGroupTiles({ group: g, sel, onToggle, onQty, shake, invalid }, ref) {
  const t = useTranslations("pos.modifiers");
  const l = useL();
  const fmt = useFormat();
  const picked = pickedCount(sel, g.id);
  const min = groupMin(g);
  const rule = g.selection === "single" ? t("chooseOne") : min > 0 ? t("chooseRange", { min, max: g.max }) : t("chooseUpTo", { max: g.max });
  return (
    <section ref={ref} aria-labelledby={`grp-${g.id}`} className={cn("scroll-mt-4 rounded-xl", shake && "animate-shake")}>
      <header className="mb-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <h3 id={`grp-${g.id}`} className="text-[0.9375rem] font-semibold">
          {l.t(g.name)}
        </h3>
        <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", min > 0 ? (invalid ? "bg-chip-danger text-chip-danger-foreground" : "bg-chip-warning text-chip-warning-foreground") : "bg-muted text-muted-foreground")}>
          {min > 0 ? t("required") : t("optional")}
        </span>
        <span className="text-xs text-muted-foreground">{rule}</span>
        {g.selection === "multi" ? <span className="ms-auto text-xs font-medium text-muted-foreground tabular-nums">{t("picked", { count: fmt.integer(picked), max: fmt.integer(g.max) })}</span> : null}
      </header>
      <div role={g.selection === "single" ? "radiogroup" : "group"} aria-labelledby={`grp-${g.id}`} className="grid grid-cols-2 gap-2 lg:grid-cols-3">
        {g.options.map((o) => {
          const qty = sel[g.id]?.[o.id] ?? 0;
          const on = qty > 0;
          const delta = o.priceDelta.amount;
          return (
            <div
              key={o.id}
              className={cn(
                "relative flex min-h-14 flex-col justify-center rounded-lg border bg-card transition-[background-color,box-shadow,border-color] duration-150",
                on ? "border-transparent bg-accent text-accent-foreground ring-[1.5px] ring-primary-ink" : "hover:bg-muted/60",
              )}
            >
              <button
                type="button"
                role={g.selection === "single" ? "radio" : "checkbox"}
                aria-checked={on}
                onClick={() => onToggle(o.id)}
                className="flex min-h-14 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-start outline-none focus-visible:ring-[3px] focus-visible:ring-primary/35"
              >
                <span
                  className={cn(
                    "grid size-5 shrink-0 place-items-center border-[1.5px] transition-colors",
                    g.selection === "single" ? "rounded-full" : "rounded-[5px]",
                    on ? "border-primary-ink bg-primary-ink text-background" : "border-muted-foreground/40",
                  )}
                  aria-hidden
                >
                  {on ? g.selection === "single" ? <span className="size-2 rounded-full bg-background" /> : <Check className="size-3.5" strokeWidth={3} /> : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm leading-snug font-medium">{l.t(o.name)}</span>
                  <span className={cn("block text-xs tabular-nums", on ? "text-accent-foreground/80" : "text-muted-foreground")}>
                    {delta > 0 ? `+${fmt.money(delta)}` : delta < 0 ? fmt.money(delta) : t("included")}
                  </span>
                </span>
              </button>
              {o.allowQty && on ? (
                <div className="flex items-center justify-end gap-1 px-2 pb-2" role="group" aria-label={`${l.t(o.name)} × ${qty}`}>
                  <button type="button" onClick={() => onQty(o.id, qty - 1)} className="grid size-9 place-items-center rounded-md border bg-card text-foreground hover:bg-muted" aria-label="−">
                    <Minus className="size-4" />
                  </button>
                  <output className="w-7 text-center text-sm font-semibold tabular-nums">{fmt.integer(qty)}</output>
                  <button type="button" onClick={() => onQty(o.id, Math.min(5, qty + 1))} className="grid size-9 place-items-center rounded-md border bg-card text-foreground hover:bg-muted" aria-label="+">
                    <Plus className="size-4" />
                  </button>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
});
