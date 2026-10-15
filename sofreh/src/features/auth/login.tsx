"use client";

import { ArrowLeft, Eye, EyeOff, KeyRound, Loader2, Lock, LogIn, Sparkles, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useMemo, useState, type KeyboardEvent } from "react";
import { toast } from "sonner";
import { Keypad } from "@/components/domain/keypad";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { Ready } from "@/components/domain/ready";
import { DishPhoto } from "@/components/media/dish-image";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { site } from "@/config/site";
import { useFormat, useL } from "@/hooks/use-format";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { StaffMember } from "@/mock/types";
import { DEMO_USER_ID } from "@/mock/seed/people-data";
import { useDb, useNow } from "@/store/hooks";
import { useUi } from "@/store/ui";
import { AuthTitle } from "./auth-shell";

const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

/** Shows a warning while Caps Lock is on in a password field. */
function useCaps() {
  const [caps, setCaps] = useState(false);
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => setCaps(e.getModifierState?.("CapsLock") ?? false);
  return { caps, onKey };
}

export function LoginForm() {
  const t = useTranslations("auth.login");
  const router = useRouter();
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { caps, onKey } = useCaps();
  const demo = site.demo.credentials;

  const submit = async () => {
    setError(null);
    if (!id.trim() || !password) {
      setError(t("errors.missing"));
      return;
    }
    setBusy(true);
    await wait(700);
    const known = id.trim().toLowerCase() === demo.email || id.replace(/\D/g, "").endsWith("4431234");
    if (!known || password !== demo.password) {
      setBusy(false);
      setError(t("errors.wrong"));
      return;
    }
    toast.success(t("welcome"));
    router.push("/dashboard");
  };

  return (
    <>
      <AuthTitle title={t("title")} body={t("body")} />
      <button
        type="button"
        onClick={() => {
          setId(demo.email);
          setPassword(demo.password);
          setError(null);
        }}
        className="mb-5 flex w-full items-center gap-3 rounded-2xl border border-dashed border-primary/50 bg-accent/40 px-4 py-3 text-start text-sm transition-colors hover:bg-accent"
      >
        <Sparkles className="size-4 shrink-0 text-primary-ink" />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{t("demo")}</span>
          <span className="block truncate font-mono text-xs text-muted-foreground" dir="ltr">
            {demo.email} · {demo.password}
          </span>
        </span>
      </button>
      <form
        className="space-y-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="lg-id">{t("id")}</Label>
          <Input id="lg-id" autoComplete="username" dir="ltr" value={id} onChange={(e) => setId(e.target.value)} placeholder={t("idPlaceholder")} className="h-11" aria-invalid={!!error} />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="lg-pw">{t("password")}</Label>
            <Link href="/forgot-password" className="text-xs font-medium text-primary-ink hover:underline">
              {t("forgot")}
            </Link>
          </div>
          <div className="relative">
            <Input id="lg-pw" type={show ? "text" : "password"} autoComplete="current-password" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} onKeyUp={onKey} onKeyDown={onKey} className="h-11 pe-11" aria-invalid={!!error} />
            <button type="button" onClick={() => setShow((x) => !x)} className="absolute end-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-muted" aria-label={show ? t("hide") : t("show")}>
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {caps ? (
            <p className="flex items-center gap-1.5 text-xs text-warning-ink">
              <TriangleAlert className="size-3.5" />
              {t("caps")}
            </p>
          ) : null}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={remember} onCheckedChange={(v) => setRemember(v === true)} />
          {t("remember")}
        </label>
        {error ? (
          <p className="flex items-start gap-2 rounded-xl bg-chip-danger px-3 py-2.5 text-sm text-chip-danger-foreground" role="alert">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            {error}
          </p>
        ) : null}
        <Button type="submit" className="h-11 w-full" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" /> : <LogIn />}
          {busy ? t("signingIn") : t("submit")}
        </Button>
      </form>
      <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        {t("or")}
        <span className="h-px flex-1 bg-border" />
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button variant="outline" className="h-11" onClick={() => toast(t("googleDemo"))}>
          <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
            <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.2 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12S6.6 21.8 12 21.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z" />
          </svg>
          {t("google")}
        </Button>
        <Button variant="outline" className="h-11" asChild>
          <Link href="/pin">
            <KeyRound />
            {t("pin")}
          </Link>
        </Button>
      </div>
      <p className="mt-8 text-center text-sm text-muted-foreground">
        {t("new")}{" "}
        <Link href="/register" className="font-semibold text-primary-ink hover:underline">
          {t("register")}
        </Link>
      </p>
    </>
  );
}

