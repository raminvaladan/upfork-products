"use client";

import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";
import { DishImage } from "@/components/media/dish-image";
import { Button } from "@/components/ui/button";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Combo } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { uid } from "@/store/persist";
import { comboLine, comboPrice, slotOptions, type ComboChoice } from "../lib/lines";
import { usePosUi } from "../state";
import { useTicketActions } from "../use-ticket-actions";
import { SheetFrame } from "./sheet-frame";

/** Step by step: choose a burger → a side → a drink, with upcharges and the saving. */
export function ComboBuilder() {
  const t = useTranslations("pos.modifiers");
  const l = useL();
  const comboId = usePosUi((s) => s.combo);
  const set = usePosUi((s) => s.set);
  const combo = useDb((d) => (comboId ? d.combos[comboId] : undefined));
  return (
    <SheetFrame open={!!combo} onOpenChange={(o) => !o && set({ combo: null })} title={combo ? l.t(combo.name) : ""} closeLabel={t("close")}>
      {combo ? <Builder key={combo.id} combo={combo} /> : null}
    </SheetFrame>
  );
}

function Builder({ combo }: { combo: Combo }) {
  const t = useTranslations("pos.combo");
  const l = useL();
  const fmt = useFormat();
  const reduce = useReducedMotion();
  const items = useDb((d) => d.items);
  const set = usePosUi((s) => s.set);
  const { addLine } = useTicketActions();
  const [choices, setChoices] = useState<ComboChoice[]>(() => combo.slots.map((s) => ({ slotId: s.id, itemId: s.defaultItemId })));
  const steps = useMemo(() => combo.slots.filter((s) => slotOptions(combo, s.id, items).length > 1), [combo, items]);
  const [step, setStep] = useState(0);
  const summary = step >= steps.length;
  const price = comboPrice(combo, items, choices);
  const art = useRef<HTMLDivElement>(null);
  const slot = steps[step];

  const choose = (slotId: string, itemId: string) => {
    setChoices((cs) => cs.map((c) => (c.slotId === slotId ? { ...c, itemId } : c)));
    window.setTimeout(() => setStep((s) => Math.min(s + 1, steps.length)), reduce ? 0 : 160);
  };

  const add = () => {
    addLine(comboLine(combo, items, choices, { id: uid("ln"), qty: 1 }), art.current?.querySelector("[data-hero]") ?? art.current, choices[0]?.itemId);
    set({ combo: null });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="border-b px-5 pt-5 pb-4 pe-16">
        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("title")}</p>
        <h2 className="mt-0.5 text-xl font-semibold">{l.t(combo.name)}</h2>
        <div className="mt-3 flex items-center gap-1.5" aria-label={t("step", { n: Math.min(step + 1, steps.length + 1), total: steps.length + 1 })}>
          {[...steps, null].map((s, i) => (
            <span key={s?.id ?? "summary"} className={cn("h-1.5 flex-1 rounded-full transition-colors duration-300", i < step ? "bg-primary-ink" : i === step ? "bg-primary" : "bg-muted")} />
          ))}
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={summary ? "summary" : slot.id} initial={reduce ? { opacity: 0 } : { opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={reduce ? { opacity: 0 } : { opacity: 0, x: -24 }} transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}>
            {summary ? (
              <div ref={art} className="space-y-4">
                <h3 className="text-lg font-semibold">{t("summary")}</h3>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {choices.map((c, i) => {
                    const s = combo.slots.find((x) => x.id === c.slotId)!;
                    const up = s.upcharges?.[c.itemId] ?? 0;
                    const stepIndex = steps.findIndex((x) => x.id === s.id);
                    return (
                      <li key={c.slotId} className="flex items-center gap-3 rounded-xl border bg-card p-2 pe-3">
                        <span data-hero={i === 0 ? "" : undefined}>
                          <DishImage itemId={c.itemId} size={64} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs text-muted-foreground">{l.t(s.label)}</span>
                          <span className="block truncate font-medium">{l.t(items[c.itemId]?.name)}</span>
                          {up ? <span className="text-xs font-medium text-primary-ink tabular-nums">{t("upcharge", { amount: fmt.money(up) })}</span> : null}
                        </span>
                        {stepIndex >= 0 ? (
                          <Button size="sm" variant="ghost" onClick={() => setStep(stepIndex)}>
                            {t("edit")}
                          </Button>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
                <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl bg-muted/60 p-4">
                  <span className="text-sm text-muted-foreground line-through tabular-nums">{t("separately", { amount: fmt.money(price.full) })}</span>
                  {price.savings > 0 ? <span className="rounded-full bg-chip-success px-3 py-1 text-sm font-semibold text-chip-success-foreground">{t("save", { amount: fmt.money(price.savings) })}</span> : null}
                  <span className="w-full font-display text-3xl font-semibold tabular-nums">{fmt.money(price.price)}</span>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <h3 className="text-lg font-semibold">{l.t(slot.label)}</h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" role="radiogroup" aria-label={l.t(slot.label)}>
                  {slotOptions(combo, slot.id, items).map((it) => {
                    const on = choices.find((c) => c.slotId === slot.id)?.itemId === it.id;
                    const out = it.availability.status !== "available";
                    const up = slot.upcharges?.[it.id] ?? 0;
                    return (
                      <button
                        key={it.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        disabled={out}
                        onClick={() => choose(slot.id, it.id)}
                        className={cn(
                          "relative flex flex-col items-center gap-1 rounded-xl border bg-card p-3 text-center transition-[background-color,box-shadow] outline-none focus-visible:ring-[3px] focus-visible:ring-primary/35 disabled:opacity-45",
                          on ? "border-transparent bg-accent ring-[1.5px] ring-primary-ink" : "hover:bg-muted/60",
                        )}
                      >
                        {on ? <Check className="absolute end-2 top-2 size-4 text-primary-ink" strokeWidth={3} /> : null}
                        <DishImage itemId={it.id} size={92} className={cn(out && "grayscale")} />
                        <span className="line-clamp-2 text-sm leading-tight font-medium">{l.t(it.name)}</span>
                        <span className="text-xs text-muted-foreground tabular-nums">{up ? t("upcharge", { amount: fmt.money(up) }) : " "}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      <footer className="flex shrink-0 items-center gap-2 border-t bg-card/80 px-4 py-3 backdrop-blur md:px-5">
        <Button variant="outline" size="2xl" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
          <ArrowLeft className="rtl:-scale-x-100" />
          {t("back")}
        </Button>
        <span className="ms-auto hidden text-sm text-muted-foreground tabular-nums sm:block">{t("step", { n: Math.min(step + 1, steps.length + 1), total: steps.length + 1 })}</span>
        {summary ? (
          <Button size="2xl" className="min-w-0 flex-1 sm:flex-none" onClick={add}>
            {t("add", { price: fmt.money(price.price) })}
          </Button>
        ) : (
          <Button size="2xl" variant="ink" className="min-w-0 flex-1 sm:flex-none" onClick={() => setStep((s) => s + 1)}>
            {t("next")}
            <ArrowRight className="rtl:-scale-x-100" />
          </Button>
        )}
      </footer>
    </div>
  );
}
