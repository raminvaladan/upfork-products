"use client"

import { FastForward, Pause, Play } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useClock, type Speed } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { cn } from "@/lib/utils"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Button } from "@/components/ui/button"

/** "Live" pill: pulsing dot, the network's clock, and the simulation controls. */
export function LiveIndicator() {
  const now = useClock((s) => s.now)
  const paused = useClock((s) => s.paused)
  const speed = useClock((s) => s.speed)
  const pinned = useClock((s) => s.pinned)
  const setPaused = useClock((s) => s.setPaused)
  const setSpeed = useClock((s) => s.setSpeed)
  const f = useFormat()
  if (!now) return <span className="hidden h-8 w-28 rounded-full skeleton-shimmer sm:block" />
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={paused ? "Simulation paused" : "Live"}
          className="hidden h-8 shrink-0 items-center gap-2 rounded-full whitespace-nowrap border bg-surface px-3 text-[12.5px] shadow-card transition-colors hover:border-border-strong sm:flex"
        >
          <span className="relative flex size-2" aria-hidden>
            {!paused && <span className="absolute inset-0 rounded-full bg-signal opacity-70 motion-safe:animate-[live-ping_2.4s_var(--ease)_infinite]" />}
            <span className={cn("relative size-2 rounded-full", paused ? "bg-neutral-line" : "bg-signal dark:shadow-[0_0_0_4px_color-mix(in_oklab,var(--signal)_15%,transparent)]")} />
          </span>
          <span className="font-medium">{paused ? "Paused" : "Live"}</span>
          <span className="num text-muted-foreground">{f.time(now)}</span>
          {speed > 1 && <span className="num rounded bg-signal px-1 text-[11px] font-semibold text-on-signal">{speed}×</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72">
        <div className="space-y-3">
          <div>
            <p className="font-semibold">Simulation</p>
            <p className="text-[13px] text-muted-foreground">
              Vehicles move, stops complete and events arrive in real time on network time ({f.settings.timeZone.split("/")[1]?.replace("_", " ")}).
            </p>
            {pinned && <p className="mt-2 rounded-md bg-info-bg px-2 py-1.5 text-[12px] text-info-fg">The network is closed right now, so the demo runs a day from 11:20 AM.</p>}
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setPaused(!paused)} className="w-24">
              {paused ? <Play /> : <Pause />} {paused ? "Resume" : "Pause"}
            </Button>
            <ToggleGroup type="single" variant="outline" size="sm" value={String(speed)} onValueChange={(v) => v && setSpeed(Number(v) as Speed)} aria-label="Simulation speed">
              {[1, 5, 20].map((s) => (
                <ToggleGroupItem key={s} value={String(s)} className="num w-11">
                  {s}×
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
          <p className="flex items-center gap-1.5 text-[12px] text-faint-foreground">
            <FastForward className="size-3.5" /> Press <kbd className="num rounded border px-1">.</kbd> to pause from anywhere.
          </p>
        </div>
      </PopoverContent>
    </Popover>
  )
}
