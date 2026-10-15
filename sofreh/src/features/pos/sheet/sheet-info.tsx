"use client";

import { Clock3 } from "lucide-react";
import { useTranslations } from "next-intl";
import { AnimatedNumber } from "@/components/domain/animated-number";
import { DishBadges } from "@/components/domain/dish-card";
import { AllergenIcon, DietIcon, SpiceLevel } from "@/components/icons/diet";
import { DishImage } from "@/components/media/dish-image";
import { useFormat, useL } from "@/hooks/use-format";
import type { MenuItem } from "@/mock/types";
import type { useModifierState } from "./use-modifier-state";

/** The sheet's start column: the dish on its tint, what it is, and the live price breakdown. */
export function SheetInfo({ item, m }: { item: MenuItem; m: ReturnType<typeof useModifierState> }) {
  const t = useTranslations("pos.modifiers");
  const l = useL();
  const fmt = useFormat();
  return (
    <div className="flex flex-col">
      <div
        className="relative grid h-48 place-items-center md:h-60"
        style={{ background: `radial-gradient(90% 90% at 50% 60%, var(--plate-${item.categoryId}) 0%, color-mix(in oklch, var(--plate-${item.categoryId}) 40%, transparent) 70%, transparent 100%)` }}
      >
        <span data-hero className="animate-rise">
          <DishImage itemId={item.id} size={196} plate={false} />
        </span>
        <DishBadges badges={item.badges} max={2} className="absolute start-4 top-4" />
      </div>
      <div className="space-y-3 px-4 pt-3 pb-5 md:px-5">
        <div>
          <h2 className="text-xl leading-tight font-semibold">{l.t(item.name)}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{l.t(item.description)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
          <span className="font-semibold tabular-nums">{fmt.money(m.base)}</span>
          <span className="inline-flex items-center gap-1 text-muted-foreground tabular-nums">
            <Clock3 className="size-3.5" />
            {t("prepTime", { min: fmt.integer(item.prepMinutes) })}
          </span>
          <SpiceLevel level={item.spice} />
        </div>
        {item.diet.length || item.allergens.length ? (
          <div className="flex flex-wrap gap-1.5">
            {item.diet.map((d) => (
              <span key={d} className="inline-flex h-7 items-center rounded-full border bg-card px-2">
                <DietIcon diet={d} />
              </span>
            ))}
            {item.allergens.map((a) => (
              <span key={a} className="inline-flex h-7 items-center rounded-full bg-chip-warning px-2.5 text-chip-warning-foreground">
                <AllergenIcon allergen={a} withLabel className="[&_svg]:size-3.5" />
              </span>
            ))}
          </div>
        ) : null}
        <dl className="space-y-1 rounded-lg border bg-card p-3 text-sm">
          <dt className="sr-only">{t("breakdown")}</dt>
          <div className="flex justify-between gap-3">
            <span className="text-muted-foreground">{t("base")}</span>
            <span className="tabular-nums">{fmt.money(m.base)}</span>
          </div>
          {m.mods.map((x) => (
            <div key={`${x.groupId}:${x.optionId}`} className="flex justify-between gap-3 text-muted-foreground">
              <span className="min-w-0 truncate">
                {l.t(x.nameSnapshot)}
                {x.qty ? ` × ${fmt.integer(x.qty)}` : ""}
              </span>
              <span className="tabular-nums">{x.priceDelta ? `+${fmt.money(x.priceDelta * (x.qty ?? 1))}` : "—"}</span>
            </div>
          ))}
          {m.qty > 1 ? (
            <div className="flex justify-between gap-3 border-t pt-1 text-muted-foreground">
              <span>{t("unit")}</span>
              <span className="tabular-nums">
                {fmt.money(m.unit)} × {fmt.integer(m.qty)}
              </span>
            </div>
          ) : null}
          <div className="flex justify-between gap-3 border-t pt-1.5 font-semibold">
            <span>{t("lineTotal")}</span>
            <AnimatedNumber value={m.total} duration={0.3} format={(n) => fmt.money(Math.round(n))} className="tabular-nums" />
          </div>
        </dl>
      </div>
    </div>
  );
}
