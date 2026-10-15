"use client";

import { ChevronDown, GripVertical, Plus, X } from "lucide-react";
import { Reorder, useDragControls } from "motion/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { NumberStepper } from "@/components/domain/number-stepper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Switch } from "@/components/ui/switch";
import { methodIcon } from "@/features/pos/payment/payments-list";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Settings } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { Field, SaveBar, SettingsCard, SwitchRow, useDraft, useSection } from "../kit";

const KEYS = ["payments"] as const;
type Method = Settings["payments"]["methods"][number];

export function PaymentsSection() {
  const t = useTranslations("settings.payments");
  const fmt = useFormat();
  const { draft, update, set, dirty, reset } = useDraft(KEYS);
  const p = draft.payments;
  const [preset, setPreset] = useState("");

  return (
    <>
      <SettingsCard title={t("methods")} description={t("methodsHint")}>
        <Reorder.Group axis="y" values={p.methods} onReorder={(methods) => set("payments", { ...p, methods })} className="space-y-2">
          {p.methods.map((m, i) => (
            <MethodRow key={m.method} m={m} onChange={(patch) => update((x) => void Object.assign(x.payments.methods[i], patch))} />
          ))}
        </Reorder.Group>
      </SettingsCard>

      <SettingsCard title={t("tipping")} description={t("tippingHint")}>
        <SwitchRow id="pay-tips" label={t("tipsEnabled")} checked={p.tipping.enabled} onChange={(v) => update((x) => void (x.payments.tipping.enabled = v))} />
        {p.tipping.enabled ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("when")}>
                <Segmented label={t("when")} value={p.tipping.mode} onChange={(v) => update((x) => void (x.payments.tipping.mode = v))} options={[{ value: "pre", label: t("pre") }, { value: "post", label: t("post") }]} />
              </Field>
              <Field label={t("base")}>
                <Segmented label={t("base")} value={p.tipping.base} onChange={(v) => update((x) => void (x.payments.tipping.base = v))} options={[{ value: "pre_tax", label: t("preTax") }, { value: "post_tax", label: t("postTax") }]} />
              </Field>
            </div>
            <Field label={t("presets")}>
              <div className="flex flex-wrap items-center gap-1.5">
                {p.tipping.presets.map((v) => (
                  <span key={v} className="inline-flex h-9 items-center gap-1 rounded-xl border bg-muted/40 ps-3 pe-1 text-sm font-semibold tabular-nums">
                    {fmt.percent(v / 100, v % 1 ? 1 : 0)}
                    <button type="button" className="grid size-6 place-items-center rounded-lg hover:bg-background" onClick={() => update((x) => void (x.payments.tipping.presets = x.payments.tipping.presets.filter((y) => y !== v)))} aria-label={fmt.percent(v / 100, v % 1 ? 1 : 0)}>
                      <X className="size-3.5" />
                    </button>
                  </span>
                ))}
                <form
                  className="flex items-center gap-1"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const v = Number(preset);
                    if (v > 0 && v <= 50 && !p.tipping.presets.includes(v)) update((x) => void (x.payments.tipping.presets = [...x.payments.tipping.presets, v].sort((a, b) => a - b)));
                    setPreset("");
                  }}
                >
                  <div className="relative">
                    <Input value={preset} onChange={(e) => setPreset(e.target.value.replace(/[^\d.]/g, ""))} inputMode="decimal" className="h-9 w-20 pe-6" aria-label={t("addPreset")} />
                    <span className="pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
                  </div>
                  <Button type="submit" size="icon" variant="outline" aria-label={t("addPreset")}>
                    <Plus />
                  </Button>
                </form>
              </div>
            </Field>
          </>
        ) : null}
      </SettingsCard>

      <SettingsCard title={t("bills")} description={t("billsHint")}>
        <SwitchRow id="pay-split" label={t("split")} hint={t("splitHint")} checked={p.splitBills} onChange={(v) => update((x) => void (x.payments.splitBills = v))} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("refundDays")} hint={t("days", { count: p.refundDays })}>
            <NumberStepper value={p.refundDays} min={0} max={90} onChange={(v) => update((x) => void (x.payments.refundDays = v))} />
          </Field>
          <Field label={t("discountLimit")} hint={t("discountLimitHint")}>
            <NumberStepper value={p.managerDiscountLimitPct} min={0} max={100} step={5} onChange={(v) => update((x) => void (x.payments.managerDiscountLimitPct = v))} />
          </Field>
        </div>
      </SettingsCard>
      <SaveBar dirty={dirty} onDiscard={reset} patch={() => draft} />
    </>
  );
}

function MethodRow({ m, onChange }: { m: Method; onChange: (patch: Partial<Method>) => void }) {
  const t = useTranslations("settings.payments");
  const tm = useTranslations("data.paymentMethod");
  const fmt = useFormat();
  const { readOnly } = useSection();
  const pointValue = useDb((d) => d.settings.loyalty.pointValue);
  const controls = useDragControls();
  const [open, setOpen] = useState(false);
  const Icon = methodIcon[m.method];
  return (
    <Reorder.Item value={m} dragListener={false} dragControls={controls} className="rounded-xl border bg-card" whileDrag={{ scale: 1.02, boxShadow: "0 12px 30px -10px rgb(0 0 0 / 0.25)" }}>
      <div className="flex items-center gap-3 px-3 py-2.5">
        <button type="button" disabled={readOnly} onPointerDown={(e) => controls.start(e)} className="grid size-8 cursor-grab touch-none place-items-center rounded-md text-muted-foreground hover:bg-muted active:cursor-grabbing disabled:cursor-not-allowed" aria-label={t("drag")}>
          <GripVertical className="size-4" />
        </button>
        <span className={cn("grid size-9 place-items-center rounded-lg", m.enabled ? "bg-chip-success text-chip-success-foreground" : "bg-muted text-muted-foreground")}>
          <Icon className="size-4" />
        </span>
        <button type="button" onClick={() => setOpen((x) => !x)} className="min-w-0 flex-1 text-start" aria-expanded={open}>
          <span className="block font-medium">{tm(m.method)}</span>
          <span className="block truncate text-xs text-muted-foreground">{m.method === "points" ? t("pointValue", { value: fmt.money(pointValue) }) : [m.label, m.detail].filter(Boolean).join(" · ") || "—"}</span>
        </button>
        <Button variant="ghost" size="icon-sm" onClick={() => setOpen((x) => !x)} aria-label={tm(m.method)}>
          <ChevronDown className={cn("transition-transform", open && "rotate-180")} />
        </Button>
        <Switch checked={m.enabled} onCheckedChange={(enabled) => onChange({ enabled })} aria-label={tm(m.method)} disabled={readOnly || (m.method === "cash" && m.enabled)} />
      </div>
      {open ? (
        <div className="grid gap-3 border-t px-4 py-3 sm:grid-cols-2">
          <Field label={t(`labelFor.${m.method}`)}>
            <Input value={m.label ?? ""} onChange={(e) => onChange({ label: e.target.value })} />
          </Field>
          <Field label={t(`detailFor.${m.method}`)}>
            <Input value={m.method === "points" ? fmt.money(pointValue) : (m.detail ?? "")} readOnly={m.method === "points"} dir="ltr" className="font-mono" onChange={(e) => onChange({ detail: e.target.value })} />
          </Field>
        </div>
      ) : null}
    </Reorder.Item>
  );
}
