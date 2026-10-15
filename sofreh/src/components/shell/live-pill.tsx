"use client";

import { FastForward, Pause, Play, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { confirmDialog } from "@/components/domain/confirm";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { site } from "@/config/site";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { jumpForward, setPlaying, setSpeed } from "@/store/actions/demo";
import { resetDemo } from "@/store/db";
import { useDb, useIsLeader, useNow, useReady } from "@/store/hooks";
import { useDemoPanel } from "./demo-panel-store";

export function LivePill({ compact }: { compact?: boolean }) {
  const t = useTranslations("shell.live");
  const fmt = useFormat();
  const ready = useReady();
  const clock = useDb((d) => d.demo?.clock);
  const now = useNow(1000);
  const leader = useIsLeader();
  const openPanel = useDemoPanel((s) => s.setOpen);
  if (!site.demo.enabled || !ready || !clock) return <span className="hidden h-8 w-24 rounded-full bg-muted sm:block" aria-hidden />;
  const playing = clock.playing;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex h-8 items-center gap-2 rounded-full border px-3 text-[0.8125rem] font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-primary/30",
            playing ? "border-success/30 bg-chip-success text-chip-success-foreground hover:brightness-[0.98]" : "border-border bg-muted text-muted-foreground",
          )}
        >
          <span className="relative grid size-2 place-items-center">
            {playing ? <span className="absolute inline-flex size-2 animate-ping rounded-full bg-success opacity-60" /> : null}
            <span className={cn("relative size-2 rounded-full", playing ? "bg-success" : "bg-muted-foreground/60")} />
          </span>
          <span>{playing ? t("live") : t("paused")}</span>
          {!compact ? <span className="tabular-nums opacity-80">· {fmt.digits(`${clock.speed}×`)}</span> : null}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-0">
        <div className="border-b p-4">
          <p className="text-xs text-muted-foreground">{t("simTime")}</p>
          <p className="font-display text-3xl font-semibold tabular-nums">{now ? fmt.time(now) : "—"}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{now ? fmt.date(now, "full") : ""}</p>
        </div>
        <div className="space-y-3 p-4">
          <div className="flex items-center gap-2">
            <Button size="sm" variant={playing ? "outline" : "default"} onClick={() => setPlaying(!playing)} className="w-24">
              {playing ? <Pause /> : <Play className="rtl:-scale-x-100" />}
              {playing ? t("pause") : t("play")}
            </Button>
            <div role="radiogroup" aria-label={t("speed")} className="flex flex-1 rounded-md border p-0.5">
              {([1, 5, 20] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={clock.speed === s}
                  onClick={() => setSpeed(s)}
                  className={cn("h-7 flex-1 rounded text-xs font-semibold tabular-nums transition-colors", clock.speed === s ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted")}
                >
                  {fmt.digits(`${s}×`)}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button size="sm" variant="outline" onClick={() => jumpForward(30)}>
              <FastForward className="rtl:-scale-x-100" />
              {fmt.digits("+30")}′
            </Button>
            <Button size="sm" variant="outline" onClick={() => openPanel(true)}>
              <SlidersHorizontal />
              {t("panel")}
            </Button>
          </div>
          <Button
            size="sm"
            variant="ghost"
            className="w-full text-destructive-ink hover:bg-chip-danger hover:text-destructive-ink"
            onClick={async () => {
              if (await confirmDialog({ title: t("reset"), description: t("resetConfirm"), destructive: true, confirmLabel: t("reset") })) resetDemo();
            }}
          >
            <RotateCcw />
            {t("reset")}
          </Button>
          <p className="text-center text-[11px] text-muted-foreground">{leader ? t("leader") : t("follower")}</p>
        </div>
      </PopoverContent>
    </Popover>
  );
}
