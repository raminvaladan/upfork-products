"use client";

import { Banknote, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useState } from "react";
import { Keypad } from "@/components/domain/keypad";
import { Button } from "@/components/ui/button";
import { currencies } from "@/config/currency";
import { useFormat } from "@/hooks/use-format";
import { quickCash } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import type { TenderProps } from "./tender-panel";
import { usePayActions } from "./use-pay-actions";

/** Cash: keypad (or a physical number pad) and quick-cash notes, with the change due in large type. */
export function TenderCash({ order, payerDue, tip, due }: TenderProps) {
  const t = useTranslations("pos.payment.cash");
  const fmt = useFormat();
  const spec = currencies[order.currency];
  const { pay } = usePayActions();
  const [digits, setDigits] = useState("");
  const [busy, setBusy] = useState(false);
  const typed = digits ? Number(digits) : 0;
  const tendered = digits ? typed : due;
  const change = Math.max(0, tendered - due);
  const short = Math.max(0, due - tendered);
  const notes = quickCash(due, [...spec.denominations].reverse().filter((d) => d >= (spec.decimals ? 100 : spec.denominations[spec.denominations.length - 1])), 4);

  const onDigit = useCallback((d: string) => setDigits((s) => (s + d).replace(/^0+/, "").slice(0, 10)), []);
  const onBackspace = useCallback(() => setDigits((s) => s.slice(0, -1)), []);

  const take = async (amount = tendered) => {
    if (amount <= 0 || busy) return;
    setBusy(true);
    const covers = amount >= due;
    const paid = covers ? payerDue : Math.min(amount, payerDue);
    const tipPart = covers ? tip : Math.max(0, amount - payerDue);
    await pay("cash", paid, { tip: tipPart, tendered: amount, payerDue });
    setBusy(false);
    setDigits("");
  };

  return (
    <div className="grid gap-4 md:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col gap-3">
        <div className="rounded-xl bg-muted/60 p-3">
          <p className="text-xs font-medium text-muted-foreground">{t("received")}</p>
          <p className={cn("text-end text-3xl font-semibold tabular-nums", !digits && "text-muted-foreground")}>{fmt.money(tendered)}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {notes.map((n, i) => (
            <Button key={n} variant={i === 0 ? "soft-success" : "outline"} size="xl" className="tabular-nums" onClick={() => setDigits(String(n))}>
              {i === 0 ? t("exact") : fmt.money(n)}
            </Button>
          ))}
        </div>
        <div className={cn("rounded-xl p-3 text-center", short ? "bg-chip-warning text-chip-warning-foreground" : "bg-chip-success text-chip-success-foreground")} aria-live="polite">
          {short ? (
            <p className="text-sm font-medium">{t("short", { amount: fmt.money(short) })}</p>
          ) : (
            <>
              <p className="text-xs font-semibold tracking-wide uppercase opacity-80">{t("change")}</p>
              <p className="font-display text-4xl font-semibold tabular-nums">{fmt.money(change)}</p>
            </>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Keypad onDigit={onDigit} onBackspace={onBackspace} onEnter={() => void take()} decimal={spec.decimals ? null : "00"} extra={{ label: t("clear"), onClick: () => setDigits("") }} />
        <Button size="2xl" className="w-full" disabled={busy || tendered <= 0} onClick={() => void take()}>
          {busy ? <Loader2 className="animate-spin" /> : <Banknote />}
          {t("take", { amount: fmt.money(tendered) })}
        </Button>
      </div>
    </div>
  );
}
