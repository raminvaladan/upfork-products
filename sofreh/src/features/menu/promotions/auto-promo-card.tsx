"use client";

import { BarChart3, Clock, Gift, Layers, Percent, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Promotion, PromotionKind } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { ChannelIcons } from "../components/channel-toggles";
import { ItemThumb } from "../components/item-thumb";
import { ScheduleChip } from "../components/schedule";
import type { PromoState } from "../lib/promo";
import { useWindowText } from "./coupon-ticket";
import { PromoStateChip, UsageBar, usePromoValue } from "./promo-bits";

export const kindIcon: Record<PromotionKind, LucideIcon> = { coupon: Percent, happy_hour: Clock, bogo: Gift, combo_price: Layers, item_discount: Percent };

/** An automatic promotion (happy hour, BOGO, combo price, item discount): its dish, rule, scope, timing and use. */
export function AutoPromoCard({ p, state, used, onOpen, onAnalytics, onToggle, canEdit }: { p: Promotion; state: PromoState; used: number | null; onOpen: () => void; onAnalytics: () => void; onToggle: (on: boolean) => void; canEdit: boolean }) {
  const t = useTranslations("menu.promotions");
  const tk = useTranslations("data.promotionKind");
  const l = useL();
  const value = usePromoValue();
  const windowText = useWindowText();
  const categories = useDb((d) => d.categories);
  const items = useDb((d) => d.items);
  const imageId = p.imageId && items[p.imageId] ? p.imageId : (p.scope?.itemIds?.[0] ?? Object.values(items).find((i) => p.scope?.categoryIds?.includes(i.categoryId))?.id);
  const tint = imageId ? (categories[items[imageId]?.categoryId]?.key ?? "grill") : "grill";
  const scope = [...(p.scope?.categoryIds ?? []).map((id) => l.t(categories[id]?.name)), ...(p.scope?.itemIds ?? []).map((id) => l.t(items[id]?.name))].filter(Boolean);
  const Ico = kindIcon[p.kind];
  return (
    <article className={cn("flex flex-col overflow-hidden rounded-xl border bg-card shadow-xs transition-shadow hover:shadow-sm", state === "expired" && "opacity-70")}>
      <button type="button" onClick={onOpen} className="flex items-stretch text-start outline-none focus-visible:ring-[3px] focus-visible:ring-primary/35" aria-label={t("edit", { name: l.t(p.name) })}>
        <div className="relative grid w-32 shrink-0 place-items-center" style={{ background: `radial-gradient(90% 90% at 50% 60%, var(--plate-${tint}) 0%, color-mix(in oklch, var(--plate-${tint}) 35%, var(--card)) 100%)` }}>
          {imageId ? <ItemThumb itemId={imageId} size={96} plate={false} /> : <Ico className="size-10 text-muted-foreground" />}
          <span className="absolute start-2 bottom-2 rounded-full bg-primary px-2 py-0.5 font-display text-sm font-semibold text-primary-foreground shadow-sm tabular-nums">{value(p)}</span>
        </div>
        <div className="min-w-0 flex-1 space-y-1.5 p-4">
          <div className="flex items-start justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              <Ico className="size-3.5" />
              {tk(p.kind)}
            </span>
            <PromoStateChip state={state} />
          </div>
          <h3 className="truncate font-semibold">{l.t(p.name)}</h3>
          <p className="line-clamp-2 text-xs text-muted-foreground">{l.t(p.description)}</p>
          {scope.length ? <p className="truncate text-xs">{t("appliesTo", { list: scope.join(l.fa ? "، " : ", ") })}</p> : null}
        </div>
      </button>
      <div className="mt-auto flex flex-wrap items-center gap-2 border-t px-4 py-2.5">
        <ScheduleChip schedule={p.schedule} />
        <span className="text-xs text-muted-foreground">{windowText(p)}</span>
        <ChannelIcons value={p.channels} />
        <div className="ms-auto flex items-center gap-2">
          <UsageBar used={used} limit={p.usageLimit} />
          <Button type="button" variant="ghost" size="icon-sm" onClick={onAnalytics} aria-label={t("analytics.open", { name: l.t(p.name) })}>
            <BarChart3 />
          </Button>
          <Switch size="sm" checked={p.active} disabled={!canEdit || state === "expired"} onCheckedChange={onToggle} aria-label={t("toggle", { name: l.t(p.name) })} />
        </div>
      </div>
    </article>
  );
}
