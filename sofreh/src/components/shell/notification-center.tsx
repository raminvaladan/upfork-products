"use client";

import { Bell, Check, CheckCheck, Settings2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useFormat, useL } from "@/hooks/use-format";
import { Link, useRouter } from "@/i18n/navigation";
import { dateKey } from "@/lib/time";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { AppNotification } from "@/mock/types";
import { useDb, useNow, useReady } from "@/store/hooks";
import { kindIcon, runNotificationAction, toneClass } from "./notification-actions";

const tabs = ["all", "orders", "reservations", "inventory", "team"] as const;

export function NotificationBell() {
  const t = useTranslations("shell.notifications");
  const fmt = useFormat();
  const ready = useReady();
  const notifications = useDb((d) => d.notifications);
  const unread = useMemo(() => (ready ? Object.values(notifications).filter((n) => !n.read).length : 0), [notifications, ready]);
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={`${t("title")}${unread ? ` (${unread})` : ""}`}>
          {/* The count sits on the bell's top corner, so the bell itself stays visible. */}
          <span className="relative">
            <Bell className="size-[18px]" />
            {unread ? (
              <span dir="ltr" className="absolute -top-2 start-[58%] grid h-[15px] min-w-[15px] place-items-center rounded-full bg-destructive px-[3px] text-[9.5px] leading-none font-semibold text-destructive-foreground tabular-nums ring-2 ring-background">
                {fmt.digits(unread > 9 ? "9+" : String(unread))}
              </span>
            ) : null}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(420px,calc(100vw-1rem))] p-0">
        <NotificationList compact onNavigate={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

export function NotificationList({ compact, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const t = useTranslations("shell.notifications");
  const tc = useTranslations("data.notificationCategory");
  const tt = useTranslations("common.time");
  const fmt = useFormat();
  const l = useL();
  const router = useRouter();
  const now = useNow(15000);
  const ready = useReady();
  const notifications = useDb((d) => d.notifications);
  const [tab, setTab] = useState<(typeof tabs)[number]>("all");

  const list = useMemo(() => (ready ? Object.values(notifications).sort((a, b) => b.at.localeCompare(a.at)) : []), [notifications, ready]);
  const filtered = list.filter((n) => tab === "all" || n.category === tab);
  const unread = list.filter((n) => !n.read).length;
  const groups = useMemo(() => {
    const today = now ? dateKey(now) : "";
    const yesterday = now ? dateKey(now - 86_400_000) : "";
    const g: Record<"today" | "yesterday" | "earlier", AppNotification[]> = { today: [], yesterday: [], earlier: [] };
    for (const n of filtered) {
      const k = dateKey(new Date(n.at));
      (k === today ? g.today : k === yesterday ? g.yesterday : g.earlier).push(n);
    }
    return g;
  }, [filtered, now]);

  const open = (n: AppNotification) => {
    if (!n.read) void api.notifications.markRead([n.id]);
    if (n.link) {
      router.push(n.link);
      onNavigate?.();
    }
  };

  return (
    <div className={cn("flex flex-col", compact && "max-h-[min(640px,80vh)]")}>
      <div className="flex items-center justify-between gap-3 px-4 pt-3.5 pb-2">
        <div>
          <p className="font-semibold">{t("title")}</p>
          <p className="text-xs text-muted-foreground tabular-nums">{t("unread", { count: fmt.integer(unread) })}</p>
        </div>
        <Button size="xs" variant="ghost" onClick={() => void api.notifications.markAllRead()} disabled={!unread}>
          <CheckCheck />
          {t("markAllRead")}
        </Button>
      </div>
      <div role="tablist" className="flex gap-1 overflow-x-auto border-b px-3 pb-2 no-scrollbar">
        {tabs.map((k) => {
          const count = list.filter((n) => !n.read && (k === "all" || n.category === k)).length;
          return (
            <button
              key={k}
              role="tab"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={cn("inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-colors", tab === k ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted")}
            >
              {tc(k)}
              {count ? <span className={cn("tabular-nums", tab === k ? "opacity-70" : "text-primary-ink")}>{fmt.integer(count)}</span> : null}
            </button>
          );
        })}
      </div>
      <ScrollArea className={cn("min-h-0 flex-1", compact && "max-h-[460px]")}>
        {filtered.length === 0 ? (
          <div className="grid place-items-center gap-1 px-6 py-14 text-center">
            <span className="mb-2 grid size-12 place-items-center rounded-full bg-chip-success text-chip-success-foreground">
              <Check className="size-5" />
            </span>
            <p className="font-medium">{t("empty")}</p>
            <p className="text-sm text-muted-foreground">{t("emptyHint")}</p>
          </div>
        ) : (
          (["today", "yesterday", "earlier"] as const).map((g) =>
            groups[g].length ? (
              <section key={g} className="pb-1">
                <p className="sticky top-0 z-[1] bg-popover/95 px-4 pt-2.5 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase backdrop-blur">{tt(g)}</p>
                <ul>
                  {groups[g].map((n) => {
                    const meta = kindIcon[n.kind];
                    const Ico = meta.icon;
                    return (
                      <li key={n.id} className={cn("group relative mx-1.5 rounded-lg px-2.5 py-2.5 transition-colors hover:bg-muted/70", !n.read && "bg-accent/40")}>
                        <div className="flex gap-3">
                          <span className={cn("mt-0.5 grid size-8 shrink-0 place-items-center rounded-full", toneClass[meta.tone])}>
                            <Ico className="size-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <button type="button" onClick={() => open(n)} className="block w-full text-start outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-primary/40">
                              <span className="flex items-start justify-between gap-2">
                                <span className="text-sm leading-snug font-medium">{l.tn(n.title)}</span>
                                <span className="shrink-0 pt-0.5 text-[11px] text-muted-foreground tabular-nums">{now ? fmt.relative(n.at, now) : ""}</span>
                              </span>
                              <span className="mt-0.5 line-clamp-2 block text-[0.8125rem] text-muted-foreground">{l.tn(n.body)}</span>
                            </button>
                            {n.actions?.length && !n.resolved ? (
                              <div className="relative z-[1] mt-2 flex flex-wrap gap-1.5">
                                {n.actions.map((a) => (
                                  <Button
                                    key={a.id}
                                    size="xs"
                                    variant={a.intent === "primary" ? "default" : a.intent === "danger" ? "soft-danger" : "outline"}
                                    onClick={() => void runNotificationAction(n, a.id, router, { done: t("resolved", { action: l.t(a.label) }), failed: t("title") })}
                                  >
                                    {l.t(a.label)}
                                  </Button>
                                ))}
                              </div>
                            ) : n.resolved ? (
                              <p className="mt-1.5 flex items-center gap-1 text-xs text-success-ink dark:text-success">
                                <Check className="size-3.5" />
                                {t("resolved", { action: l.t(n.actions?.find((a) => a.id === n.resolved?.action)?.label) || n.resolved.action })}
                              </p>
                            ) : null}
                          </div>
                          {!n.read ? <span className="mt-2 size-2 shrink-0 rounded-full bg-primary" aria-hidden /> : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null,
          )
        )}
      </ScrollArea>
      {compact ? (
        <div className="flex items-center justify-between border-t px-2 py-2">
          <Button asChild size="sm" variant="ghost">
            <Link href="/notifications" onClick={onNavigate}>
              {t("viewAll")}
            </Link>
          </Button>
          <Button asChild size="icon-sm" variant="ghost" aria-label={t("settings")}>
            <Link href="/settings/notifications" onClick={onNavigate}>
              <Settings2 />
            </Link>
          </Button>
        </div>
      ) : null}
    </div>
  );
}
