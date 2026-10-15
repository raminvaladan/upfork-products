"use client";

import { Trash2, Wand2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Icon } from "@/components/icons/icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Promotion, PromotionKind } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { ChannelToggles } from "../components/channel-toggles";
import { DateField } from "../components/date-field";
import { DecimalInput } from "../components/decimal-input";
import { Counter, Field } from "../components/field";
import { MoneyInput } from "@/components/domain/money-input";
import { ScheduleEditor } from "../components/schedule";
import { codeFrom } from "../lib/promo";
import { validRange } from "../lib/schedule";
import { useSortedCategories } from "../selectors";
import { ExampleOrder } from "./example-order";

const AUTO_KINDS: PromotionKind[] = ["happy_hour", "bogo", "combo_price", "item_discount"];

type Props = { promo: Promotion | null; isNew: boolean; onClose: () => void; onSave: (p: Promotion) => Promise<boolean>; onDelete: (p: Promotion) => void };

export function PromotionSheet(props: Props) {
  return (
    <Sheet open={!!props.promo} onOpenChange={(o) => !o && props.onClose()}>
      <SheetContent className="w-full gap-0 p-0 sm:max-w-5xl">{props.promo ? <Body key={props.promo.id} {...props} promo={props.promo} /> : null}</SheetContent>
    </Sheet>
  );
}

