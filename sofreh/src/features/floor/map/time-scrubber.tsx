"use client";

/**
 * "Now" plus a slider up to six hours ahead: the map previews which tables will be reserved then (and which
 * parties are likely still dining), from tonight's bookings.
 */
import { Clock, History } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { MIN } from "@/lib/time";
import { useDb, useNow } from "@/store/hooks";
import { useFloorUi } from "../floor-ui";
import { upcomingReservations } from "../selectors";

const MAX = 360;

export function TimeScrubber({ className }: { className?: string }) {
  const t = useTranslations("floor.scrubber");
  const fmt = useFormat();
  const preview = useFloorUi((s) => s.preview);
  const set = useFloorUi((s) => s.set);
  const now = useNow(15_000);
  const reservations = useDb((d) => d.reservations);
  // Booking starts as marks on the track, so the host sees where the evening fills up.
  const marks = useMemo(() => (now ? upcomingReservations({ reservations }, now, MAX, 0).map((r) => ({ id: r.id, at: (new Date(r.startAt).getTime() - now) / MIN })) : []), [reservations, now]);
  const at = now + preview * MIN;
  const label = preview ? t("ahead", { time: fmt.duration(preview) }) : t("now");

  return (
    <div className={cn("flex min-w-0 items-center gap-3", className)} data-nopan>
      <Button variant={preview ? "outline" : "soft-warning"} size="sm" onClick={() => set({ preview: 0 })} aria-pressed={!preview} className="shrink-0">
        {preview ? <History className="rtl:-scale-x-100" /> : <Clock />}
        {t("nowButton")}
      </Button>
      <div className="relative min-w-24 flex-1 py-2">
        <div className="pointer-events-none absolute inset-x-2 top-1/2 h-3 -translate-y-1/2" aria-hidden>
          {marks.map((m) => (
            <span key={m.id} className="absolute top-0 h-3 w-0.5 rounded-full bg-info/45" style={{ insetInlineStart: `${Math.min(100, (m.at / MAX) * 100)}%` }} />
          ))}
        </div>
        <Slider value={[preview]} min={0} max={MAX} step={15} onValueChange={([v]) => set({ preview: v })} aria-label={t("label")} />
      </div>
      <div className="w-[7.5rem] shrink-0 text-end leading-tight" aria-live="polite">
        <div className={cn("text-xs font-semibold tabular-nums", preview ? "text-info-ink" : "text-foreground")}>{now ? fmt.time(at) : "--:--"}</div>
        <div className="truncate text-[11px] text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}
