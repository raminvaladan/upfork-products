"use client";

/* eslint-disable @next/next/no-img-element -- the gallery shows pre-sized WebP screenshots from scripts/screenshots.mjs */
import {
  ArrowRight,
  BarChart3,
  Check,
  ChefHat,
  ExternalLink,
  Languages,
  LayoutGrid,
  Monitor,
  Moon,
  Package,
  QrCode,
  Settings2,
  ShieldCheck,
  Sparkles,
  Store,
  Sun,
  Users,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/brand/logo";
import { KitchenPass, SofrehSpread } from "@/components/media/brand-scene";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { presets, type PresetId } from "@/config/theme-presets";
import { site } from "@/config/site";
import { useTheme } from "@/hooks/use-theme";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useUi } from "@/store/ui";

const GALLERY = [
  { key: "dashboard", href: "/dashboard" },
  { key: "pos", href: "/pos" },
  { key: "kds", href: "/kds" },
  { key: "floor", href: "/floor" },
  { key: "reservations", href: "/reservations" },
  { key: "schedule", href: "/team/schedule" },
  { key: "board", href: "/display/board" },
  { key: "customer-display", href: "/display/customer" },
  { key: "settings", href: "/settings/receipts" },
  { key: "login", href: "/login" },
] as const;

const FEATURES = [
  { key: "pos", icon: Store },
  { key: "kds", icon: ChefHat },
  { key: "floor", icon: LayoutGrid },
  { key: "menu", icon: UtensilsCrossed },
  { key: "inventory", icon: Package },
  { key: "guests", icon: Users },
  { key: "finance", icon: Wallet },
  { key: "team", icon: ShieldCheck },
  { key: "reports", icon: BarChart3 },
  { key: "qr", icon: QrCode },
  { key: "settings", icon: Settings2 },
  { key: "rtl", icon: Languages },
] as const;

const STACK = ["Next.js 16", "React 19", "TypeScript (strict)", "Tailwind CSS 4", "shadcn/ui · Radix", "Zustand + Immer", "TanStack Table", "Recharts", "Motion", "next-intl", "React Hook Form + Zod", "Vitest"];
const FAQ = ["backend", "data", "rtl", "brand", "license", "support"] as const;

