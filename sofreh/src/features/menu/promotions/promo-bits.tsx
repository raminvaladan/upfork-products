"use client";

import { Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Ltr } from "@/components/domain/money";
import { StatusChip } from "@/components/domain/status-chip";
import { Progress } from "@/components/ui/progress";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Promotion } from "@/mock/types";
import { promoTone, type PromoState } from "../lib/promo";

/** "10 %", "$5", "2 × 1" or "Fixed price" — the headline value of a promotion. */
export function usePromoValue() {
  const t = useTranslations("menu.promotions");
  const fmt = useFormat();
  return (p: Promotion) => (p.kind === "bogo" ? t("value.bogo") : p.kind === "combo_price" ? t("value.combo") : p.discount.type === "percent" ? fmt.percent(p.discount.value / 100) : fmt.money(p.discount.value, { compact: false }));
}

export function PromoStateChip({ state, size = "sm" }: { state: PromoState; size?: "sm" | "md" }) {
  const t = useTranslations("data.promotionState");
  return (
    <StatusChip tone={promoTone[state]} size={size} pulse={state === "active"}>
      {t(state)}
    </StatusChip>
  );
}

export function CouponCode({ code, className }: { code: string; className?: string }) {
  const t = useTranslations("menu.promotions");
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        void navigator.clipboard?.writeText(code);
        toast.success(t("codeCopied", { code }));
      }}
      className={cn("group/code inline-flex items-center gap-1.5 rounded-md border border-dashed border-primary-ink/40 bg-accent/60 px-2 py-0.5 font-mono text-sm font-semibold tracking-wider text-accent-foreground hover:bg-accent", className)}
      aria-label={t("copyCode", { code })}
    >
      <Ltr>{code}</Ltr>
      <Copy className="size-3 opacity-50 group-hover/code:opacity-100" />
    </button>
  );
}

/** "123 / 400" with a bar, or "123 uses" when there is no limit. */
export function UsageBar({ used, limit, className }: { used: number | null; limit?: number; className?: string }) {
  const t = useTranslations("menu.promotions");
  const fmt = useFormat();
  if (used === null) return <span className={cn("inline-block h-3 w-20 animate-pulse rounded bg-muted", className)} aria-label={t("counting")} />;
  return (
    <div className={cn("min-w-24 space-y-1", className)}>
      <p className="text-xs tabular-nums">{limit ? t("usageOf", { used: fmt.integer(used), limit: fmt.integer(limit) }) : t("uses", { count: used, n: fmt.integer(used) })}</p>
      {limit ? <Progress value={Math.min(100, (used / limit) * 100)} className="h-1.5" /> : null}
    </div>
  );
}
