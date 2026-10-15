/* eslint-disable @next/next/no-img-element -- an uploaded photo is a data URL kept in the item */
"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, Clock3, GripVertical } from "lucide-react";
import { useTranslations } from "next-intl";
import { DishBadges } from "@/components/domain/dish-card";
import { DietMarks, SpiceLevel } from "@/components/icons/diet";
import { Switch } from "@/components/ui/switch";
import { useFormat, useL } from "@/hooks/use-format";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useDb } from "@/store/hooks";
import { DishPhoto, hasDishPhoto } from "@/components/media/dish-image";
import { isUpload, ItemThumb } from "../components/item-thumb";
import type { ItemRow } from "../selectors";
import { InlinePrice } from "./inline-price";
import { MarginChip } from "./margin-chip";

/**
 * A dish in the admin grid: the cut-out on its category tint (as on the guest menu), price you can edit in
 * place, margin, and the two switches a manager reaches for — on the menu, and 86.
 */
export function ItemGridCard({
  row,
  selected,
  onSelect,
  selecting,
  canEdit,
  showCosts,
  dietStyle,
  onToggleActive,
  onToggle86,
  sortable = true,
}: {
  row: ItemRow;
  selected: boolean;
  onSelect: (on: boolean) => void;
  selecting: boolean;
  canEdit: boolean;
  showCosts: boolean;
  dietStyle: "global" | "south_asia";
  onToggleActive: (on: boolean) => void;
  onToggle86: (on: boolean) => void;
  sortable?: boolean;
}) {
  const t = useTranslations("menu.items");
  const fmt = useFormat();
  const l = useL();
  const router = useRouter();
  const { item } = row;
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id, disabled: !sortable || !canEdit });
  const plate = useDb((d) => d.categories[item.categoryId]?.key ?? "grill");
  const soldOut = item.availability.status !== "available";
  const other = l.fa ? item.name.en : item.name.fa;
  const open = () => router.push(`/menu/items/${item.id}`);
  const upload = isUpload(item.images?.[0]) ? item.images?.[0] : undefined;
  const photo = !!upload || hasDishPhoto(item.id);

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("group/card relative flex flex-col rounded-xl border bg-card shadow-xs transition-[box-shadow,border-color,opacity]", selected && "border-primary-ink/60 ring-2 ring-primary/25", isDragging && "z-10 shadow-lg", !item.active && "opacity-70", !photo && "mt-8")}
    >
      <div
        role="link"
        tabIndex={0}
        onClick={() => (selecting ? onSelect(!selected) : open())}
        onKeyDown={(e) => {
          if (e.key === "Enter") open();
          if (e.key === " ") {
            e.preventDefault();
            onSelect(!selected);
          }
        }}
        aria-label={l.t(item.name)}
        className={cn("relative cursor-pointer rounded-t-xl outline-none focus-visible:ring-[3px] focus-visible:ring-primary/35", photo ? "aspect-[16/10]" : "h-[92px]")}
        style={photo ? undefined : { background: `radial-gradient(120% 90% at 50% 100%, var(--plate-${plate}) 0%, color-mix(in oklch, var(--plate-${plate}) 45%, transparent) 60%, transparent 100%)` }}
      >
        {photo ? (
          <div className={cn("absolute inset-0 overflow-hidden rounded-t-[inherit] bg-muted", soldOut && "grayscale")}>
            {upload ? (
              <img src={upload} alt="" className="size-full object-cover" draggable={false} />
            ) : (
              <DishPhoto itemId={item.id} sizes="(min-width: 1280px) 260px, (min-width: 640px) 45vw, 90vw" className="transition-transform duration-500 ease-[var(--ease-soft)] group-hover/card:scale-[1.04]" />
            )}
            <span aria-hidden className="absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-black/35 to-transparent" />
          </div>
        ) : (
          <div className={cn("absolute inset-x-0 -top-8 flex justify-center transition-transform duration-300 ease-[var(--ease-soft)] group-hover/card:-translate-y-1", soldOut && "grayscale")}>
            <ItemThumb itemId={item.id} size={118} plate={false} />
          </div>
        )}
        <DishBadges badges={item.badges} className="absolute start-9 top-2" />
        {soldOut ? (
          <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-t-xl">
            <span className="absolute top-[40%] -start-8 w-[160%] -rotate-[16deg] bg-destructive py-0.5 text-center text-[10px] font-bold tracking-[0.18em] text-destructive-foreground uppercase shadow-sm rtl:rotate-[16deg]">
              {item.availability.status === "hidden" ? t("availability.hidden") : t("soldOut")}
            </span>
          </span>
        ) : null}
      </div>
      <button
        type="button"
        role="checkbox"
        aria-checked={selected}
        aria-label={t("selectDish", { name: l.t(item.name) })}
        onClick={() => onSelect(!selected)}
        className={cn(
          "absolute start-2 top-2 z-[2] grid size-5 place-items-center rounded-[5px] border-[1.5px] bg-card/90 shadow-xs backdrop-blur transition-opacity",
          selected ? "border-primary-ink bg-primary-ink text-background opacity-100" : "border-muted-foreground/40 opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/card:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100",
          selecting && "opacity-100 [@media(hover:hover)]:opacity-100",
        )}
      >
        {selected ? <Check className="size-3" strokeWidth={3} /> : null}
      </button>
      {sortable && canEdit ? (
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={t("dragToReorder")}
          className="absolute end-1.5 top-1.5 z-[2] grid size-7 cursor-grab touch-none place-items-center rounded-md text-muted-foreground opacity-100 hover:bg-card/80 active:cursor-grabbing [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/card:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100"
        >
          <GripVertical className="size-4" />
        </button>
      ) : null}
      <div className="flex flex-1 flex-col gap-1 px-3 pt-2.5 pb-2">
        <button type="button" onClick={open} className="text-start">
          <span className="line-clamp-1 text-[0.9375rem] leading-tight font-semibold hover:underline">{l.t(item.name)}</span>
          <span className="line-clamp-1 text-xs text-muted-foreground" lang={l.fa ? "en" : "fa"} dir={l.fa ? "ltr" : "rtl"}>
            {other}
          </span>
        </button>
        <div className="mt-1 flex items-center gap-2">
          <InlinePrice item={item} disabled={!canEdit} />
          {showCosts ? <MarginChip row={row} /> : null}
          <span className="ms-auto inline-flex items-center gap-1.5">
            <SpiceLevel level={item.spice} />
            <DietMarks diet={item.diet} style={dietStyle} max={2} />
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-0.5 tabular-nums">
            <Clock3 className="size-3" />
            {fmt.integer(item.prepMinutes)}′
          </span>
          {row.portions !== Infinity && row.portions <= 8 && !soldOut ? (
            <span className="rounded-full bg-chip-warning px-1.5 py-px font-semibold text-chip-warning-foreground">{t("onlyLeft", { count: fmt.integer(row.portions) })}</span>
          ) : null}
          {item.availability.auto86 ? <span className="truncate text-destructive-ink">{t("auto86")}</span> : null}
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 border-t px-3 py-2">
        <label className="flex items-center gap-2 text-xs font-medium">
          <Switch checked={item.active} onCheckedChange={onToggleActive} disabled={!canEdit} size="sm" aria-label={t("onMenu")} />
          {item.active ? t("status.active") : t("status.inactive")}
        </label>
        <label className={cn("flex items-center gap-2 text-xs font-medium", item.availability.status === "86" && "text-destructive-ink")}>
          {t("eightySix")}
          <Switch checked={item.availability.status === "86"} onCheckedChange={onToggle86} disabled={!canEdit} size="sm" aria-label={t("eightySixLabel")} className="data-[state=checked]:bg-destructive" />
        </label>
      </div>
    </div>
  );
}
