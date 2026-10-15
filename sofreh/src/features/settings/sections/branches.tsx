"use client";

import { MapPin, Pencil, Phone, Plus, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { NumberStepper } from "@/components/domain/number-stepper";
import { StatusChip } from "@/components/domain/status-chip";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { Branch, BranchOverride } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { Field, SettingsCard, SwitchRow, useSection } from "../kit";

const OVERRIDES: BranchOverride[] = ["hours", "menu", "prices", "taxes", "printers", "receipt"];

export function BranchesSection() {
  const t = useTranslations("settings.branches");
  const { readOnly } = useSection();
  const branches = useDb((d) => d.branches);
  const [editing, setEditing] = useState<Branch | "new" | null>(null);
  const list = Object.values(branches);
  return (
    <>
      <SettingsCard
        title={t("list")}
        description={t("listHint")}
        flush
        actions={
          !readOnly ? (
            <Button size="sm" onClick={() => setEditing("new")}>
              <Plus />
              {t("add")}
            </Button>
          ) : null
        }
      >
        <ul className="divide-y">
          {list.map((b, i) => (
            <BranchRow key={b.id} branch={b} main={i === 0} onEdit={readOnly ? undefined : () => setEditing(b)} />
          ))}
        </ul>
      </SettingsCard>
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="sm:max-w-lg">{editing ? <BranchForm key={editing === "new" ? "new" : editing.id} branch={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} /> : null}</DialogContent>
      </Dialog>
    </>
  );
}

function BranchRow({ branch: b, main, onEdit }: { branch: Branch; main: boolean; onEdit?: () => void }) {
  const t = useTranslations("settings.branches");
  const l = useL();
  const fmt = useFormat();
  const manager = useDb((d) => (b.managerId ? d.staff[b.managerId] : undefined));
  const own = OVERRIDES.filter((k) => b.overrides?.[k]);
  return (
    <li className="flex flex-wrap items-start gap-4 p-5">
      <span className={cn("grid size-12 shrink-0 place-items-center rounded-xl font-display text-lg font-semibold", b.open ? "bg-chip-success text-chip-success-foreground" : "bg-muted text-muted-foreground")}>{l.t(b.name).split("·").pop()?.trim().charAt(0)}</span>
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{l.t(b.name)}</span>
          {main ? <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10.5px] font-semibold text-primary-ink uppercase">{t("main")}</span> : null}
          <StatusChip tone={b.open ? "success" : "neutral"} dot size="sm">
            {b.open ? t("open") : t("closed")}
          </StatusChip>
        </p>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="size-3.5" />
            {l.t(b.address)}
          </span>
          {b.phone ? (
            <span className="inline-flex items-center gap-1.5 tabular-nums" dir="ltr">
              <Phone className="size-3.5" />
              {fmt.digits(b.phone)}
            </span>
          ) : null}
          {b.seats ? (
            <span className="inline-flex items-center gap-1.5">
              <Users className="size-3.5" />
              {t("seats", { count: b.seats })}
            </span>
          ) : null}
        </p>
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {own.length ? (
            <>
              <span className="text-xs text-muted-foreground">{t("overrides")}:</span>
              {own.map((k) => (
                <span key={k} className="rounded-md bg-chip-info px-1.5 py-0.5 text-[11px] font-medium text-chip-info-foreground">
                  {t(`override.${k}`)}
                </span>
              ))}
            </>
          ) : (
            <span className="text-xs text-muted-foreground">{t("followsMain")}</span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span className="flex items-center gap-2 text-sm">
          {manager ? <PersonAvatar name={manager.name} seed={manager.id} size="sm" /> : null}
          <span className="text-muted-foreground">{manager ? l.name(manager) : t("noManager")}</span>
        </span>
        {onEdit ? (
          <Button variant="outline" size="sm" onClick={onEdit}>
            <Pencil />
            {t("edit")}
          </Button>
        ) : null}
      </div>
    </li>
  );
}

function BranchForm({ branch, onClose }: { branch?: Branch; onClose: () => void }) {
  const t = useTranslations("settings.branches.dialog");
  const tb = useTranslations("settings.branches");
  const ts = useTranslations("settings");
  const l = useL();
  const settings = useDb((d) => d.settings);
  const staff = useDb((d) => d.staff);
  const managers = Object.values(staff).filter((s) => s.roleId === "role-manager" || s.roleId === "role-owner");
  const [v, setV] = useState<Omit<Branch, "id">>(
    branch ?? { name: { en: "Golnar · ", fa: "گلنار · " }, address: { en: "", fa: "" }, timezone: settings.timezone, currency: settings.currency, taxProfileId: "standard", open: false, phone: "", seats: 40, overrides: {} },
  );
  const ok = v.name.en.trim().length > 3;
  const save = async () => {
    if (!ok) return;
    try {
      if (branch) {
        await api.settings.updateBranch(branch.id, v);
        toast.success(t("saved"));
      } else {
        await api.settings.addBranch({ ...v, name: { en: v.name.en.trim(), fa: v.name.fa.trim() || v.name.en.trim() } });
        toast.success(t("added", { name: l.t(v.name) }));
      }
      onClose();
    } catch {
      toast.error(ts("failed"));
    }
  };
  return (
    <>
      <DialogHeader>
        <DialogTitle>{branch ? t("titleEdit", { name: l.t(branch.name) }) : t("titleNew")}</DialogTitle>
        <DialogDescription>{t("description")}</DialogDescription>
      </DialogHeader>
      <div className="grid max-h-[60vh] gap-3 overflow-y-auto px-0.5 sm:grid-cols-2">
        <Field label={t("name")} htmlFor="br-name">
          <Input id="br-name" value={v.name.en} onChange={(e) => setV({ ...v, name: { ...v.name, en: e.target.value } })} />
        </Field>
        <Field label={t("nameFa")} htmlFor="br-name-fa">
          <Input id="br-name-fa" dir="rtl" lang="fa" value={v.name.fa} onChange={(e) => setV({ ...v, name: { ...v.name, fa: e.target.value } })} />
        </Field>
        <Field label={t("address")} htmlFor="br-addr">
          <Input id="br-addr" value={v.address.en} onChange={(e) => setV({ ...v, address: { ...v.address, en: e.target.value } })} />
        </Field>
        <Field label={t("addressFa")} htmlFor="br-addr-fa">
          <Input id="br-addr-fa" dir="rtl" lang="fa" value={v.address.fa} onChange={(e) => setV({ ...v, address: { ...v.address, fa: e.target.value } })} />
        </Field>
        <Field label={t("phone")} htmlFor="br-phone">
          <Input id="br-phone" dir="ltr" value={v.phone ?? ""} onChange={(e) => setV({ ...v, phone: e.target.value })} />
        </Field>
        <Field label={t("seats")}>
          <NumberStepper value={v.seats ?? 0} onChange={(seats) => setV({ ...v, seats })} min={0} max={1000} step={2} />
        </Field>
        <Field label={t("manager")} className="sm:col-span-2">
          <Select value={v.managerId ?? "none"} onValueChange={(x) => setV({ ...v, managerId: x === "none" ? undefined : x })}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">{tb("noManager")}</SelectItem>
              {managers.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  <PersonAvatar name={m.name} seed={m.id} size="xs" />
                  {l.name(m)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <SwitchRow id="br-open" label={t("status")} checked={v.open} onChange={(open) => setV({ ...v, open })} className="rounded-lg border px-3 py-2.5 sm:col-span-2" />
        <div className="space-y-2 sm:col-span-2">
          <p className="text-sm font-medium">{t("overrides")}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {OVERRIDES.map((k) => (
              <label key={k} className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm">
                {tb(`override.${k}`)}
                <Switch checked={!!v.overrides?.[k]} onCheckedChange={(on) => setV({ ...v, overrides: { ...v.overrides, [k]: on } })} />
              </label>
            ))}
          </div>
        </div>
      </div>
      <DialogFooter>
        <Button onClick={() => void save()} disabled={!ok}>
          {t("save")}
        </Button>
      </DialogFooter>
    </>
  );
}