/** PIN sign-in for staff: face → 4 digits → the role's landing page. */
export function PinLogin() {
  return (
    <Ready fallback={<Skeleton className="h-96 w-full" />}>
      <PinBody />
    </Ready>
  );
}

function PinBody() {
  const t = useTranslations("auth.pin");
  const l = useL();
  const router = useRouter();
  const staff = useDb((d) => d.staff);
  const roles = useDb((d) => d.roles);
  const timeclock = useDb((d) => d.timeclock);
  const setUi = useUi((s) => s.set);
  const people = useMemo(() => {
    const on = new Set(Object.values(timeclock).filter((e) => !e.clockOut).map((e) => e.staffId));
    return Object.values(staff)
      .filter((s) => s.status === "active")
      .sort((a, b) => Number(on.has(b.id)) - Number(on.has(a.id)) || a.name.localeCompare(b.name))
      .map((s) => ({ s, on: on.has(s.id) }));
  }, [staff, timeclock]);
  const [who, setWho] = useState<StaffMember | null>(null);
  return who ? (
    <PinPad
      who={who}
      onBack={() => setWho(null)}
      onOk={() => {
        const role = roles[who.roleId];
        // The demo always runs as Sara; signing in as someone else shows the app through their role.
        setUi({ viewAs: who.id === DEMO_USER_ID ? null : who.roleId, staffId: who.id });
        toast.success(t("welcome", { name: l.name(who).split(" ")[0], role: l.t(role?.name) }));
        router.push(role?.landing ?? "/dashboard");
      }}
    />
  ) : (
    <>
      <AuthTitle title={t("title")} body={t("body")}>
        <Link href="/login" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4 rtl:-scale-x-100" />
          {t("back")}
        </Link>
      </AuthTitle>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {people.map(({ s, on }) => (
          <button key={s.id} type="button" onClick={() => setWho(s)} className={cn("flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-center transition-colors hover:bg-muted", !on && "opacity-65")}>
            <span className="relative">
              <PersonAvatar name={s.name} seed={s.id} size="lg" />
              {on ? <span className="absolute -end-0.5 -bottom-0.5 size-3 rounded-full bg-success ring-2 ring-background" /> : null}
            </span>
            <span className="line-clamp-1 text-[0.8125rem] font-medium">{l.name(s).split(" ")[0]}</span>
            <span className="text-[10.5px] text-muted-foreground">{l.t(roles[s.roleId]?.name)}</span>
          </button>
        ))}
      </div>
      <p className="mt-4 text-center text-xs text-muted-foreground">{t("landing")}</p>
    </>
  );
}

