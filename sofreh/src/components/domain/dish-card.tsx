"use client";

import { Clock3, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { BadgeIcon, DietMarks, SpiceLevel } from "@/components/icons/diet";
import { DishImage } from "@/components/media/dish-image";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Badge, MenuItem } from "@/mock/types";

const badgeStyle: Record<Badge, string> = {
  bestseller: "bg-primary text-primary-foreground",
  new: "bg-info text-info-foreground",
  chef: "bg-plum text-plum-foreground",
  seasonal: "bg-success text-success-foreground",
};

export function DishBadges({ badges, max = 1, className }: { badges: Badge[]; max?: number; className?: string }) {
  const t = useTranslations("data.badge");
  return (
    <span className={cn("flex flex-wrap gap-1", className)}>
      {badges.slice(0, max).map((b) => (
        <span key={b} className={cn("inline-flex h-5 items-center gap-1 rounded-full px-1.5 text-[10px] font-semibold tracking-wide uppercase shadow-xs", badgeStyle[b])}>
          <BadgeIcon badge={b} className="size-3" />
          {t(b)}
        </span>
      ))}
    </span>
  );
}

/**
 * The dish as a sellable card (POS, menu grid): the cut-out pops over the card's top edge on its category tint.
 * Sold-out dishes turn grey with a diagonal ribbon; low stock shows "Only N left".
 */
export function DishCard({
  item,
  price,
  qty = 0,
  lowStock,
  onSelect,
  onQuickAdd,
  onContextMenu,
  dietStyle = "global",
  className,
  footer,
  imageSize = 116,
}: {
  item: MenuItem;
  price?: number;
  qty?: number;
  lowStock?: number;
  onSelect?: () => void;
  onQuickAdd?: () => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  dietStyle?: "global" | "south_asia";
  className?: string;
  footer?: ReactNode;
  imageSize?: number;
}) {
  const t = useTranslations("pos.card");
  const fmt = useFormat();
  const l = useL();
  const soldOut = item.availability.status !== "available";
  const card = (
    <div
      role="button"
      tabIndex={soldOut ? -1 : 0}
      aria-disabled={soldOut}
      aria-label={`${l.t(item.name)}, ${fmt.money(price ?? item.price.amount)}${soldOut ? `, ${t("soldOut")}` : ""}`}
      onClick={soldOut ? undefined : onSelect}
      onContextMenu={onContextMenu}
      onKeyDown={(e) => {
        if (!soldOut && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onSelect?.();
        }
      }}
      data-dish={item.id}
      className={cn(
        "group/dish relative mt-7 flex flex-col rounded-xl border bg-card text-start shadow-xs outline-none transition-[box-shadow,transform,border-color] duration-200 select-none",
        !soldOut && "cursor-pointer hover:-translate-y-0.5 hover:shadow-sm focus-visible:ring-[3px] focus-visible:ring-primary/35 active:translate-y-0 active:scale-[0.99]",
        qty > 0 && "border-primary-edge/70",
        soldOut && "opacity-80",
        className,
      )}
    >
      <div className="relative h-[86px] rounded-t-xl" style={{ background: `radial-gradient(120% 90% at 50% 100%, var(--plate-${item.categoryId}) 0%, color-mix(in oklch, var(--plate-${item.categoryId}) 45%, transparent) 60%, transparent 100%)` }}>
        <div className={cn("absolute inset-x-0 -top-7 flex justify-center transition-transform duration-300 ease-[var(--ease-soft)] group-hover/dish:-translate-y-1 group-hover/dish:scale-[1.03]", soldOut && "grayscale")} data-dish-image>
          <DishImage itemId={item.id} size={imageSize} plate={false} />
        </div>
        <DishBadges badges={item.badges} className="absolute start-2 top-2" />
        <DietMarks diet={item.diet} style={dietStyle} className="absolute end-2 top-2 rounded-full bg-card/85 px-1 py-0.5 backdrop-blur" max={2} />
        {qty > 0 ? (
          <span className="absolute end-2 -bottom-3 z-[1] grid h-7 min-w-7 place-items-center rounded-full bg-primary px-2 text-sm font-bold text-primary-foreground tabular-nums shadow-sm ring-2 ring-card edge-primary">{fmt.integer(qty)}</span>
        ) : null}
        {soldOut ? (
          <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-t-xl">
            <span className="absolute top-[38%] -start-8 w-[160%] -rotate-[18deg] bg-destructive py-1 text-center text-[11px] font-bold tracking-[0.18em] text-destructive-foreground uppercase shadow-sm rtl:rotate-[18deg]">{t("soldOut")}</span>
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 px-3 pt-2.5 pb-3">
        <p className="line-clamp-2 min-h-[2.5em] text-[0.875rem] leading-tight font-semibold">{l.t(item.name)}</p>
        <div className="mt-auto flex items-center gap-2">
          <span className="font-semibold tabular-nums">{fmt.money(price ?? item.price.amount)}</span>
          <span className="inline-flex items-center gap-0.5 text-[11px] text-muted-foreground tabular-nums">
            <Clock3 className="size-3" />
            {fmt.integer(item.prepMinutes)}′
          </span>
          <SpiceLevel level={item.spice} />
        </div>
        {lowStock !== undefined && lowStock > 0 && lowStock <= 5 && !soldOut ? (
          <span className="w-fit rounded-full bg-chip-warning px-2 py-0.5 text-[10px] font-semibold text-chip-warning-foreground">{t("onlyLeft", { count: fmt.integer(lowStock) })}</span>
        ) : null}
        {footer}
      </div>
      {onQuickAdd && !soldOut ? (
        <button
          type="button"
          aria-label={t("quickAdd")}
          onClick={(e) => {
            e.stopPropagation();
            onQuickAdd();
          }}
          className="absolute end-2 bottom-2 grid size-9 place-items-center rounded-full bg-foreground text-background opacity-100 shadow-sm transition-[opacity,transform] hover:scale-105 active:scale-95 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/dish:opacity-100 [@media(hover:hover)]:group-focus-visible/dish:opacity-100"
        >
          <Plus className="size-4" />
        </button>
      ) : null}
    </div>
  );
  if (!soldOut) return card;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{card}</TooltipTrigger>
      <TooltipContent>{item.availability.reason ?? t("soldOut")}</TooltipContent>
    </Tooltip>
  );
}
