"use client";

import { ArrowLeft, CheckCircle2, Coffee, KeyRound, LogIn, LogOut, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Keypad } from "@/components/domain/keypad";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { Ready } from "@/components/domain/ready";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useFormat, useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { StaffMember } from "@/mock/types";
import type { PunchKind } from "@/store/actions/team";
import { useDb, useNow } from "@/store/hooks";
import { dayOf, dayRows, workedMs, type DayRow } from "./lib";
import { RoleBadge, useHours } from "./team-bits";
import { usePunch } from "./timeclock-view";

/** The wall tablet by the staff door: tap your face, enter your PIN, clock in or out. */
export function Kiosk() {
  return (
    <div className="relative flex min-h-dvh flex-col bg-[radial-gradient(120%_80%_at_50%_-10%,color-mix(in_oklab,var(--primary)_16%,var(--background)),var(--background)_60%)]">
      <Ready fallback={<Skeleton className="m-8 h-[70vh]" />}>
        <Screen />
      </Ready>
    </div>
  );
}

type Step = { kind: "pick" } | { kind: "pin"; who: StaffMember } | { kind: "act"; who: StaffMember } | { kind: "done"; who: StaffMember; did: PunchKind; at: number };

function Screen() {
  const t = useTranslations("team.kiosk");
  const fmt = useFormat();
  const l = useL();
  const now = useNow(1_000);
  const staff = useDb((d) => d.staff);
  const schedule = useDb((d) => d.schedule);
  const timeclock = useDb((d) => d.timeclock);
  const store = useDb((d) => d.settings.storeName);
  const today = dayOf(now);
  // A minute is enough for the list; the clock above ticks every second.
  const minute = Math.floor(now / 60_000) * 60_000;
  const rows = useMemo(() => {
    const scheduled = dayRows(staff, schedule, timeclock, today, minute);
    const seen = new Set(scheduled.map((r) => r.staff.id));
    const rest: DayRow[] = Object.values(staff)
      .filter((s) => s.status === "active" && !seen.has(s.id))
      .map((s) => ({ staff: s, state: "unscheduled", lateMin: 0, workedMs: 0 }));
    return [...scheduled.filter((r) => r.staff.status === "active"), ...rest];
  }, [staff, schedule, timeclock, today, minute]);
  const [step, setStep] = useState<Step>({ kind: "pick" });
  const onShift = rows.filter((r) => r.state === "working" || r.state === "on_break").length;

  useEffect(() => {
    if (step.kind !== "done") return;
    const id = window.setTimeout(() => setStep({ kind: "pick" }), 4200);
    return () => window.clearTimeout(id);
  }, [step]);

  return (
    <>
      <header className="flex items-center justify-between gap-4 px-6 pt-6 md:px-10">
        <div className="flex items-center gap-3">
          <LogoMark size={40} />
          <div>
            <p className="font-display text-xl font-semibold rtl:font-bold">{l.t(store)}</p>
            <p className="text-sm text-muted-foreground">{t("title")}</p>
          </div>
        </div>
        <div className="text-end">
          <p className="font-display text-4xl font-semibold tabular-nums md:text-5xl" suppressHydrationWarning>
            {fmt.time(now)}
          </p>
          <p className="text-sm text-muted-foreground">{fmt.date(now, "full")}</p>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center px-6 py-8 md:px-10">
        <AnimatePresence mode="wait">
          {step.kind === "pick" ? (
            <motion.section key="pick" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }} className="w-full max-w-5xl">
              <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
                <h1 className="font-display text-3xl font-semibold rtl:font-bold">{t("subtitle")}</h1>
                <span className="rounded-full bg-chip-success px-3 py-1 text-sm font-medium text-chip-success-foreground">{t("onShift", { count: fmt.integer(onShift) })}</span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {rows.map((r) => (
                  <Tile key={r.staff.id} row={r} onPick={() => setStep({ kind: "pin", who: r.staff })} />
                ))}
              </div>
            </motion.section>
          ) : step.kind === "pin" ? (
            <motion.section key="pin" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.2 }} className="w-full max-w-sm">
              <Pin who={step.who} onBack={() => setStep({ kind: "pick" })} onOk={() => setStep({ kind: "act", who: step.who })} />
            </motion.section>
          ) : step.kind === "act" ? (
            <motion.section key="act" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.2 }} className="w-full max-w-md">
              <Actions row={rows.find((r) => r.staff.id === step.who.id)} onBack={() => setStep({ kind: "pick" })} onDone={(did) => setStep({ kind: "done", who: step.who, did, at: Date.now() })} />
            </motion.section>
          ) : (
            <motion.section key="done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 22 }} className="w-full max-w-md text-center">
              <Done who={step.who} did={step.did} />
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      <footer className="flex justify-center pb-6">
        <Button variant="ghost" asChild>
          <Link href="/team/timeclock">
            <X />
            {t("exit")}
          </Link>
        </Button>
      </footer>
    </>
  );
}

