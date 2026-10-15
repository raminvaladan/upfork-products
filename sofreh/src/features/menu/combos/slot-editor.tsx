"use client";

import { Check, ChevronDown, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/icons/icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { ComboSlot } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { ItemThumb } from "../components/item-thumb";
import { MoneyInput } from "@/components/domain/money-input";
import { slotChoices } from "../lib/combo";
import { useSortedCategories } from "../selectors";

/** One slot of a combo: its label, what may go in it (whole categories and/or single dishes), the default and upcharges. */
export function SlotEditor({ slot, index, invalid, onChange, onRemove }: { slot: ComboSlot; index: number; invalid: boolean; onChange: (s: ComboSlot) => void; onRemove: () => void }) {
  const t = useTranslations("menu.combos.builder");
  const fmt = useFormat();
  const l = useL();
  const items = useDb((d) => d.items);
  const categories = useSortedCategories();
  const choices = slotChoices(slot, items);
  const toggleCat = (id: string) => onChange({ ...slot, categoryIds: slot.categoryIds.includes(id) ? slot.categoryIds.filter((c) => c !== id) : [...slot.categoryIds, id] });
  const toggleItem = (id: string) => {
    const list = slot.itemIds ?? [];
    onChange({ ...slot, itemIds: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] });
  };
  const noChoices = choices.length === 0;
  const badDefault = !choices.some((c) => c.id === slot.defaultItemId);

  return (
    <div className={cn("rounded-lg border bg-card p-4 shadow-xs", invalid && (noChoices || badDefault || !slot.label.en.trim()) && "border-destructive/50")}>
      <div className="mb-3 flex items-center gap-2">
        <span className="grid size-6 place-items-center rounded-full bg-muted text-xs font-semibold tabular-nums">{fmt.integer(index + 1)}</span>
        <Input dir="ltr" value={slot.label.en} placeholder={t("labelEn")} aria-label={t("labelEn")} onChange={(e) => onChange({ ...slot, label: { ...slot.label, en: e.target.value } })} className="h-8" aria-invalid={invalid && !slot.label.en.trim()} />
        <Input dir="rtl" lang="fa" value={slot.label.fa} placeholder={t("labelFa")} aria-label={t("labelFa")} onChange={(e) => onChange({ ...slot, label: { ...slot.label, fa: e.target.value } })} className="h-8" />
        <Button type="button" variant="ghost" size="icon-sm" onClick={onRemove} aria-label={t("removeSlot")}>
          <Trash2 />
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">{t("allowed")}</span>
        {categories.map((c) => {
          const on = slot.categoryIds.includes(c.id);
          return (
            <button key={c.id} type="button" aria-pressed={on} onClick={() => toggleCat(c.id)} className={cn("inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors", on ? "border-primary-ink/40 bg-accent text-accent-foreground" : "bg-card text-muted-foreground hover:bg-muted")}>
              <Icon name={c.icon} className="size-3.5" />
              {l.t(c.name)}
            </button>
          );
        })}
        <Popover>
          <PopoverTrigger asChild>
            <Button type="button" variant="outline" size="xs">
              {t("dishes", { count: (slot.itemIds ?? []).length, n: fmt.integer((slot.itemIds ?? []).length) })}
              <ChevronDown />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="max-h-80 w-72 overflow-y-auto p-1.5">
            {categories.map((c) => (
              <div key={c.id}>
                <p className="px-2 pt-2 pb-1 text-[11px] font-semibold text-muted-foreground uppercase">{l.t(c.name)}</p>
                {Object.values(items)
                  .filter((i) => i.categoryId === c.id)
                  .map((i) => {
                    const on = (slot.itemIds ?? []).includes(i.id);
                    return (
                      <button key={i.id} type="button" onClick={() => toggleItem(i.id)} className="flex w-full items-center gap-2 rounded-md px-2 py-1 text-start text-sm hover:bg-muted">
                        <span className={cn("grid size-4 place-items-center rounded-[4px] border", on ? "border-primary-ink bg-primary-ink text-background" : "border-input")}>{on ? <Check className="size-3" strokeWidth={3} /> : null}</span>
                        <ItemThumb itemId={i.id} size={24} plate={false} />
                        <span className="flex-1 truncate">{l.t(i.name)}</span>
                      </button>
                    );
                  })}
              </div>
            ))}
          </PopoverContent>
        </Popover>
        <label className="ms-auto flex items-center gap-2 text-xs font-medium">
          <Switch size="sm" checked={slot.required} onCheckedChange={(v) => onChange({ ...slot, required: v })} />
          {t("required")}
        </label>
      </div>
      {noChoices ? (
        <p className="mt-3 text-xs text-destructive-ink">{t("noChoices")}</p>
      ) : (
        <div className="mt-3 overflow-hidden rounded-md border">
          <div className="grid grid-cols-[1fr_auto_7.5rem] gap-3 bg-muted/60 px-3 py-1.5 text-[11px] font-semibold text-muted-foreground">
            <span>{t("choice")}</span>
            <span>{t("default")}</span>
            <span className="text-end">{t("upcharge")}</span>
          </div>
          <ul className="max-h-56 divide-y overflow-y-auto">
            {choices.map((i) => (
              <li key={i.id} className="grid grid-cols-[1fr_auto_7.5rem] items-center gap-3 px-3 py-1.5">
                <span className="flex min-w-0 items-center gap-2 text-sm">
                  <ItemThumb itemId={i.id} size={28} plate={false} />
                  <span className="truncate">{l.t(i.name)}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{fmt.money(i.price.amount)}</span>
                </span>
                <input type="radio" name={`default-${slot.id}`} checked={slot.defaultItemId === i.id} onChange={() => onChange({ ...slot, defaultItemId: i.id })} aria-label={t("makeDefault", { name: l.t(i.name) })} className="mx-auto size-4 accent-[var(--primary-ink)]" />
                <MoneyInput
                  size="sm"
                  value={slot.upcharges?.[i.id] ?? 0}
                  onChange={(v) => {
                    const up = { ...(slot.upcharges ?? {}) };
                    if (v) up[i.id] = v;
                    else delete up[i.id];
                    onChange({ ...slot, upcharges: Object.keys(up).length ? up : undefined });
                  }}
                  aria-label={t("upchargeFor", { name: l.t(i.name) })}
                  className="h-7"
                />
              </li>
            ))}
          </ul>
        </div>
      )}
      {invalid && badDefault && !noChoices ? <p className="mt-2 text-xs text-destructive-ink">{t("pickDefault")}</p> : null}
    </div>
  );
}
