"use client";

import {
  LayoutGrid,
  ListChecks,
  Maximize,
  Minimize,
  Rows3,
  Settings2,
  SquareKanban,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { useFormat, useL } from "@/hooks/use-format";
import { dateKey, dayStart, iso } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { Db } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";
import { chime, unlockAudio } from "./chime";
import { ALL, averageTicketMinutes, EXPO, isLateTicket, type KdsView, type Ticket } from "./model";
import { RecallMenu } from "./recall-menu";
import { useKdsPrefs } from "./use-kds-prefs";

/** Station pills with counts, the big clock, live stats and the screen's controls. */
export function TopBar({
  station,
  onStation,
  view,
  onView,
  counts,
  stations,
  tickets,
  onSettings,
}: {
  station: string;
  onStation: (s: string) => void;
  view: KdsView;
  onView: (v: KdsView) => void;
  counts: Record<string, number>;
  stations: Db["stations"];
  tickets: Ticket[];
  onSettings: () => void;
}) {
  const t = useTranslations("kds");
  const l = useL();
  const fmt = useFormat();
  const { sound, allDay, set } = useKdsPrefs();
  const pills = [
    { id: ALL, name: t("stations.all") },
    ...Object.values(stations).map((s) => ({ id: s.id, name: l.t(s.name) })),
  ];

  return (
    <div className="flex flex-col gap-2.5 px-4 pt-3 pb-2.5">
      <div className="flex items-center gap-3">
        <LogoMark size={40} className="shrink-0" title={t("title")} />
        <nav
          className="no-scrollbar kds-fade-end -my-1 flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-1 pe-6"
          aria-label={t("stations.label")}
        >
          {pills.map((p) => {
            const on = p.id === station;
            const n = counts[p.id] ?? 0;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={on}
                onClick={() => onStation(p.id)}
                className={cn(
                  "inline-flex h-12 shrink-0 items-center gap-2 rounded-full ps-4 pe-2 text-[1em] font-semibold whitespace-nowrap transition-colors duration-200",
                  on ? "bg-primary text-primary-foreground edge-primary" : "bg-muted text-foreground hover:bg-accent",
                )}
              >
                {p.name}
                <span
                  className={cn(
                    "grid h-8 min-w-8 place-items-center rounded-full px-2 text-[0.9em] font-bold tabular-nums",
                    on ? "bg-black/15" : n ? "bg-card ring-border ring-1" : "text-muted-foreground",
                  )}
                >
                  {fmt.integer(n)}
                </span>
              </button>
            );
          })}
        </nav>
        <Clock />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Stats tickets={tickets} station={station} />
        <div className="ms-auto flex flex-wrap items-center gap-2">
          <Segmented
            label={t("views.label")}
            size="lg"
            value={view}
            onChange={onView}
            options={[
              { value: "lanes", label: t("views.lanes"), icon: <SquareKanban className="size-4" /> },
              { value: "grid", label: t("views.grid"), icon: <LayoutGrid className="size-4" /> },
              { value: "expo", label: t("views.expo"), icon: <Rows3 className="size-4" /> },
            ]}
            className="h-12 [&_button]:h-10 [&_button]:px-4"
          />
          <Button
            variant={allDay ? "soft-warning" : "outline"}
            className="h-12 px-4"
            aria-pressed={allDay}
            onClick={() => set({ allDay: !allDay })}
            disabled={view === "expo"}
          >
            <ListChecks className="size-5" />
            <span className="max-lg:sr-only">{t("allDay.toggle")}</span>
          </Button>
          <RecallMenu station={station} />
          <Button
            variant="outline"
            className="size-12 p-0"
            aria-pressed={sound}
            aria-label={sound ? t("sound.off") : t("sound.on")}
            title={sound ? t("sound.off") : t("sound.on")}
            onClick={() => {
              const next = !sound;
              set({ sound: next });
              if (next) void unlockAudio().then((ok) => ok && chime("tap"));
            }}
          >
            {sound ? <Volume2 className="size-5" /> : <VolumeX className="text-muted-foreground size-5" />}
          </Button>
          <FullscreenButton />
          <Button
            variant="outline"
            className="size-12 p-0"
            aria-label={t("settings.title")}
            title={t("settings.title")}
            onClick={onSettings}
          >
            <Settings2 className="size-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function Clock() {
  const now = useNow(1000);
  const fmt = useFormat();
  if (!now) return <span className="w-[5.5em]" />;
  const secs = new Date(now).getSeconds();
  return (
    <time className="flex shrink-0 items-baseline gap-1 tabular-nums" dir="ltr" dateTime={iso(now)}>
      <span className="font-display text-[2.6em] leading-none font-semibold">{fmt.time(now)}</span>
      <span className="text-muted-foreground w-[1.6em] text-[1.1em] font-semibold">
        {fmt.number(secs, { minimumIntegerDigits: 2 })}
      </span>
    </time>
  );
}

function Stats({ tickets, station }: { tickets: Ticket[]; station: string }) {
  const t = useTranslations("kds.stats");
  const fmt = useFormat();
  const now = useNow(1000);
  const orders = useDb((d) => d.orders);
  const items = useDb((d) => d.items);
  const queue = tickets.filter((x) => x.lane !== "ready").length;
  const late = now ? tickets.filter((x) => isLateTicket(x, now)).length : 0;
  const todayIso = now ? iso(dayStart(dateKey(now))) : "";
  const avg = useMemo(
    () => (todayIso ? averageTicketMinutes(orders, items, station === EXPO ? ALL : station, todayIso) : null),
    [orders, items, station, todayIso],
  );
  const stat = (label: string, value: string, tone?: string) => (
    <span className="bg-muted/70 flex items-baseline gap-2 rounded-lg px-3.5 py-2">
      <span className="text-muted-foreground text-[0.85em] font-medium">{label}</span>
      <span className={cn("text-[1.35em] leading-none font-bold tabular-nums", tone)}>{value}</span>
    </span>
  );
  return (
    <div className="flex flex-wrap items-center gap-2" role="status" aria-live="polite" aria-atomic>
      {stat(t("queue"), fmt.integer(queue))}
      {stat(t("avg"), avg === null ? "—" : t("minutes", { n: fmt.integer(Math.round(avg)) }))}
      {stat(t("late"), fmt.integer(late), late ? "text-destructive-ink" : "text-success-ink")}
    </div>
  );
}

function FullscreenButton() {
  const t = useTranslations("kds");
  const [full, setFull] = useState(false);
  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);
  const toggle = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
  };
  return (
    <Button
      variant="outline"
      className="size-12 p-0"
      aria-pressed={full}
      aria-label={full ? t("fullscreen.exit") : t("fullscreen.enter")}
      title={full ? t("fullscreen.exit") : t("fullscreen.enter")}
      onClick={toggle}
    >
      {full ? <Minimize className="size-5" /> : <Maximize className="size-5" />}
    </Button>
  );
}