function Tile({ row: r, onPick }: { row: DayRow; onPick: () => void }) {
  const t = useTranslations("team.kiosk");
  const fmt = useFormat();
  const l = useL();
  const role = useDb((d) => d.roles[r.staff.roleId]);
  const on = r.state === "working" || r.state === "on_break";
  return (
    <button
      type="button"
      onClick={onPick}
      className={cn(
        "flex items-center gap-3 rounded-2xl border bg-card/90 p-3.5 text-start shadow-xs backdrop-blur transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none active:scale-[0.98]",
        r.state === "unscheduled" && "opacity-70",
      )}
    >
      <span className="relative">
        <PersonAvatar name={r.staff.name} seed={r.staff.id} size="lg" />
        {on ? <span className={cn("absolute -end-0.5 -bottom-0.5 size-3.5 rounded-full ring-[3px] ring-card", r.state === "on_break" ? "bg-warning" : "bg-success")} /> : null}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{l.name(r.staff)}</span>
        <span className="block truncate text-xs text-muted-foreground tabular-nums">
          {r.state === "working" && r.entry
            ? t("state.in", { time: fmt.time(r.entry.clockIn) })
            : r.state === "on_break" && r.entry
              ? t("state.break", { time: fmt.time(r.entry.breaks.find((b) => !b.end)?.start ?? r.entry.clockIn) })
              : r.shift
                ? t("shift", { from: fmt.time(r.shift.start), to: fmt.time(r.shift.end) })
                : l.t(role?.name)}
        </span>
      </span>
    </button>
  );
}

function Pin({ who, onBack, onOk }: { who: StaffMember; onBack: () => void; onOk: () => void }) {
  const t = useTranslations("team.kiosk");
  const fmt = useFormat();
  const l = useL();
  const role = useDb((d) => d.roles[who.roleId]);
  const [pin, setPin] = useState("");
  const [shake, setShake] = useState(false);
  const enter = useCallback(
    (v: string) => {
      setPin(v);
      if (v.length < 4) return;
      if (v === who.pin) onOk();
      else {
        setShake(true);
        window.setTimeout(() => (setShake(false), setPin("")), 420);
      }
    },
    [who.pin, onOk],
  );
  const onDigit = useCallback((d: string) => enter((pin + d).slice(0, 4)), [enter, pin]);
  const onBackspace = useCallback(() => setPin((p) => p.slice(0, -1)), []);
  return (
    <div className="space-y-5 rounded-3xl border bg-card/95 p-6 shadow-lg backdrop-blur">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={onBack} aria-label={t("back")}>
          <ArrowLeft className="rtl:-scale-x-100" />
        </Button>
        <PersonAvatar name={who.name} seed={who.id} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{t("pin", { name: l.name(who) })}</p>
          <RoleBadge role={role} className="mt-0.5" />
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="grid size-9 place-items-center rounded-full bg-muted text-muted-foreground" tabIndex={0} aria-label={t("demoPin", { pin: fmt.digits(who.pin) })}>
              <KeyRound className="size-4" />
            </span>
          </TooltipTrigger>
          <TooltipContent>{t("demoPin", { pin: fmt.digits(who.pin) })}</TooltipContent>
        </Tooltip>
      </div>
      <div className={cn("flex justify-center gap-4 py-2", shake && "animate-shake")} aria-live="polite">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={cn("size-4 rounded-full border-2 border-foreground/30 transition-colors", pin.length > i && "border-foreground bg-foreground", shake && "border-destructive bg-destructive")} />
        ))}
      </div>
      {shake ? (
        <p className="text-center text-sm text-destructive-ink" role="alert">
          {t("wrong")}
        </p>
      ) : null}
      <Keypad onDigit={onDigit} onBackspace={onBackspace} size="lg" />
    </div>
  );
}

