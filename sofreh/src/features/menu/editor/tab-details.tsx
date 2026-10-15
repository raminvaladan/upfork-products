"use client";

import { useTranslations } from "next-intl";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { NumberStepper } from "@/components/domain/number-stepper";
import { Icon } from "@/components/icons/icon";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useFormat, useL } from "@/hooks/use-format";
import type { Course } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { ChannelToggles } from "../components/channel-toggles";
import { Counter, Field, Panel } from "../components/field";
import { useSortedCategories } from "../selectors";
import { AllergenGrid, BadgePicker, DietPicker, SpicePicker } from "./labels";
import { NAME_MAX, type ItemForm } from "./schema";

const COURSES: Course[] = ["starter", "main", "dessert", "drink"];

export function TabDetails() {
  const t = useTranslations("menu.editor.details");
  const td = useTranslations("data");
  const fmt = useFormat();
  const l = useL();
  const { control, register, formState, setValue, getValues } = useFormContext<ItemForm>();
  const e = formState.errors;
  const [name, description] = useWatch({ control, name: ["name", "description"] });
  const categories = useSortedCategories();
  const stations = useDb((d) => d.stations);

  const lang = (k: "en" | "fa") => ({ dir: k === "fa" ? "rtl" : "ltr", lang: k }) as const;

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
      <div className="space-y-5">
        <Panel title={t("names.title")} description={t("names.body")}>
          <div className="grid gap-x-5 gap-y-4 md:grid-cols-2">
            {(["en", "fa"] as const).map((k) => (
              <div key={k} className="space-y-4">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{t(`names.${k}`)}</p>
                <Field label={t("names.name")} htmlFor={`name-${k}`} end={<Counter value={name?.[k] ?? ""} max={NAME_MAX} />} error={e.name?.[k]?.message}>
                  <Input id={`name-${k}`} {...lang(k)} {...register(`name.${k}`)} aria-invalid={!!e.name?.[k]} placeholder={t(`names.namePlaceholder.${k}`)} />
                </Field>
                <Field label={t("names.description")} htmlFor={`desc-${k}`} end={<Counter value={description?.[k] ?? ""} max={NAME_MAX} />} error={e.description?.[k]?.message}>
                  <Textarea id={`desc-${k}`} rows={3} {...lang(k)} {...register(`description.${k}`)} aria-invalid={!!e.description?.[k]} placeholder={t(`names.descPlaceholder.${k}`)} className="resize-none" />
                </Field>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title={t("labels.title")} description={t("labels.body")}>
          <div className="space-y-5">
            <Field label={t("labels.badges")}>
              <Controller control={control} name="badges" render={({ field }) => <BadgePicker value={field.value} onChange={field.onChange} />} />
            </Field>
            <Field label={t("labels.diet")} hint={t("labels.dietHint")}>
              <Controller control={control} name="diet" render={({ field }) => <DietPicker value={field.value} onChange={field.onChange} />} />
            </Field>
            <Field label={t("labels.spice")}>
              <Controller control={control} name="spice" render={({ field }) => <SpicePicker value={field.value as 0 | 1 | 2 | 3} onChange={field.onChange} />} />
            </Field>
          </div>
        </Panel>

        <Panel title={t("allergens.title")} description={t("allergens.body")}>
          <Controller control={control} name="allergens" render={({ field }) => <AllergenGrid value={field.value} onChange={field.onChange} />} />
        </Panel>
      </div>

      <div className="space-y-5">
        <Panel title={t("kitchen.title")}>
          <div className="space-y-4">
            <Field label={t("kitchen.category")} error={e.categoryId?.message}>
              <Controller
                control={control}
                name="categoryId"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(v) => {
                      field.onChange(v);
                      const cat = categories.find((c) => c.id === v);
                      // A new category suggests its station and course, as long as they were the old category's.
                      const old = categories.find((c) => c.id === getValues("categoryId"));
                      if (cat && (!getValues("stationId") || getValues("stationId") === old?.defaultStationId)) setValue("stationId", cat.defaultStationId, { shouldDirty: true });
                      if (cat && getValues("defaultCourse") === old?.defaultCourse) setValue("defaultCourse", cat.defaultCourse, { shouldDirty: true });
                    }}
                  >
                    <SelectTrigger className="w-full" aria-invalid={!!e.categoryId}>
                      <SelectValue placeholder={t("kitchen.pickCategory")} />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          <Icon name={c.icon} className="text-muted-foreground" />
                          {l.t(c.name)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
            <Field label={t("kitchen.station")} hint={t("kitchen.stationHint")} error={e.stationId?.message}>
              <Controller
                control={control}
                name="stationId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full" aria-invalid={!!e.stationId}>
                      <SelectValue placeholder={t("kitchen.pickStation")} />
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
                )}
              />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label={t("kitchen.prep")} error={e.prepMinutes?.message}>
                <Controller control={control} name="prepMinutes" render={({ field }) => <NumberStepper value={field.value} onChange={field.onChange} min={0} max={240} size="sm" label={t("kitchen.prep")} format={(v) => `${fmt.integer(v)} ${t("kitchen.minutes")}`} className="w-full justify-between" />} />
              </Field>
              <Field label={t("kitchen.calories")} hint={t("kitchen.optional")} error={e.calories?.message}>
                <Controller
                  control={control}
                  name="calories"
                  render={({ field }) => (
                    <div className="relative">
                      <Input
                        inputMode="numeric"
                        dir="ltr"
                        value={field.value ?? ""}
                        onChange={(ev) => {
                          const raw = ev.target.value.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/\D/g, "");
                          field.onChange(raw === "" ? null : Number(raw));
                        }}
                        onBlur={field.onBlur}
                        className="h-8 pe-10 tabular-nums"
                        aria-invalid={!!e.calories}
                        aria-label={t("kitchen.calories")}
                      />
                      <span className="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{t("kitchen.kcal")}</span>
                    </div>
                  )}
                />
              </Field>
            </div>
            <Field label={t("kitchen.course")}>
              <Controller control={control} name="defaultCourse" render={({ field }) => <Segmented fill size="sm" label={t("kitchen.course")} value={field.value} onChange={field.onChange} options={COURSES.map((c) => ({ value: c, label: td(`courseOne.${c}`) }))} />} />
            </Field>
            <Field label={t("kitchen.sku")} hint={t("kitchen.skuHint")} error={e.sku?.message}>
              <Input {...register("sku")} dir="ltr" className="font-mono uppercase" aria-invalid={!!e.sku} />
            </Field>
          </div>
        </Panel>
        <Panel title={t("visibility.title")} description={t("visibility.body")}>
          <Controller control={control} name="visibility" render={({ field }) => <ChannelToggles value={field.value} onChange={field.onChange} size="sm" />} />
          {e.visibility ? <p className="mt-2 text-xs text-destructive-ink">{t("visibility.required")}</p> : null}
        </Panel>
      </div>
    </div>
  );
}
