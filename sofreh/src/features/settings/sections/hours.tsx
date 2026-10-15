"use client";

import { CopyCheck, Plus, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { NumberStepper } from "@/components/domain/number-stepper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DateField } from "@/features/menu/components/date-field";
import { useFormat, useL } from "@/hooks/use-format";
import { dateKey, dayStart, hhmmToMinutes, iso } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { Channel, Weekday } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { Field, SaveBar, SettingsCard, TimeSelect, useDraft, useSection } from "../kit";

const KEYS = ["hours", "channelHours", "holidays", "lastOrderOffsetMin"] as const;
const OWN: Channel[] = ["takeaway", "delivery", "qr"];
/** The day strip runs 06:00 → 02:00 next day. */
const FROM = 6 * 60;
const SPAN = 20 * 60;

const len = (r: { from: string; to: string }) => {
  const a = hhmmToMinutes(r.from);
  let b = hhmmToMinutes(r.to);
  if (b <= a) b += 24 * 60;
  return [a, b] as const;
};

export function HoursSection() {
  const t = useTranslations("settings.hours");
  const tc = useTranslations("data.channel");
  const fmt = useFormat();
  const l = useL();
  const { readOnly } = useSection();
  const weekStart = useDb((d) => d.settings.weekStart[l.fa ? "fa" : "en"]);
  const { draft: d, update, set, dirty, reset } = useDraft(KEYS);
  const order = Array.from({ length: 7 }, (_, i) => ((weekStart + i) % 7) as Weekday);
  const dayName = (w: number) => new Intl.DateTimeFormat(l.fa ? "fa-IR" : "en-US", { weekday: "long" }).format(new Date(2026, 9, 11 + w));
  const weekly = d.hours.reduce((a, h) => a + h.ranges.reduce((s, r) => s + (len(r)[1] - len(r)[0]), 0), 0) / 60;

  return (
    <>
      <SettingsCard title={t("week")} description={t("weekHint")} flush actions={<span className="text-sm font-semibold tabular-nums">{t("summary", { hours: fmt.number(weekly, { maximumFractionDigits: 1 }) })}</span>}>
        <ul className="divide-y">
          {order.map((w) => {
            const i = d.hours.findIndex((h) => h.day === w);
            const day = d.hours[i];
            const closed = !day.ranges.length;
            return (
              <li key={w} className="grid gap-3 px-5 py-3.5 md:grid-cols-[8rem_23rem_minmax(0,1fr)] md:items-center">
                <div className="flex items-center justify-between gap-2 md:block">
                  <p className="font-medium">{dayName(w)}</p>
                  <label className="flex items-center gap-2 text-xs text-muted-foreground md:mt-1">
                    <Switch checked={!closed} onCheckedChange={(open) => update((x) => void (x.hours[i].ranges = open ? [{ from: "11:30", to: "23:00" }] : []))} aria-label={dayName(w)} />
                    {closed ? t("closed") : null}
                  </label>
                </div>
                <div className="space-y-2">
                  {day.ranges.map((r, k) => {
                    const b = len(r)[1];
                    return (
                      <div key={k} className="flex flex-wrap items-center gap-2">
                        <TimeSelect value={r.from} from={FROM} to={FROM + SPAN} onChange={(v) => update((x) => void (x.hours[i].ranges[k].from = v))} className="h-8 w-[6.5rem]" />
                        <span className="text-muted-foreground">–</span>
                        <TimeSelect value={r.to} from={FROM} to={FROM + SPAN} onChange={(v) => update((x) => void (x.hours[i].ranges[k].to = v))} className="h-8 w-[6.5rem]" />
                        {b > 24 * 60 ? <span className="text-[11px] text-muted-foreground">{t("overnight")}</span> : null}
                        <Button variant="ghost" size="icon-sm" onClick={() => update((x) => void x.hours[i].ranges.splice(k, 1))} aria-label={t("removeRange")}>
                          <X />
                        </Button>
                      </div>
                    );
                  })}
                  {!closed && day.ranges.length < 3 ? (
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() =>
                        update((x) => {
                          const last = x.hours[i].ranges.at(-1)!;
                          x.hours[i].ranges.push({ from: last.to, to: last.to === "23:30" ? "23:59" : "23:30" });
                        })
                      }
                    >
                      <Plus />
                      {t("addRange")}
                    </Button>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative h-3 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                    {day.ranges.map((r, k) => {
                      const [a, b] = len(r);
                      return <span key={k} className="absolute inset-y-0 rounded-full bg-primary" style={{ insetInlineStart: `${((a - FROM) / SPAN) * 100}%`, width: `${((Math.min(b, FROM + SPAN) - a) / SPAN) * 100}%` }} />;
                    })}
                    {[12, 18, 24].map((h) => (
                      <span key={h} className="absolute inset-y-0 w-px bg-background/70" style={{ insetInlineStart: `${((h * 60 - FROM) / SPAN) * 100}%` }} />
                    ))}
                  </div>
                  {!readOnly ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={t("copyToAll")}
                          onClick={() => {
                            update((x) => {
                              for (const h of x.hours) h.ranges = day.ranges.map((r) => ({ ...r }));
                            });
                            toast.success(t("copied", { day: dayName(w) }));
                          }}
                        >
                          <CopyCheck />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>{t("copyToAll")}</TooltipContent>
                    </Tooltip>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="hidden border-t px-5 py-2 md:grid md:grid-cols-[8rem_23rem_minmax(0,1fr)] md:gap-3" aria-hidden>
          <span className="col-start-3 flex gap-2">
            <span className="flex flex-1 justify-between text-[10.5px] text-muted-foreground tabular-nums">
              {[6, 12, 18, 24, 26].map((h) => (
                <span key={h}>{fmt.time(new Date(2026, 0, 1, h))}</span>
              ))}
            </span>
            <span className="w-8" />
          </span>
        </div>
      </SettingsCard>

      <SettingsCard title={t("channels")} description={t("channelsHint")} flush>
        <ul className="divide-y">
          {OWN.map((c) => {
            const own = d.channelHours?.[c];
            return (
              <li key={c} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <span className="w-28 font-medium">{tc(c)}</span>
                <Segmented
                  size="sm"
                  label={tc(c)}
                  value={own ? "own" : "same"}
                  onChange={(v) => set("channelHours", { ...d.channelHours, [c]: v === "own" ? { from: "12:00", to: "22:00" } : undefined })}
                  options={[
                    { value: "same", label: t("sameAsStore") },
                    { value: "own", label: t("own") },
                  ]}
                />
                {own ? (
                  <span className="flex items-center gap-2">
                    <TimeSelect value={own.from} from={FROM} to={FROM + SPAN} className="h-8 w-[6.5rem]" onChange={(v) => set("channelHours", { ...d.channelHours, [c]: { ...own, from: v } })} />
                    <span className="text-muted-foreground">–</span>
                    <TimeSelect value={own.to} from={FROM} to={FROM + SPAN} className="h-8 w-[6.5rem]" onChange={(v) => set("channelHours", { ...d.channelHours, [c]: { ...own, to: v } })} />
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      </SettingsCard>

      <SettingsCard title={t("holidays")} description={t("holidaysHint")} flush>
        <ul className="divide-y">
          {d.holidays.map((h, i) => (
            <li key={i} className="flex flex-wrap items-center gap-3 px-5 py-2.5">
              <DateField value={iso(dayStart(h.date))} onChange={(v) => v && update((x) => void (x.holidays[i].date = dateKey(new Date(v))))} placeholder={t("date")} clearLabel={t("date")} />
              <Input className="h-8 min-w-40 flex-1" value={l.t(h.name)} onChange={(e) => update((x) => void (x.holidays[i].name[l.fa ? "fa" : "en"] = e.target.value))} aria-label={t("name")} />
              <label className={cn("flex items-center gap-2 text-xs font-medium", h.closed ? "text-destructive-ink" : "text-success-ink")}>
                <Switch checked={!h.closed} onCheckedChange={(open) => update((x) => void (x.holidays[i].closed = !open))} aria-label={l.t(h.name)} />
                {h.closed ? t("closedDay") : t("openDay")}
              </label>
              <Button variant="ghost" size="icon-sm" onClick={() => update((x) => void x.holidays.splice(i, 1))} aria-label={t("name")}>
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
        <div className="border-t px-5 py-3">
          <Button variant="outline" size="sm" onClick={() => update((x) => void x.holidays.push({ date: dateKey(Date.now() + 14 * 86_400_000), name: { en: "", fa: "" }, closed: true }))}>
            <Plus />
            {t("addHoliday")}
          </Button>
        </div>
      </SettingsCard>

      <SettingsCard title={t("lastOrders")} description={t("lastOrdersHint")}>
        <Field label={t("before", { count: d.lastOrderOffsetMin })}>
          <NumberStepper value={d.lastOrderOffsetMin} min={0} max={120} step={5} onChange={(v) => set("lastOrderOffsetMin", v)} />
        </Field>
      </SettingsCard>
      <SaveBar dirty={dirty} onDiscard={reset} patch={() => d} />
    </>
  );
}
