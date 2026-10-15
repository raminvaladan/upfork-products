"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { StatusChip } from "@/components/domain/status-chip";
import { Switch } from "@/components/ui/switch";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Combo } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { ChannelIcons } from "../components/channel-toggles";
import { ItemThumb } from "../components/item-thumb";
import { ScheduleChip } from "../components/schedule";
import { quoteCombo } from "../lib/combo";

/** The slot defaults' cut-outs overlapping like a plated spread, biggest in the middle. */
export function ComboComposite({ itemIds, size = 112, className }: { itemIds: string[]; size?: number; className?: string }) {
  const unique = [...new Set(itemIds)].slice(0, 4);
  // Middle-out order: the main dish centred and largest, sides tucked behind on both edges.
  const layout = unique.length === 1 ? [{ x: 0, s: 1, z: 2 }] : unique.length === 2 ? [{ x: -0.28, s: 1, z: 2 }, { x: 0.3, s: 0.78, z: 1 }] : unique.length === 3 ? [{ x: 0, s: 1, z: 3 }, { x: -0.42, s: 0.7, z: 1 }, { x: 0.42, s: 0.7, z: 2 }] : [{ x: -0.12, s: 1, z: 4 }, { x: -0.5, s: 0.64, z: 1 }, { x: 0.32, s: 0.74, z: 3 }, { x: 0.62, s: 0.56, z: 2 }];
  return (
    <div className={cn("relative mx-auto", className)} style={{ width: size * 2.1, height: size }} dir="ltr" aria-hidden>
      {unique.map((id, i) => {
        const p = layout[i];
        const s = Math.round(size * p.s);
        return (
          <span key={id} className="absolute bottom-0 drop-shadow-sm" style={{ left: `calc(50% + ${p.x * size}px - ${s / 2}px)`, zIndex: p.z }}>
            <ItemThumb itemId={id} size={s} plate={false} />
          </span>
        );
      })}
    </div>
  );
}

export function ComboCard({ combo, canEdit, onOpen, onToggle }: { combo: Combo; canEdit: boolean; onOpen: () => void; onToggle: (on: boolean) => void }) {
  const t = useTranslations("menu.combos");
  const fmt = useFormat();
  const l = useL();
  const items = useDb((d) => d.items);
  const q = useMemo(() => quoteCombo(combo, items), [combo, items]);
  const tint = useDb((d) => d.categories[d.items[combo.slots[0]?.defaultItemId]?.categoryId ?? ""]?.key ?? "grill");
  return (
    <article className={cn("group/combo flex flex-col overflow-hidden rounded-xl border bg-card shadow-xs transition-shadow hover:shadow-sm", !combo.active && "opacity-70")}>
      <button type="button" onClick={onOpen} className="block text-start outline-none focus-visible:ring-[3px] focus-visible:ring-primary/35" aria-label={t("edit", { name: l.t(combo.name) })}>
        <div className="relative flex h-44 items-end justify-center overflow-hidden pb-3" style={{ background: `radial-gradient(80% 100% at 50% 100%, var(--plate-${tint}) 0%, color-mix(in oklch, var(--plate-${tint}) 30%, var(--card)) 100%)` }}>
          <ComboComposite itemIds={combo.slots.map((s) => s.defaultItemId)} size={118} className="transition-transform duration-300 ease-[var(--ease-soft)] group-hover/combo:-translate-y-1" />
          {q.savings > 0 ? <span className="absolute end-3 top-3 rounded-full bg-success px-2.5 py-1 text-xs font-bold text-success-foreground shadow-sm tabular-nums">{t("save", { pct: fmt.percent(q.savingsPct) })}</span> : null}
          <span className="absolute start-3 top-3 rounded-full bg-card/85 px-2 py-0.5 text-[11px] font-medium text-muted-foreground backdrop-blur">{t("slots", { count: combo.slots.length, n: fmt.integer(combo.slots.length) })}</span>
        </div>
        <div className="space-y-1.5 px-4 pt-3">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="truncate text-base font-semibold">{l.t(combo.name)}</h3>
            <span className="shrink-0 text-lg font-semibold tabular-nums">{fmt.money(q.price)}</span>
          </div>
          <p className="line-clamp-2 min-h-[2.5em] text-sm text-muted-foreground">{l.t(combo.description)}</p>
          {q.savings > 0 ? (
            <p className="text-xs text-muted-foreground tabular-nums">
              <span className="line-through">{fmt.money(q.aLaCarte + q.upcharges)}</span> · <span className="font-medium text-success-ink">{t("saves", { amount: fmt.money(q.savings) })}</span>
            </p>
          ) : null}
        </div>
      </button>
      <div className="mt-auto flex flex-wrap items-center gap-2 px-4 pt-3 pb-4">
        <ScheduleChip schedule={combo.schedule} />
        <ChannelIcons value={combo.channels} />
        <label className="ms-auto flex items-center gap-2 text-xs font-medium">
          {combo.active ? <StatusChip tone="success" size="sm">{t("active")}</StatusChip> : <StatusChip tone="neutral" size="sm">{t("paused")}</StatusChip>}
          <Switch size="sm" checked={combo.active} disabled={!canEdit} onCheckedChange={onToggle} aria-label={t("toggle", { name: l.t(combo.name) })} />
        </label>
      </div>
    </article>
  );
}
