"use client";

import { Clock3 } from "lucide-react";
import { useTranslations } from "next-intl";
import { DishImage } from "@/components/media/dish-image";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Combo } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { comboPrice } from "../lib/lines";
import { comboOpen } from "../selectors";
import { usePosUi } from "../state";
import { useMenu } from "./use-menu";

/** Combos as cards: the dishes fanned out, the combo price and what the guest saves. */
export function ComboGrid() {
  const { combos, channel, now } = useMenu();
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-28 md:px-4 lg:pb-6">
      <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-x-3 gap-y-1 pt-2">
        {combos.map((c) => (
          <ComboCard key={c.id} combo={c} open={comboOpen(c, channel, now)} />
        ))}
      </div>
    </div>
  );
}

function ComboCard({ combo, open }: { combo: Combo; open: boolean }) {
  const t = useTranslations("pos.grid");
  const l = useL();
  const fmt = useFormat();
  const items = useDb((d) => d.items);
  const set = usePosUi((s) => s.set);
  const defaults = combo.slots.map((s) => ({ slotId: s.id, itemId: s.defaultItemId }));
  const { price, savings } = comboPrice(combo, items, defaults);
  const faces = [...new Set(defaults.map((d) => d.itemId))].slice(0, 3);
  const hours = combo.schedule?.[0];
  return (
    <button
      type="button"
      disabled={!open}
      onClick={() => set({ combo: combo.id })}
      className={cn(
        "group relative mt-8 flex flex-col rounded-xl border bg-card text-start shadow-xs transition-[box-shadow,transform] duration-200 outline-none",
        open ? "hover:-translate-y-0.5 hover:shadow-sm focus-visible:ring-[3px] focus-visible:ring-primary/35 active:scale-[0.99]" : "opacity-60",
      )}
    >
      <div className="relative h-[92px] rounded-t-xl" style={{ background: "radial-gradient(120% 90% at 50% 100%, var(--chip-plum) 0%, color-mix(in oklch, var(--chip-plum) 45%, transparent) 60%, transparent 100%)" }}>
        <div className="absolute inset-x-0 -top-8 flex justify-center transition-transform duration-300 group-hover:-translate-y-1">
          {faces.map((id, i) => (
            <span key={id} className={cn("-mx-3", i === 1 && "z-[1] -translate-y-1.5")} style={{ rotate: `${(i - (faces.length - 1) / 2) * 8}deg` }}>
              <DishImage itemId={id} size={faces.length > 2 ? 92 : 108} plate={false} />
            </span>
          ))}
        </div>
        {savings > 0 ? <span className="absolute end-2 top-2 rounded-full bg-success px-2 py-0.5 text-[11px] font-semibold text-success-foreground shadow-xs">{t("comboSave", { amount: fmt.money(savings) })}</span> : null}
      </div>
      <div className="flex flex-1 flex-col gap-1 px-3 pt-2.5 pb-3">
        <p className="font-semibold">{l.t(combo.name)}</p>
        <p className="line-clamp-2 text-xs text-muted-foreground">{l.t(combo.description)}</p>
        <div className="mt-auto flex items-center gap-2 pt-1.5">
          <span className="font-semibold tabular-nums">{fmt.money(price)}</span>
          <span className="text-xs text-muted-foreground">{t("comboItems", { count: combo.slots.length })}</span>
          {hours ? (
            <span className={cn("ms-auto inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium", open ? "bg-muted text-muted-foreground" : "bg-chip-warning text-chip-warning-foreground")}>
              <Clock3 className="size-3" />
              {t("comboWhen", { from: fmt.digits(hours.from), to: fmt.digits(hours.to) })}
            </span>
          ) : null}
        </div>
      </div>
    </button>
  );
}
