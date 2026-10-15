"use client";

import { BarChart3 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Promotion } from "@/mock/types";
import { ChannelIcons } from "../components/channel-toggles";
import { ScheduleChip } from "../components/schedule";
import type { PromoState } from "../lib/promo";
import { CouponCode, PromoStateChip, UsageBar, usePromoValue } from "./promo-bits";

const STUB = 112;
const NOTCH = 11;

/** "12 Mar – 30 Jun", "From 15 Dec", "Always". */
export function useWindowText() {
  const t = useTranslations("menu.promotions.window");
  const fmt = useFormat();
  return (p: Pick<Promotion, "startsAt" | "endsAt">) =>
    p.startsAt && p.endsAt ? `${fmt.date(p.startsAt, "monthDay")} – ${fmt.date(p.endsAt, "medium")}` : p.endsAt ? t("until", { date: fmt.date(p.endsAt, "medium") }) : p.startsAt ? t("since", { date: fmt.date(p.startsAt, "medium") }) : t("always");
}

/**
 * A coupon as a paper ticket: the value on a tear-off stub, a perforated SVG seam with two notches, and the
 * code, conditions, window and usage on the body.
 */
export function CouponTicket({ p, state, used, onOpen, onAnalytics, onToggle, canEdit }: { p: Promotion; state: PromoState; used: number | null; onOpen: () => void; onAnalytics: () => void; onToggle: (on: boolean) => void; canEdit: boolean }) {
  const t = useTranslations("menu.promotions");
  const tc = useTranslations("data.channel");
  const fmt = useFormat();
  const l = useL();
  const rtl = useLocale() === "fa";
  const value = usePromoValue();
  const windowText = useWindowText();
  const x = rtl ? `calc(100% - ${STUB}px)` : `${STUB}px`;
  const mask = `radial-gradient(circle ${NOTCH}px at ${x} 0, transparent 98%, #000 100%) top / 100% 51% no-repeat, radial-gradient(circle ${NOTCH}px at ${x} 100%, transparent 98%, #000 100%) bottom / 100% 51% no-repeat`;
  const conditions = [p.minOrder ? t("minOrder", { amount: fmt.money(p.minOrder) }) : null, p.discount.cap ? t("cap", { amount: fmt.money(p.discount.cap) }) : null, p.perCustomerLimit ? t("perGuest", { count: p.perCustomerLimit, n: fmt.integer(p.perCustomerLimit) }) : null].filter(Boolean);

  return (
    <div className={cn("[filter:drop-shadow(0_0_0.6px_var(--border))_drop-shadow(0_0_0.6px_var(--border))_drop-shadow(0_2px_4px_oklch(0.22_0.01_60/0.08))]", state === "expired" && "opacity-70")}>
      <article className="flex min-h-[10.5rem] rounded-xl bg-card" style={{ mask, WebkitMask: mask }}>
        <button
          type="button"
          onClick={onOpen}
          className={cn("relative flex shrink-0 flex-col items-center justify-center gap-0.5 rounded-s-xl px-3 text-center outline-none focus-visible:ring-[3px] focus-visible:ring-primary/35", state === "active" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}
          style={{ width: STUB }}
          aria-label={t("edit", { name: l.t(p.name) })}
        >
          <span className="font-display text-3xl leading-none font-semibold tabular-nums">{value(p)}</span>
          <span className="text-[11px] font-semibold tracking-[0.2em] uppercase">{t("off")}</span>
        </button>
        <svg width="2" className="shrink-0 self-stretch text-border" aria-hidden>
          <line x1="1" y1={NOTCH + 4} x2="1" y2="100%" stroke="currentColor" strokeWidth="2" strokeDasharray="1 6" strokeLinecap="round" />
        </svg>
        <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
          <div className="flex items-start justify-between gap-2">
            <button type="button" onClick={onOpen} className="min-w-0 text-start">
              <h3 className="truncate font-semibold hover:underline">{l.t(p.name)}</h3>
              <p className="line-clamp-1 text-xs text-muted-foreground">{l.t(p.description)}</p>
            </button>
            <PromoStateChip state={state} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {p.code ? <CouponCode code={p.code} /> : null}
            <ChannelIcons value={p.channels} />
            <span className="sr-only">{p.channels.map((c) => tc(c)).join(", ")}</span>
            {p.schedule?.length ? <ScheduleChip schedule={p.schedule} /> : null}
          </div>
          <p className="text-xs text-muted-foreground">{[windowText(p), ...conditions].join(" · ")}</p>
          <div className="mt-auto flex items-end justify-between gap-3">
            <UsageBar used={used} limit={p.usageLimit} className="flex-1" />
            <Button type="button" variant="ghost" size="icon-sm" onClick={onAnalytics} aria-label={t("analytics.open", { name: l.t(p.name) })}>
              <BarChart3 />
            </Button>
            <Switch size="sm" checked={p.active} disabled={!canEdit || state === "expired"} onCheckedChange={onToggle} aria-label={t("toggle", { name: l.t(p.name) })} />
          </div>
        </div>
      </article>
    </div>
  );
}
