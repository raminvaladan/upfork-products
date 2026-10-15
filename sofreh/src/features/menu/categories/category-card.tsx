"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { useTranslations } from "next-intl";
import { StatusChip } from "@/components/domain/status-chip";
import { Icon } from "@/components/icons/icon";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Category } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { ChannelIcons } from "../components/channel-toggles";
import { ItemThumb } from "../components/item-thumb";
import { ScheduleChip } from "../components/schedule";

/** A category cover: its hero dish on the category's plate tint, names, count, schedule, station and status. */
export function CategoryCard({ cat, count, onOpen, canEdit }: { cat: Category; count: number; onOpen: () => void; canEdit: boolean }) {
  const t = useTranslations("menu.categories");
  const fmt = useFormat();
  const l = useL();
  const station = useDb((d) => d.stations[cat.defaultStationId]);
  const heroExists = useDb((d) => !!d.items[cat.heroImageId]);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: cat.id, disabled: !canEdit });
  return (
    <article ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} className={cn("group/cat relative overflow-hidden rounded-xl border bg-card shadow-xs transition-shadow hover:shadow-sm", isDragging && "z-10 shadow-lg", !cat.active && "opacity-70")}>
      <button type="button" onClick={onOpen} className="block w-full text-start outline-none focus-visible:ring-[3px] focus-visible:ring-primary/35" aria-label={t("edit", { name: l.t(cat.name) })}>
        <div className="relative h-40 overflow-hidden" style={{ background: `radial-gradient(90% 100% at 50% 100%, var(--plate-${cat.key}-hue) -40%, var(--plate-${cat.key}) 45%, color-mix(in oklch, var(--plate-${cat.key}) 40%, var(--card)) 100%)` }}>
          <div className="absolute inset-x-0 -bottom-6 flex justify-center transition-transform duration-300 ease-[var(--ease-soft)] group-hover/cat:-translate-y-1 group-hover/cat:scale-[1.03]">
            {heroExists ? <ItemThumb itemId={cat.heroImageId} size={168} plate={false} /> : <Icon name={cat.icon} className="mb-12 size-14 text-foreground/40" />}
          </div>
          <span className="absolute start-3 top-3 grid size-8 place-items-center rounded-lg bg-card/85 shadow-xs backdrop-blur">
            <Icon name={cat.icon} className="size-4" />
          </span>
          {!cat.active ? (
            <StatusChip tone="neutral" size="sm" className="absolute end-3 top-3">
              {t("inactive")}
            </StatusChip>
          ) : null}
        </div>
        <div className="space-y-2 px-4 pt-3 pb-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="truncate text-base font-semibold">{l.t(cat.name)}</h3>
            <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{t("count", { count, n: fmt.integer(count) })}</span>
          </div>
          <p className="truncate text-xs text-muted-foreground" dir={l.fa ? "ltr" : "rtl"}>
            {l.fa ? cat.name.en : cat.name.fa}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {station ? (
              <span className="inline-flex h-5 items-center gap-1.5 rounded-full bg-chip-neutral px-2 text-[11px] font-medium text-chip-neutral-foreground">
                <span className="size-1.5 rounded-full" style={{ background: station.color }} />
                {l.t(station.name)}
              </span>
            ) : null}
            <ScheduleChip schedule={cat.schedule} />
            <ChannelIcons value={cat.channels} className="ms-auto" />
          </div>
        </div>
      </button>
      {canEdit ? (
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={t("reorder")}
          className={cn("absolute end-3 grid size-8 cursor-grab touch-none place-items-center rounded-lg bg-card/85 text-muted-foreground opacity-100 shadow-xs backdrop-blur active:cursor-grabbing [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/cat:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100", cat.active ? "top-3" : "top-11")}
        >
          <GripVertical className="size-4" />
        </button>
      ) : null}
    </article>
  );
}
