"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, CalendarDays, Check, Crown, MessageSquareText, Search, Sparkles, UserPlus, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { DayPicker as PersianDayPicker } from "react-day-picker/persian";
import { toast } from "sonner";
import { z } from "zod";
import { MoneyInput } from "@/components/domain/money-input";
import { NumberStepper } from "@/components/domain/number-stepper";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { StatusChip } from "@/components/domain/status-chip";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Segmented } from "@/components/ui/segmented";
import { SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { MiniFloorMap } from "@/features/floor/mini-floor-map";
import { useFormat, useL } from "@/hooks/use-format";
import { ConflictError, conflictsFor, defaultDuration, holds, reservationsOn, slotCapacity, slotsOf, suggestTables, type Suggestion } from "@/lib/reservations";
import { dateKey, dayStart, iso, MIN } from "@/lib/time";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { Customer, DiningTable, Reservation } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";
import { TAGS, TagLabel, rsvName } from "./rsv-bits";

const OCCASIONS = ["birthday", "anniversary", "business", "date", "other"] as const;
const SOURCES = ["phone", "walk_in", "website", "social", "partner"] as const;
const CHANNELS = ["sms", "email", "whatsapp"] as const;
const DURATIONS = [60, 75, 90, 105, 120, 150, 180];

const schema = z.object({
  customerId: z.string().optional(),
  guestName: z.string().trim().min(1, { error: "required" }),
  guestNameFa: z.string().optional(),
  phone: z.string().trim().regex(/^\+?[\d\s()-]{7,}$/, { error: "phoneInvalid" }),
  partySize: z.number().int().min(1).max(30),
  date: z.string(),
  time: z.number({ error: "pickTime" }).nullable().refine((v) => v !== null, { error: "pickTime" }),
  durationMin: z.number().int().min(30),
  tableIds: z.array(z.string()).min(1, { error: "pickTable" }),
  occasion: z.enum(OCCASIONS).optional(),
  tags: z.array(z.string()),
  notes: z.string().optional(),
  deposit: z.boolean(),
  depositAmount: z.number().optional(),
  source: z.enum(SOURCES),
  confirmation: z.enum(CHANNELS),
  internalNotes: z.string().optional(),
});
type Values = z.input<typeof schema>;
type Output = z.output<typeof schema>;

export type FormSeed = { at?: number; tableId?: string; date?: string; customerId?: string };

/** New or edit, in a two-column sheet. The form is mounted fresh for each booking (keyed by the caller). */
export function RsvForm({ existing, seed, onDone }: { existing?: Reservation; seed?: FormSeed; onDone: (id?: string) => void }) {
  const t = useTranslations("reservations.form");
  const tr = useTranslations("reservations");
  const tc = useTranslations("common.actions");
  const td = useTranslations("data");
  const fmt = useFormat();
  const l = useL();
  const now = useNow(60_000);
  const settings = useDb((d) => d.settings);
  const tables = useDb((d) => d.tables);
  const zones = useDb((d) => d.zones);
  const reservations = useDb((d) => d.reservations);
  const customers = useDb((d) => d.customers);
  const [busy, setBusy] = useState(false);

  const initial = useMemo<Values>(() => {
    if (existing)
      return {
        customerId: existing.customerId,
        guestName: existing.guestName,
        guestNameFa: existing.guestNameFa,
        phone: existing.phone,
        partySize: existing.partySize,
        date: dateKey(new Date(existing.startAt)),
        time: new Date(existing.startAt).getTime(),
        durationMin: existing.durationMin,
        tableIds: existing.tableIds,
        occasion: existing.occasion,
        tags: existing.tags,
        notes: existing.notes,
        deposit: !!existing.deposit,
        depositAmount: existing.deposit,
        source: existing.source,
        confirmation: existing.confirmation ?? "sms",
        internalNotes: existing.internalNotes,
      };
    const party = seed?.tableId ? Math.min(4, tables[seed.tableId]?.seats ?? 2) : 2;
    const guest = seed?.customerId ? customers[seed.customerId] : undefined;
    return {
      customerId: guest?.id,
      guestName: guest?.name ?? "",
      guestNameFa: guest?.nameFa,
      phone: guest?.phone ?? "",
      partySize: party,
      date: seed?.date ?? (seed?.at ? dateKey(seed.at) : dateKey(now || Date.now())),
      time: seed?.at ?? null,
      durationMin: defaultDuration(settings, party),
      tableIds: seed?.tableId ? [seed.tableId] : [],
      tags: guest ? [...(guest.tags.includes("VIP") ? ["VIP"] : []), ...(guest.allergies.length ? ["Allergy"] : [])] : [],
      deposit: false,
      depositAmount: settings.reservations.depositAmount,
      source: "phone",
      confirmation: "sms",
    };
    // The form starts from one snapshot.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const form = useForm<Values, unknown, Output>({ resolver: zodResolver(schema), defaultValues: initial, mode: "onSubmit" });
  const { register, control, setValue, watch, handleSubmit, formState } = form;
  const v = watch();
  const durationTouched = useRef(!!existing);

  // Bookings of that day that hold a table: everything below checks against these.
  const dayRsv = useMemo(() => Object.fromEntries(reservationsOn(reservations, v.date).filter((r) => holds(r) && r.id !== existing?.id).map((r) => [r.id, r])), [reservations, v.date, existing?.id]);
  const slots = useMemo(() => {
    const list = slotsOf(settings, v.date);
    if (existing && !list.includes(new Date(existing.startAt).getTime()) && v.date === dateKey(new Date(existing.startAt))) list.push(new Date(existing.startAt).getTime());
    return list.sort((a, b) => a - b).map((at) => ({ at, left: slotCapacity(tables, dayRsv, settings, at, v.partySize), past: !!now && at < now - 15 * MIN }));
  }, [settings, v.date, v.partySize, tables, dayRsv, existing, now]);
  const suggestions = useMemo<Suggestion[]>(() => (v.time ? suggestTables(tables, dayRsv, { party: v.partySize, start: v.time, durationMin: v.durationMin, bufferMin: settings.reservations.bufferMin }) : []), [tables, dayRsv, v.time, v.partySize, v.durationMin, settings.reservations.bufferMin]);
  const clash = useMemo(() => (v.time && v.tableIds.length ? conflictsFor(dayRsv, { tableIds: v.tableIds, start: v.time, durationMin: v.durationMin }, settings.reservations.bufferMin)[0] : undefined), [dayRsv, v.time, v.tableIds, v.durationMin, settings.reservations.bufferMin]);
  const tooSmall = v.tableIds.length > 0 && v.tableIds.reduce((s, id) => s + (tables[id]?.seats ?? 0), 0) < v.partySize;

  // Keep the table choice sensible: when the current one stops fitting, take the best fit.
  useEffect(() => {
    if (!v.time) return;
    if ((clash || tooSmall || !v.tableIds.length) && suggestions[0]) setValue("tableIds", suggestions[0].tableIds);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v.time, v.partySize, v.durationMin, v.date]);
  // Length follows the party size until the host sets it.
  useEffect(() => {
    if (!durationTouched.current) setValue("durationMin", defaultDuration(settings, v.partySize));
    if (v.partySize >= settings.reservations.depositFromParty && !existing) setValue("deposit", true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v.partySize]);

  const pickGuest = (c: Customer) => {
    setValue("customerId", c.id);
    setValue("guestName", c.name);
    setValue("guestNameFa", c.nameFa);
    setValue("phone", c.phone);
    const tags = new Set(v.tags);
    if (c.tags.includes("VIP")) tags.add("VIP");
    if (c.allergies.length) tags.add("Allergy");
    if (c.tags.includes("Wheelchair")) tags.add("Wheelchair");
    setValue("tags", [...tags]);
  };
  const clearGuest = () => {
    setValue("customerId", undefined);
    setValue("guestName", "");
    setValue("guestNameFa", undefined);
    setValue("phone", "");
  };

  const codes = (ids: string[]) => ids.map((id) => tables[id]?.code).join(" + ");
  const err = (k?: string) => (k ? (t.has(k as "required") ? t(k as "required") : k) : null);

  const submit = handleSubmit(async (x) => {
    const input = {
      customerId: x.customerId,
      guestName: x.guestName.trim(),
      guestNameFa: x.guestNameFa?.trim() || undefined,
      phone: x.phone.trim(),
      partySize: x.partySize,
      startAt: iso(x.time!),
      durationMin: x.durationMin,
      tableIds: x.tableIds,
      occasion: x.occasion,
      tags: x.tags,
      notes: x.notes?.trim() || undefined,
      internalNotes: x.internalNotes?.trim() || undefined,
      deposit: x.deposit ? x.depositAmount : undefined,
      source: x.source,
      confirmation: x.confirmation,
    };
    setBusy(true);
    try {
      if (existing) {
        await api.reservations.update(existing.id, input);
        toast.success(tr("toast.updated", { code: existing.code }));
        onDone(existing.id);
      } else {
        const id = await api.reservations.create(input);
        toast.success(tr("toast.created", { name: rsvName(input, l.fa), time: `${fmt.date(x.time!, "monthDay")} ${fmt.time(x.time!)}` }));
        onDone(id);
      }
    } catch (e) {
      toast.error(e instanceof ConflictError ? tr("toast.conflict") : tr("toast.failed"));
    } finally {
      setBusy(false);
    }
  });

  const msgVars = (lang: "en" | "fa") => ({
    name: (lang === "fa" ? v.guestNameFa || v.guestName : v.guestName) || "…",
    party: String(v.partySize),
    restaurant: lang === "fa" ? settings.storeName.fa : settings.storeName.en,
    date: v.time ? new Intl.DateTimeFormat(lang === "fa" ? "fa-IR-u-ca-persian" : "en-GB", { day: "numeric", month: "long" }).format(v.time) : "…",
    time: v.time ? new Intl.DateTimeFormat(lang === "fa" ? "fa-IR" : "en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(v.time) : "…",
  });

  return (
    <form onSubmit={submit} className="flex h-full min-h-0 flex-col" noValidate>
      <SheetHeader className="border-b pe-12">
        <SheetTitle className="font-display text-xl">{existing ? t("editTitle", { code: existing.code }) : t("newTitle")}</SheetTitle>
        <SheetDescription>{t("description")}</SheetDescription>
      </SheetHeader>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="grid gap-x-8 gap-y-6 p-4 md:grid-cols-2 md:p-6">
          {/* ── Left: who, when, where ── */}
          <div className="space-y-5">
            <GuestField v={v} customers={customers} reservations={reservations} onPick={pickGuest} onClear={clearGuest} />
            {!v.customerId ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t("name")} error={err(formState.errors.guestName?.message)}>
                  <Input {...register("guestName")} autoComplete="off" aria-invalid={!!formState.errors.guestName} />
                </Field>
                <Field label={t("phone")} error={err(formState.errors.phone?.message)}>
                  <Input {...register("phone")} inputMode="tel" dir="ltr" placeholder="+98 912 000 0000" aria-invalid={!!formState.errors.phone} />
                </Field>
              </div>
            ) : null}
            <div className="flex flex-wrap items-end gap-4">
              <Field label={t("party")}>
                <Controller control={control} name="partySize" render={({ field }) => <NumberStepper value={field.value} onChange={field.onChange} min={1} max={30} label={t("party")} />} />
              </Field>
              <Field label={t("date")}>
                <Controller control={control} name="date" render={({ field }) => <DayField value={field.value} onChange={(d) => field.onChange(d)} />} />
              </Field>
            </div>
            <Field label={t("time")} error={err(formState.errors.time?.message)}>
              {slots.length ? (
                <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
                  {slots.map((s) => {
                    const on = v.time === s.at;
                    const full = s.left === 0 && !on;
                    return (
                      <button
                        key={s.at}
                        type="button"
                        disabled={full || (s.past && !on)}
                        onClick={() => setValue("time", s.at, { shouldValidate: formState.isSubmitted })}
                        aria-pressed={on}
                        className={cn(
                          "flex flex-col items-center rounded-md border px-1 py-1.5 text-sm leading-tight tabular-nums transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-40",
                          on ? "border-primary-edge bg-primary text-primary-foreground" : "hover:bg-muted",
                        )}
                      >
                        <span className="font-semibold">{fmt.time(s.at)}</span>
                        <span className={cn("text-[10px]", on ? "opacity-90" : s.left <= 1 ? "text-warning-ink" : "text-muted-foreground")}>{full ? t("full") : t("left", { count: fmt.integer(s.left) })}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">{t("noSlots")}</p>
              )}
            </Field>
            <Field label={t("duration")}>
              <div className="flex flex-wrap gap-1.5">
                {DURATIONS.map((m) => (
                  <Chip
                    key={m}
                    on={v.durationMin === m}
                    onClick={() => {
                      durationTouched.current = true;
                      setValue("durationMin", m);
                    }}
                  >
                    {tr("minutes", { count: fmt.integer(m) })}
                  </Chip>
                ))}
              </div>
            </Field>
            <Field label={t("tables")} error={err(formState.errors.tableIds?.message)}>
              <TablePicker v={v} suggestions={suggestions} zones={zones} tables={tables} codes={codes} onPick={(ids) => setValue("tableIds", ids, { shouldValidate: formState.isSubmitted })} dayRsv={dayRsv} />
              {clash ? (
                <p className="mt-2 flex items-center gap-1.5 rounded-md bg-chip-danger px-2.5 py-1.5 text-xs text-chip-danger-foreground">
                  <AlertTriangle className="size-3.5 shrink-0" />
                  {t("conflict", { tables: codes(v.tableIds), name: rsvName(clash, l.fa), time: fmt.time(clash.startAt) })}
                </p>
              ) : null}
            </Field>
          </div>

          {/* ── Right: the details ── */}
          <div className="space-y-5">
            <Field label={t("occasion")}>
              <div className="flex flex-wrap gap-1.5">
                <Chip on={!v.occasion} onClick={() => setValue("occasion", undefined)}>
                  {t("none")}
                </Chip>
                {OCCASIONS.map((o) => (
                  <Chip key={o} on={v.occasion === o} onClick={() => setValue("occasion", o)}>
                    {td(`occasion.${o}`)}
                  </Chip>
                ))}
              </div>
            </Field>
            <Field label={t("tags")}>
              <div className="flex flex-wrap gap-1.5">
                {TAGS.map((tag) => (
                  <Chip key={tag} on={v.tags.includes(tag)} onClick={() => setValue("tags", v.tags.includes(tag) ? v.tags.filter((x) => x !== tag) : [...v.tags, tag])}>
                    <TagLabel tag={tag} />
                  </Chip>
                ))}
              </div>
            </Field>
            <Field label={t("requests")}>
              <Textarea {...register("notes")} rows={2} placeholder={t("requestsPlaceholder")} />
            </Field>
            <div className="space-y-2 rounded-lg border p-3">
              <label className="flex items-center justify-between gap-3 text-sm font-medium">
                <span>
                  {t("deposit")}
                  <span className="block text-xs font-normal text-muted-foreground">{t("depositHint", { count: fmt.integer(settings.reservations.depositFromParty) })}</span>
                </span>
                <Controller control={control} name="deposit" render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} />} />
              </label>
              {v.deposit ? <Controller control={control} name="depositAmount" render={({ field }) => <MoneyInput value={field.value} onChange={field.onChange} aria-label={t("depositAmount")} />} /> : null}
            </div>
            <Field label={t("source")}>
              <div className="flex flex-wrap gap-1.5">
                {SOURCES.map((s) => (
                  <Chip key={s} on={v.source === s} onClick={() => setValue("source", s)}>
                    {td(`rsvSource.${s}`)}
                  </Chip>
                ))}
              </div>
            </Field>
            <Field label={t("confirmation")}>
              <Controller control={control} name="confirmation" render={({ field }) => <Segmented label={t("confirmation")} value={field.value} onChange={field.onChange} size="sm" options={CHANNELS.map((c) => ({ value: c, label: c === "sms" ? "SMS" : c === "email" ? "Email" : "WhatsApp" }))} />} />
              <div className="mt-2 space-y-2 rounded-lg border bg-muted/40 p-3">
                <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <MessageSquareText className="size-3.5" />
                  {t("preview")}
                </p>
                <p className="rounded-md bg-card px-3 py-2 text-[0.8125rem] shadow-xs" dir="ltr" lang="en">
                  {fill(MSG_EN[v.confirmation], msgVars("en"))}
                </p>
                <p className="rounded-md bg-card px-3 py-2 text-[0.8125rem] shadow-xs" dir="rtl" lang="fa">
                  {fill(MSG_FA[v.confirmation], msgVars("fa"))}
                </p>
              </div>
            </Field>
            <Field label={t("internal")}>
              <Textarea {...register("internalNotes")} rows={2} placeholder={t("internalPlaceholder")} />
            </Field>
          </div>
        </div>
      </div>
      <SheetFooter className="flex-row items-center justify-between gap-3 border-t bg-card">
        <p className="min-w-0 truncate text-sm text-muted-foreground">
          {v.time ? (
            <>
              <CalendarDays className="me-1 inline size-4 align-[-3px]" />
              {fmt.date(v.time, "weekday")} {fmt.date(v.time, "monthDay")} · {fmt.time(v.time)} · {tr("party", { count: v.partySize })}
              {v.tableIds.length ? <> · <span className="font-mono" dir="ltr">{codes(v.tableIds)}</span></> : null}
            </>
          ) : null}
        </p>
        <div className="flex shrink-0 gap-2">
          <Button type="button" variant="outline" onClick={() => onDone()}>
            {tc("cancel")}
          </Button>
          <Button type="submit" disabled={busy || !!clash}>
            <Check />
            {existing ? t("save") : t("create")}
          </Button>
        </div>
      </SheetFooter>
    </form>
  );
}

const MSG_EN = {
  sms: "Hi {name}, your table for {party} at {restaurant} is booked for {date} at {time}. Reply C to cancel.",
  email: "Dear {name}, we look forward to seeing you on {date} at {time} — a table for {party} at {restaurant}.",
  whatsapp: "Hi {name} 👋 Table for {party} at {restaurant}, {date} · {time}. See you soon!",
};
const MSG_FA = {
  sms: "سلام {name}، میز {party} نفره در {restaurant} برای {date} ساعت {time} رزرو شد. برای لغو C بفرستید.",
  email: "{name} عزیز، منتظر دیدارتان در {date} ساعت {time} هستیم — میز {party} نفره در {restaurant}.",
  whatsapp: "سلام {name} 👋 میز {party} نفره در {restaurant}، {date} · {time}. می‌بینیمتان!",
};
const fill = (s: string, vars: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "");

function Field({ label, error, children }: { label: string; error?: string | null; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium">{label}</Label>
      {children}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        "h-8 rounded-full border px-3 text-[0.8125rem] font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-primary/30",
        on ? "border-primary-edge bg-accent text-accent-foreground" : "hover:bg-muted",
      )}
    >
      {children}
    </button>
  );
}

function DayField({ value, onChange }: { value: string; onChange: (key: string) => void }) {
  const fmt = useFormat();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const selected = dayStart(value);
  const pick = (d: Date | undefined) => {
    if (!d) return;
    onChange(dateKey(d));
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" className="min-w-44 justify-start gap-2 font-normal">
          <CalendarDays className="text-muted-foreground" />
          {fmt.date(selected, "weekdayShort")} · {fmt.date(selected, "medium")}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-2">
        {locale === "fa" ? <PersianDayPicker mode="single" selected={selected} onSelect={pick} defaultMonth={selected} className="text-sm" /> : <Calendar mode="single" selected={selected} onSelect={pick} defaultMonth={selected} />}
      </PopoverContent>
    </Popover>
  );
}

function GuestField({ v, customers, reservations, onPick, onClear }: { v: Values; customers: Record<string, Customer>; reservations: Record<string, Reservation>; onPick: (c: Customer) => void; onClear: () => void }) {
  const t = useTranslations("reservations.form");
  const tt = useTranslations("data.tier");
  const ta = useTranslations("data.allergen");
  const fmt = useFormat();
  const l = useL();
  const orders = useDb((d) => d.orders);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const c = v.customerId ? customers[v.customerId] : undefined;
  const results = useMemo(() => {
    const needle = q.trim().toLowerCase().replace(/\s/g, "");
    const all = Object.values(customers);
    if (!needle) return all.filter((x) => x.tier === "saffron" || x.tier === "gold").slice(0, 8);
    return all.filter((x) => `${x.name} ${x.nameFa} ${x.phone}`.toLowerCase().replace(/\s/g, "").includes(needle)).slice(0, 10);
  }, [customers, q]);
  const stats = useMemo(() => {
    if (!c) return null;
    let visits = 0;
    for (const o of Object.values(orders)) if (o.customerId === c.id && o.status !== "cancelled" && o.status !== "draft") visits++;
    let noShows = 0;
    for (const r of Object.values(reservations)) if (r.customerId === c.id && r.status === "no_show") noShows++;
    return { visits, noShows };
  }, [c, orders, reservations]);

  if (c)
    return (
      <div className="rounded-lg border bg-muted/30 p-3">
        <div className="flex items-start gap-3">
          <PersonAvatar name={c.name} seed={c.id} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 font-medium">
              {l.name(c)}
              <StatusChip tone={c.tier === "saffron" ? "plum" : c.tier === "gold" ? "warning" : "neutral"} icon={c.tier === "saffron" ? Crown : undefined} size="sm">
                {tt(c.tier)}
              </StatusChip>
            </p>
            <p className="text-xs text-muted-foreground" dir="ltr">
              {fmt.digits(c.phone)}
            </p>
            {stats ? (
              <p className="mt-1 text-xs text-muted-foreground">
                {t("visits", { count: stats.visits })} · <span className={cn(stats.noShows > 0 && "font-medium text-destructive")}>{t("noShows", { count: stats.noShows })}</span>
              </p>
            ) : null}
            {c.allergies.length ? (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {c.allergies.map((a) => (
                  <StatusChip key={a.allergen} tone={a.severity === "severe" ? "danger" : "warning"} size="sm" icon={AlertTriangle}>
                    {ta(a.allergen)}
                  </StatusChip>
                ))}
              </div>
            ) : null}
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={onClear}>
            <X />
            {t("change")}
          </Button>
        </div>
      </div>
    );

  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium">{t("guest")}</Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" className="w-full justify-start gap-2 font-normal text-muted-foreground">
            <Search />
            {t("searchGuest")}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[--radix-popover-trigger-width] min-w-72 p-0">
          <Command shouldFilter={false}>
            <CommandInput value={q} onValueChange={setQ} placeholder={t("searchGuest")} />
            <CommandList>
              <CommandEmpty>
                <span className="inline-flex items-center gap-1.5">
                  <UserPlus className="size-4" />
                  {t("newGuest")}
                </span>
              </CommandEmpty>
              <CommandGroup>
                {results.map((x) => (
                  <CommandItem
                    key={x.id}
                    value={x.id}
                    onSelect={() => {
                      onPick(x);
                      setOpen(false);
                    }}
                    className="gap-3"
                  >
                    <PersonAvatar name={x.name} seed={x.id} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{l.name(x)}</span>
                      <span className="block truncate text-xs text-muted-foreground" dir="ltr">
                        {fmt.digits(x.phone)}
                      </span>
                    </span>
                    {x.tier === "saffron" || x.tier === "gold" ? <span className="text-[10px] font-semibold text-muted-foreground uppercase">{tt(x.tier)}</span> : null}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}

function TablePicker({
  v,
  suggestions,
  tables,
  zones,
  codes,
  onPick,
  dayRsv,
}: {
  v: Values;
  suggestions: Suggestion[];
  tables: Record<string, DiningTable>;
  zones: Record<string, { name: { en: string; fa: string } }>;
  codes: (ids: string[]) => string;
  onPick: (ids: string[]) => void;
  dayRsv: Record<string, Reservation>;
}) {
  const t = useTranslations("reservations.form");
  const l = useL();
  const fmt = useFormat();
  const buffer = useDb((d) => d.settings.reservations.bufferMin);
  if (!v.time) return <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">{t("pickTime")}</p>;
  const best = suggestions[0];
  const alts = suggestions.slice(1, 4);
  const same = (ids: string[]) => ids.join() === v.tableIds.join();
  const describe = (s: Suggestion) => t("fit", { tables: codes(s.tableIds), seats: fmt.integer(s.seats), zone: l.t(zones[s.zoneId]?.name) });
  const freeAt = (id: string) => !conflictsFor(dayRsv, { tableIds: [id], start: v.time!, durationMin: v.durationMin }, buffer).length;
  return (
    <div className="space-y-2">
      {best ? (
        <button
          type="button"
          onClick={() => onPick(best.tableIds)}
          aria-pressed={same(best.tableIds)}
          className={cn("flex w-full items-center gap-3 rounded-lg border p-3 text-start transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-primary/30", same(best.tableIds) ? "border-primary-edge bg-accent" : "hover:bg-muted")}
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-success text-success-foreground">
            <Sparkles className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold text-success-ink">{t("bestFit")}</span>
            <span className="block truncate text-sm font-medium">{describe(best)}</span>
          </span>
          {best.merged ? <span className="text-[11px] text-muted-foreground">{t("merged")}</span> : null}
        </button>
      ) : (
        <p className="rounded-md bg-chip-warning px-3 py-2 text-sm text-chip-warning-foreground">{t("noFit")}</p>
      )}
      {alts.length ? (
        <div className="flex flex-wrap gap-1.5">
          <span className="self-center text-xs text-muted-foreground">{t("alternatives")}:</span>
          {alts.map((s) => (
            <Chip key={s.tableIds.join()} on={same(s.tableIds)} onClick={() => onPick(s.tableIds)}>
              <span className="font-mono" dir="ltr">
                {codes(s.tableIds)}
              </span>
              <span className="ms-1 text-muted-foreground">· {fmt.integer(s.seats)}</span>
            </Chip>
          ))}
        </div>
      ) : null}
      <div className="overflow-hidden rounded-lg border">
        <MiniFloorMap
          mode="select"
          live={false}
          labels
          selected={v.tableIds}
          highlight={best ? best.tableIds : []}
          isSelectable={(tb) => tb.shape !== "bar" && freeAt(tb.id)}
          onTableClick={(id) => onPick(v.tableIds.includes(id) ? v.tableIds.filter((x) => x !== id) : tables[id] && tables[id].maxParty >= v.partySize ? [id] : [...v.tableIds, id])}
          className="h-48 w-full"
          label={t("tables")}
        />
      </div>
    </div>
  );
}
