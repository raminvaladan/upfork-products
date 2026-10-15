"use client";

import { Coffee, LogIn, LogOut, Moon, TriangleAlert, UserX, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { StatusChip } from "@/components/domain/status-chip";
import type { ChipTone } from "@/config/theme-presets";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Role, StaffMember } from "@/mock/types";
import { useDb } from "@/store/hooks";
import type { PunchState } from "./lib";

/** A role's name with its colour as a dot. */
export function RoleBadge({ role, className }: { role?: Role; className?: string }) {
  const l = useL();
  if (!role) return null;
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap", className)} style={{ borderColor: `color-mix(in oklab, ${role.color} 35%, transparent)`, backgroundColor: `color-mix(in oklab, ${role.color} 9%, transparent)` }}>
      <span className="size-1.5 rounded-full" style={{ backgroundColor: role.color }} />
      {l.t(role.name)}
    </span>
  );
}

const statusTone: Record<StaffMember["status"], [ChipTone, LucideIcon | undefined]> = { active: ["success", undefined], on_leave: ["warning", Moon], inactive: ["neutral", UserX] };

export function StaffStatusChip({ status, size }: { status: StaffMember["status"]; size?: "sm" | "md" }) {
  const t = useTranslations("data.staffStatus");
  const [tone, icon] = statusTone[status];
  return (
    <StatusChip tone={tone} icon={icon} dot={!icon} size={size}>
      {t(status)}
    </StatusChip>
  );
}

/** The kitchen stations someone works, as small coloured chips ("Front of house" for none). */
export function StationChips({ ids, max = 3 }: { ids: string[]; max?: number }) {
  const t = useTranslations("team.staff");
  const l = useL();
  const stations = useDb((d) => d.stations);
  if (!ids.length) return <span className="text-xs text-muted-foreground">{t("allStations")}</span>;
  return (
    <span className="flex flex-wrap gap-1">
      {ids.slice(0, max).map((id) =>
        stations[id] ? (
          <span key={id} className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium">
            <span className="size-1.5 rounded-full" style={{ backgroundColor: stations[id].color }} />
            {l.t(stations[id].name)}
          </span>
        ) : null,
      )}
      {ids.length > max ? <span className="text-[11px] text-muted-foreground">+{ids.length - max}</span> : null}
    </span>
  );
}

const punchTone: Record<PunchState, [ChipTone, LucideIcon | undefined]> = {
  upcoming: ["neutral", undefined],
  missing: ["danger", TriangleAlert],
  working: ["success", LogIn],
  on_break: ["warning", Coffee],
  done: ["info", LogOut],
  absent: ["neutral", UserX],
  unscheduled: ["plum", undefined],
};

export function PunchChip({ state, at, size }: { state: PunchState; at?: string; size?: "sm" | "md" }) {
  const t = useTranslations("team.timeclock.state");
  const fmt = useFormat();
  const [tone, icon] = punchTone[state];
  return (
    <StatusChip tone={tone} icon={icon} dot={!icon} size={size} pulse={state === "working"}>
      {t(state, { time: at ? fmt.time(at) : "" })}
    </StatusChip>
  );
}

/** "3 h 25 m" in the active digits. */
export function useHours() {
  const t = useTranslations("team.duration");
  const fmt = useFormat();
  return (ms: number) => {
    const min = Math.round(ms / 60_000);
    const h = Math.floor(min / 60);
    const m = min % 60;
    return h && m ? t("hm", { h: fmt.integer(h), m: fmt.integer(m) }) : h ? t("h", { h: fmt.integer(h) }) : t("m", { m: fmt.integer(m) });
  };
}
