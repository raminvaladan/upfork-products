"use client";

import { ArrowLeft, ArrowRight, Check, ChefHat, Download, FileSpreadsheet, LayoutGrid, Mail, Plus, Printer, QrCode, Sparkles, Store, Trash2, UtensilsCrossed, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { BrandName, GirihPattern, LogoMark } from "@/components/brand/logo";
import { NumberStepper } from "@/components/domain/number-stepper";
import { QrCode as Qr } from "@/components/domain/qr-code";
import { Ready } from "@/components/domain/ready";
import { DishPhoto } from "@/components/media/dish-image";
import { PrintPreview } from "@/components/print/print-preview";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { currencies } from "@/config/currency";
import { Confetti } from "@/features/pos/payment/confetti";
import { useFormat, useL } from "@/hooks/use-format";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import { useDb } from "@/store/hooks";

/** Table tents are bilingual whatever the page language. */
const SCAN = { en: "Scan to see the menu and order", fa: "برای دیدن منو و سفارش اسکن کنید" };
const STEPS = ["basics", "floor", "menu", "taxes", "team", "done"] as const;
type Step = (typeof STEPS)[number];
const ICONS: Record<Step, typeof Store> = { basics: Store, floor: LayoutGrid, menu: UtensilsCrossed, taxes: FileSpreadsheet, team: Mail, done: Sparkles };

export function OnboardingView() {
  return (
    <Ready fallback={<Skeleton className="h-dvh w-full rounded-none" />}>
      <Wizard />
    </Ready>
  );
}

function Wizard() {
  const t = useTranslations("onboarding");
  const router = useRouter();
  const done = useDb((d) => d.demo.onboardingSteps);
  const first = STEPS.find((s) => s !== "done" && !done[s]) ?? "done";
  const [step, setStep] = useQueryState("step", parseAsStringLiteral(STEPS).withDefault(first));
  const i = STEPS.indexOf(step);
  const count = STEPS.filter((s) => s !== "done" && done[s]).length;
  const go = (s: Step) => void setStep(s);
  const complete = async (s: Step) => {
    if (s !== "done") await api.settings.onboardingStep(s);
    go(STEPS[Math.min(STEPS.length - 1, STEPS.indexOf(s) + 1)]);
  };

  return (
    <div className="relative min-h-dvh bg-background">
      <GirihPattern className="absolute inset-0 text-primary" opacity={0.05} id="onb" />
      <header className="relative flex items-center justify-between px-6 py-5 lg:px-10">
        <Link href="/dashboard" className="flex items-center gap-2 font-display text-xl font-semibold rtl:font-bold">
          <LogoMark size={32} />
          <BrandName />
        </Link>
        <Button variant="ghost" onClick={() => router.push("/dashboard")}>
          {t("later")}
          <X />
        </Button>
      </header>
      <div className="relative mx-auto grid max-w-6xl gap-8 px-6 pb-16 lg:grid-cols-[17rem_minmax(0,1fr)] lg:px-10">
        <aside>
          <p className="text-sm text-muted-foreground">{t("progress", { done: count, total: 5 })}</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <motion.span className="block h-full rounded-full bg-primary" animate={{ width: `${(count / 5) * 100}%` }} />
          </div>
          <ol className="mt-5 space-y-1">
            {STEPS.map((s, k) => {
              const Ico = ICONS[s];
              const ok = s !== "done" && done[s];
              return (
                <li key={s}>
                  <button type="button" onClick={() => go(s)} aria-current={s === step ? "step" : undefined} className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-sm transition-colors", s === step ? "bg-card font-semibold shadow-xs ring-1 ring-border" : "text-muted-foreground hover:bg-muted")}>
                    <span className={cn("grid size-7 shrink-0 place-items-center rounded-full border text-xs", ok ? "border-transparent bg-success text-success-foreground" : s === step ? "border-primary text-primary-ink" : "")}>{ok ? <Check className="size-3.5" strokeWidth={3} /> : <Ico className="size-3.5" />}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block">{t(`steps.${s}.title`)}</span>
                      <span className="block text-[11px] font-normal text-muted-foreground">{t(`steps.${s}.short`)}</span>
                    </span>
                    <span className="text-[11px] text-muted-foreground tabular-nums">{k < 5 ? k + 1 : ""}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </aside>
        <main className="min-w-0">
          <AnimatePresence mode="wait">
            <motion.section key={step} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.22 }} className="rounded-3xl border bg-card p-6 shadow-sm md:p-8">
              {step === "basics" ? <Basics onNext={() => void complete("basics")} /> : null}
              {step === "floor" ? <Floor onNext={() => void complete("floor")} /> : null}
              {step === "menu" ? <Menu onNext={() => void complete("menu")} /> : null}
              {step === "taxes" ? <Taxes onNext={() => void complete("taxes")} /> : null}
              {step === "team" ? <Team onNext={() => void complete("team")} /> : null}
              {step === "done" ? <Done /> : null}
            </motion.section>
          </AnimatePresence>
          {step !== "done" ? (
            <div className="mt-4 flex items-center justify-between">
              <Button variant="ghost" disabled={i === 0} onClick={() => go(STEPS[i - 1])}>
                <ArrowLeft className="rtl:-scale-x-100" />
                {t("back")}
              </Button>
              <Button variant="ghost" onClick={() => go(STEPS[i + 1])}>
                {t("skip")}
                <ArrowRight className="rtl:-scale-x-100" />
              </Button>
            </div>
          ) : null}
        </main>
      </div>
    </div>
  );
}

function Head({ step, children }: { step: Step; children?: ReactNode }) {
  const t = useTranslations("onboarding.steps");
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-semibold md:text-3xl rtl:font-bold">{t(`${step}.heading`)}</h1>
        <p className="mt-1.5 max-w-xl text-muted-foreground">{t(`${step}.body`)}</p>
      </div>
      {children}
    </div>
  );
}

function Next({ onClick, label, busy }: { onClick: () => void; label?: string; busy?: boolean }) {
  const t = useTranslations("onboarding");
  return (
    <div className="mt-8 flex justify-end border-t pt-5">
      <Button onClick={onClick} disabled={busy} className="h-11 px-6">
        {label ?? t("saveNext")}
        <ArrowRight className="rtl:-scale-x-100" />
      </Button>
    </div>
  );
}

function Basics({ onNext }: { onNext: () => void }) {
  const t = useTranslations("onboarding.basics");
  const settings = useDb((d) => d.settings);
  const [name, setName] = useState(settings.storeName);
  const [phone, setPhone] = useState(settings.phone);
  const [address, setAddress] = useState(settings.address);
  return (
    <>
      <Head step="basics" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="ob-name">{t("name")}</Label>
          <Input id="ob-name" value={name.en} onChange={(e) => setName({ ...name, en: e.target.value })} className="h-11" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ob-name-fa">{t("nameFa")}</Label>
          <Input id="ob-name-fa" dir="rtl" lang="fa" value={name.fa} onChange={(e) => setName({ ...name, fa: e.target.value })} className="h-11" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ob-phone">{t("phone")}</Label>
          <Input id="ob-phone" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} className="h-11" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ob-addr">{t("address")}</Label>
          <Input id="ob-addr" value={address.en} onChange={(e) => setAddress({ ...address, en: e.target.value })} className="h-11" />
        </div>
      </div>
      <Next
        onClick={async () => {
          await api.settings.update({ storeName: name, phone, address }, { en: "store profile", fa: "مشخصات رستوران" });
          onNext();
        }}
      />
    </>
  );
}

type Zone = { key: "hall" | "terrace" | "bar" | "private"; on: boolean };

function Floor({ onNext }: { onNext: () => void }) {
  const t = useTranslations("onboarding.floor");
  const fmt = useFormat();
  const [zones, setZones] = useState<Zone[]>([
    { key: "hall", on: true },
    { key: "terrace", on: true },
    { key: "bar", on: false },
    { key: "private", on: false },
  ]);
  const [two, setTwo] = useState(6);
  const [four, setFour] = useState(8);
  const [six, setSix] = useState(2);
  const active = zones.filter((z) => z.on);
  // Deal the tables round-robin into the zones, then lay each zone out in rows.
  const layout = useMemo(() => {
    const tables = [...Array(six).fill(6), ...Array(four).fill(4), ...Array(two).fill(2)] as number[];
    const byZone = active.map(() => [] as number[]);
    tables.forEach((s, k) => byZone[k % Math.max(1, active.length)]?.push(s));
    return byZone;
  }, [two, four, six, active.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const seats = two * 2 + four * 4 + six * 6;
  return (
    <>
      <Head step="floor">
        <span className="rounded-full bg-muted px-3 py-1 text-sm font-semibold tabular-nums">{t("seats", { count: fmt.integer(seats) })}</span>
      </Head>
      <div className="grid gap-6 xl:grid-cols-[16rem_minmax(0,1fr)]">
        <div className="space-y-5">
          <div className="space-y-2">
            <Label>{t("zones")}</Label>
            <div className="flex flex-wrap gap-1.5">
              {zones.map((z, k) => (
                <button key={z.key} type="button" aria-pressed={z.on} onClick={() => setZones(zones.map((x, j) => (j === k ? { ...x, on: !x.on } : x)))} disabled={z.on && active.length === 1} className={cn("rounded-full border px-3 py-1.5 text-sm transition-colors", z.on ? "border-transparent bg-foreground text-background" : "hover:bg-muted")}>
                  {t(`zone.${z.key}`)}
                </button>
              ))}
            </div>
          </div>
          {(
            [
              ["two", two, setTwo],
              ["four", four, setFour],
              ["six", six, setSix],
            ] as const
          ).map(([k, v, set]) => (
            <div key={k} className="flex items-center justify-between gap-3">
              <Label>{t(`tables.${k}`)}</Label>
              <NumberStepper size="sm" value={v} min={0} max={20} onChange={set} />
            </div>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {active.map((z, k) => (
            <div key={z.key} className="rounded-2xl border bg-[repeating-linear-gradient(0deg,transparent_0_23px,var(--border)_23px_24px),repeating-linear-gradient(90deg,transparent_0_23px,var(--border)_23px_24px)] bg-muted/30 p-3">
              <p className="mb-2 text-xs font-semibold">{t(`zone.${z.key}`)}</p>
              <div className="flex flex-wrap gap-2.5">
                {layout[k]?.map((s, j) => (
                  <motion.span key={`${k}-${j}-${s}`} layout initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className={cn("grid place-items-center border-2 border-primary/50 bg-card text-[10px] font-bold text-primary-ink shadow-xs", s === 2 ? "size-10 rounded-full" : s === 4 ? "h-10 w-14 rounded-lg" : "h-10 w-20 rounded-lg")}>
                    {s}
                  </motion.span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-4 rounded-xl bg-muted/60 px-3 py-2 text-xs text-muted-foreground">{t("demoNote")}</p>
      <Next onClick={onNext} label={t("use")} />
    </>
  );
}

function Menu({ onNext }: { onNext: () => void }) {
  const t = useTranslations("onboarding.menu");
  const fmt = useFormat();
  const items = useDb((d) => d.items);
  const categories = useDb((d) => d.categories);
  const [choice, setChoice] = useState<"sample" | "csv" | "empty">("sample");
  const template = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿name,name_fa,category,price,tax_class,station\nSaffron Joojeh Kebab,جوجه‌کباب زعفرانی,Grill,15.50,standard,grill\n"], { type: "text/csv;charset=utf-8" }));
    a.download = "menu-template.csv";
    a.click();
  };
  const opts = [
    { key: "sample", icon: Sparkles },
    { key: "csv", icon: FileSpreadsheet },
    { key: "empty", icon: Plus },
  ] as const;
  return (
    <>
      <Head step="menu" />
      <div className="grid gap-3 md:grid-cols-3">
        {opts.map((o) => (
          <button key={o.key} type="button" onClick={() => setChoice(o.key)} aria-pressed={choice === o.key} className={cn("flex flex-col gap-2 rounded-2xl border p-4 text-start transition-colors", choice === o.key ? "border-primary bg-primary/10 ring-1 ring-primary" : "hover:bg-muted")}>
            <span className="grid size-10 place-items-center rounded-xl bg-muted">
              <o.icon className="size-5" />
            </span>
            <span className="font-semibold">{t(`${o.key}.title`)}</span>
            <span className="text-sm text-muted-foreground">{o.key === "sample" ? t("sample.body", { items: fmt.integer(Object.keys(items).length), categories: fmt.integer(Object.keys(categories).length) }) : t(`${o.key}.body`)}</span>
          </button>
        ))}
      </div>
      {choice === "sample" ? (
        <div className="mt-5 flex gap-2 overflow-hidden rounded-2xl">
          {["koobideh", "margherita", "double-smash-burger", "caesar-salad", "tiramisu", "fresh-lemonade", "saffron-rose-tea"].map((id) => (
            <DishPhoto key={id} itemId={id} className="aspect-square min-w-0 flex-1 rounded-xl object-cover" sizes="120px" />
          ))}
        </div>
      ) : choice === "csv" ? (
        <div className="mt-5 flex flex-wrap gap-2">
          <Button variant="outline" onClick={template}>
            <Download />
            {t("csv.template")}
          </Button>
          <Button variant="outline" onClick={() => toast(t("csv.demo"))}>
            <FileSpreadsheet />
            {t("csv.upload")}
          </Button>
        </div>
      ) : (
        <p className="mt-5 rounded-xl bg-muted/60 px-3 py-2 text-sm text-muted-foreground">{t("empty.note")}</p>
      )}
      <Next onClick={onNext} />
    </>
  );
}

function Taxes({ onNext }: { onNext: () => void }) {
  const t = useTranslations("onboarding.taxes");
  const l = useL();
  const settings = useDb((d) => d.settings);
  const [inclusive, setInclusive] = useState(settings.taxInclusive);
  const [rate, setRate] = useState(settings.taxClasses[0]?.rate ?? 10);
  const [service, setService] = useState(settings.serviceCharge.enabled);
  return (
    <>
      <Head step="taxes" />
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>{t("currency")}</Label>
          <p className="flex h-11 items-center gap-2 rounded-md border bg-muted/40 px-3 text-sm">
            <span className="font-mono text-xs text-muted-foreground">{settings.currency}</span>
            {l.t(currencies[settings.currency].label)}
          </p>
          <p className="text-xs text-muted-foreground">
            {t("currencyHint")}{" "}
            <Link href="/settings/localization" className="font-medium text-primary-ink hover:underline">
              {t("change")}
            </Link>
          </p>
        </div>
        <div className="space-y-1.5">
          <Label>{t("rate")}</Label>
          <NumberStepper value={rate} min={0} max={30} step={0.5} onChange={setRate} />
        </div>
        <label className="flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm">
          {t("inclusive")}
          <Switch checked={inclusive} onCheckedChange={setInclusive} />
        </label>
        <label className="flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm">
          {t("service")}
          <Switch checked={service} onCheckedChange={setService} />
        </label>
      </div>
      <Next
        onClick={async () => {
          await api.settings.update({ taxInclusive: inclusive, taxClasses: settings.taxClasses.map((c, k) => (k === 0 ? { ...c, rate } : c)), serviceCharge: { ...settings.serviceCharge, enabled: service } }, { en: "taxes & billing", fa: "مالیات و صورت‌حساب" });
          onNext();
        }}
      />
    </>
  );
}

function Team({ onNext }: { onNext: () => void }) {
  const t = useTranslations("onboarding.team");
  const l = useL();
  const roles = useDb((d) => d.roles);
  const [rows, setRows] = useState([
    { email: "", role: "role-manager" },
    { email: "", role: "role-chef" },
    { email: "", role: "role-waiter" },
  ]);
  const filled = rows.filter((r) => /^\S+@\S+\.\S+$/.test(r.email));
  return (
    <>
      <Head step="team" />
      <ul className="space-y-2">
        {rows.map((r, k) => (
          <li key={k} className="flex gap-2">
            <Input type="email" dir="ltr" placeholder={t("email")} value={r.email} onChange={(e) => setRows(rows.map((x, j) => (j === k ? { ...x, email: e.target.value } : x)))} className="h-11" aria-label={t("email")} />
            <Select value={r.role} onValueChange={(role) => setRows(rows.map((x, j) => (j === k ? { ...x, role } : x)))}>
              <SelectTrigger className="h-11 w-44 shrink-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.values(roles)
                  .filter((x) => x.key !== "owner")
                  .map((x) => (
                    <SelectItem key={x.id} value={x.id}>
                      <span className="size-2 rounded-full" style={{ backgroundColor: x.color }} />
                      {l.t(x.name)}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            <Button variant="ghost" size="icon" className="size-11" onClick={() => setRows(rows.filter((_, j) => j !== k))} aria-label={t("remove")}>
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>
      <Button variant="outline" size="sm" className="mt-3" onClick={() => setRows([...rows, { email: "", role: "role-waiter" }])}>
        <Plus />
        {t("add")}
      </Button>
      <Next
        label={filled.length ? t("send", { count: filled.length }) : undefined}
        onClick={() => {
          if (filled.length) toast.success(t("sent", { count: filled.length }));
          onNext();
        }}
      />
    </>
  );
}

function Done() {
  const t = useTranslations("onboarding.done");
  const l = useL();
  const locale = useLocale();
  const tables = useDb((d) => d.tables);
  const store = useDb((d) => d.settings.storeName);
  const finished = useDb((d) => d.demo.onboardingDone);
  const [print, setPrint] = useState(false);
  const list = useMemo(() => Object.values(tables).filter((x) => !x.mergedInto).sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true })), [tables]);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const links = [
    { href: "/pos", icon: Store, key: "pos" },
    { href: "/kds", icon: ChefHat, key: "kds" },
    { href: "/m/t-04", icon: QrCode, key: "guest" },
  ] as const;
  return (
    <div className="relative overflow-hidden text-center">
      <Confetti />
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-chip-success text-chip-success-foreground">
        <Check className="size-8" strokeWidth={3} />
      </span>
      <h1 className="mt-5 font-display text-3xl font-semibold rtl:font-bold">{t("title")}</h1>
      <p className="mx-auto mt-2 max-w-lg text-muted-foreground">{t("body")}</p>
      <div className="mx-auto mt-7 grid max-w-2xl gap-3 sm:grid-cols-3">
        {links.map((x) => (
          <Link key={x.key} href={x.href} className="flex flex-col items-center gap-2 rounded-2xl border p-4 transition-colors hover:bg-muted">
            <x.icon className="size-6 text-primary-ink" />
            <span className="font-semibold">{t(`links.${x.key}`)}</span>
          </Link>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button variant="outline" onClick={() => setPrint(true)}>
          <Printer />
          {t("tents")}
        </Button>
        <Button
          onClick={async () => {
            await api.settings.finishOnboarding();
            toast.success(t("finished"));
          }}
          disabled={finished}
        >
          <Check />
          {finished ? t("allSet") : t("finish")}
        </Button>
      </div>
      <PrintPreview open={print} onOpenChange={setPrint} title={t("tents")} paper="a4" description={t("tentsHint", { count: list.length })}>
        <div className="grid grid-cols-2 gap-[6mm] p-[10mm]">
          {list.map((tb) => (
            <div key={tb.id} className="flex flex-col items-center rounded-[4mm] border-2 border-dashed border-[#C9B79F] p-[6mm] text-center" style={{ breakInside: "avoid" }}>
              <p className="font-display text-[14pt] font-semibold">{l.t(store)}</p>
              <Qr value={`${origin}/${locale}/m/${tb.id}`} size={150} className="my-[3mm]" />
              <p className="text-[22pt] leading-none font-bold">{tb.code}</p>
              <p className="mt-[2mm] text-[10pt]">{SCAN.en}</p>
              <p className="text-[10pt]" dir="rtl" lang="fa">
                {SCAN.fa}
              </p>
            </div>
          ))}
        </div>
      </PrintPreview>
    </div>
  );
}