function PinPad({ who, onBack, onOk, title }: { who: StaffMember; onBack?: () => void; onOk: () => void; title?: string }) {
  const t = useTranslations("auth.pin");
  const l = useL();
  const fmt = useFormat();
  const [pin, setPin] = useState("");
  const [shake, setShake] = useState(false);
  const enter = useCallback(
    (v: string) => {
      setPin(v);
      if (v.length < 4) return;
      if (v === who.pin) onOk();
      else {
        setShake(true);
        window.setTimeout(() => {
          setShake(false);
          setPin("");
        }, 420);
      }
    },
    [who.pin, onOk],
  );
  const onDigit = useCallback((d: string) => enter((pin + d).slice(0, 4)), [enter, pin]);
  const onBackspace = useCallback(() => setPin((p) => p.slice(0, -1)), []);
  return (
    <div className="mx-auto w-full max-w-xs">
      {onBack ? (
        <button type="button" onClick={onBack} className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4 rtl:-scale-x-100" />
          {t("others")}
        </button>
      ) : null}
      <div className="flex flex-col items-center text-center">
        <PersonAvatar name={who.name} seed={who.id} size="xl" className="size-20 text-2xl" />
        <p className="mt-3 font-display text-2xl font-semibold rtl:font-bold">{title ?? l.name(who)}</p>
        <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
          <KeyRound className="size-3" />
          {t("demoPin", { pin: fmt.digits(who.pin) })}
        </p>
      </div>
      <div className={cn("my-6 flex justify-center gap-4", shake && "animate-shake")} aria-live="polite">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={cn("size-4 rounded-full border-2 border-foreground/30 transition-colors", pin.length > i && "border-foreground bg-foreground", shake && "border-destructive bg-destructive")} />
        ))}
      </div>
      {shake ? (
        <p className="-mt-3 mb-3 text-center text-sm text-destructive-ink" role="alert">
          {t("wrong")}
        </p>
      ) : null}
      <Keypad onDigit={onDigit} onBackspace={onBackspace} size="lg" />
    </div>
  );
}

/** The lock screen: the clock, Sara's face, her PIN (or the password) to come back. */
export function LockScreen({ next }: { next?: string }) {
  return (
    <Ready fallback={<Skeleton className="h-dvh w-full rounded-none" />}>
      <LockBody next={next} />
    </Ready>
  );
}

function LockBody({ next }: { next?: string }) {
  const t = useTranslations("auth.lock");
  const fmt = useFormat();
  const router = useRouter();
  const now = useNow(1_000);
  const me = useDb((d) => d.staff[DEMO_USER_ID]);
  const cover = useDb((d) => d.settings.guestMenu.cover);
  const [mode, setMode] = useState<"pin" | "password">("pin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const unlock = () => router.push(next && next.startsWith("/") ? next : "/dashboard");
  return (
    <div className="relative isolate grid min-h-dvh place-items-center overflow-hidden px-6 py-10 text-white">
      <DishPhoto itemId={cover} className="absolute inset-0 -z-20 size-full scale-110 object-cover blur-2xl" sizes="100vw" eager />
      <div className="absolute inset-0 -z-10 bg-[#120D0A]/70" />
      <div className="absolute top-10 text-center">
        <p className="font-display text-6xl font-semibold tabular-nums" suppressHydrationWarning>
          {fmt.time(now)}
        </p>
        <p className="mt-1 text-white/75">{fmt.date(now, "full")}</p>
      </div>
      <div className="mt-24 w-full max-w-sm rounded-3xl border border-white/15 bg-white/10 p-6 text-foreground shadow-2xl backdrop-blur-2xl">
        <div className="rounded-2xl bg-background p-5">
          <p className="mb-4 flex items-center justify-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            <Lock className="size-3.5" />
            {t("locked")}
          </p>
          {mode === "pin" && me ? (
            <PinPad who={me} onOk={unlock} />
          ) : (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (password === site.demo.credentials.password) unlock();
                else setError(true);
              }}
            >
              <Input type="password" autoFocus dir="ltr" value={password} onChange={(e) => {
                  setPassword(e.target.value);
                  setError(false);
                }} placeholder={t("password")} aria-invalid={error} className="h-11" />
              {error ? <p className="text-sm text-destructive-ink">{t("wrong")}</p> : null}
              <Button type="submit" className="h-11 w-full">
                {t("unlock")}
              </Button>
            </form>
          )}
          <div className="mt-4 flex items-center justify-between text-xs">
            <button type="button" className="text-muted-foreground hover:text-foreground" onClick={() => setMode(mode === "pin" ? "password" : "pin")}>
              {mode === "pin" ? t("usePassword") : t("usePin")}
            </button>
            <Link href="/login" className="text-muted-foreground hover:text-foreground">
              {t("switch")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
