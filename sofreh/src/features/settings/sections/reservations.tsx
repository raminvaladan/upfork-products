"use client";

import { CalendarDays, Clock, Minus, Phone, Plus, Trash2, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { LogoMark } from "@/components/brand/logo";
import { MoneyInput } from "@/components/domain/money-input";
import { NumberStepper } from "@/components/domain/number-stepper";
import { DishPhoto } from "@/components/media/dish-image";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { useFormat, useL } from "@/hooks/use-format";
import { hhmmToMinutes } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { Settings } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";
import { Field, SaveBar, SettingsCard, useDraft } from "../kit";

const KEYS = ["reservations"] as const;

export function ReservationsSection() {
  const t = useTranslations("settings.reservations");
  const fmt = useFormat();
  const { draft, update, dirty, reset } = useDraft(KEYS);
  const r = draft.reservations;
  const durations = [...r.durations].sort((a, b) => a.maxParty - b.maxParty);

  return (
    <div className="2xl:grid 2xl:grid-cols-[minmax(0,1fr)_22rem] 2xl:gap-8">
      <div className="min-w-0">
        <SettingsCard title={t("slots")} description={t("slotsHint")} wide>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("slot")}>
              <Segmented
                label={t("slot")}
                value={String(r.slotMin) as "15" | "30"}
                onChange={(v) => update((x) => void (x.reservations.slotMin = Number(v)))}
                options={[
                  { value: "15", label: t("every", { count: fmt.integer(15) }) },
                  { value: "30", label: t("every", { count: fmt.integer(30) }) },
                ]}
              />
            </Field>
            <Field label={t("buffer")} hint={t("minutes", { count: fmt.integer(r.bufferMin) })}>
              <NumberStepper value={r.bufferMin} min={0} max={60} step={5} onChange={(v) => update((x) => void (x.reservations.bufferMin = v))} />
            </Field>
          </div>
          <Field label={t("durations")}>
            <ul className="divide-y rounded-xl border">
              {durations.map((dur) => {
                const i = r.durations.indexOf(dur);
                return (
                  <li key={i} className="flex flex-wrap items-center gap-3 px-3 py-2">
                    <Users className="size-4 text-muted-foreground" />
                    <span className="min-w-28 text-sm">{t("upTo", { count: fmt.integer(dur.maxParty) })}</span>
                    <NumberStepper size="sm" value={dur.maxParty} min={1} max={40} onChange={(v) => update((x) => void (x.reservations.durations[i].maxParty = v))} />
                    <span className="ms-auto flex items-center gap-2">
                      <Clock className="size-4 text-muted-foreground" />
                      <NumberStepper size="sm" value={dur.minutes} min={30} max={300} step={15} onChange={(v) => update((x) => void (x.reservations.durations[i].minutes = v))} />
                      <Button variant="ghost" size="icon-sm" disabled={r.durations.length === 1} onClick={() => update((x) => void x.reservations.durations.splice(i, 1))} aria-label={t("duration")}>
                        <Trash2 />
                      </Button>
                    </span>
                  </li>
                );
              })}
            </ul>
            <Button variant="outline" size="sm" className="mt-2" onClick={() => update((x) => void x.reservations.durations.push({ maxParty: Math.max(...x.reservations.durations.map((y) => y.maxParty)) + 4, minutes: 180 }))}>
              <Plus />
              {t("addDuration")}
            </Button>
          </Field>
        </SettingsCard>

        <SettingsCard title={t("online")} description={t("onlineHint")} wide>
          <Field label={t("maxParty")} hint={t("maxPartyHint")}>
            <NumberStepper value={r.maxOnlineParty} min={1} max={40} onChange={(v) => update((x) => void (x.reservations.maxOnlineParty = v))} />
          </Field>
        </SettingsCard>

        <SettingsCard title={t("deposits")} description={t("depositsHint")} wide>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={t("depositFrom")}>
              <NumberStepper value={r.depositFromParty} min={1} max={40} onChange={(v) => update((x) => void (x.reservations.depositFromParty = v))} />
            </Field>
            <Field label={t("deposit")}>
              <MoneyInput value={r.depositAmount} onChange={(v) => update((x) => void (x.reservations.depositAmount = v ?? 0))} />
            </Field>
            <Field label={t("noShow")}>
              <MoneyInput value={r.noShowFee} onChange={(v) => update((x) => void (x.reservations.noShowFee = v ?? 0))} />
            </Field>
          </div>
        </SettingsCard>
      </div>
      <aside className="py-7 2xl:sticky 2xl:top-20 2xl:self-start">
        <h2 className="font-display text-lg font-semibold rtl:font-bold">{t("widget")}</h2>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">{t("widgetHint")}</p>
        <Widget r={r} />
      </aside>
      <SaveBar dirty={dirty} onDiscard={reset} patch={() => draft} />
    </div>
  );
}

