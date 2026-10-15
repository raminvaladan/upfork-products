"use client";

/** The map card: the live map with its overlays (pick banner, zoom, hover card) and the scrubber + legend bar. */
import { Eye } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { MIN } from "@/lib/time";
import { useNow } from "@/store/hooks";
import { useFloorUi } from "../floor-ui";
import { LiveMap } from "./live-map";
import { Legend, ZoomControls } from "./map-controls";
import { PickBanner } from "./pick-banner";
import { TableTooltip } from "./table-tooltip";
import { TimeScrubber } from "./time-scrubber";

export function MapView({ zone, avgDiningMin, onOpen, className }: { zone: string; avgDiningMin: number; onOpen: (id: string) => void; className?: string }) {
  const t = useTranslations("floor.map");
  const fmt = useFormat();
  const wrap = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 800, h: 500 });
  const preview = useFloorUi((s) => s.preview);
  const now = useNow(15_000);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className={cn("flex min-h-0 flex-col overflow-hidden rounded-lg border bg-card shadow-xs transition-shadow duration-300", preview > 0 && "ring-2 ring-info/50", className)}>
      <div ref={wrap} className="relative min-h-0 flex-1">
        <LiveMap zone={zone} avgDiningMin={avgDiningMin} onOpen={onOpen}>
          {(pz) => (
            <>
              <PickBanner />
              {preview > 0 ? (
                <div className="pointer-events-none absolute start-3 top-3 z-10 flex items-center gap-2 rounded-full border border-info/40 bg-chip-info px-3 py-1 text-xs font-medium text-chip-info-foreground shadow-xs">
                  <Eye className="size-3.5" />
                  {t("previewing", { time: now ? fmt.time(now + preview * MIN) : "" })}
                </div>
              ) : null}
              <ZoomControls pz={pz} className="absolute end-3 bottom-3 z-10" />
              <TableTooltip width={size.w} height={size.h} />
            </>
          )}
        </LiveMap>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t bg-card px-3 py-2">
        <TimeScrubber className="min-w-64 flex-1" />
        <Legend inline className="hidden 2xl:flex" />
        <Legend className="2xl:hidden" />
      </div>
    </div>
  );
}
