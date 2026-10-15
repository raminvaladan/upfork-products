"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, RefreshCw, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { MoneyInput } from "@/components/domain/money-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { actions as allActions, resourceGroups, specialPermissions } from "@/config/permissions";
import { useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { StaffMember } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { freshPin } from "./lib";

const schema = z.object({
  name: z.string().trim().min(1, { error: "required" }),
  nameFa: z.string().optional(),
  email: z.email({ error: "email" }),
  phone: z.string().trim().min(5, { error: "required" }),
  roleId: z.string().min(1, { error: "required" }),
  stationIds: z.array(z.string()),
  hourlyRate: z.number({ error: "rate" }).min(0, { error: "rate" }),
  pin: z.string().regex(/^\d{4}$/, { error: "pin" }),
});
type Values = z.infer<typeof schema>;

const field = (id: string) => `sf-${id}`;

export function StaffForm({ staff, onDone }: { staff?: StaffMember; onDone: (id?: string) => void }) {
  const t = useTranslations("team.form");
  const tt = useTranslations("team");
  const tc = useTranslations("common.actions");
  const l = useL();
  const roles = useDb((d) => d.roles);
  const stations = useDb((d) => d.stations);
  const everyone = useDb((d) => d.staff);
  const taken = useMemo(() => new Set(Object.values(everyone).filter((s) => s.id !== staff?.id).map((s) => s.pin)), [everyone, staff?.id]);
  const [busy, setBusy] = useState(false);
  const { register, control, handleSubmit, formState, setValue, setError } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: staff
      ? { name: staff.name, nameFa: staff.nameFa, email: staff.email, phone: staff.phone, roleId: staff.roleId, stationIds: staff.stationIds, hourlyRate: staff.hourlyRate, pin: staff.pin }
      : { name: "", nameFa: "", email: "", phone: "", roleId: "role-waiter", stationIds: [], hourlyRate: 1200, pin: freshPin(taken) },
  });
  const roleId = useWatch({ control, name: "roleId" });
  const err = (m?: string) => (m ? t(`errors.${m as "required"}`) : null);
  const roleList = useMemo(() => Object.values(roles).sort((a, b) => Number(b.system) - Number(a.system)), [roles]);

  const submit = handleSubmit(async (v) => {
    if (taken.has(v.pin)) {
      setError("pin", { message: "pinTaken" });
      return;
    }
    setBusy(true);
    const input = { ...v, name: v.name.trim(), nameFa: v.nameFa?.trim() || v.name.trim(), email: v.email.trim(), phone: v.phone.trim() };
    try {
      if (staff) {
        await api.staff.update(staff.id, input);
        toast.success(t("updated"));
        onDone(staff.id);
      } else {
        const id = await api.staff.add(input);
        toast.success(t("saved", { name: l.fa ? input.nameFa : input.name }));
        onDone(id);
      }
    } catch {
      toast.error(tt("failed"));
    } finally {
      setBusy(false);
    }
  });

  return (
    <form onSubmit={submit} className="flex h-full min-h-0 flex-col" noValidate>
      <SheetHeader className="border-b pe-12">
        <SheetTitle className="font-display text-xl">{staff ? t("titleEdit", { name: l.name(staff) }) : t("titleNew")}</SheetTitle>
        <SheetDescription>{t("description")}</SheetDescription>
      </SheetHeader>
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4 md:p-6">
        <fieldset className="space-y-3">
          <legend className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">{t("personal")}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={field("name")}>{t("name")}</Label>
              <Input id={field("name")} {...register("name")} aria-invalid={!!formState.errors.name} autoFocus={!staff} />
              {err(formState.errors.name?.message) ? <p className="text-xs text-destructive">{err(formState.errors.name?.message)}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={field("fa")}>{t("nameFa")}</Label>
              <Input id={field("fa")} {...register("nameFa")} dir="rtl" lang="fa" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={field("email")}>{t("email")}</Label>
              <Input id={field("email")} {...register("email")} inputMode="email" dir="ltr" aria-invalid={!!formState.errors.email} />
              {err(formState.errors.email?.message) ? <p className="text-xs text-destructive">{err(formState.errors.email?.message)}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={field("phone")}>{t("phone")}</Label>
              <Input id={field("phone")} {...register("phone")} inputMode="tel" dir="ltr" aria-invalid={!!formState.errors.phone} />
              {err(formState.errors.phone?.message) ? <p className="text-xs text-destructive">{err(formState.errors.phone?.message)}</p> : null}
            </div>
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">{t("job")}</legend>
          <div className="space-y-1.5">
            <Label htmlFor={field("role")}>{t("role")}</Label>
            <Controller
              control={control}
              name="roleId"
              render={({ field: f }) => (
                <Select value={f.value} onValueChange={f.onChange}>
                  <SelectTrigger id={field("role")} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {roleList.map((r) => (
                      <SelectItem key={r.id} value={r.id} disabled={r.key === "owner" && staff?.roleId !== r.id}>
                        <span className="size-2 rounded-full" style={{ backgroundColor: r.color }} />
                        {l.t(r.name)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("stations")}</Label>
            <Controller
              control={control}
              name="stationIds"
              render={({ field: f }) => (
                <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("stations")}>
                  {Object.values(stations).map((s) => {
                    const on = f.value.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => f.onChange(on ? f.value.filter((x) => x !== s.id) : [...f.value, s.id])}
                        className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors", on ? "border-transparent bg-foreground text-background" : "hover:bg-muted")}
                      >
                        <span className="size-2 rounded-full" style={{ backgroundColor: s.color }} />
                        {l.t(s.name)}
                      </button>
                    );
                  })}
                </div>
              )}
            />
            <p className="text-xs text-muted-foreground">{t("stationsHint")}</p>
          </div>
          <RolePreview roleId={roleId} />
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">{t("pay")}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={field("rate")}>{t("rate")}</Label>
              <Controller control={control} name="hourlyRate" render={({ field: f }) => <MoneyInput id={field("rate")} value={f.value} onChange={(v) => f.onChange(v ?? 0)} aria-invalid={!!formState.errors.hourlyRate} />} />
              {err(formState.errors.hourlyRate?.message) ? <p className="text-xs text-destructive">{err(formState.errors.hourlyRate?.message)}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={field("pin")}>{t("pin")}</Label>
              <div className="flex gap-2">
                <Input id={field("pin")} {...register("pin")} inputMode="numeric" maxLength={4} dir="ltr" className="font-mono tracking-[0.4em]" aria-invalid={!!formState.errors.pin} />
                <Button type="button" variant="outline" onClick={() => setValue("pin", freshPin(taken), { shouldValidate: true })}>
                  <RefreshCw />
                  {t("generate")}
                </Button>
              </div>
              {err(formState.errors.pin?.message) ? <p className="text-xs text-destructive">{err(formState.errors.pin?.message)}</p> : <p className="text-xs text-muted-foreground">{t("pinHint")}</p>}
            </div>
          </div>
        </fieldset>
      </div>
      <SheetFooter className="flex-row justify-end gap-2 border-t">
        <Button type="button" variant="outline" onClick={() => onDone()}>
          {tc("cancel")}
        </Button>
        <Button type="submit" disabled={busy}>
          <Check />
          {staff ? t("saveEdit") : t("save")}
        </Button>
      </SheetFooter>
    </form>
  );
}

/** What the chosen role unlocks: each area with the actions it allows, then the special permissions. */
export function RolePreview({ roleId, compact }: { roleId: string; compact?: boolean }) {
  const t = useTranslations("team.form");
  const tp = useTranslations("data.permission");
  const l = useL();
  const role = useDb((d) => d.roles[roleId]);
  if (!role) return null;
  const areas = resourceGroups.flatMap((g) => g.resources).filter((r) => role.permissions[r.id]?.length);
  return (
    <div className={cn("rounded-xl border bg-muted/30", compact ? "p-3" : "p-4")}>
      {!compact ? (
        <p className="mb-2.5 flex items-center gap-2 text-sm font-semibold">
          <ShieldCheck className="size-4 text-primary-ink" />
          {t("preview")}
        </p>
      ) : null}
      {areas.length ? (
        <ul className={cn("grid gap-x-4 gap-y-1.5 text-[0.8125rem]", !compact && "sm:grid-cols-2")}>
          {areas.map((r) => {
            const acts = role.permissions[r.id] ?? [];
            return (
              <li key={r.id} className="flex items-center justify-between gap-2">
                <span className="truncate">{l.t(r.name)}</span>
                <span className="flex shrink-0 gap-0.5" aria-label={acts.map((a) => tp(a)).join(", ")}>
                  {allActions.map((a) => (
                    <span key={a} title={tp(a)} className={cn("size-1.5 rounded-full", acts.includes(a) ? "bg-primary" : "bg-border")} />
                  ))}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{t("previewNone")}</p>
      )}
      {role.special.length ? (
        <p className="mt-3 flex flex-wrap gap-1 border-t pt-2.5">
          {role.special.map((s) => (
            <span key={s} className="rounded-full bg-card px-2 py-0.5 text-[11px] font-medium ring-1 ring-border">
              {l.t(specialPermissions.find((x) => x.id === s)?.name)}
            </span>
          ))}
        </p>
      ) : null}
    </div>
  );
}