export function HubView() {
  const t = useTranslations("hub");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const preset = useUi((s) => s.preset);
  const setUi = useUi((s) => s.set);
  const fa = locale === "fa";

  const openTrio = () => {
    const w = Math.floor(window.screen.availWidth / 3);
    const h = window.screen.availHeight;
    [["/pos", 0], ["/kds", 1], ["/display/board", 2]].forEach(([path, i]) => window.open(`/${locale}${path}`, `sofreh-${i}`, `popup,width=${w},height=${h},left=${w * Number(i)},top=0`));
  };

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-5 py-3">
          <Link href="/" className="flex items-center gap-2 font-display text-xl font-semibold rtl:font-bold">
            <LogoMark size={32} />
            {fa ? site.nameFa : site.name}
          </Link>
          <nav className="ms-6 hidden gap-5 text-sm text-muted-foreground md:flex">
            {(["screens", "features", "stack", "faq"] as const).map((x) => (
              <a key={x} href={`#${x}`} className="hover:text-foreground">
                {t(`nav.${x}`)}
              </a>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-2">
            <div className="flex rounded-full border p-0.5 text-xs font-semibold">
              {(["en", "fa"] as const).map((x) => (
                <button key={x} type="button" onClick={() => router.replace(pathname, { locale: x })} aria-pressed={locale === x} className={cn("rounded-full px-2.5 py-1", locale === x ? "bg-foreground text-background" : "text-muted-foreground")}>
                  {x === "en" ? "EN" : "فا"}
                </button>
              ))}
            </div>
            <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={t("nav.theme")}>
              {theme === "dark" ? <Sun /> : <Moon />}
            </Button>
            <Button asChild className="hidden sm:inline-flex">
              <Link href="/dashboard">
                {t("cta.demo")}
                <ArrowRight className="rtl:-scale-x-100" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 -z-10 h-[38rem] bg-[radial-gradient(70%_60%_at_70%_0%,color-mix(in_oklab,var(--primary)_18%,transparent),transparent)]" />
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 pt-14 pb-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:pt-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-semibold text-muted-foreground">
              <Sparkles className="size-3.5 text-primary-ink" />
              {t("hero.eyebrow")}
            </p>
            <h1 className="mt-5 font-display text-5xl leading-[1.04] font-semibold tracking-tight text-balance md:text-6xl rtl:font-bold rtl:leading-[1.25]">{t("hero.title")}</h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">{t("hero.body")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-12 px-6 text-base">
                <Link href="/dashboard">
                  {t("cta.demo")}
                  <ArrowRight className="rtl:-scale-x-100" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base">
                <a href={site.purchaseUrl} target="_blank" rel="noreferrer">
                  {t("cta.get")}
                  <ExternalLink />
                </a>
              </Button>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
              {(["bilingual", "themes", "screens", "data"] as const).map((k) => (
                <li key={k} className="inline-flex items-center gap-1.5">
                  <Check className="size-4 text-success-ink" />
                  {t(`hero.points.${k}`)}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative">
            <SofrehSpread className="aspect-[4/3] rounded-[2rem] shadow-2xl" />
            <Float className="start-[-4%] top-[10%]" delay={0}>
              <p className="text-[11px] text-muted-foreground">{t("hero.cards.sales")}</p>
              <p className="text-xl font-semibold tabular-nums">$6,509</p>
              <p className="text-[11px] font-medium text-success-ink">▲ 12 %</p>
            </Float>
            <Float className="end-[-3%] top-[38%]" delay={0.6}>
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <span className="size-2 rounded-full bg-success" />
                {t("hero.cards.ready")}
              </p>
              <p className="text-[11px] text-muted-foreground">{t("hero.cards.readyBody")}</p>
            </Float>
            <Float className="start-[12%] bottom-[-5%]" delay={1.2}>
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <QrCode className="size-4 text-primary-ink" />
                {t("hero.cards.qr")}
              </p>
              <p className="text-[11px] text-muted-foreground">{t("hero.cards.qrBody")}</p>
            </Float>
          </div>
        </div>
      </section>

      <section className="border-y bg-card/60">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-4 px-5 py-6">
          <p className="font-display text-lg font-semibold rtl:font-bold">{t("look.title")}</p>
          <div className="flex flex-wrap gap-2">
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setUi({ preset: p.id as PresetId });
                  if (p.darkOnly) setTheme("dark");
                }}
                aria-pressed={preset === p.id}
                className={cn("flex items-center gap-2 rounded-full border py-1 ps-1 pe-3 text-sm transition-colors", preset === p.id ? "border-foreground/40 bg-muted font-semibold" : "hover:bg-muted")}
              >
                <span className="size-6 rounded-full" style={{ background: `linear-gradient(135deg, ${p.swatch} 0 55%, ${p.dark.background} 55% 100%)` }} />
                {p.name[fa ? "fa" : "en"]}
              </button>
            ))}
          </div>
          <div className="flex gap-1 rounded-full border p-0.5">
            {(
              [
                ["light", Sun],
                ["dark", Moon],
                ["system", Monitor],
              ] as const
            ).map(([m, Ico]) => (
              <button key={m} type="button" onClick={() => setTheme(m)} aria-pressed={(theme ?? "system") === m} aria-label={t(`look.${m}`)} className={cn("grid size-8 place-items-center rounded-full", (theme ?? "system") === m ? "bg-foreground text-background" : "text-muted-foreground")}>
                <Ico className="size-4" />
              </button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">{t("look.hint")}</p>
        </div>
      </section>

      <Section id="screens" title={t("screens.title")} body={t("screens.body")}>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="grid gap-5 sm:grid-cols-2">
            {GALLERY.map((g, i) => (
              <Link key={g.key} href={g.href} className={cn("group overflow-hidden rounded-2xl border bg-card shadow-xs transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-lg", i === 0 && "sm:col-span-2")}>
                <div className="overflow-hidden border-b">
                  <img src={`/screens/${fa && g.key === "dashboard" ? "dashboard-fa" : g.key}.webp`} alt={t(`screens.items.${g.key}.title`)} className="aspect-[16/10] w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]" loading={i < 2 ? "eager" : "lazy"} decoding="async" />
                </div>
                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="font-semibold">{t(`screens.items.${g.key}.title`)}</p>
                    <p className="text-xs text-muted-foreground">{t(`screens.items.${g.key}.body`)}</p>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
                </div>
              </Link>
            ))}
          </div>
          <Link href="/m/t-04" className="group sticky top-24 self-start">
            <div className="mx-auto w-[17rem] rounded-[2.6rem] border-[9px] border-[#1B1612] bg-[#1B1612] shadow-2xl">
              <img src="/screens/guest-menu.webp" alt={t("screens.items.guest.title")} className="aspect-[390/844] w-full rounded-[2rem] object-cover object-top" loading="lazy" decoding="async" />
            </div>
            <p className="mt-3 text-center font-semibold">{t("screens.items.guest.title")}</p>
            <p className="text-center text-xs text-muted-foreground">{t("screens.items.guest.body")}</p>
          </Link>
        </div>
      </Section>

      <section className="mx-auto max-w-7xl px-5">
        <KitchenPass className="aspect-[16/7] min-h-80 overflow-hidden rounded-[2rem] shadow-xl sm:aspect-[16/6]">
          <div className="absolute inset-x-0 top-[10%] mx-auto max-w-xl px-6 text-center text-white">
            <h2 className="font-display text-3xl font-semibold md:text-4xl rtl:font-bold">{t("multi.title")}</h2>
            <p className="mt-2 text-white/80">{t("multi.body")}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Button size="lg" onClick={openTrio} className="h-11">
                {t("multi.cta")}
              </Button>
              {(
                [
                  ["/pos", "pos"],
                  ["/kds", "kds"],
                  ["/display/board", "board"],
                ] as const
              ).map(([href, k]) => (
                <Button key={k} variant="secondary" size="lg" className="h-11 bg-white/15 text-white hover:bg-white/25" asChild>
                  <Link href={href} target="_blank">
                    {t(`multi.${k}`)}
                  </Link>
                </Button>
              ))}
            </div>
          </div>
        </KitchenPass>
      </section>

      <Section id="features" title={t("features.title")} body={t("features.body")}>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {FEATURES.map((f) => (
            <li key={f.key} className="rounded-2xl border bg-card p-5 shadow-xs">
              <span className="grid size-10 place-items-center rounded-xl bg-primary/15 text-primary-ink">
                <f.icon className="size-5" />
              </span>
              <p className="mt-4 font-semibold">{t(`features.items.${f.key}.title`)}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t(`features.items.${f.key}.body`)}</p>
            </li>
          ))}
        </ul>
      </Section>

      <section className="border-y bg-card/60">
        <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-5 py-10 md:grid-cols-4">
          {(["days", "orders", "photos", "tests"] as const).map((k) => (
            <div key={k}>
              <dt className="text-sm text-muted-foreground">{t(`numbers.${k}.label`)}</dt>
              <dd className="font-display text-4xl font-semibold tabular-nums rtl:font-bold">{t(`numbers.${k}.value`)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Section id="stack" title={t("stack.title")} body={t("stack.body")}>
        <ul className="flex flex-wrap gap-2">
          {STACK.map((s) => (
            <li key={s} className="rounded-full border bg-card px-3.5 py-1.5 text-sm font-medium" dir="ltr">
              {s}
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-2 text-sm">
          {(
            [
              ["/design-system", "designSystem"],
              ["/art", "art"],
              ["/errors", "errors"],
              ["/onboarding", "onboarding"],
            ] as const
          ).map(([href, k]) => (
            <Button key={k} variant="outline" size="sm" asChild>
              <Link href={href}>
                {t(`stack.links.${k}`)}
                <ArrowRight className="rtl:-scale-x-100" />
              </Link>
            </Button>
          ))}
        </div>
      </Section>

      <Section id="faq" title={t("faq.title")}>
        <Accordion type="single" collapsible className="max-w-3xl">
          {FAQ.map((q) => (
            <AccordionItem key={q} value={q}>
              <AccordionTrigger className="text-start text-base">{t(`faq.items.${q}.q`)}</AccordionTrigger>
              <AccordionContent className="text-muted-foreground">{t(`faq.items.${q}.a`)}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Section>

      <footer className="border-t">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-muted-foreground">
          <span className="flex items-center gap-2">
            <LogoMark size={24} />
            {t("footer", { year: "2026", version: site.version })}
          </span>
          <span className="flex gap-4">
            <Link href="/dashboard" className="hover:text-foreground">
              {t("cta.demo")}
            </Link>
            <a href={site.purchaseUrl} target="_blank" rel="noreferrer" className="hover:text-foreground">
              {t("cta.get")}
            </a>
          </span>
        </div>
      </footer>
    </div>
  );
}

function Section({ id, title, body, children }: { id: string; title: string; body?: string; children: ReactNode }) {
  return (
    <section id={id} className="mx-auto max-w-7xl scroll-mt-20 px-5 py-20">
      <h2 className="font-display text-3xl font-semibold tracking-tight md:text-4xl rtl:font-bold">{title}</h2>
      {body ? <p className="mt-3 max-w-2xl text-muted-foreground">{body}</p> : null}
      <div className="mt-10">{children}</div>
    </section>
  );
}

function Float({ className, delay, children }: { className: string; delay: number; children: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: [0, -6, 0] }} transition={{ opacity: { delay, duration: 0.5 }, y: { delay, duration: 5, repeat: Infinity, ease: "easeInOut" } }} className={cn("absolute rounded-2xl border bg-card/95 px-4 py-3 shadow-xl backdrop-blur", className)}>
      {children}
    </motion.div>
  );
}