function Actions({ row, onBack, onDone }: { row?: DayRow; onBack: () => void; onDone: (k: PunchKind) => void }) {
  const t = useTranslations("team.kiosk");
  const ta = useTranslations("team.timeclock.actions");
  const fmt = useFormat();
  const l = useL();
  const hours = useHours();
  const punch = usePunch();
  const [busy, setBusy] = useState(false);
  if (!row) return null;
  const e = row.entry;
  const go = async (k: PunchKind) => {
    setBusy(true);
    await punch(row.staff.id, k);
    onDone(k);
  };
  const big = "h-20 w-full justify-start gap-4 rounded-2xl px-6 text-lg [&_svg]:size-6";
  return (
    <div className="space-y-5 rounded-3xl border bg-card/95 p-6 shadow-lg backdrop-blur">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={onBack} aria-label={t("back")}>
          <ArrowLeft className="rtl:-scale-x-100" />
        </Button>
        <PersonAvatar name={row.staff.name} seed={row.staff.id} size="lg" />
        <div className="min-w-0">
          <p className="font-display text-2xl font-semibold rtl:font-bold">{t("hello", { name: l.name(row.staff).split(" ")[0] })}</p>
          <p className="text-sm text-muted-foreground tabular-nums">
            {row.state === "working" && e ? t("state.in", { time: fmt.time(e.clockIn) }) : row.state === "on_break" && e ? t("state.break", { time: fmt.time(e.breaks.find((b) => !b.end)?.start ?? e.clockIn) }) : row.state === "done" && e ? t("state.done", { hours: hours(row.workedMs) }) : row.shift ? t("shift", { from: fmt.time(row.shift.start), to: fmt.time(row.shift.end) }) : t("noShift")}
          </p>
        </div>
      </div>
      <div className="grid gap-3">
        {row.state === "working" ? (
          <>
            <Button size="lg" variant="outline" className={big} disabled={busy} onClick={() => void go("break")}>
              <Coffee />
              {ta("break")}
            </Button>
            <Button size="lg" className={big} disabled={busy} onClick={() => void go("out")}>
              <LogOut />
              {ta("out")}
            </Button>
          </>
        ) : row.state === "on_break" ? (
          <>
            <Button size="lg" className={big} disabled={busy} onClick={() => void go("resume")}>
              <Coffee />
              {ta("resume")}
            </Button>
            <Button size="lg" variant="outline" className={big} disabled={busy} onClick={() => void go("out")}>
              <LogOut />
              {ta("out")}
            </Button>
          </>
        ) : (
          <Button size="lg" className={big} disabled={busy} onClick={() => void go("in")}>
            <LogIn />
            {ta("in")}
          </Button>
        )}
      </div>
    </div>
  );
}

function Done({ who, did }: { who: StaffMember; did: PunchKind }) {
  const t = useTranslations("team.kiosk");
  const fmt = useFormat();
  const l = useL();
  const hours = useHours();
  const timeclock = useDb((d) => d.timeclock);
  const e = Object.values(timeclock)
    .filter((x) => x.staffId === who.id)
    .sort((a, b) => Date.parse(b.clockIn) - Date.parse(a.clockIn))[0];
  const at = did === "in" ? e?.clockIn : did === "out" ? e?.clockOut : undefined;
  return (
    <div className="space-y-4 rounded-3xl border bg-card/95 p-8 shadow-lg backdrop-blur">
      <motion.span initial={{ scale: 0.4, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 300, damping: 14 }} className="mx-auto grid size-20 place-items-center rounded-full bg-chip-success text-chip-success-foreground">
        <CheckCircle2 className="size-10" />
      </motion.span>
      <p className="font-display text-2xl font-semibold rtl:font-bold">{l.name(who)}</p>
      <p className="text-lg">{did === "in" || did === "out" ? t(`confirm.${did}`, { time: at ? fmt.time(at) : "" }) : t(`confirm.${did}`)}</p>
      {did === "out" && e ? <p className="text-sm text-muted-foreground">{t("worked", { hours: hours(workedMs(e, Date.parse(e.clockOut ?? e.clockIn))) })}</p> : null}
      <p className="text-xs text-muted-foreground">{t("returning")}</p>
    </div>
  );
}
