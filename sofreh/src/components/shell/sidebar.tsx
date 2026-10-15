"use client";

import { Check, ChevronsUpDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";
import { toast } from "sonner";
import { Logo, LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useFormat, useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useDb, useNow, useReady } from "@/store/hooks";
import { openShift, shiftSummary } from "@/store/selectors-finance";
import { isToday } from "@/store/selectors";
import { SidebarNav } from "./sidebar-nav";

export function SidebarContent({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const locale = useLocale();
  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-16 shrink-0 items-center", collapsed ? "justify-center" : "px-5")}>
        <Link href="/dashboard" className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sidebar-primary/70" onClick={onNavigate}>
          {collapsed ? <LogoMark size={30} title="Sofreh" /> : <Logo locale={locale} size={30} wordClassName="text-sidebar-foreground" />}
        </Link>
      </div>
      <div className={cn("shrink-0 pb-2", collapsed ? "px-3" : "px-3")}>
        <BranchSwitcher collapsed={collapsed} />
      </div>
      <ScrollArea className="min-h-0 flex-1 [&_[data-slot=scroll-area-scrollbar]]:opacity-40">
        <SidebarNav collapsed={collapsed} onNavigate={onNavigate} />
      </ScrollArea>
      <div className="shrink-0 border-t border-sidebar-border p-3">
        <ShiftCard collapsed={collapsed} />
      </div>
    </div>
  );
}

function BranchSwitcher({ collapsed }: { collapsed: boolean }) {
  const t = useTranslations("shell.branch");
  const l = useL();
  const fmt = useFormat();
  const ready = useReady();
  const now = useNow(30000);
  const branches = useDb((d) => d.branches);
  const orders = useDb((d) => d.orders);
  const salesToday = useMemo(() => {
    if (!ready || !now) return 0;
    let sum = 0;
    for (const o of Object.values(orders)) if (o.status === "completed" && o.closedAt && isToday(o.closedAt, now)) sum += o.totals.total;
    return sum;
  }, [orders, now, ready]);
  if (!ready) return <Skeleton className="h-12 w-full rounded-lg bg-sidebar-accent" />;
  const list = Object.values(branches);
  const current = list[0];
  const trigger = (
    <button
      type="button"
      className={cn(
        "flex w-full items-center gap-3 rounded-lg border border-sidebar-border bg-sidebar-accent/60 text-start outline-none transition-colors hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-primary/70",
        collapsed ? "justify-center p-1.5" : "px-2.5 py-2",
      )}
      aria-label={t("switch")}
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-md bg-[#2A1F14] font-display text-sm font-semibold text-sidebar-primary ring-1 ring-sidebar-border">G</span>
      {!collapsed ? (
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[0.8125rem] font-medium text-sidebar-foreground">{l.t(current.name)}</span>
          <span className="flex items-center gap-1.5 text-[11px] text-sidebar-muted">
            <span className="size-1.5 rounded-full bg-success" />
            <span className="truncate tabular-nums">{t("salesToday", { amount: fmt.money(salesToday, { compact: true }) })}</span>
          </span>
        </span>
      ) : null}
      {!collapsed ? <ChevronsUpDown className="size-4 text-sidebar-muted" /> : null}
    </button>
  );
  return (
    <Popover>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent align="start" side={collapsed ? (l.fa ? "left" : "right") : "bottom"} className="w-72 p-1.5">
        <p className="px-2 pt-1.5 pb-2 text-xs font-medium text-muted-foreground">{t("label")}</p>
        {list.map((b, i) => (
          <button
            key={b.id}
            type="button"
            onClick={() => (i === 0 ? undefined : toast(t("switched", { name: l.t(b.name) })))}
            className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-start hover:bg-muted"
          >
            <span className="grid size-8 place-items-center rounded-md bg-accent font-display text-sm font-semibold text-accent-foreground">{l.t(b.name).split("·")[1]?.trim()[0] ?? "G"}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{l.t(b.name)}</span>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className={cn("size-1.5 rounded-full", b.open ? "bg-success" : "bg-muted-foreground/50")} />
                {b.open ? t("open") : t("closed")}
                {i === 0 ? <span className="tabular-nums">· {fmt.money(salesToday, { compact: true })}</span> : null}
              </span>
            </span>
            {i === 0 ? <Check className="size-4 text-primary-ink" /> : null}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}

function ShiftCard({ collapsed }: { collapsed: boolean }) {
  const t = useTranslations("shell.shift");
  const fmt = useFormat();
  const l = useL();
  const ready = useReady();
  const shifts = useDb((d) => d.shifts);
  const payments = useDb((d) => d.payments);
  const staff = useDb((d) => d.staff);
  const summary = useMemo(() => {
    if (!ready) return null;
    const shift = openShift(shifts, "reg-1");
    return shift ? shiftSummary(shift, payments) : null;
  }, [ready, shifts, payments]);
  const opener = summary ? staff[summary.shift.openedBy] : undefined;
  if (!ready) return <Skeleton className="h-20 w-full rounded-lg bg-sidebar-accent" />;
  if (!summary) return collapsed ? null : <p className="px-1 text-xs text-sidebar-muted">{t("noShift")}</p>;
  const ratio = Math.min(1, summary.expected / Math.max(1, summary.expected + summary.float));
  if (collapsed) {
    return (
      <Link href="/finance/shifts" className="mx-auto grid size-10 place-items-center rounded-full" aria-label={`${t("expected")} ${fmt.money(summary.expected)}`}>
        <svg viewBox="0 0 36 36" className="size-9 -rotate-90">
          <circle cx="18" cy="18" r="15" fill="none" stroke="var(--sidebar-border)" strokeWidth="3" />
          <circle cx="18" cy="18" r="15" fill="none" stroke="var(--sidebar-primary)" strokeWidth="3" strokeDasharray={`${ratio * 94.2} 94.2`} strokeLinecap="round" />
        </svg>
      </Link>
    );
  }
  return (
    <div className="rounded-lg bg-sidebar-accent/70 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-sidebar-foreground">{t("title")}</span>
        <span className="flex items-center gap-1 text-[11px] text-success-ink dark:text-success">
          <span className="size-1.5 animate-pulse rounded-full bg-success" />
          {fmt.time(summary.shift.openedAt)}
        </span>
      </div>
      <p className="mt-0.5 truncate text-[11px] text-sidebar-muted">{t("openedBy", { name: l.name(opener), time: fmt.time(summary.shift.openedAt) })}</p>
      <div className="mt-2.5 flex items-end justify-between gap-2">
        <div>
          <p className="text-[11px] text-sidebar-muted">{t("expected")}</p>
          <p className="font-display text-lg leading-tight font-semibold text-sidebar-foreground tabular-nums">{fmt.money(summary.expected)}</p>
        </div>
        <Button asChild size="xs" variant="ghost" className="h-7 border border-sidebar-border px-2 text-sidebar-foreground hover:bg-sidebar-border hover:text-sidebar-foreground">
          <Link href="/finance/shifts?close=1">{t("close")}</Link>
        </Button>
      </div>
    </div>
  );
}
