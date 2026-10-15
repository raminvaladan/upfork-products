"use client";

import { Bike, QrCode, ShoppingBag, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { Channel } from "@/mock/types";

export const CHANNELS: Channel[] = ["dine_in", "takeaway", "delivery", "qr"];
export const channelIcon: Record<Channel, LucideIcon> = { dine_in: UtensilsCrossed, takeaway: ShoppingBag, delivery: Bike, qr: QrCode };

/** The four sales channels as toggles. */
export function ChannelToggles({ value, onChange, className, size = "md" }: { value: Channel[]; onChange: (v: Channel[]) => void; className?: string; size?: "sm" | "md" }) {
  const t = useTranslations("data.channel");
  return (
    <div className={cn("flex flex-wrap gap-2", className)} role="group">
      {CHANNELS.map((c) => {
        const on = value.includes(c);
        const Ico = channelIcon[c];
        return (
          <button
            key={c}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((x) => x !== c) : CHANNELS.filter((x) => x === c || value.includes(x)))}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg border font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-primary/30",
              size === "sm" ? "h-8 px-2.5 text-xs" : "h-10 px-3 text-sm",
              on ? "border-primary-ink/40 bg-accent text-accent-foreground" : "bg-card text-muted-foreground hover:bg-muted",
            )}
          >
            <Ico className="size-4" />
            {t(c)}
          </button>
        );
      })}
    </div>
  );
}

/** Small icons for the channels a thing is sold on. */
export function ChannelIcons({ value, className }: { value: Channel[]; className?: string }) {
  const t = useTranslations("data.channel");
  return (
    <span className={cn("inline-flex items-center gap-1 text-muted-foreground", className)}>
      {CHANNELS.map((c) => {
        const Ico = channelIcon[c];
        const on = value.includes(c);
        return <Ico key={c} className={cn("size-3.5", !on && "opacity-25")} aria-label={on ? t(c) : undefined} aria-hidden={!on} />;
      })}
    </span>
  );
}