function Body({ promo, isNew, onClose, onSave, onDelete }: Props & { promo: Promotion }) {
  const t = useTranslations("menu.promotions.sheet");
  const tk = useTranslations("data.promotionKind");
  const tc = useTranslations("common.actions");
  const l = useL();
  const [p, setP] = useState<Promotion>(promo);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const all = useDb((d) => d.promotions);
  const categories = useSortedCategories();
  const set = (x: Partial<Promotion>) => setP((cur) => ({ ...cur, ...x }));
  const coupon = p.kind === "coupon";
  const percent = p.discount.type === "percent";
  const valued = p.kind !== "bogo" && p.kind !== "combo_price";

  const codeTaken = coupon && !!p.code && Object.values(all).some((x) => x.id !== p.id && x.code?.toUpperCase() === p.code?.toUpperCase());
  const errors = {
    en: !p.name.en.trim() ? "nameEnRequired" : undefined,
    fa: !p.name.fa.trim() ? "nameFaRequired" : undefined,
    code: coupon ? (!p.code || !/^[A-Z0-9]{3,16}$/.test(p.code) ? "codeFormat" : codeTaken ? "codeTaken" : undefined) : undefined,
    value: valued && (p.discount.value <= 0 || (percent && p.discount.value > 100)) ? "valueRange" : undefined,
    window: p.startsAt && p.endsAt && p.endsAt < p.startsAt ? "windowOrder" : undefined,
    channels: p.channels.length ? undefined : "channelRequired",
    schedule: (p.schedule ?? []).some((r) => !validRange(r)) ? "timeInvalid" : undefined,
  };
  const valid = Object.values(errors).every((e) => !e);

  const save = async () => {
    setTried(true);
    if (!valid) return;
    setSaving(true);
    const ok = await onSave({ ...p, name: { en: p.name.en.trim(), fa: p.name.fa.trim() }, schedule: p.schedule?.length ? p.schedule : undefined });
    setSaving(false);
    if (ok) onClose();
  };
  const err = (k: keyof typeof errors) => (tried ? errors[k] : undefined);

  return (
    <>
      <SheetHeader className="border-b px-6 py-4">
        <SheetTitle className="text-lg">{isNew ? (coupon ? t("newCoupon") : t("newAuto")) : t("title", { name: l.t(promo.name) })}</SheetTitle>
        <SheetDescription>{coupon ? t("couponBody") : t("autoBody")}</SheetDescription>
      </SheetHeader>
      <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_24rem] lg:overflow-hidden">
        <div className="space-y-6 px-6 py-5 lg:overflow-y-auto">
          {!coupon ? (
            <Field label={t("kind")}>
              <Segmented label={t("kind")} value={p.kind} onChange={(kind) => set({ kind, discount: kind === "bogo" ? { type: "percent", value: 100 } : p.discount })} options={AUTO_KINDS.map((k) => ({ value: k, label: tk(k) }))} className="max-w-full overflow-x-auto" />
            </Field>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("nameEn")} end={<Counter value={p.name.en} max={40} />} error={err("en")}>
              <Input dir="ltr" value={p.name.en} onChange={(e) => set({ name: { ...p.name, en: e.target.value } })} aria-invalid={!!err("en")} />
            </Field>
            <Field label={t("nameFa")} end={<Counter value={p.name.fa} max={40} />} error={err("fa")}>
              <Input dir="rtl" lang="fa" value={p.name.fa} onChange={(e) => set({ name: { ...p.name, fa: e.target.value } })} aria-invalid={!!err("fa")} />
            </Field>
            <Field label={t("descEn")}>
              <Input dir="ltr" value={p.description.en} onChange={(e) => set({ description: { ...p.description, en: e.target.value } })} />
            </Field>
            <Field label={t("descFa")}>
              <Input dir="rtl" lang="fa" value={p.description.fa} onChange={(e) => set({ description: { ...p.description, fa: e.target.value } })} />
            </Field>
          </div>

          {coupon ? (
            <Field label={t("code")} hint={t("codeHint")} error={err("code")}>
              <div className="flex gap-2">
                <Input dir="ltr" value={p.code ?? ""} onChange={(e) => set({ code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16) })} className="max-w-56 font-mono font-semibold tracking-wider uppercase" aria-invalid={!!err("code")} />
                <Button type="button" variant="outline" onClick={() => set({ code: codeFrom(p.name.en) || codeFrom(`SOFREH${Math.round(p.discount.value)}`) })}>
                  <Wand2 />
                  {t("generate")}
                </Button>
              </div>
            </Field>
          ) : null}

          {valued ? (
            <div className="flex flex-wrap items-end gap-4">
              <Field label={t("discount")} error={err("value")}>
                <div className="flex items-center gap-2">
                  <Segmented size="sm" label={t("discount")} value={p.discount.type} onChange={(type) => set({ discount: { type, value: type === "percent" ? 10 : 500, cap: type === "percent" ? p.discount.cap : undefined } })} options={[{ value: "percent", label: t("percent") }, { value: "amount", label: t("amount") }]} />
                  {percent ? <DecimalInput value={p.discount.value} onChange={(v) => set({ discount: { ...p.discount, value: v ?? 0 } })} suffix="%" max={100} className="w-24" aria-label={t("percent")} /> : <MoneyInput size="sm" value={p.discount.value} onChange={(v) => set({ discount: { ...p.discount, value: v ?? 0 } })} className="w-32" aria-label={t("amount")} />}
                </div>
              </Field>
              {percent ? (
                <Field label={t("cap")} hint={t("optional")}>
                  <MoneyInput size="sm" value={p.discount.cap} onChange={(v) => set({ discount: { ...p.discount, cap: v || undefined } })} className="w-32" placeholder="—" aria-label={t("cap")} />
                </Field>
              ) : null}
              <Field label={t("minOrder")} hint={t("optional")}>
                <MoneyInput size="sm" value={p.minOrder} onChange={(v) => set({ minOrder: v || undefined })} className="w-32" placeholder="—" aria-label={t("minOrder")} />
              </Field>
            </div>
          ) : (
            <p className="rounded-lg bg-muted/60 px-4 py-3 text-sm text-muted-foreground">{p.kind === "bogo" ? t("bogoNote") : t("comboNote")}</p>
          )}

          {!coupon ? (
            <Field label={t("scope")} hint={t("scopeHint")}>
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => {
                  const on = !!p.scope?.categoryIds?.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => set({ scope: { ...p.scope, categoryIds: on ? p.scope?.categoryIds?.filter((x) => x !== c.id) : [...(p.scope?.categoryIds ?? []), c.id] } })}
                      className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[0.8125rem] font-medium transition-colors", on ? "border-primary-ink/40 bg-accent text-accent-foreground" : "bg-card text-muted-foreground hover:bg-muted")}
                    >
                      <Icon name={c.icon} className="size-3.5" />
                      {l.t(c.name)}
                    </button>
                  );
                })}
              </div>
            </Field>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("startsAt")} error={err("window")}>
              <DateField value={p.startsAt} onChange={(v) => set({ startsAt: v })} placeholder={t("now")} clearLabel={tc("clear")} />
            </Field>
            <Field label={t("endsAt")}>
              <DateField value={p.endsAt} onChange={(v) => set({ endsAt: v })} placeholder={t("noEnd")} endOfDay clearLabel={tc("clear")} />
            </Field>
            <Field label={t("usageLimit")} hint={t("optional")}>
              <DecimalInput value={p.usageLimit} onChange={(v) => set({ usageLimit: v ? Math.round(v) : undefined })} className="w-32" aria-label={t("usageLimit")} />
            </Field>
            {coupon ? (
              <Field label={t("perGuest")} hint={t("optional")}>
                <DecimalInput value={p.perCustomerLimit} onChange={(v) => set({ perCustomerLimit: v ? Math.round(v) : undefined })} className="w-32" aria-label={t("perGuest")} />
              </Field>
            ) : (
              <label className="flex items-center gap-2 self-end pb-1.5 text-sm font-medium">
                <Switch checked={!!p.stackable} onCheckedChange={(v) => set({ stackable: v || undefined })} />
                {t("stackable")}
              </label>
            )}
          </div>

          <Field label={t("schedule")} hint={t("scheduleHint")} error={err("schedule")}>
            <ScheduleEditor value={p.schedule ?? []} onChange={(s) => set({ schedule: s })} />
          </Field>
          <Field label={t("channels")} error={err("channels")}>
            <ChannelToggles value={p.channels} onChange={(v) => set({ channels: v })} size="sm" />
          </Field>
          <label className="flex items-center justify-between gap-3 rounded-lg border px-4 py-3">
            <span>
              <span className="block text-sm font-medium">{t("active")}</span>
              <span className="text-xs text-muted-foreground">{t("activeHint")}</span>
            </span>
            <Switch checked={p.active} onCheckedChange={(v) => set({ active: v })} />
          </label>
        </div>
        <aside className="border-t bg-muted/40 px-5 py-5 lg:overflow-y-auto lg:border-s lg:border-t-0">
          <p className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t("example")}</p>
          <ExampleOrder p={p} />
        </aside>
      </div>
      <SheetFooter className="flex-row items-center gap-2 border-t bg-card px-6 py-3">
        {!isNew ? (
          <Button type="button" variant="ghost" className="me-auto text-destructive-ink" onClick={() => onDelete(promo)}>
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
