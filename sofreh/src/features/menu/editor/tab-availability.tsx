"use client";

import { Ban, CircleCheck, EyeOff, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { Switch } from "@/components/ui/switch";
import { useL } from "@/hooks/use-format";
import { inSchedule } from "@/lib/pricing";
import { hhmm } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { MenuItem, Schedule } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";
import { Panel } from "../components/field";
import { ScheduleEditor } from "../components/schedule";
import { stockQty } from "../lib/costing";
import { inSeason, validRange } from "../lib/schedule";
import type { ItemForm } from "./schema";
import { SeasonPicker } from "./season-picker";

const STATUS: { value: ItemForm["availability"]; icon: LucideIcon; tone: string }[] = [
  { value: "available", icon: CircleCheck, tone: "border-success/50 bg-chip-success text-chip-success-foreground" },
  { value: "86", icon: Ban, tone: "border-destructive/50 bg-chip-danger text-chip-danger-foreground" },
  { value: "hidden", icon: EyeOff, tone: "border-plum/50 bg-chip-plum text-chip-plum-foreground" },
];

export function TabAvailability({ item }: { item: MenuItem }) {
  const t = useTranslations("menu.editor.availability");
  const l = useL();
  const now = useNow(30_000);
  const { control } = useFormContext<ItemForm>();
  const [status, schedule, season, active, recipe] = useWatch({ control, name: ["availability", "schedule", "season", "active", "recipe"] });
  const ingredients = useDb((d) => d.ingredients);
  const short = recipe.find((r) => (ingredients[r.ingredientId]?.onHand ?? Infinity) < stockQty(r, ingredients[r.ingredientId]));

  // Is the dish on sale right now, by the restaurant's clock?
  const when = now ? new Date(now) : null;
  const scheduleOk = !when || inSchedule(schedule.filter(validRange), when.getDay(), hhmm(when));
  const seasonOk = !when || !season.on || !season.from || !season.to || inSeason(season, now);
  const reason = !active ? "inactive" : status !== "available" ? status : !scheduleOk ? "schedule" : !seasonOk ? "season" : null;

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
      <div className="space-y-5">
        <Panel title={t("status.title")} description={t("status.body")}>
          <Controller
            control={control}
            name="availability"
            render={({ field }) => (
              <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label={t("status.title")}>
                {STATUS.map((s) => {
                  const on = field.value === s.value;
                  return (
                    <button
                      key={s.value}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => field.onChange(s.value)}
                      className={cn("flex flex-col items-start gap-1 rounded-lg border p-3 text-start transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-primary/30", on ? s.tone : "bg-card hover:bg-muted")}
                    >
                      <span className="flex items-center gap-2 text-sm font-semibold">
                        <s.icon className="size-4" />
                        {t(`status.${s.value}`)}
                      </span>
                      <span className={cn("text-xs", on ? "opacity-85" : "text-muted-foreground")}>{t(`status.${s.value}Hint`)}</span>
                    </button>
                  );
                })}
              </div>
            )}
          />
          {item.availability.status === "86" && item.availability.auto86 ? <p className="mt-3 rounded-md bg-chip-danger px-3 py-2 text-xs text-chip-danger-foreground">{t("status.autoNow", { reason: item.availability.reason ?? "" })}</p> : null}
        </Panel>
        <Panel title={t("schedule.title")} description={t("schedule.body")}>
          <Controller control={control} name="schedule" render={({ field }) => <ScheduleEditor value={field.value as Schedule} onChange={field.onChange} />} />
        </Panel>
      </div>
      <div className="space-y-5">
        <div className={cn("rounded-lg border p-4", reason ? "bg-chip-warning text-chip-warning-foreground" : "bg-chip-success text-chip-success-foreground")} aria-live="polite">
          <p className="text-sm font-semibold">{reason ? t("now.off") : t("now.on")}</p>
          <p className="mt-0.5 text-xs opacity-85">{reason ? t(`now.why.${reason}`) : t("now.onHint")}</p>
        </div>
        <Panel title={t("season.title")} description={t("season.body")}>
          <Controller
            control={control}
            name="season"
            render={({ field }) => (
              <div className="space-y-3">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <Switch checked={field.value.on} onCheckedChange={(on) => field.onChange({ ...field.value, on })} />
                  {t("season.limit")}
                </label>
                {field.value.on ? <SeasonPicker from={field.value.from} to={field.value.to} year={when?.getFullYear() ?? 2026} onChange={(from, to) => field.onChange({ ...field.value, from, to })} /> : null}
              </div>
            )}
          />
        </Panel>
        <Panel title={t("auto86.title")} description={t("auto86.body")}>
          <Controller
            control={control}
            name="autoEightySix"
            render={({ field }) => (
              <label className="flex items-center gap-2 text-sm font-medium">
                <Switch checked={field.value} onCheckedChange={field.onChange} />
                {field.value ? t("auto86.on") : t("auto86.off")}
              </label>
            )}
          />
          <p className="mt-3 text-xs text-muted-foreground">{recipe.length ? (short ? t("auto86.short", { name: l.t(ingredients[short.ingredientId]?.name) }) : t("auto86.covered")) : t("auto86.noRecipe")}</p>
        </Panel>
      </div>
    </div>
  );
}
