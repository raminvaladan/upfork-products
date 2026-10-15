"use client";

import { useEffect } from "react";
import { Guard } from "@/components/domain/can";
import { Ready } from "@/components/domain/ready";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { unlockAudio } from "./chime";
import { KdsView } from "./kds-view";
import { useKdsPrefs } from "./use-kds-prefs";
import "./kds.css";

/**
 * The fullscreen kitchen route. Midnight Kitchen by default: the class themes this subtree, and <html> gets
 * data-preset="midnight" while the screen is open so dialogs, sheets and toasts (portalled to <body>) match.
 * The previous preset comes back when the screen closes or the theme is switched in its settings.
 */
export function KdsScreen() {
  const theme = useKdsPrefs((s) => s.theme);
  const scale = useKdsPrefs((s) => s.scale);
  const midnight = theme === "midnight";

  useEffect(() => {
    if (!midnight) return;
    const h = document.documentElement;
    const prevPreset = h.dataset.preset;
    const prevScheme = h.style.colorScheme;
    h.dataset.preset = "midnight";
    h.style.colorScheme = "dark";
    return () => {
      if (prevPreset) h.dataset.preset = prevPreset;
      else delete h.dataset.preset;
      h.style.colorScheme = prevScheme;
    };
  }, [midnight]);

  return (
    <div
      className={cn("bg-background text-foreground min-h-svh", midnight && "theme-midnight")}
      style={{ fontSize: `${16 * scale}px` }}
      onPointerDownCapture={() => void unlockAudio()}
      onKeyDownCapture={() => void unlockAudio()}
    >
      <Ready fallback={<KdsSkeleton />}>
        <Guard resource="kitchen">
          <KdsView />
        </Guard>
      </Ready>
    </div>
  );
}

function KdsSkeleton() {
  return (
    <div className="flex h-svh flex-col" aria-busy>
      <div className="flex flex-col gap-2.5 px-4 pt-3 pb-2.5">
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-[9px]" />
          <div className="flex flex-1 gap-2 overflow-hidden">
            {Array.from({ length: 9 }, (_, i) => (
              <Skeleton key={i} className="h-12 w-32 shrink-0 rounded-full" />
            ))}
          </div>
          <Skeleton className="h-10 w-28" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-11 w-32" />
          <Skeleton className="h-11 w-28" />
          <Skeleton className="h-11 w-24" />
          <Skeleton className="ms-auto h-12 w-80" />
        </div>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-3 gap-3 px-4 pb-4">
        {[3, 3, 2].map((n, i) => (
          <div key={i} className="bg-muted/35 flex flex-col gap-3 rounded-xl border p-3">
            <Skeleton className="h-6 w-28" />
            {Array.from({ length: n }, (_, j) => (
              <Skeleton key={j} className="h-56 rounded-lg" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
