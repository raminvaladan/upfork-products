"use client";

import { Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { NumberStepper } from "@/components/domain/number-stepper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { currencies, fromUsdCents } from "@/config/currency";
import { useFormat } from "@/hooks/use-format";
import { useDb, useNow } from "@/store/hooks";
import { Field, SaveBar, SettingsCard, Stat, SwitchRow, useDraft } from "../kit";

const KEYS = ["taxClasses", "taxInclusive", "serviceCharge", "cashRounding", "invoicePrefix", "invoiceYearlyReset", "legalText"] as const;

export function TaxesSection() {
  const t = useTranslations("settings.taxes");
  const fmt = useFormat();
  const now = useNow(60_000);
  const items = useDb((d) => d.items);
  const counter = useDb((d) => d.demo.counters.invoice);
  const currency = useDb((d) => d.settings.currency);
  const { draft: d, set, update, dirty, reset } = useDraft(KEYS);
  const uses = useMemo(() => Object.values(items).reduce<Record<string, number>>((m, it) => ((m[it.taxClassId] = (m[it.taxClassId] ?? 0) + 1), m), {}), [items]);
  const spec = currencies[currency];
  const roundings = spec.decimals ? [1, 5, 10, 25, 50, 100] : [1, 100, 500, 1000, 5000, 10000];
  const price = fromUsdCents(1550, currency);
  const rate = d.taxClasses[0]?.rate ?? 0;
  const inside = Math.round(price - price / (1 + rate / 100));
  const added = Math.round((price * rate) / 100);

  return (
    <>
      <SettingsCard title={t("classes")} description={t("classesHint")} flush>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-xs text-muted-foreground">
              <th className="px-5 py-2.5 text-start font-medium">{t("name")}</th>
              <th className="px-2 py-2.5 text-start font-medium">{t("nameFa")}</th>
              <th className="w-28 px-2 py-2.5 text-start font-medium">{t("rate")}</th>
              <th className="px-2 py-2.5 text-end font-medium" />
              <th className="w-12 px-3" />
            </tr>
          </thead>
          <tbody className="divide-y">
            {d.taxClasses.map((c, i) => (
              <tr key={c.id}>
                <td className="px-5 py-2">
                  <Input value={c.name.en} onChange={(e) => update((x) => void (x.taxClasses[i].name.en = e.target.value))} aria-label={t("name")} className="h-8" />
                </td>
                <td className="px-2 py-2">
                  <Input value={c.name.fa} dir="rtl" lang="fa" onChange={(e) => update((x) => void (x.taxClasses[i].name.fa = e.target.value))} aria-label={t("nameFa")} className="h-8" />
                </td>
                <td className="px-2 py-2">
                  <div className="relative">
                    <Input type="number" inputMode="decimal" min={0} max={100} step={0.5} value={c.rate} onChange={(e) => update((x) => void (x.taxClasses[i].rate = Math.max(0, Math.min(100, Number(e.target.value) || 0))))} aria-label={t("rate")} className="h-8 pe-7 tabular-nums" />
                    <span className="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">%</span>
                  </div>
                </td>
                <td className="px-2 py-2 text-end text-xs whitespace-nowrap text-muted-foreground">{t("items", { count: uses[c.id] ?? 0 })}</td>
                <td className="px-3 py-2">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span>
                        <Button variant="ghost" size="icon-sm" disabled={!!uses[c.id] || d.taxClasses.length === 1} onClick={() => update((x) => void x.taxClasses.splice(i, 1))} aria-label={t("inUse")}>
                          <Trash2 />
                        </Button>
                      </span>
                    </TooltipTrigger>
                    {uses[c.id] ? <TooltipContent>{t("inUse")}</TooltipContent> : null}
                  </Tooltip>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t px-5 py-3">
          <Button variant="outline" size="sm" onClick={() => update((x) => void x.taxClasses.push({ id: `tax-${Date.now().toString(36)}`, name: { en: "", fa: "" }, rate: 0 }))}>
            <Plus />
            {t("addClass")}
          </Button>
        </div>
      </SettingsCard>

      <SettingsCard title={t("pricing")} description={t("pricingHint")}>
        <SwitchRow id="tx-incl" label={t("inclusive")} hint={t("inclusiveHint")} checked={d.taxInclusive} onChange={(v) => set("taxInclusive", v)} />
        <p className="rounded-lg bg-muted/50 px-3 py-2 text-sm tabular-nums">
          {d.taxInclusive ? t("exampleInclusive", { price: fmt.money(price), net: fmt.money(price - inside), tax: fmt.money(inside) }) : t("exampleExclusive", { price: fmt.money(price), total: fmt.money(price + added), tax: fmt.money(added) })}
        </p>
      </SettingsCard>

      <SettingsCard title={t("service")} description={t("serviceHint")}>
        <SwitchRow id="tx-svc" label={t("serviceEnabled")} checked={d.serviceCharge.enabled} onChange={(v) => set("serviceCharge", { ...d.serviceCharge, enabled: v })} />
        {d.serviceCharge.enabled ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("servicePct")}>
              <NumberStepper value={d.serviceCharge.pct} onChange={(pct) => set("serviceCharge", { ...d.serviceCharge, pct })} min={0} max={30} step={0.5} />
            </Field>
            <Field label={t("serviceParty")}>
              <NumberStepper value={d.serviceCharge.minParty} onChange={(minParty) => set("serviceCharge", { ...d.serviceCharge, minParty })} min={1} max={30} />
            </Field>
          </div>
        ) : null}
      </SettingsCard>

      <SettingsCard title={t("rounding")} description={t("roundingHint")}>
        <Select value={String(d.cashRounding)} onValueChange={(v) => set("cashRounding", Number(v))}>
          <SelectTrigger className="w-full sm:w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {roundings.map((r) => (
              <SelectItem key={r} value={String(r)} className="tabular-nums">
                {r === 1 ? t("roundingNone") : fmt.money(r)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SettingsCard>

      <SettingsCard title={t("invoices")} description={t("invoicesHint")}>
        <div className="grid gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
          <Field label={t("prefix")} htmlFor="tx-prefix">
            <Input id="tx-prefix" dir="ltr" className="font-mono uppercase" maxLength={6} value={d.invoicePrefix} onChange={(e) => set("invoicePrefix", e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} />
          </Field>
          <Stat label={t("next")} value={<bdi className="font-mono">{`${d.invoicePrefix || "INV"}-${new Date(now).getFullYear()}-${String(counter).padStart(4, "0")}`}</bdi>} />
        </div>
        <SwitchRow id="tx-yearly" label={t("yearly")} checked={!!d.invoiceYearlyReset} onChange={(v) => set("invoiceYearlyReset", v)} />
      </SettingsCard>

      <SettingsCard title={t("legal")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("legalEn")} htmlFor="tx-legal">
            <Textarea id="tx-legal" rows={3} value={d.legalText.en} onChange={(e) => set("legalText", { ...d.legalText, en: e.target.value })} />
          </Field>
          <Field label={t("legalFa")} htmlFor="tx-legal-fa">
            <Textarea id="tx-legal-fa" rows={3} dir="rtl" lang="fa" value={d.legalText.fa} onChange={(e) => set("legalText", { ...d.legalText, fa: e.target.value })} />
          </Field>
        </div>
      </SettingsCard>
      <SaveBar dirty={dirty} onDiscard={reset} patch={() => d} />
    </>
  );
}
