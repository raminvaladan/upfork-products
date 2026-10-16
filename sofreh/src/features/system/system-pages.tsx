"use client";

import { ArrowLeft, CalendarDays, ChefHat, Home, LayoutDashboard, RefreshCw, Search, Store, UtensilsCrossed, Wifi, WifiOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";
import { BrandName, GirihPattern, LogoMark } from "@/components/brand/logo";
import { Illustration, type IllustrationName } from "@/components/media/illustration";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** The frame every system page shares: the pattern, the mark, an illustration, a code chip, the words and actions. */
export function SystemPage({ illustration, code, title, body, children, inline, footer }: { illustration: IllustrationName; code?: string; title: ReactNode; body: ReactNode; children?: ReactNode; inline?: boolean; footer?: ReactNode }) {
  return (
    <div className={cn("relative isolate grid place-items-center overflow-hidden px-6 text-center", inline ? "min-h-[32rem] rounded-2xl border bg-card py-12" : "min-h-dvh bg-background py-16")}>
      <GirihPattern className="absolute inset-0 -z-10 text-primary" opacity={0.06} id={`sys-${illustration}`} />
      <div className="absolute inset-x-0 top-0 -z-10 h-72 bg-[radial-gradient(60%_100%_at_50%_0%,color-mix(in_oklab,var(--primary)_14%,transparent),transparent)]" />
      {!inline ? (
        <Link href="/dashboard" className="absolute start-6 top-6 flex items-center gap-2 font-display text-lg font-semibold rtl:font-bold">
          <LogoMark size={30} />
          <BrandName />
        </Link>
      ) : null}
      <div className="flex max-w-lg flex-col items-center">
        <Illustration name={illustration} size={inline ? 170 : 210} />
        {code ? <span className="mt-2 rounded-full bg-muted px-3 py-1 font-mono text-xs font-semibold text-muted-foreground">{code}</span> : null}
        <h1 className="mt-4 font-display text-3xl leading-tight font-semibold text-balance md:text-4xl rtl:font-bold">{title}</h1>
        <p className="mt-3 text-balance text-muted-foreground">{body}</p>
        {children ? <div className="mt-7 flex w-full flex-col items-center gap-4">{children}</div> : null}
        {footer ? <div className="mt-8 text-xs text-muted-foreground">{footer}</div> : null}
      </div>
    </div>
  );
}

const LINKS = [
  { key: "dashboard", href: "/dashboard", icon: LayoutDashboard },
  { key: "pos", href: "/pos", icon: Store },
  { key: "menu", href: "/menu/items", icon: UtensilsCrossed },
  { key: "kitchen", href: "/kds", icon: ChefHat },
  { key: "reservations", href: "/reservations", icon: CalendarDays },
] as const;

export function NotFoundView({ inline }: { inline?: boolean }) {
  const t = useTranslations("system.notFound");
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <SystemPage inline={inline} illustration="empty-plate" code="404" title={t("title")} body={t("body")}>
      <form
        className="relative w-full max-w-sm"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) router.push(`/menu/items?q=${encodeURIComponent(q.trim())}`);
        }}
      >
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className="h-11 rounded-full ps-9" aria-label={t("search")} />
      </form>
      <div className="flex flex-wrap justify-center gap-2">
        {LINKS.map((x) => (
          <Button key={x.key} variant="outline" size="sm" asChild className="rounded-full">
            <Link href={x.href}>
              <x.icon />
              {t(`links.${x.key}`)}
            </Link>
          </Button>
        ))}
      </div>
    </SystemPage>
  );
}

export function ServerErrorView({ inline, reset, digest }: { inline?: boolean; reset?: () => void; digest?: string }) {
  const t = useTranslations("system.serverError");
  return (
    <SystemPage inline={inline} illustration="stove" code="500" title={t("title")} body={t("body")} footer={digest ? t("reference", { id: digest }) : t("status")}>
      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={() => (reset ? reset() : window.location.reload())}>
          <RefreshCw />
          {t("retry")}
        </Button>
        <Button variant="outline" asChild>
          <Link href="/dashboard">
            <Home />
            {t("home")}
          </Link>
        </Button>
      </div>
    </SystemPage>
  );
}

/** A route segment failed: the rest of the app keeps working. */
export function SegmentErrorView({ reset, digest }: { reset: () => void; digest?: string }) {
  const t = useTranslations("system.segmentError");
  return (
    <div className="mx-auto grid max-w-md place-items-center py-16 text-center" role="alert">
      <Illustration name="stove" size={150} />
      <h2 className="mt-3 font-display text-2xl font-semibold rtl:font-bold">{t("title")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t("body")}</p>
      <div className="mt-5 flex gap-2">
        <Button onClick={reset}>
          <RefreshCw />
          {t("retry")}
        </Button>
        <Button variant="ghost" onClick={() => history.back()}>
          <ArrowLeft className="rtl:-scale-x-100" />
          {t("back")}
        </Button>
      </div>
      {digest ? <p className="mt-4 font-mono text-[11px] text-muted-foreground">{digest}</p> : null}
    </div>
  );
}

export function MaintenanceView({ inline }: { inline?: boolean }) {
  const t = useTranslations("system.maintenance");
  return (
    <SystemPage inline={inline} illustration="closed-sign" title={t("title")} body={t("body")} footer={t("footer")}>
      <div className="grid w-full max-w-sm gap-2 rounded-2xl border bg-card p-4 text-start text-sm shadow-xs">
        {(["pos", "kds", "guest"] as const).map((k) => (
          <p key={k} className="flex items-center justify-between gap-3">
            <span>{t(`status.${k}`)}</span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success-ink">
              <span className="size-2 rounded-full bg-success" />
              {t("working")}
            </span>
          </p>
        ))}
        <p className="flex items-center justify-between gap-3">
          <span>{t("status.office")}</span>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-warning-ink">
            <span className="size-2 animate-pulse rounded-full bg-warning" />
            {t("updating")}
          </span>
        </p>
      </div>
    </SystemPage>
  );
}

export function OfflineView({ inline }: { inline?: boolean }) {
  const t = useTranslations("system.offline");
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  return (
    <SystemPage inline={inline} illustration="unplugged" title={t("title")} body={t("body")}>
      <ul className="grid w-full max-w-sm gap-2 text-start text-sm">
        {(["orders", "kitchen", "sync"] as const).map((k) => (
          <li key={k} className="flex gap-2 rounded-xl border bg-card px-3 py-2.5">
            <span className="mt-0.5 size-1.5 shrink-0 translate-y-1 rounded-full bg-primary" />
            {t(`tips.${k}`)}
          </li>
        ))}
      </ul>
      <Button onClick={() => window.location.reload()} variant={online ? "default" : "outline"}>
        {online ? <Wifi /> : <WifiOff />}
        {online ? t("back") : t("retry")}
      </Button>
    </SystemPage>
  );
}

export function ComingSoonView({ inline }: { inline?: boolean }) {
  const t = useTranslations("system.comingSoon");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  return (
    <SystemPage inline={inline} illustration="calendar-bell" title={t("title")} body={t("body")}>
      {sent ? (
        <p className="rounded-full bg-chip-success px-4 py-2 text-sm font-medium text-chip-success-foreground">{t("thanks")}</p>
      ) : (
        <form
          className="flex w-full max-w-sm gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (/^\S+@\S+\.\S+$/.test(email)) setSent(true);
          }}
        >
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("email")} aria-label={t("email")} className="h-11 rounded-full" dir="ltr" />
          <Button type="submit" className="h-11 rounded-full px-5">
            {t("notify")}
          </Button>
        </form>
      )}
    </SystemPage>
  );
}
