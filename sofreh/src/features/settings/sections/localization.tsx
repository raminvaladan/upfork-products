"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { confirmDialog } from "@/components/domain/confirm";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Segmented } from "@/components/ui/segmented";
import { currencies, fromUsdCents } from "@/config/currency";
import { useL } from "@/hooks/use-format";
import { createFormat } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { CurrencyCode, Weekday } from "@/mock/types";
import { resetDemo } from "@/store/db";
import { useDb, useNow } from "@/store/hooks";
import { useUi } from "@/store/ui";
import { Field, SaveBar, SettingsCard, useDraft, useSection } from "../kit";

const KEYS = ["locales", "defaultLocale", "currency", "digits", "calendar", "weekStart", "timezone", "units"] as const;
const ZONES = ["Asia/Tehran", "Asia/Dubai", "Europe/Istanbul", "Europe/London", "Europe/Berlin", "America/New_York", "America/Los_Angeles", "Asia/Tokyo", "Australia/Sydney", "UTC"];
/** The preview always shows both languages, whatever the page is in. */
const TOTAL = { en: "Total (tax incl.)", fa: "جمع (با مالیات)" };
const LANGS = [
  { id: "en", label: "English" },
  { id: "fa", label: "فارسی" },
] as const;

export function LocalizationSection() {
  const t = useTranslations("settings.localization");
  const { readOnly } = useSection();
  const l = useL();
  const now = useNow(60_000);
  const setUi = useUi((s) => s.set);
  const { draft: d, set, dirty, reset } = useDraft(KEYS);
  const dish = useDb((x) => x.items["saffron-joojeh"]);
  const weekday = (w: number) => new Intl.DateTimeFormat(l.fa ? "fa-IR" : "en-US", { weekday: "long" }).format(new Date(2026, 9, 11 + w));

  const changeCurrency = async (code: CurrencyCode) => {
    if (code === d.currency) return;
    const name = l.t(currencies[code].label);
    if (await confirmDialog({ title: t("currencyChange"), description: t("currencyChangeBody", { currency: name }), confirmLabel: t("currencyApply", { currency: name }) })) resetDemo(code);
  };

  const sample = (locale: "en" | "fa", code: CurrencyCode = d.currency) =>
    createFormat({ locale, digits: d.digits, calendar: d.calendar[locale], timeZone: d.timezone, currency: code });

  return (
    <>
      <SettingsCard title={t("languages")} description={t("languagesHint")}>
        <Field label={t("enabled")} hint={d.locales.length === 1 ? t("atLeastOne") : undefined}>
          <div className="flex flex-wrap gap-2">
            {LANGS.map((x) => {
              const on = d.locales.includes(x.id);
              return (
                <button
                  key={x.id}
                  type="button"
                  aria-pressed={on}
                  disabled={readOnly || (on && d.locales.length === 1)}
                  onClick={() => set("locales", on ? d.locales.filter((y) => y !== x.id) : [...d.locales, x.id])}
                  className={cn("inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed", on ? "border-transparent bg-foreground text-background" : "hover:bg-muted")}
                  lang={x.id}
                >
                  {on ? <Check className="size-4" /> : null}
                  {x.label}
                </button>
              );
            })}
          </div>
        </Field>
        <Field label={t("defaultLocale")}>
          <Segmented label={t("defaultLocale")} value={d.defaultLocale} onChange={(v) => set("defaultLocale", v)} options={LANGS.filter((x) => d.locales.includes(x.id)).map((x) => ({ value: x.id, label: x.label }))} />
        </Field>
      </SettingsCard>

      <SettingsCard title={t("money")} description={t("moneyHint")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("currency")}>
            <Select value={d.currency} onValueChange={(v) => void changeCurrency(v as CurrencyCode)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.values(currencies).map((c) => (
                  <SelectItem key={c.code} value={c.code}>
                    <span className="w-9 font-mono text-xs text-muted-foreground">{c.code}</span>
                    {l.t(c.label)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label={t("example")}>
            <div className="flex h-9 items-center justify-between gap-3 rounded-md border bg-muted/40 px-3 text-sm">
              <span className="tabular-nums">{sample("en").money(fromUsdCents(124950, d.currency))}</span>
              <span className="tabular-nums" dir="rtl" lang="fa">
                {sample("fa").money(fromUsdCents(124950, d.currency))}
              </span>
            </div>
          </Field>
        </div>
        <p className="text-xs text-muted-foreground">{currencies[d.currency].position === "before" ? t("symbolBefore") : t("symbolAfter")}</p>
      </SettingsCard>

      <SettingsCard title={t("numbers")} description={t("numbersHint")}>
        <Field label={t("digits")}>
          <Segmented label={t("digits")} value={d.digits} onChange={(v) => set("digits", v)} options={[{ value: "native", label: t("digitsNative") }, { value: "latin", label: t("digitsLatin") }]} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          {(["en", "fa"] as const).map((lang) => (
            <Field key={lang} label={t(lang === "en" ? "calendarEn" : "calendarFa")}>
              <Segmented
                label={t(lang === "en" ? "calendarEn" : "calendarFa")}
                value={d.calendar[lang]}
                onChange={(v) => set("calendar", { ...d.calendar, [lang]: v })}
                options={[
                  { value: "gregorian", label: t("gregorian") },
                  { value: "jalali", label: t("jalali") },
                ]}
              />
            </Field>
          ))}
          {(["en", "fa"] as const).map((lang) => (
            <Field key={lang} label={t(lang === "en" ? "weekStartEn" : "weekStartFa")}>
              <Select value={String(d.weekStart[lang])} onValueChange={(v) => set("weekStart", { ...d.weekStart, [lang]: Number(v) as Weekday })}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[6, 0, 1].map((w) => (
                    <SelectItem key={w} value={String(w)}>
                      {weekday(w)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          ))}
          <Field label={t("timezone")}>
            <Select value={d.timezone} onValueChange={(v) => set("timezone", v)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[...new Set([d.timezone, ...ZONES])].map((z) => (
                  <SelectItem key={z} value={z}>
                    <span dir="ltr">{z.replace(/_/g, " ")}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label={t("units")}>
            <Segmented label={t("units")} value={d.units} onChange={(v) => set("units", v)} options={[{ value: "metric", label: t("metric") }, { value: "imperial", label: t("imperial") }]} />
          </Field>
        </div>
      </SettingsCard>

      <SettingsCard title={t("preview")} description={t("previewHint")}>
        <div className="grid gap-3 sm:grid-cols-2">
          {(["en", "fa"] as const).map((lang) => {
            const f = sample(lang);
            return (
              <div key={lang} dir={lang === "fa" ? "rtl" : "ltr"} lang={lang} className="rounded-xl border bg-muted/30 p-4 font-mono text-[12px] leading-relaxed">
                <p className="flex justify-between gap-2">
                  <span>{f.date(now, "medium")}</span>
                  <span>{f.time(now)}</span>
                </p>
                <p className="mt-2 flex justify-between gap-2">
                  <span className="truncate">{`${f.integer(2)} × ${dish ? dish.name[lang] : ""}`}</span>
                  <span>{f.money(2 * (dish?.price.amount ?? 0))}</span>
                </p>
                <p className="flex justify-between gap-2 font-bold">
                  <span>{TOTAL[lang]}</span>
                  <span>{f.money(Math.round(2.2 * (dish?.price.amount ?? 0)))}</span>
                </p>
              </div>
            );
          })}
        </div>
      </SettingsCard>
      <SaveBar dirty={dirty} onDiscard={reset} patch={() => d} onSaved={() => setUi({ digits: d.digits })} />
    </>
  );
}
