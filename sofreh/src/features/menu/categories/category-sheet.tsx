"use client";

import { Check, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Icon } from "@/components/icons/icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { plateTints } from "@/config/theme-presets";
import { useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Category, CategoryKey, Course } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { ChannelToggles } from "../components/channel-toggles";
import { Counter, Field } from "../components/field";
import { ItemThumb } from "../components/item-thumb";
import { ScheduleEditor } from "../components/schedule";
import { validRange } from "../lib/schedule";

export const CATEGORY_ICONS = ["Sandwich", "Hamburger", "Pizza", "Flame", "Beef", "Drumstick", "Fish", "Shrimp", "Salad", "Leaf", "Carrot", "Soup", "CookingPot", "EggFried", "Wheat", "Croissant", "Popcorn", "IceCreamCone", "IceCreamBowl", "CakeSlice", "Cookie", "Donut", "Dessert", "Cherry", "Citrus", "CupSoda", "Coffee", "Milk", "GlassWater", "Martini", "Wine", "Beer", "Sunrise", "Sun", "Moon", "ChefHat", "UtensilsCrossed", "Star"];
const TINTS = Object.keys(plateTints) as CategoryKey[];
const COURSES: Course[] = ["starter", "main", "dessert", "drink"];

/** Names, cover, station, schedule and channels for a category. Validation: both names, valid time ranges. */
export function CategorySheet({ cat, isNew, onClose, onSave, onDelete, itemCount }: { cat: Category | null; isNew: boolean; onClose: () => void; onSave: (c: Category) => Promise<boolean>; onDelete: (c: Category) => void; itemCount: number }) {
  return (
    <Sheet open={!!cat} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 p-0 sm:max-w-xl">{cat ? <Body key={cat.id} initial={cat} isNew={isNew} onClose={onClose} onSave={onSave} onDelete={onDelete} itemCount={itemCount} /> : null}</SheetContent>
    </Sheet>
  );
}

