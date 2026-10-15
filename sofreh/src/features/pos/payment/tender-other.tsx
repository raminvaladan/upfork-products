"use client";

import { Building2, Gift, Loader2, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Ltr } from "@/components/domain/money";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fromUsdCents } from "@/config/currency";
import { useFormat, useL } from "@/hooks/use-format";
import { hashString } from "@/lib/rng";
import { useDb } from "@/store/hooks";
import type { TenderProps } from "./tender-panel";
import { usePayActions } from "./use-pay-actions";

function useBusyPay() {
  const { pay } = usePayActions();
  const [busy, setBusy] = useState(false);
  const run = async (...args: Parameters<typeof pay>) => {
    setBusy(true);
    const ok = await pay(...args);
    setBusy(false);
    return ok;
  };
  return { busy, run };
}

/** Gift card: the 12-digit number, its (simulated) balance, and as much of the bill as it covers. */
export function TenderGift({ order, payerDue, tip, due }: TenderProps) {
  const t = useTranslations("pos.payment.gift");
  const fmt = useFormat();
  const { busy, run } = useBusyPay();
  const [code, setCode] = useState("");
  const [balance, setBalance] = useState<number | null>(null);
  const clean = code.replace(/[^\d۰-۹]/g, "");
  const use = balance === null ? 0 : Math.min(balance, due);
  const check = () => {
    if (clean.length !== 12) return setBalance(-1);
    setBalance(fromUsdCents(2000 + (hashString(clean) % 16) * 500, order.currency));
  };
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Gift className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={code} onChange={(e) => (setCode(e.target.value), setBalance(null))} inputMode="numeric" dir="ltr" placeholder="0000 0000 0000" className="h-12 ps-9 font-mono text-lg tracking-widest" aria-label={t("code")} maxLength={16} />
        </div>
        <Button size="2xl" variant="ink" onClick={check} disabled={!clean}>
          {t("check")}
        </Button>
      </div>
      {balance === -1 ? <p className="text-sm text-destructive-ink">{t("invalid")}</p> : null}
      {balance !== null && balance >= 0 ? (
        <>
          <p className="rounded-lg bg-chip-success px-3 py-2 text-sm font-medium text-chip-success-foreground tabular-nums">{t("balance", { amount: fmt.money(balance) })}</p>
          <Button size="2xl" className="w-full" disabled={busy || use <= 0} onClick={() => void run("gift_card", Math.min(use, payerDue), { tip: use >= due ? tip : 0, payerDue, reference: `GC •••• ${clean.slice(-4)}` })}>
            {busy ? <Loader2 className="animate-spin" /> : <Gift />}
            {t("apply", { amount: fmt.money(use) })}
          </Button>
        </>
      ) : null}
    </div>
  );
}

/** Points: the attached guest redeems their balance against the bill. */
export function TenderPoints({ order, payerDue }: TenderProps) {
  const t = useTranslations("pos.payment.points");
  const l = useL();
  const fmt = useFormat();
  const { busy, run } = useBusyPay();
  const customer = useDb((d) => (order.customerId ? d.customers[order.customerId] : undefined));
  const pointValue = useDb((d) => d.settings.loyalty.pointValue);
  if (!customer) return <p className="py-6 text-center text-sm text-muted-foreground">{t("none")}</p>;
  const worth = customer.points * pointValue;
  const use = Math.min(worth, payerDue);
  return (
    <div className="space-y-3">
      <p className="flex items-center gap-2 rounded-lg bg-chip-plum px-3 py-2.5 text-sm font-medium text-chip-plum-foreground">
        <Sparkles className="size-4 shrink-0" />
        {t("balance", { name: l.name(customer), points: fmt.integer(customer.points), value: fmt.money(worth) })}
      </p>
      {use > 0 ? (
        <Button size="2xl" className="w-full" disabled={busy} onClick={() => void run("points", use, { tip: 0, payerDue })}>
          {busy ? <Loader2 className="animate-spin" /> : <Sparkles />}
          {t("redeem", { amount: fmt.money(use) })}
        </Button>
      ) : (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      )}
    </div>
  );
}

/** Bank transfer / card-to-card (IRT and IRR stores): the account, a reference, and "received". */
export function TenderBank({ payerDue, tip, due }: TenderProps) {
  const t = useTranslations("pos.payment.bank");
  const l = useL();
  const fmt = useFormat();
  const { busy, run } = useBusyPay();
  const settings = useDb((d) => d.settings);
  const [ref, setRef] = useState("");
  const account = `${settings.businessId.replace(/\D/g, "").padEnd(16, "0").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ")}`;
  return (
    <div className="space-y-3">
      <dl className="grid gap-2 rounded-xl bg-muted/60 p-3 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">{t("account")}</dt>
          <dd>
            <Ltr mono className="font-semibold">
              {account}
            </Ltr>
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">{t("holder")}</dt>
          <dd className="font-medium">{l.t(settings.storeName)}</dd>
        </div>
      </dl>
      <p className="text-xs text-muted-foreground">{t("hint")}</p>
      <Input value={ref} onChange={(e) => setRef(e.target.value)} dir="ltr" className="h-12 font-mono" placeholder={t("reference")} aria-label={t("reference")} />
      <Button size="2xl" className="w-full" disabled={busy || !ref.trim()} onClick={() => void run("bank_transfer", payerDue, { tip, payerDue, reference: ref.trim() })}>
        {busy ? <Loader2 className="animate-spin" /> : <Building2 />}
        {t("confirm", { amount: fmt.money(due) })}
      </Button>
    </div>
  );
}
