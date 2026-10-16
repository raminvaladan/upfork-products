"use client";

import { useLocale } from "next-intl";
import { useMemo } from "react";
import { useStore } from "zustand";
import { createFormat, type Format } from "@/lib/format";
import { dbStore } from "@/store/db";
import { useUi } from "@/store/ui";

/** Formatting for the current locale, digit setting, calendar, time zone and store currency. */
export function useFormat(): Format {
  const locale = useLocale() as "en" | "fa";
  const digits = useUi((s) => s.digits);
  const settings = useStore(dbStore, (s) => (s.ready ? s.db.settings : null));
  const calendar = settings?.calendar[locale] ?? (locale === "fa" ? "jalali" : "gregorian");
  const currency = settings?.currency ?? "USD";
  const timeZone = settings?.timezone;
  return useMemo(() => createFormat({ locale, digits, calendar, timeZone, currency }), [locale, digits, calendar, timeZone, currency]);
}

/** Picks the current locale's half of a Localized value, and a person's name in the right script. */
export function useL() {
  const locale = useLocale();
  const digits = useUi((s) => s.digits);
  return useMemo(() => {
    const t = (x: { en: string; fa: string } | undefined) => (x ? (locale === "fa" ? x.fa || x.en : x.en) : "");
    const persian = locale === "fa" && digits === "native";
    return {
      locale,
      fa: locale === "fa",
      t,
      /** Like t(), for generated text with numbers in it (notifications, the activity log): Persian digits in fa. */
      tn: (x: { en: string; fa: string } | undefined) => (persian ? t(x).replace(/[0-9]/g, (c) => "۰۱۲۳۴۵۶۷۸۹"[Number(c)]) : t(x)),
      name: (p: { name: string; nameFa?: string } | undefined) => (p ? (locale === "fa" ? p.nameFa || p.name : p.name) : ""),
    };
  }, [locale, digits]);
}
