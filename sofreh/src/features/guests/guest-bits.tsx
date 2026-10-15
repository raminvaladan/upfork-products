"use client";

import { Award, Crown, Gem, Medal } from "lucide-react";
import { useTranslations } from "next-intl";
import { StatusChip } from "@/components/domain/status-chip";
import type { ChipTone } from "@/config/theme-presets";
import type { Tier } from "@/mock/types";

export const tierMeta: Record<Tier, { tone: ChipTone; icon: typeof Crown }> = {
  bronze: { tone: "neutral", icon: Medal },
  silver: { tone: "info", icon: Award },
  gold: { tone: "warning", icon: Gem },
  saffron: { tone: "plum", icon: Crown },
};

export function TierBadge({ tier, size = "sm" }: { tier: Tier; size?: "sm" | "md" }) {
  const t = useTranslations("data.tier");
  const m = tierMeta[tier];
  return (
    <StatusChip tone={m.tone} icon={m.icon} size={size}>
      {t(tier)}
    </StatusChip>
  );
}

/** A guest tag in the reader's language when it's one we know ("VIP" → «ویژه»); free text stays as typed. */
export function useTagLabel() {
  const t = useTranslations("guests.tags");
  return (tag: string) => (t.has(tag) ? t(tag) : tag);
}