function Body({ initial, isNew, onClose, onSave, onDelete, itemCount }: { initial: Category; isNew: boolean; onClose: () => void; onSave: (c: Category) => Promise<boolean>; onDelete: (c: Category) => void; itemCount: number }) {
  const t = useTranslations("menu.categories.sheet");
  const tc = useTranslations("common.actions");
  const td = useTranslations("data");
  const l = useL();
  const [c, setC] = useState<Category>(initial);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const items = useDb((d) => d.items);
  const stations = useDb((d) => d.stations);
  const dishes = Object.values(items).filter((i) => i.categoryId === c.id);
  const set = (p: Partial<Category>) => setC((x) => ({ ...x, ...p }));
  const errors = {
    en: !c.name.en.trim() ? "nameEnRequired" : c.name.en.length > 40 ? "tooLong" : undefined,
    fa: !c.name.fa.trim() ? "nameFaRequired" : c.name.fa.length > 40 ? "tooLong" : undefined,
    schedule: (c.schedule ?? []).some((r) => !validRange(r)),
    channels: c.channels.length === 0,
  };
  const valid = !errors.en && !errors.fa && !errors.schedule && !errors.channels;

  const save = async () => {
    setTried(true);
    if (!valid) return;
    setSaving(true);
    const ok = await onSave({ ...c, name: { en: c.name.en.trim(), fa: c.name.fa.trim() }, schedule: c.schedule?.length ? c.schedule : undefined });
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <>
      <SheetHeader className="border-b px-6 py-4">
        <SheetTitle className="text-lg">{isNew ? t("newTitle") : t("title", { name: l.t(initial.name) })}</SheetTitle>
        <SheetDescription>{t("body")}</SheetDescription>
      </SheetHeader>
      <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("nameEn")} end={<Counter value={c.name.en} max={40} />} error={tried ? errors.en : undefined}>
            <Input dir="ltr" value={c.name.en} onChange={(e) => set({ name: { ...c.name, en: e.target.value } })} aria-invalid={tried && !!errors.en} />
          </Field>
          <Field label={t("nameFa")} end={<Counter value={c.name.fa} max={40} />} error={tried ? errors.fa : undefined}>
            <Input dir="rtl" lang="fa" value={c.name.fa} onChange={(e) => set({ name: { ...c.name, fa: e.target.value } })} aria-invalid={tried && !!errors.fa} />
          </Field>
          <Field label={t("descEn")}>
            <Textarea dir="ltr" rows={2} className="resize-none" value={c.description.en} onChange={(e) => set({ description: { ...c.description, en: e.target.value } })} />
          </Field>
          <Field label={t("descFa")}>
            <Textarea dir="rtl" lang="fa" rows={2} className="resize-none" value={c.description.fa} onChange={(e) => set({ description: { ...c.description, fa: e.target.value } })} />
          </Field>
        </div>

        <Field label={t("icon")}>
          <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-10" role="radiogroup" aria-label={t("icon")}>
            {CATEGORY_ICONS.map((name) => (
              <button key={name} type="button" role="radio" aria-checked={c.icon === name} aria-label={name} onClick={() => set({ icon: name })} className={cn("grid aspect-square place-items-center rounded-lg border transition-colors", c.icon === name ? "border-primary-ink/50 bg-accent text-accent-foreground" : "bg-card text-muted-foreground hover:bg-muted hover:text-foreground")}>
                <Icon name={name} className="size-[18px]" />
              </button>
            ))}
          </div>
        </Field>

        <Field label={t("tint")} hint={t("tintHint")}>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t("tint")}>
            {TINTS.map((k) => (
              <button key={k} type="button" role="radio" aria-checked={c.key === k} aria-label={t(`tints.${k}`)} title={t(`tints.${k}`)} onClick={() => set({ key: k, plateTint: plateTints[k] })} className={cn("relative grid size-10 place-items-center rounded-full border shadow-xs transition-transform hover:scale-105", c.key === k && "ring-2 ring-primary-ink ring-offset-2 ring-offset-background")} style={{ background: `radial-gradient(circle at 40% 35%, var(--plate-${k}) 30%, var(--plate-${k}-hue) 160%)` }}>
                {c.key === k ? <Check className="size-4 text-foreground/70" strokeWidth={3} /> : null}
              </button>
            ))}
          </div>
        </Field>

        <Field label={t("hero")} hint={dishes.length ? t("heroHint") : t("heroEmpty")}>
          <div className="flex flex-wrap gap-2">
            {dishes.map((i) => (
              <button key={i.id} type="button" aria-pressed={c.heroImageId === i.id} onClick={() => set({ heroImageId: i.id })} title={l.t(i.name)} className={cn("grid size-16 place-items-center rounded-xl border transition-colors", c.heroImageId === i.id ? "border-primary-ink/60 bg-accent ring-2 ring-primary/30" : "bg-card hover:bg-muted")} style={{ background: c.heroImageId === i.id ? undefined : `var(--plate-${c.key})` }}>
                <ItemThumb itemId={i.id} size={52} plate={false} />
              </button>
            ))}
          </div>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("station")}>
            <Select value={c.defaultStationId} onValueChange={(v) => set({ defaultStationId: v })}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.values(stations).map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    <span className="size-2.5 rounded-full" style={{ background: s.color }} />
                    {l.t(s.name)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label={t("course")}>
            <Segmented fill size="sm" label={t("course")} value={c.defaultCourse} onChange={(v) => set({ defaultCourse: v })} options={COURSES.map((x) => ({ value: x, label: td(`courseOne.${x}`) }))} />
          </Field>
        </div>

        <Field label={t("schedule")} hint={t("scheduleHint")}>
          <ScheduleEditor value={c.schedule ?? []} onChange={(s) => set({ schedule: s })} />
        </Field>

        <Field label={t("channels")} error={tried && errors.channels ? "channelRequired" : undefined}>
          <ChannelToggles value={c.channels} onChange={(v) => set({ channels: v })} size="sm" />
        </Field>

        <label className="flex items-center justify-between gap-3 rounded-lg border px-4 py-3">
          <span>
            <span className="block text-sm font-medium">{t("active")}</span>
            <span className="text-xs text-muted-foreground">{t("activeHint")}</span>
          </span>
          <Switch checked={c.active} onCheckedChange={(v) => set({ active: v })} />
        </label>
      </div>
      <SheetFooter className="flex-row items-center gap-2 border-t bg-card px-6 py-3">
        {!isNew ? (
          <Button type="button" variant="ghost" className="me-auto text-destructive-ink" disabled={itemCount > 0} title={itemCount > 0 ? t("deleteBlocked", { count: itemCount }) : undefined} onClick={() => onDelete(initial)}>
            <Trash2 />
            {tc("delete")}
          </Button>
        ) : (
          <span className="me-auto" />
        )}
        <Button type="button" variant="outline" onClick={onClose}>
          {tc("cancel")}
        </Button>
        <Button type="button" onClick={() => void save()} disabled={saving}>
          {isNew ? tc("create") : tc("saveChanges")}
        </Button>
      </SheetFooter>
    </>
  );
}
