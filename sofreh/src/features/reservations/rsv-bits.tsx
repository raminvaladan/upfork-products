"use client";

import { Accessibility, Baby, Briefcase, Cake, Crown, Heart, PanelTop, TriangleAlert, Volume1, Wine, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Reservation, ReservationStatus } from "@/mock/types";

export const TAGS = ["VIP", "High chair", "Wheelchair", "Window", "Quiet", "Allergy"] as const;
export const tagIcon: Partial<Record<string, LucideIcon>> = { VIP: Crown, "High chair": Baby, Wheelchair: Accessibility, Window: PanelTop, Quiet: Volume1, Allergy: TriangleAlert };
export const occasionIcon: Record<NonNullable<Reservation["occasion"]>, LucideIcon> = { birthday: Cake, anniversary: Heart, business: Briefcase, date: Wine, other: Heart };

/** Block colours on the timeline and calendar, after the brand's status rules (pending outline, no-show hatched…). */
export const blockStyle: Record<ReservationStatus, string> = {
  pending: "border-dashed border-foreground/35 bg-card text-foreground",
  confirmed: "border-info/40 bg-chip-info text-chip-info-foreground",
  arrived: "border-primary-edge bg-accent text-accent-foreground",
  seated: "border-primary-edge bg-primary/90 text-primary-foreground",
  completed: "border-border bg-muted text-muted-foreground",
  no_show: "border-destructive/40 bg-chip-danger text-chip-danger-foreground [background-image:repeating-linear-gradient(135deg,transparent_0_6px,color-mix(in_oklch,var(--destructive)_14%,transparent)_6px_9px)]",
  cancelled: "border-border bg-muted/60 text-muted-foreground line-through decoration-1",
};

export const rsvName = (r: Pick<Reservation, "guestName" | "guestNameFa">, fa: boolean) => (fa ? r.guestNameFa || r.guestName : r.guestName);

export function useRsvName() {
  const l = useL();
  return (r: Pick<Reservation, "guestName" | "guestNameFa">) => rsvName(r, l.fa);
}

/** VIP crown, occasion cake, allergy and access needs as small icons (with names for screen readers). */
export function RsvIcons({ r, className, max = 4 }: { r: Pick<Reservation, "tags" | "occasion">; className?: string; max?: number }) {
  const t = useTranslations("reservations.tags");
  const to = useTranslations("data.occasion");
  const items: { key: string; Icon: LucideIcon; label: string }[] = [];
  for (const tag of r.tags) {
    const Icon = tagIcon[tag];
    if (Icon) items.push({ key: tag, Icon, label: t.has(tag) ? t(tag) : tag });
  }
  if (r.occasion) items.push({ key: `o-${r.occasion}`, Icon: occasionIcon[r.occasion], label: to(r.occasion) });
  if (!items.length) return null;
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)}>
      {items.slice(0, max).map(({ key, Icon, label }) => (
        <Icon key={key} className={cn("size-3.5 shrink-0", key === "VIP" && "text-plum", key === "Allergy" && "text-warning")} aria-label={label}>
          <title>{label}</title>
        </Icon>
      ))}
    </span>
  );
}

export function TagLabel({ tag }: { tag: string }) {
  const t = useTranslations("reservations.tags");
  const Icon = tagIcon[tag];
  return (
    <span className="inline-flex items-center gap-1">
      {Icon ? <Icon className="size-3.5" /> : null}
      {t.has(tag) ? t(tag) : tag}
    </span>
  );
}
