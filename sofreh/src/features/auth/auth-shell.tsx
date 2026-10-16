"use client";

import { Globe2, Languages, Printer, Zap } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";
import { BrandName, LogoMark } from "@/components/brand/logo";
import { AuthInterior } from "@/components/media/brand-scene";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const HIGHLIGHTS = [
  { key: "speed", icon: Zap },
  { key: "languages", icon: Languages },
  { key: "offline", icon: Globe2 },
  { key: "print", icon: Printer },
] as const;

/** Form on one side (max 420 px), the photo panel with rotating product highlights on the other; a banner on phones. */
export function AuthShell({ children, wide }: { children: ReactNode; wide?: boolean }) {
  const t = useTranslations("auth.shell");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setI((x) => (x + 1) % HIGHLIGHTS.length), 4800);
    return () => window.clearInterval(id);
  }, []);
  const h = HIGHLIGHTS[i];
  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="relative flex flex-col">
        <AuthInterior className="h-40 lg:hidden" />
        <header className="flex items-center justify-between px-6 pt-6 lg:px-10">
          <Link href="/" className="flex items-center gap-2 font-display text-xl font-semibold rtl:font-bold">
            <LogoMark size={32} />
            <BrandName />
          </Link>
          <div className="flex rounded-full border p-0.5 text-xs font-semibold">
            {(["en", "fa"] as const).map((x) => (
              <button key={x} type="button" onClick={() => router.replace(pathname, { locale: x })} aria-pressed={locale === x} className={cn("rounded-full px-3 py-1", locale === x ? "bg-foreground text-background" : "text-muted-foreground")}>
                {x === "en" ? "EN" : "فا"}
              </button>
            ))}
          </div>
        </header>
        <main className="flex flex-1 items-center justify-center px-6 py-10">
          <div className={cn("w-full", wide ? "max-w-[30rem]" : "max-w-[26.25rem]")}>{children}</div>
        </main>
        <footer className="px-6 pb-6 text-center text-xs text-muted-foreground lg:px-10 lg:text-start">{t("footer")}</footer>
      </div>
      <AuthInterior className="sticky top-0 hidden h-dvh lg:block">
        <div className="absolute inset-x-[8%] bottom-[8%]">
          <div className="max-w-md overflow-hidden rounded-3xl border border-white/20 bg-white/12 p-6 text-white shadow-2xl backdrop-blur-xl">
            <AnimatePresence mode="wait">
              <motion.div key={h.key} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35 }}>
                <span className="grid size-10 place-items-center rounded-xl bg-[#F2AE45] text-[#2C1D15]">
                  <h.icon className="size-5" />
                </span>
                <p className="mt-4 font-display text-2xl leading-snug font-semibold rtl:font-bold">{t(`highlights.${h.key}.title`)}</p>
                <p className="mt-1.5 text-sm text-white/80">{t(`highlights.${h.key}.body`)}</p>
              </motion.div>
            </AnimatePresence>
            <div className="mt-5 flex gap-1.5">
              {HIGHLIGHTS.map((x, k) => (
                <button key={x.key} type="button" onClick={() => setI(k)} aria-label={t(`highlights.${x.key}.title`)} className={cn("h-1.5 rounded-full transition-all", k === i ? "w-6 bg-white" : "w-1.5 bg-white/40")} />
              ))}
            </div>
          </div>
        </div>
      </AuthInterior>
    </div>
  );
}

/** Title block used by every auth form. */
export function AuthTitle({ title, body, children }: { title: ReactNode; body?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-7">
      {children}
      <h1 className="font-display text-3xl leading-tight font-semibold rtl:font-bold">{title}</h1>
      {body ? <p className="mt-2 text-muted-foreground">{body}</p> : null}
    </div>
  );
}

/** Password strength: five rules, a score 0–4 and the meter. */
export const passwordRules = [
  { key: "length", test: (p: string) => p.length >= 8 },
  { key: "case", test: (p: string) => /[a-z]/.test(p) && /[A-Z]/.test(p) },
  { key: "number", test: (p: string) => /\d/.test(p) },
  { key: "symbol", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
] as const;

export function strength(p: string) {
  return passwordRules.filter((r) => r.test(p)).length;
}

export function StrengthMeter({ value }: { value: string }) {
  const t = useTranslations("auth.password");
  const s = strength(value);
  const tone = s <= 1 ? "bg-destructive" : s === 2 ? "bg-warning" : s === 3 ? "bg-chart-2" : "bg-success";
  return (
    <div className="space-y-2" aria-live="polite">
      <div className="flex gap-1">
        {[0, 1, 2, 3].map((k) => (
          <span key={k} className={cn("h-1.5 flex-1 rounded-full transition-colors", value && k < s ? tone : "bg-muted")} />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{value ? t(`level.${Math.max(0, s - 1)}` as "level.0") : t("hint")}</p>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        {passwordRules.map((r) => (
          <li key={r.key} className={cn("flex items-center gap-1.5", r.test(value) ? "text-success-ink" : "text-muted-foreground")}>
            <span className={cn("size-1.5 rounded-full", r.test(value) ? "bg-success" : "bg-border")} />
            {t(`rules.${r.key}`)}
          </li>
        ))}
      </ul>
    </div>
  );
}
