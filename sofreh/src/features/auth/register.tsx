"use client";

import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { currencies } from "@/config/currency";
import { channelIcon } from "@/features/orders/order-bits";
import { useL } from "@/hooks/use-format";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { Channel, CurrencyCode } from "@/mock/types";
import { AuthTitle, StrengthMeter, strength } from "./auth-shell";

const COUNTRIES: { code: string; currency: CurrencyCode }[] = [
  { code: "IR", currency: "IRT" },
  { code: "AE", currency: "AED" },
  { code: "TR", currency: "TRY" },
  { code: "GB", currency: "GBP" },
  { code: "DE", currency: "EUR" },
  { code: "US", currency: "USD" },
];
const CUISINES = ["persian", "grill", "burgers", "pizza", "cafe", "bakery", "asian", "seafood"] as const;
const SIZES = ["small", "medium", "large"] as const;
const CHANNELS: Channel[] = ["dine_in", "takeaway", "delivery", "qr"];
const STEPS = ["account", "restaurant", "preferences"] as const;

export function RegisterFlow() {
  const t = useTranslations("auth.register");
  const tc = useTranslations("data.channel");
  const l = useL();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [v, setV] = useState({
    name: "",
    email: "",
    password: "",
    restaurant: "",
    cuisines: ["persian"] as string[],
    size: "medium" as (typeof SIZES)[number],
    country: "IR",
    language: (l.fa ? "fa" : "en") as "en" | "fa",
    channels: ["dine_in", "takeaway"] as Channel[],
  });
  const currency = COUNTRIES.find((c) => c.code === v.country)?.currency ?? "USD";
  const valid = [v.name.trim().length > 1 && /^\S+@\S+\.\S+$/.test(v.email) && strength(v.password) >= 3, v.restaurant.trim().length > 1 && v.cuisines.length > 0, v.channels.length > 0][step];
  const country = (code: string) => new Intl.DisplayNames([l.fa ? "fa" : "en"], { type: "region" }).of(code) ?? code;

  const next = async () => {
    if (!valid) return;
    if (step < 2) return setStep(step + 1);
    setBusy(true);
    await new Promise((r) => window.setTimeout(r, 900));
    router.push("/onboarding");
  };

  return (
    <>
      <AuthTitle title={t("title")} body={t("body")} />
      <ol className="mb-7 grid grid-cols-3 gap-2" aria-label={t("progress", { step: step + 1, total: 3 })}>
        {STEPS.map((s, i) => (
          <li key={s}>
            <span className={cn("block h-1.5 rounded-full transition-colors", i <= step ? "bg-primary" : "bg-muted")} />
            <span className={cn("mt-1.5 flex items-center gap-1 text-xs", i === step ? "font-semibold" : "text-muted-foreground")}>
              {i < step ? <Check className="size-3 text-success-ink" /> : null}
              {t(`steps.${s}`)}
            </span>
          </li>
        ))}
      </ol>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void next();
        }}
        noValidate
      >
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.2 }} className="space-y-4">
            {step === 0 ? (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="rg-name">{t("name")}</Label>
                  <Input id="rg-name" autoComplete="name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} className="h-11" autoFocus />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rg-email">{t("email")}</Label>
                  <Input id="rg-email" type="email" dir="ltr" autoComplete="email" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} className="h-11" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="rg-pw">{t("password")}</Label>
                  <Input id="rg-pw" type="password" dir="ltr" autoComplete="new-password" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} className="h-11" />
                </div>
                <StrengthMeter value={v.password} />
              </>
            ) : step === 1 ? (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="rg-rest">{t("restaurant")}</Label>
                  <Input id="rg-rest" value={v.restaurant} onChange={(e) => setV({ ...v, restaurant: e.target.value })} className="h-11" autoFocus />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("cuisine")}</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {CUISINES.map((c) => {
                      const on = v.cuisines.includes(c);
                      return (
                        <button key={c} type="button" aria-pressed={on} onClick={() => setV({ ...v, cuisines: on ? v.cuisines.filter((x) => x !== c) : [...v.cuisines, c] })} className={cn("rounded-full border px-3 py-1.5 text-sm transition-colors", on ? "border-transparent bg-foreground text-background" : "hover:bg-muted")}>
                          {t(`cuisines.${c}`)}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>{t("size")}</Label>
                  <Segmented label={t("size")} value={v.size} onChange={(size) => setV({ ...v, size })} options={SIZES.map((s) => ({ value: s, label: t(`sizes.${s}`) }))} />
                </div>
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <div className="space-y-1.5">
                    <Label>{t("country")}</Label>
                    <Select value={v.country} onValueChange={(country) => setV({ ...v, country })}>
                      <SelectTrigger className="h-11 w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {COUNTRIES.map((c) => (
                          <SelectItem key={c.code} value={c.code}>
                            {country(c.code)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("currency")}</Label>
                    <p className="flex h-11 items-center gap-2 rounded-md border bg-muted/50 px-3 text-sm">
                      <span className="font-mono text-xs text-muted-foreground">{currency}</span>
                      {l.t(currencies[currency].label)}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="space-y-1.5">
                  <Label>{t("language")}</Label>
                  <Segmented label={t("language")} value={v.language} onChange={(language) => setV({ ...v, language })} options={[{ value: "en", label: "English" }, { value: "fa", label: "فارسی" }]} />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("channels")}</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {CHANNELS.map((c) => {
                      const on = v.channels.includes(c);
                      const Ico = channelIcon[c];
                      return (
                        <button key={c} type="button" aria-pressed={on} onClick={() => setV({ ...v, channels: on ? v.channels.filter((x) => x !== c) : [...v.channels, c] })} className={cn("flex items-center gap-2.5 rounded-xl border px-3 py-3 text-start text-sm transition-colors", on ? "border-primary bg-primary/10 font-semibold" : "hover:bg-muted")}>
                          <Ico className="size-4" />
                          {tc(c)}
                          {on ? <Check className="ms-auto size-4 text-primary-ink" /> : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <p className="rounded-xl bg-muted/60 px-3 py-2.5 text-xs text-muted-foreground">{t("next")}</p>
              </>
            )}
          </motion.div>
        </AnimatePresence>
        <div className="mt-7 flex gap-2">
          {step > 0 ? (
            <Button type="button" variant="outline" className="h-11" onClick={() => setStep(step - 1)}>
              <ArrowLeft className="rtl:-scale-x-100" />
              {t("back")}
            </Button>
          ) : null}
          <Button type="submit" className="h-11 flex-1" disabled={!valid || busy}>
            {busy ? <Loader2 className="animate-spin" /> : null}
            {step < 2 ? t("continue") : t("create")}
            {!busy && step < 2 ? <ArrowRight className="rtl:-scale-x-100" /> : null}
          </Button>
        </div>
      </form>
      <p className="mt-8 text-center text-sm text-muted-foreground">
        {t("have")}{" "}
        <Link href="/login" className="font-semibold text-primary-ink hover:underline">
          {t("signIn")}
        </Link>
      </p>
    </>
  );
}
