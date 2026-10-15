"use client";

import { Check, Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Localized, ModifierGroup } from "@/mock/types";
import { defaultSelection, pickedCount, ruleFor, selectionDelta, type RuleOverride, type Selection } from "../lib/modifiers";
import { ItemThumb } from "./item-thumb";

export type PreviewGroup = ModifierGroup & { override?: RuleOverride };

/**
 * The POS modifier sheet, live: option tiles (single choice behaves like radios, multi like checkboxes),
 * counters on quantity options, the rule under each title, and the running price on the add button.
 */
export function ModifierSheetPreview({
  groups,
  dish,
  className,
}: {
  groups: PreviewGroup[];
  dish?: { id: string; name: Localized; price: number; image?: string };
  className?: string;
}) {
  const t = useTranslations("menu.sheet");
  const fmt = useFormat();
  const l = useL();
  const shape = groups.map((g) => `${g.id}:${g.options.map((o) => `${o.id}${o.isDefault ? "*" : ""}`).join(",")}`).join("|");
  const [state, setState] = useState<{ shape: string; sel: Selection }>(() => ({ shape, sel: defaultSelection(groups) }));
  // A different set of groups or defaults starts the sheet over.
  const sel = state.shape === shape ? state.sel : defaultSelection(groups);
  const setSel = (next: Selection) => setState({ shape, sel: next });
  const [qty, setQty] = useState(1);

  const rules = useMemo(() => Object.fromEntries(groups.map((g) => [g.id, ruleFor(g, g.override)])), [groups]);
  const unmet = groups.filter((g) => rules[g.id].required && pickedCount(sel[g.id]) < rules[g.id].min);
  const unit = (dish?.price ?? 0) + selectionDelta(groups, sel);

  const toggle = (g: PreviewGroup, optionId: string) => {
    const cur = { ...(sel[g.id] ?? {}) };
    const rule = rules[g.id];
    if (g.selection === "single") {
      if (cur[optionId] && !rule.required) setSel({ ...sel, [g.id]: {} });
      else setSel({ ...sel, [g.id]: { [optionId]: 1 } });
      return;
    }
    if (cur[optionId]) delete cur[optionId];
    else if (pickedCount(cur) < rule.max) cur[optionId] = 1;
    else return;
    setSel({ ...sel, [g.id]: cur });
  };
  const bump = (g: PreviewGroup, optionId: string, dir: 1 | -1) => {
    const cur = { ...(sel[g.id] ?? {}) };
    const next = (cur[optionId] ?? 0) + dir;
    if (next <= 0) delete cur[optionId];
    else cur[optionId] = Math.min(9, next);
    setSel({ ...sel, [g.id]: cur });
  };

  return (
    <div className={cn("flex flex-col overflow-hidden rounded-xl border bg-popover shadow-sm", className)} aria-label={t("label")}>
      {dish ? (
        <div className="flex items-center gap-3 border-b px-4 py-3" style={{ background: `linear-gradient(to bottom, color-mix(in oklch, var(--accent) 60%, transparent), transparent)` }}>
          <ItemThumb itemId={dish.id} src={dish.image} size={56} />
          <div className="min-w-0">
            <p className="truncate font-semibold">{l.t(dish.name) || t("untitled")}</p>
            <p className="text-sm text-muted-foreground tabular-nums">{fmt.money(dish.price)}</p>
          </div>
        </div>
      ) : null}
      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
        {groups.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">{t("none")}</p> : null}
        {groups.map((g) => {
          const rule = rules[g.id];
          const picked = pickedCount(sel[g.id]);
          const missing = rule.required && picked < rule.min;
          return (
            <section key={g.id} aria-label={l.t(g.name)}>
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <h4 className="text-sm font-semibold">{l.t(g.name) || t("untitled")}</h4>
                <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium", missing ? "bg-chip-danger text-chip-danger-foreground" : rule.required ? "bg-chip-warning text-chip-warning-foreground" : "bg-chip-neutral text-chip-neutral-foreground")}>
                  {rule.required ? t("required") : t("optional")} · {g.selection === "single" ? t("chooseOne") : rule.min > 0 ? t("chooseRange", { min: fmt.integer(rule.min), max: fmt.integer(rule.max) }) : t("upTo", { max: fmt.integer(rule.max) })}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {g.options.map((o) => {
                  const q = sel[g.id]?.[o.id] ?? 0;
                  const on = q > 0;
                  const full = g.selection === "multi" && !on && picked >= rule.max;
                  return (
                    <div
                      key={o.id}
                      role={g.selection === "single" ? "radio" : "checkbox"}
                      aria-checked={on}
                      aria-disabled={full}
                      tabIndex={0}
                      onClick={() => !full && toggle(g, o.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          if (!full) toggle(g, o.id);
                        }
                      }}
                      className={cn(
                        "relative flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-start text-sm transition-[border-color,background-color] outline-none select-none focus-visible:ring-[3px] focus-visible:ring-primary/30",
                        on ? "border-primary-ink/60 bg-accent text-accent-foreground" : "bg-card hover:bg-muted",
                        full && "cursor-not-allowed opacity-45",
                      )}
                    >
                      <span className={cn("grid size-4 shrink-0 place-items-center border-[1.5px]", g.selection === "single" ? "rounded-full" : "rounded-[4px]", on ? "border-primary-ink bg-primary-ink text-background" : "border-muted-foreground/50")}>
                        {on ? g.selection === "single" ? <span className="size-1.5 rounded-full bg-background" /> : <Check className="size-3" strokeWidth={3} /> : null}
                      </span>
                      <span className="min-w-0 flex-1 leading-tight">
                        <span className="block truncate font-medium">{l.t(o.name) || t("untitled")}</span>
                        {o.priceDelta.amount ? <span className="text-xs text-muted-foreground tabular-nums">{fmt.money(o.priceDelta.amount, { sign: true })}</span> : null}
                      </span>
                      {o.allowQty && on ? (
                        <span className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          <button type="button" aria-label={t("less")} onClick={() => bump(g, o.id, -1)} className="grid size-7 place-items-center rounded-md border bg-card text-foreground hover:bg-muted">
                            <Minus className="size-3.5" />
                          </button>
                          <span className="w-4 text-center text-sm font-semibold tabular-nums">{fmt.integer(q)}</span>
                          <button type="button" aria-label={t("more")} onClick={() => bump(g, o.id, 1)} className="grid size-7 place-items-center rounded-md border bg-card text-foreground hover:bg-muted">
                            <Plus className="size-3.5" />
                          </button>
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      <div className="flex items-center gap-3 border-t bg-card px-4 py-3">
        <div className="inline-flex h-11 items-center overflow-hidden rounded-lg border">
          <button type="button" aria-label={t("less")} disabled={qty <= 1} onClick={() => setQty(qty - 1)} className="grid h-full w-10 place-items-center hover:bg-muted disabled:opacity-30">
            <Minus className="size-4" />
          </button>
          <span className="w-7 text-center font-semibold tabular-nums">{fmt.integer(qty)}</span>
          <button type="button" aria-label={t("more")} onClick={() => setQty(Math.min(20, qty + 1))} className="grid h-full w-10 place-items-center hover:bg-muted">
            <Plus className="size-4" />
          </button>
        </div>
        <Button
          type="button"
          size="lg"
          className="h-11 flex-1 justify-between"
          disabled={unmet.length > 0}
          onClick={() => toast(t("previewToast", { qty: fmt.integer(qty), name: dish ? l.t(dish.name) : t("untitled"), total: fmt.money(unit * qty) }))}
        >
          <span>{unmet.length ? t("missing", { group: l.t(unmet[0].name) }) : t("add")}</span>
          <span className="tabular-nums">{fmt.money(unit * qty)}</span>
        </Button>
      </div>
    </div>
  );
}
