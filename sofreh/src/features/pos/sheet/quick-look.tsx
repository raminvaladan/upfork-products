"use client";

import { Clock3, Flame, Plus, SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { DishBadges } from "@/components/domain/dish-card";
import { AllergenIcon, DietIcon, SpiceLevel } from "@/components/icons/diet";
import { DishImage } from "@/components/media/dish-image";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useFormat, useL } from "@/hooks/use-format";
import { canMake } from "@/store/actions/stock";
import { useDb } from "@/store/hooks";
import { itemCost, priceFor } from "../lib/lines";
import { usePosUi } from "../state";
import { useDraft, useOperator } from "../use-pos";
import { useTicketActions } from "../use-ticket-actions";

/** Long-press / right-click on a dish: what's in it, allergens, stock — and cost and margin for managers. */
export function QuickLook() {
  const t = useTranslations("pos.quickLook");
  const l = useL();
  const fmt = useFormat();
  const id = usePosUi((s) => s.quickLook);
  const set = usePosUi((s) => s.set);
  const item = useDb((d) => (id ? d.items[id] : undefined));
  const ingredients = useDb((d) => d.ingredients);
  const items = useDb((d) => d.items);
  const station = useDb((d) => (item ? d.stations[item.stationId] : undefined));
  const draft = useDraft();
  const op = useOperator();
  const { tapItem } = useTicketActions();
  const stock = useMemo(() => (item ? canMake({ items, ingredients }, item.id) : 0), [item, items, ingredients]);
  if (!item) return <Dialog open={false} />;
  const price = priceFor(item, draft.channel === "qr" ? "dine_in" : draft.channel);
  const cost = itemCost(item, ingredients);
  const close = () => set({ quickLook: null });
  return (
    <Dialog open onOpenChange={(o) => !o && close()}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-md">
        <div className="relative grid h-44 place-items-center" style={{ background: `radial-gradient(80% 90% at 50% 70%, var(--plate-${item.categoryId}) 0%, transparent 100%)` }}>
          <DishImage itemId={item.id} size={170} plate={false} />
          <DishBadges badges={item.badges} max={2} className="absolute start-4 top-4" />
        </div>
        <div className="space-y-4 p-5">
          <div>
            <DialogTitle className="text-lg">{l.t(item.name)}</DialogTitle>
            <DialogDescription className="mt-1">{l.t(item.description)}</DialogDescription>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <span className="text-base font-semibold tabular-nums">{fmt.money(price)}</span>
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <Clock3 className="size-4" />
              {t("prep", { min: fmt.integer(item.prepMinutes) })}
            </span>
            {item.calories ? (
              <span className="inline-flex items-center gap-1 text-muted-foreground tabular-nums">
                <Flame className="size-4" />
                {t("calories", { kcal: fmt.integer(item.calories) })}
              </span>
            ) : null}
            <SpiceLevel level={item.spice} />
            <span className="flex gap-1">
              {item.diet.map((d) => (
                <DietIcon key={d} diet={d} />
              ))}
            </span>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("allergens")}</p>
            {item.allergens.length ? (
              <div className="flex flex-wrap gap-1.5">
                {item.allergens.map((a) => (
                  <span key={a} className="inline-flex h-7 items-center rounded-full bg-chip-warning px-2.5 text-chip-warning-foreground">
                    <AllergenIcon allergen={a} withLabel className="[&_svg]:size-3.5" />
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{t("noAllergens")}</p>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-lg bg-muted/60 p-2.5">
              <dt className="text-xs text-muted-foreground">{t("station")}</dt>
              <dd className="font-medium">{l.t(station?.name)}</dd>
            </div>
            <div className="rounded-lg bg-muted/60 p-2.5">
              <dt className="text-xs text-muted-foreground">{t("stock")}</dt>
              <dd className="font-medium tabular-nums">{Number.isFinite(stock) ? t("portions", { count: stock }) : t("unlimited")}</dd>
            </div>
            {op.special("view_costs") ? (
              <>
                <div className="rounded-lg bg-muted/60 p-2.5" title={t("costHint")}>
                  <dt className="text-xs text-muted-foreground">{t("cost")}</dt>
                  <dd className="font-medium tabular-nums">{fmt.money(cost)}</dd>
                </div>
                <div className="rounded-lg bg-muted/60 p-2.5">
                  <dt className="text-xs text-muted-foreground">{t("margin")}</dt>
                  <dd className="font-medium text-success-ink tabular-nums">{fmt.percent(price ? (price - cost) / price : 0)}</dd>
                </div>
              </>
            ) : null}
          </dl>
          <div className="flex gap-2">
            {item.modifierGroupIds.length ? (
              <Button variant="outline" size="xl" className="flex-1" onClick={() => set({ quickLook: null, sheet: { itemId: item.id } })}>
                <SlidersHorizontal />
                {t("customize")}
              </Button>
            ) : null}
            <Button
              size="xl"
              className="flex-1"
              disabled={item.availability.status !== "available"}
              onClick={() => {
                close();
                tapItem(item, null, true);
              }}
            >
              <Plus />
              {t("add")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