function Widget({ r }: { r: Settings["reservations"] }) {
  const t = useTranslations("settings.reservations");
  const fmt = useFormat();
  const l = useL();
  const now = useNow(60_000);
  const settings = useDb((d) => d.settings);
  const [party, setParty] = useState(2);
  const [dayIdx, setDayIdx] = useState(0);
  const [slot, setSlot] = useState<number | null>(null);
  const days = useMemo(() => Array.from({ length: 5 }, (_, i) => new Date(new Date(now).getFullYear(), new Date(now).getMonth(), new Date(now).getDate() + i)), [now]);
  const day = days[dayIdx];
  const hours = settings.hours.find((h) => h.day === day.getDay());
  const slots = useMemo(() => {
    const out: number[] = [];
    for (const range of hours?.ranges ?? []) {
      const a = hhmmToMinutes(range.from);
      let b = hhmmToMinutes(range.to);
      if (b <= a) b += 24 * 60;
      for (let m = Math.max(a, 17 * 60); m <= Math.min(b - 90, 22 * 60); m += r.slotMin) out.push(m);
    }
    const nowMin = dayIdx === 0 ? new Date(now).getHours() * 60 + new Date(now).getMinutes() + 30 : 0;
    return out.filter((m) => m >= nowMin).slice(0, 12);
  }, [hours, r.slotMin, dayIdx, now]);
  const tooBig = party > r.maxOnlineParty;
  const deposit = party >= r.depositFromParty;
  return (
    <div className="max-w-sm overflow-hidden rounded-2xl border bg-card shadow-lg 2xl:max-w-none">
      <div className="relative h-24">
        <DishPhoto itemId={settings.guestMenu.cover} className="absolute inset-0 size-full object-cover" sizes="360px" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        <span className="absolute start-4 bottom-3 flex items-center gap-2 text-white">
          <LogoMark size={28} />
          <span className="font-display font-semibold rtl:font-bold">{l.t(settings.storeName)}</span>
        </span>
      </div>
      <div className="space-y-4 p-4">
        <p className="font-display text-lg font-semibold rtl:font-bold">{t("widgetTitle")}</p>
        <div className="flex items-center justify-between rounded-xl border px-3 py-2">
          <span className="flex items-center gap-2 text-sm">
            <Users className="size-4 text-muted-foreground" />
            {t("guests")}
          </span>
          <span className="flex items-center gap-1">
            <Button size="icon-sm" variant="ghost" onClick={() => setParty((p) => Math.max(1, p - 1))} aria-label="−">
              <Minus />
            </Button>
            <span className="w-6 text-center font-semibold tabular-nums">{fmt.integer(party)}</span>
            <Button size="icon-sm" variant="ghost" onClick={() => setParty((p) => Math.min(20, p + 1))} aria-label="+">
              <Plus />
            </Button>
          </span>
        </div>
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarDays className="size-3.5" />
            {t("date")}
          </p>
          <div className="grid grid-cols-5 gap-1">
            {days.map((d, i) => (
              <button key={i} type="button" onClick={() => {
                  setDayIdx(i);
                  setSlot(null);
                }} className={cn("rounded-lg border px-1 py-1.5 text-center text-[11px] leading-tight transition-colors", i === dayIdx ? "border-transparent bg-foreground text-background" : "hover:bg-muted")}>
                <span className="block">{i === 0 ? t("today") : i === 1 ? t("tomorrow") : fmt.date(d, "weekdayShort")}</span>
                <span className="block font-semibold tabular-nums">{fmt.date(d, "dayNum")}</span>
              </button>
            ))}
          </div>
        </div>
        {tooBig ? (
          <p className="flex items-start gap-2 rounded-xl bg-chip-info px-3 py-2.5 text-sm text-chip-info-foreground">
            <Phone className="mt-0.5 size-4 shrink-0" />
            {t("callUs", { count: fmt.integer(r.maxOnlineParty + 1), phone: fmt.digits(settings.phone) })}
          </p>
        ) : (
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="size-3.5" />
              {t("time")}
            </p>
            <div className="grid grid-cols-4 gap-1">
              {slots.map((m) => (
                <button key={m} type="button" onClick={() => setSlot(m)} className={cn("rounded-lg border py-1.5 text-xs font-medium tabular-nums transition-colors", slot === m ? "border-transparent bg-primary text-primary-foreground" : "hover:bg-muted")}>
                  {fmt.time(new Date(2026, 0, 1, 0, m))}
                </button>
              ))}
            </div>
          </div>
        )}
        {deposit && !tooBig ? <p className="rounded-lg bg-chip-warning px-3 py-2 text-xs text-chip-warning-foreground">{t("depositNote", { amount: fmt.money(r.depositAmount), count: fmt.integer(r.depositFromParty) })}</p> : null}
        <Button className="w-full" disabled={tooBig || slot === null}>
          {t("confirm")}
        </Button>
      </div>
    </div>
  );
}
