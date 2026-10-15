"use client";

import { CircleDashed, PackageCheck, PackageOpen, Send, XCircle, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { StatusChip } from "@/components/domain/status-chip";
import type { ChipTone } from "@/config/theme-presets";
import type { PurchaseOrder } from "@/mock/types";

export const poMeta: Record<PurchaseOrder["status"], { tone: ChipTone; icon: LucideIcon }> = {
  draft: { tone: "neutral", icon: CircleDashed },
  sent: { tone: "info", icon: Send },
  partial: { tone: "warning", icon: PackageOpen },
  received: { tone: "success", icon: PackageCheck },
  cancelled: { tone: "neutral", icon: XCircle },
};

export function PoStatusChip({ status, size }: { status: PurchaseOrder["status"]; size?: "sm" | "md" }) {
  const t = useTranslations("data.poStatus");
  const m = poMeta[status];
  return (
    <StatusChip tone={m.tone} icon={m.icon} size={size}>
      {t(status)}
    </StatusChip>
  );
}
