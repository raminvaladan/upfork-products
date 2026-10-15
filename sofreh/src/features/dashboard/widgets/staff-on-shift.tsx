"use client";

import { Coffee } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { factsIn } from "@/features/analytics/facts";
import { useFigures } from "@/features/reports/ui/use-figures";
import { useL } from "@/hooks/use-format";
import { DAY } from "@/lib/time";
import { useDb } from "@/store/hooks";
import { useDashboard } from "../dashboard-data";
import { WidgetCard } from "../widget-card";

const roleOrder = ["role-owner", "role-manager", "role-waiter", "role-host", "role-cashier", "role-bartender", "role-chef"];

/** Row F: who is clocked in now — role, clock-in time, a break marker and tonight's sales for servers. */
export function StaffOnShift() {
  const t = useTranslations("dashboard.staff");
  const f = useFigures();
  const l = useL();
  const { rs, idx } = useDashboard();
  const timeclock = useDb((d) => d.timeclock);
  const staff = useDb((d) => d.staff);
  const roles = useDb((d) => d.roles);

  const rows = useMemo(() => {
    const sales = new Map<string, number>();
    for (const x of factsIn(idx, { from: rs.today, to: rs.today + DAY })) if (x.kind === "done") sales.set(x.o.serverId, (sales.get(x.o.serverId) ?? 0) + x.net);
    return Object.values(timeclock)
      .filter((e) => !e.clockOut && new Date(e.clockIn).getTime() >= rs.today - 12 * 3_600_000 && staff[e.staffId])
      .map((e) => {
        const s = staff[e.staffId];
        return { e, s, role: roles[s.roleId], onBreak: e.breaks.some((b) => !b.end), sales: s.roleId === "role-waiter" ? (sales.get(s.id) ?? 0) : undefined };
      })
      .sort((a, b) => roleOrder.indexOf(a.s.roleId) - roleOrder.indexOf(b.s.roleId) || a.e.clockIn.localeCompare(b.e.clockIn));
  }, [timeclock, staff, roles, idx, rs.today]);

  return (
    <WidgetCard
      title={t("title")}
      description={t("description", { count: rows.length })}
      report="staff"
      footer={t("timeclock")}
      footerHref="/team/timeclock"
      csv={() => [[t("csv.name"), t("csv.role"), t("csv.in"), t("csv.sales")], ...rows.map((r) => [r.s.name, l.t(r.role?.name), f.fmt.time(r.e.clockIn), r.sales === undefined ? "" : f.csvMoney(r.sales)])]}
      csvName="staff-on-shift"
      flush
    >
      <ul className="flex flex-col px-2 pb-2">
        {rows.map((r) => (
          <li key={r.e.id} className="flex items-center gap-3 rounded-md px-3 py-2">
            <PersonAvatar name={l.name(r.s)} seed={r.s.id} size="md" />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span className="truncate text-sm font-medium">{l.name(r.s)}</span>
                {r.onBreak ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-chip-neutral px-1.5 py-px text-[10px] font-medium text-chip-neutral-foreground">
                    <Coffee className="size-2.5" />
                    {t("onBreak")}
                  </span>
                ) : null}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {l.t(r.role?.name)} · {t("since", { time: f.fmt.time(r.e.clockIn) })}
              </span>
            </span>
            {r.sales !== undefined ? (
              <span className="text-end">
                <span className="block text-sm font-semibold tabular-nums">{f.short(r.sales)}</span>
                <span className="block text-[10px] text-muted-foreground">{t("salesToday")}</span>
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </WidgetCard>
  );
}
