"use client";

import { Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Combo } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { uid } from "@/store/persist";
import { ChannelToggles } from "../components/channel-toggles";
import { DecimalInput } from "../components/decimal-input";
import { Counter, Field } from "../components/field";
import { ItemThumb } from "../components/item-thumb";
import { MoneyInput } from "@/components/domain/money-input";
import { ScheduleEditor } from "../components/schedule";
import { quoteCombo, slotChoices } from "../lib/combo";
import { validRange } from "../lib/schedule";
import { ComboComposite } from "./combo-card";
import { SlotEditor } from "./slot-editor";

type Props = { combo: Combo | null; isNew: boolean; onClose: () => void; onSave: (c: Combo) => Promise<boolean>; onDelete: (c: Combo) => void };

export function ComboBuilder(props: Props) {
  return (
    <Sheet open={!!props.combo} onOpenChange={(o) => !o && props.onClose()}>
      <SheetContent className="w-full gap-0 p-0 sm:max-w-5xl">{props.combo ? <Body key={props.combo.id} {...props} combo={props.combo} /> : null}</SheetContent>
    </Sheet>
  );
}

function Body({ combo, isNew, onClose, onSave, onDelete }: Props & { combo: Combo }) {
  const t = useTranslations("menu.combos.builder");
  const tc = useTranslations("common.actions");
  const fmt = useFormat();
  const l = useL();
  const items = useDb((d) => d.items);
  const [c, setC] = useState<Combo>(combo);
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const set = (p: Partial<Combo>) => setC((x) => ({ ...x, ...p }));
  const quote = useMemo(() => quoteCombo(c, items, choices), [c, items, choices]);

  const slotOk = c.slots.every((s) => s.label.en.trim() && slotChoices(s, items).some((i) => i.id === s.defaultItemId));
  const valid = !!c.name.en.trim() && !!c.name.fa.trim() && c.slots.length > 0 && slotOk && c.pricing.value > 0 && (c.pricing.type === "fixed" || c.pricing.value < 100) && c.channels.length > 0 && (c.schedule ?? []).every(validRange);

  const save = async () => {
    setTried(true);
    if (!valid) return;
    setSaving(true);
    const ok = await onSave({ ...c, imageIds: c.slots.map((s) => s.defaultItemId), schedule: c.schedule?.length ? c.schedule : undefined });
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <>
      <SheetHeader className="border-b px-6 py-4">
        <SheetTitle className="text-lg">{isNew ? t("newTitle") : t("title", { name: l.t(combo.name) })}</SheetTitle>
        <SheetDescription>{t("body")}</SheetDescription>
      </SheetHeader>
      <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_22rem] lg:overflow-hidden">
        <div className="space-y-6 px-6 py-5 lg:overflow-y-auto">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("nameEn")} end={<Counter value={c.name.en} max={40} />} error={tried && !c.name.en.trim() ? "nameEnRequired" : undefined}>
              <Input dir="ltr" value={c.name.en} onChange={(e) => set({ name: { ...c.name, en: e.target.value } })} />
            </Field>
            <Field label={t("nameFa")} end={<Counter value={c.name.fa} max={40} />} error={tried && !c.name.fa.trim() ? "nameFaRequired" : undefined}>
              <Input dir="rtl" lang="fa" value={c.name.fa} onChange={(e) => set({ name: { ...c.name, fa: e.target.value } })} />
            </Field>
            <Field label={t("descEn")} end={<Counter value={c.description.en} max={90} />}>
              <Textarea dir="ltr" rows={2} className="resize-none" value={c.description.en} onChange={(e) => set({ description: { ...c.description, en: e.target.value } })} />
            </Field>
            <Field label={t("descFa")} end={<Counter value={c.description.fa} max={90} />}>
              <Textarea dir="rtl" lang="fa" rows={2} className="resize-none" value={c.description.fa} onChange={(e) => set({ description: { ...c.description, fa: e.target.value } })} />
            </Field>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold">{t("slots")}</h3>
              <Button type="button" variant="outline" size="sm" onClick={() => set({ slots: [...c.slots, { id: uid("slot"), label: { en: "", fa: "" }, categoryIds: [], itemIds: [], defaultItemId: "", required: true }] })}>
                <Plus />
                {t("addSlot")}
              </Button>
            </div>
            <div className="space-y-3">
              {c.slots.map((s, i) => (
                <SlotEditor key={s.id} slot={s} index={i} invalid={tried} onChange={(next) => set({ slots: c.slots.map((x, k) => (k === i ? next : x)) })} onRemove={() => set({ slots: c.slots.filter((_, k) => k !== i) })} />
              ))}
              {!c.slots.length ? <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">{t("noSlots")}</p> : null}
            </div>
          </div>

          <Field label={t("pricing")} hint={c.pricing.type === "fixed" ? t("fixedHint") : t("percentHint")} error={tried && (c.pricing.value <= 0 || (c.pricing.type === "percent_off" && c.pricing.value >= 100)) ? "priceRequired" : undefined}>
            <div className="flex flex-wrap items-center gap-3">
              <Segmented label={t("pricing")} value={c.pricing.type} onChange={(type) => set({ pricing: { type, value: type === "fixed" ? quote.aLaCarte : 15 } })} options={[{ value: "fixed", label: t("fixed") }, { value: "percent_off", label: t("percentOff") }]} />
              {c.pricing.type === "fixed" ? (
                <MoneyInput value={c.pricing.value} onChange={(v) => set({ pricing: { type: "fixed", value: v ?? 0 } })} className="w-40" aria-label={t("fixed")} />
              ) : (
                <DecimalInput value={c.pricing.value} onChange={(v) => set({ pricing: { type: "percent_off", value: v ?? 0 } })} suffix="%" max={99} className="w-28" aria-label={t("percentOff")} />
              )}
            </div>
          </Field>

          <Field label={t("schedule")} hint={t("scheduleHint")}>
            <ScheduleEditor value={c.schedule ?? []} onChange={(s) => set({ schedule: s })} />
          </Field>
          <Field label={t("channels")} error={tried && !c.channels.length ? "channelRequired" : undefined}>
            <ChannelToggles value={c.channels} onChange={(v) => set({ channels: v })} size="sm" />
          </Field>
          <label className="flex items-center justify-between gap-3 rounded-lg border px-4 py-3">
            <span className="text-sm font-medium">{t("active")}</span>
            <Switch checked={c.active} onCheckedChange={(v) => set({ active: v })} />
          </label>
        </div>

        <aside className="space-y-4 border-t bg-muted/40 px-5 py-5 lg:overflow-y-auto lg:border-s lg:border-t-0">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("example")}</p>
          <div className="rounded-xl border bg-card p-4 shadow-xs">
            <ComboComposite itemIds={c.slots.map((s) => choices[s.id] ?? s.defaultItemId).filter(Boolean)} size={84} className="mb-3" />
            <p className="mb-3 text-center font-semibold">{l.t(c.name) || t("untitled")}</p>
            <ul className="space-y-2">
              {c.slots.map((s) => {
                const opts = slotChoices(s, items);
                const chosen = choices[s.id] ?? s.defaultItemId;
                const line = quote.lines.find((x) => x.slotId === s.id);
                return (
                  <li key={s.id} className="space-y-1">
                    <p className="text-[11px] font-medium text-muted-foreground">{l.t(s.label) || t("slot")}</p>
                    <div className="flex items-center gap-2">
                      <Select value={opts.some((o) => o.id === chosen) ? chosen : undefined} onValueChange={(v) => setChoices({ ...choices, [s.id]: v })}>
                        <SelectTrigger size="sm" className="h-8 min-w-0 flex-1">
                          <SelectValue placeholder={t("pick")} />
                        </SelectTrigger>
                        <SelectContent>
                          {opts.map((o) => (
                            <SelectItem key={o.id} value={o.id}>
                              <ItemThumb itemId={o.id} size={20} plate={false} />
                              {l.t(o.name)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <span className="w-16 text-end text-xs text-muted-foreground tabular-nums">{line ? fmt.money(line.price) : "—"}</span>
                    </div>
                    {line?.upcharge ? <p className="text-end text-[11px] text-warning-ink tabular-nums">{t("plusUpcharge", { amount: fmt.money(line.upcharge) })}</p> : null}
                  </li>
                );
              })}
            </ul>
            <dl className="mt-4 space-y-1.5 border-t pt-3 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <dt>{t("aLaCarte")}</dt>
                <dd className="tabular-nums">{fmt.money(quote.aLaCarte + quote.upcharges)}</dd>
              </div>
              {c.pricing.type === "percent_off" ? (
                <div className="flex justify-between text-muted-foreground">
                  <dt>{t("discount", { pct: fmt.number(c.pricing.value) })}</dt>
                  <dd className="tabular-nums">−{fmt.money(quote.aLaCarte - (quote.price - quote.upcharges))}</dd>
                </div>
              ) : null}
              <div className="flex justify-between text-base font-semibold">
                <dt>{t("comboPrice")}</dt>
                <dd className="tabular-nums">{fmt.money(quote.price)}</dd>
              </div>
              <div className={cn("flex justify-between text-xs font-medium", quote.savings > 0 ? "text-success-ink" : "text-destructive-ink")}>
                <dt>{quote.savings > 0 ? t("guestSaves") : t("noSaving")}</dt>
                <dd className="tabular-nums">
                  {fmt.money(quote.savings)} · {fmt.percent(quote.savingsPct)}
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
      <SheetFooter className="flex-row items-center gap-2 border-t bg-card px-6 py-3">
        {!isNew ? (
          <Button type="button" variant="ghost" className="me-auto text-destructive-ink" onClick={() => onDelete(combo)}>
            <Trash2 />
            {tc("delete")}
          </Button>
        ) : (
          <span className="me-auto" />
        )}
        {tried && !valid ? <span className="text-xs text-destructive-ink">{t("invalid")}</span> : null}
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
