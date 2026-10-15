"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useL } from "@/hooks/use-format";
import { api } from "@/mock/api";
import { AllergyEditor, type AllergyEntry } from "./allergy-editor";

const schema = z.object({
  name: z.string().trim().min(1, { error: "required" }),
  nameFa: z.string().optional(),
  phone: z.string().trim().regex(/^\+?[\d\s()-]{7,}$/, { error: "phoneInvalid" }),
  email: z.union([z.literal(""), z.email({ error: "emailInvalid" })]).optional(),
  tags: z.string().optional(),
  notes: z.string().optional(),
  optIn: z.boolean(),
});
type Values = z.input<typeof schema>;

export function CustomerForm({ onDone }: { onDone: (id?: string) => void }) {
  const t = useTranslations("guests.form");
  const tg = useTranslations("guests");
  const tc = useTranslations("common.actions");
  const l = useL();
  const [allergies, setAllergies] = useState<AllergyEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const { register, control, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { name: "", nameFa: "", phone: "", email: "", tags: "", notes: "", optIn: true } });
  const err = (m?: string) => (m ? (t.has(m as "required") ? t(m as "required") : m) : null);

  const submit = handleSubmit(async (v) => {
    setBusy(true);
    try {
      const id = await api.customers.add({
        name: v.name.trim(),
        nameFa: v.nameFa?.trim() || v.name.trim(),
        phone: v.phone.trim(),
        email: v.email?.trim() || undefined,
        tags: (v.tags ?? "")
          .split(/[,،]/)
          .map((x) => x.trim())
          .filter(Boolean),
        notes: v.notes?.trim() || undefined,
        allergies,
        marketingOptIn: v.optIn,
      });
      toast.success(t("created", { name: l.fa ? v.nameFa || v.name : v.name }));
      onDone(id);
    } catch {
      toast.error(tg("failed"));
    } finally {
      setBusy(false);
    }
  });

  return (
    <form onSubmit={submit} className="flex h-full min-h-0 flex-col" noValidate>
      <SheetHeader className="border-b pe-12">
        <SheetTitle className="font-display text-xl">{t("title")}</SheetTitle>
        <SheetDescription>{t("description")}</SheetDescription>
      </SheetHeader>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 md:p-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="cu-name">{t("name")}</Label>
            <Input id="cu-name" {...register("name")} aria-invalid={!!formState.errors.name} autoFocus />
            {err(formState.errors.name?.message) ? <p className="text-xs text-destructive">{err(formState.errors.name?.message)}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cu-fa">{t("nameFa")}</Label>
            <Input id="cu-fa" {...register("nameFa")} dir="rtl" lang="fa" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cu-phone">{t("phone")}</Label>
            <Input id="cu-phone" {...register("phone")} inputMode="tel" dir="ltr" placeholder="+98 912 000 0000" aria-invalid={!!formState.errors.phone} />
            {err(formState.errors.phone?.message) ? <p className="text-xs text-destructive">{err(formState.errors.phone?.message)}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cu-email">{t("email")}</Label>
            <Input id="cu-email" {...register("email")} inputMode="email" dir="ltr" aria-invalid={!!formState.errors.email} />
            {err(formState.errors.email?.message) ? <p className="text-xs text-destructive">{err(formState.errors.email?.message)}</p> : null}
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cu-tags">{t("tags")}</Label>
          <Input id="cu-tags" {...register("tags")} placeholder="VIP, Birthday club" />
        </div>
        <div className="space-y-1.5">
          <Label>{t("allergies")}</Label>
          <AllergyEditor value={allergies} onChange={setAllergies} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cu-notes">{t("notes")}</Label>
          <Textarea id="cu-notes" rows={3} {...register("notes")} />
        </div>
        <label className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-sm">
          {t("optIn")}
          <Controller control={control} name="optIn" render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} />} />
        </label>
      </div>
      <SheetFooter className="flex-row justify-end gap-2 border-t">
        <Button type="button" variant="outline" onClick={() => onDone()}>
          {tc("cancel")}
        </Button>
        <Button type="submit" disabled={busy}>
          <Check />
          {t("create")}
        </Button>
      </SheetFooter>
    </form>
  );
}
