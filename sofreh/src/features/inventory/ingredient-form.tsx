"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { MoneyInput } from "@/components/domain/money-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useL } from "@/hooks/use-format";
import { api } from "@/mock/api";
import type { Ingredient } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { IngredientIcon } from "./inv-bits";

const CATEGORIES = ["produce", "meat", "seafood", "dairy", "dry", "bakery", "beverage", "spice", "packaging"] as const;
const UNITS = ["kg", "g", "l", "ml", "pc"] as const;
const STORAGE = ["walk_in", "freezer", "dry", "bar"] as const;
const num = z.number({ error: "required" }).min(0);

const schema = z
  .object({
    en: z.string().trim().min(1, { error: "required" }),
    fa: z.string().trim().min(1, { error: "required" }),
    category: z.enum(CATEGORIES),
    unit: z.enum(UNITS),
    storage: z.enum(STORAGE),
    par: num,
    min: num,
    max: num,
    costPerUnit: z.number({ error: "required" }).min(0),
    supplierId: z.string().min(1, { error: "required" }),
    onHand: z.number().min(0).optional(),
  })
  .refine((v) => v.min <= v.par && v.par <= v.max, { error: "levels", path: ["par"] });
type Values = z.input<typeof schema>;

export function IngredientForm({ existing, onDone }: { existing?: Ingredient; onDone: (id?: string) => void }) {
  const t = useTranslations("inventory.form");
  const ti = useTranslations("inventory");
  const td = useTranslations("data");
  const tu = useTranslations("common.units");
  const tc = useTranslations("common.actions");
  const l = useL();
  const suppliers = useDb((d) => d.suppliers);
  const [busy, setBusy] = useState(false);
  const { register, control, handleSubmit, watch, formState } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: existing
      ? { en: existing.name.en, fa: existing.name.fa, category: existing.category, unit: existing.unit, storage: existing.storage, par: existing.par, min: existing.min, max: existing.max, costPerUnit: existing.costPerUnit, supplierId: existing.supplierId }
      : { en: "", fa: "", category: "produce", unit: "kg", storage: "walk_in", par: 10, min: 4, max: 20, costPerUnit: 0, supplierId: Object.keys(suppliers)[0] ?? "", onHand: 0 },
  });
  const unit = watch("unit");
  const category = watch("category");
  const err = (m?: string) => (m ? (t.has(m as "required") ? t(m as "required") : m) : null);

  const submit = handleSubmit(async (v) => {
    setBusy(true);
    const input = { name: { en: v.en.trim(), fa: v.fa.trim() }, category: v.category, unit: v.unit, storage: v.storage, par: v.par, min: v.min, max: v.max, costPerUnit: v.costPerUnit, supplierId: v.supplierId, onHand: v.onHand };
    try {
      if (existing) {
        await api.inventory.update(existing.id, input);
        toast.success(t("saved", { name: l.fa ? v.fa : v.en }));
        onDone(existing.id);
      } else {
        const id = await api.inventory.add(input);
        toast.success(t("created", { name: l.fa ? v.fa : v.en }));
        onDone(id);
      }
    } catch {
      toast.error(ti("failed"));
    } finally {
      setBusy(false);
    }
  });

  const numField = (name: "par" | "min" | "max" | "onHand", label: string, hint?: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={`ing-${name}`}>
        {label} <span className="text-muted-foreground">({tu(unit)})</span>
      </Label>
      <Input id={`ing-${name}`} type="number" step="any" min={0} dir="ltr" {...register(name, { valueAsNumber: true })} aria-invalid={!!formState.errors[name]} />
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      {err(formState.errors[name]?.message) ? <p className="text-xs text-destructive">{err(formState.errors[name]?.message)}</p> : null}
    </div>
  );

  return (
    <form onSubmit={submit} className="flex h-full min-h-0 flex-col" noValidate>
      <SheetHeader className="border-b pe-12">
        <div className="flex items-center gap-3">
          <IngredientIcon category={category} size="lg" />
          <div>
            <SheetTitle className="font-display text-xl">{existing ? t("editTitle", { name: l.t(existing.name) }) : t("title")}</SheetTitle>
            <SheetDescription>{t("description")}</SheetDescription>
          </div>
        </div>
      </SheetHeader>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 md:p-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="ing-en">{t("name")}</Label>
            <Input id="ing-en" {...register("en")} dir="ltr" aria-invalid={!!formState.errors.en} />
            {err(formState.errors.en?.message) ? <p className="text-xs text-destructive">{err(formState.errors.en?.message)}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ing-fa">{t("nameFa")}</Label>
            <Input id="ing-fa" {...register("fa")} dir="rtl" lang="fa" aria-invalid={!!formState.errors.fa} />
            {err(formState.errors.fa?.message) ? <p className="text-xs text-destructive">{err(formState.errors.fa?.message)}</p> : null}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t("category")}</Label>
            <Controller
              control={control}
              name="category"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        <IngredientIcon category={c} size="sm" className="size-5 rounded" />
                        {td(`ingredientCategory.${c}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("supplier")}</Label>
            <Controller
              control={control}
              name="supplierId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(suppliers).map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        <span className="grid size-5 place-items-center rounded text-[9px] font-bold text-white" style={{ background: s.color }}>
                          {s.monogram}
                        </span>
                        {l.t(s.name)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t("unit")}</Label>
            <Controller control={control} name="unit" render={({ field }) => <Segmented label={t("unit")} size="sm" fill value={field.value} onChange={field.onChange} options={UNITS.map((u) => ({ value: u, label: tu(u) }))} />} />
          </div>
          <div className="space-y-1.5">
            <Label>{t("storage")}</Label>
            <Controller control={control} name="storage" render={({ field }) => <Segmented label={t("storage")} size="sm" fill value={field.value} onChange={field.onChange} options={STORAGE.map((s) => ({ value: s, label: td(`storage.${s}`) }))} />} />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {numField("min", t("min"))}
          {numField("par", t("par"))}
          {numField("max", t("max"))}
        </div>
        <p className="-mt-2 text-xs text-muted-foreground">
          {t("parHint")} · {t("levels")}
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t("cost", { unit: tu(unit) })}</Label>
            <Controller control={control} name="costPerUnit" render={({ field }) => <MoneyInput value={field.value} onChange={(v) => field.onChange(v ?? 0)} aria-label={t("cost", { unit: tu(unit) })} />} />
          </div>
          {!existing ? numField("onHand", t("opening")) : null}
        </div>
      </div>
      <SheetFooter className="flex-row justify-end gap-2 border-t">
        <Button type="button" variant="outline" onClick={() => onDone()}>
          {tc("cancel")}
        </Button>
        <Button type="submit" disabled={busy}>
          <Check />
          {existing ? t("save") : t("create")}
        </Button>
      </SheetFooter>
    </form>
  );
}
