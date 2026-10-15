"use client";

import { TicketPercent } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { confirmWithPin } from "@/components/domain/confirm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Segmented } from "@/components/ui/segmented";
import { currencies } from "@/config/currency";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Localized, PosDraft } from "@/mock/types";
import { draftIdFor } from "@/store/actions/pos";
import { getDb, simNow } from "@/store/db";
import { uid } from "@/store/persist";
import { checkCoupon, couponDiscount } from "../lib/draft-math";
import { discountLabel } from "../lib/lines";
import { toMinor } from "../lib/money-input";
import { editTicket, useOperator, useRegisterId } from "../use-pos";

const PCTS = [5, 10, 15, 20, 25, 50];

const REASONS = ["comp", "regular", "service", "staff"] as const;

/** Order discounts: a coupon code (validated), or a manual % / amount with a reason (manager PIN above the limit). */
export function DiscountPopover({ draft, subtotal }: { draft: PosDraft; subtotal: number }) {
  const t = useTranslations("pos.discount");
  const tt = useTranslations("pos.totals");
  const td = useTranslations("data.channel");
  const fmt = useFormat();
  const l = useL();
  const registerId = useRegisterId();
  const op = useOperator();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"coupon" | "manual">("coupon");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [kind, setKind] = useState<"percent" | "amount">("percent");
  const [pct, setPct] = useState(10);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState<(typeof REASONS)[number]>("comp");
  const spec = currencies[getDb().settings.currency];

  const applyCoupon = () => {
    const db = getDb();
    const dr = db.drafts[draftIdFor(registerId)] ?? draft;
    const r = checkCoupon(db, code, dr, simNow());
    if (!r.ok) {
      const promo = Object.values(db.promotions).find((p) => p.code?.toUpperCase() === code.trim().toUpperCase());
      setError(t(`invalid.${r.reason}`, { channel: td(dr.channel), amount: fmt.money(promo?.minOrder ?? 0) }));
      return;
    }
    editTicket(registerId, (d) => {
      d.discounts = d.discounts.filter((x) => x.source !== "coupon");
      d.discounts.push(couponDiscount(r.promotion));
      d.couponCode = r.promotion.code;
    });
    toast.success(t("applied", { name: l.t(r.promotion.name) }));
    setCode("");
    setOpen(false);
  };

  const applyManual = async () => {
    const value = kind === "percent" ? pct : toMinor(amount, spec.decimals);
    if (!value || value <= 0) return;
    const limit = getDb().settings.payments.managerDiscountLimitPct;
    const share = kind === "percent" ? value : subtotal ? (value / subtotal) * 100 : 100;
    const shown = kind === "percent" ? fmt.percent(value / 100) : fmt.money(value);
    let approvedBy: string | undefined = op.staff?.id;
    if (share > limit && !op.special("discount_over_limit")) {
      setOpen(false);
      const r = await confirmWithPin({ title: t("approve", { value: shown }), description: t("limit", { pct: fmt.percent(limit / 100) }), pin: true });
      if (!r.ok) return;
      approvedBy = r.approvedBy;
    }
    const why: Localized = { en: reasonEn[reason], fa: reasonFa[reason] };
    editTicket(registerId, (d) => {
      d.discounts = d.discounts.filter((x) => x.source !== "manual");
      d.discounts.push({ id: uid("dc"), kind, value, source: "manual", label: discountLabel(kind, value, why), amount: 0, approvedBy });
    });
    toast.success(t("applied", { name: t("manualLabel", { reason: t(`reasons.${reason}`), value: shown }) }));
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="h-10 gap-1.5 px-2.5 text-primary-ink">
          <TicketPercent className="size-4" />
          {tt("addDiscount")}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" side="top" className="w-[min(340px,calc(100vw-2rem))] space-y-3">
        <Segmented label={t("title")} fill value={tab} onChange={setTab} options={[{ value: "coupon", label: t("coupon") }, { value: "manual", label: t("manual") }]} />
        {tab === "coupon" ? (
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              applyCoupon();
            }}
          >
            <div className="flex gap-2">
              <Input autoFocus value={code} onChange={(e) => (setCode(e.target.value.toUpperCase()), setError(null))} placeholder={t("couponPlaceholder")} dir="ltr" className="h-11 font-mono tracking-wider uppercase" aria-invalid={!!error} aria-label={t("couponPlaceholder")} />
              <Button type="submit" size="xl" disabled={!code.trim()}>
                {t("apply")}
              </Button>
            </div>
            {error ? <p className="text-sm text-destructive-ink" role="alert">{error}</p> : null}
          </form>
        ) : (
          <div className="space-y-3">
            <Segmented label={t("manual")} size="sm" value={kind} onChange={setKind} options={[{ value: "percent", label: t("percent") }, { value: "amount", label: t("amount") }]} />
            {kind === "percent" ? (
              <div className="grid grid-cols-3 gap-1.5">
                {PCTS.map((p) => (
                  <button key={p} type="button" aria-pressed={pct === p} onClick={() => setPct(p)} className={cn("h-11 rounded-lg border text-sm font-semibold tabular-nums", pct === p ? "border-transparent bg-accent text-accent-foreground ring-[1.5px] ring-primary-ink" : "bg-card hover:bg-muted")}>
                    {fmt.percent(p / 100)}
                  </button>
                ))}
              </div>
            ) : (
              <Input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" dir="ltr" className="h-11 text-lg tabular-nums" placeholder={fmt.moneyNumber(0)} aria-label={t("amount")} />
            )}
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t("reason")}>
              {REASONS.map((r) => (
                <button key={r} type="button" role="radio" aria-checked={reason === r} onClick={() => setReason(r)} className={cn("h-9 rounded-full border px-3 text-xs font-medium", reason === r ? "border-primary-ink/40 bg-accent text-accent-foreground" : "bg-card hover:bg-muted")}>
                  {t(`reasons.${r}`)}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">{t("limit", { pct: fmt.percent(getDb().settings.payments.managerDiscountLimitPct / 100) })}</p>
            <Button size="xl" className="w-full" onClick={() => void applyManual()}>
              {t("add", { value: kind === "percent" ? fmt.percent(pct / 100) : amount ? fmt.money(toMinor(amount, spec.decimals) || 0) : "—" })}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

const reasonEn: Record<(typeof REASONS)[number], string> = { comp: "Manager comp", regular: "Regular guest", service: "Service recovery", staff: "Staff meal" };
const reasonFa: Record<(typeof REASONS)[number], string> = { comp: "تخفیف مدیر", regular: "مهمان همیشگی", service: "جبران خدمت", staff: "غذای کارکنان" };
