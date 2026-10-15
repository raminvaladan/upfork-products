"use client";

import { Settings2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { Ready } from "@/components/domain/ready";
import { SectionCard } from "@/components/domain/section-card";
import { NotificationList } from "@/components/shell/notification-center";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useFormat } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { dayOf } from "@/features/team/lib";
import type { AppNotification } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";

const CATS: AppNotification["category"][] = ["orders", "reservations", "inventory", "team", "system"];
const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-4)", "var(--chart-3)", "var(--chart-5)"];

export function NotificationsPage() {
  const t = useTranslations("settings.notificationsPage");
  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <Button variant="outline" asChild>
            <Link href="/settings/notifications">
              <Settings2 />
              {t("settings")}
            </Link>
          </Button>
        }
      />
      <Ready fallback={<Skeleton className="h-[32rem] w-full" />}>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="overflow-hidden rounded-2xl border bg-card shadow-xs">
            <NotificationList />
          </div>
          <Summary />
        </div>
      </Ready>
    </>
  );
}

function Summary() {
  const t = useTranslations("settings.notificationsPage");
  const tc = useTranslations("data.notificationCategory");
  const fmt = useFormat();
  const now = useNow(60_000);
  const notifications = useDb((d) => d.notifications);
  const s = useMemo(() => {
    const list = Object.values(notifications);
    const today = dayOf(now);
    return {
      unread: list.filter((n) => !n.read).length,
      waiting: list.filter((n) => n.actions?.length && !n.resolved).length,
      handled: list.filter((n) => n.resolved && dayOf(n.resolved.at) === today).length,
      byCat: CATS.map((c) => ({ c, n: list.filter((n) => n.category === c).length })),
      total: list.length,
    };
  }, [notifications, now]);
  return (
    <aside className="space-y-4 xl:sticky xl:top-20 xl:self-start">
      <SectionCard title={t("summary")}>
        <dl className="grid grid-cols-3 gap-2 text-center">
          {(
            [
              ["unread", s.unread, "text-primary-ink"],
              ["actionable", s.waiting, "text-warning-ink"],
              ["resolved", s.handled, "text-success-ink"],
            ] as const
          ).map(([k, v, tone]) => (
            <div key={k} className="rounded-xl bg-muted/50 px-2 py-3">
              <dd className={`text-2xl font-semibold tabular-nums ${tone}`}>{fmt.integer(v)}</dd>
              <dt className="mt-0.5 text-[11px] leading-tight text-muted-foreground">{t(k)}</dt>
            </div>
          ))}
        </dl>
        <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden>
          {s.byCat.map(({ c, n }, i) => (n ? <span key={c} style={{ width: `${(n / Math.max(1, s.total)) * 100}%`, backgroundColor: COLORS[i] }} /> : null))}
        </div>
        <ul className="mt-3 space-y-1.5 text-sm">
          {s.byCat.map(({ c, n }, i) => (
            <li key={c} className="flex items-center gap-2">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: COLORS[i] }} />
              <span className="flex-1">{tc(c)}</span>
              <span className="text-muted-foreground tabular-nums">{fmt.integer(n)}</span>
            </li>
          ))}
        </ul>
      </SectionCard>
    </aside>
  );
}
