"use client";

import { CheckCircle2, CreditCard, Loader2, Nfc, RotateCcw, XCircle } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { QrCode } from "@/components/domain/qr-code";
import { Button } from "@/components/ui/button";
import { useFormat } from "@/hooks/use-format";
import type { TenderProps } from "./tender-panel";
import { usePayActions } from "./use-pay-actions";

const last4 = () => String(1000 + Math.floor(Math.random() * 9000));

/** Card: the counter terminal is simulated — "Present card…", approved after ~1.5 s, declined 3 % of the time. */
export function TenderCard({ payerDue, tip, due }: TenderProps) {
  const t = useTranslations("pos.payment.card");
  const fmt = useFormat();
  const reduce = useReducedMotion();
  const { pay } = usePayActions();
  const [state, setState] = useState<"idle" | "present" | "approved" | "declined">("idle");
  const timer = useRef<number | null>(null);
  useEffect(() => () => void (timer.current && window.clearTimeout(timer.current)), []);

  const start = () => {
    setState("present");
    timer.current = window.setTimeout(async () => {
      if (Math.random() < 0.03) return setState("declined");
      setState("approved");
      await pay("card", payerDue, { tip, payerDue, reference: `•••• ${last4()}` });
    }, 1500);
  };

  return (
    <div className="flex flex-col items-center gap-4 py-2 text-center">
      <div className="relative grid size-36 place-items-center">
        {state === "present" && !reduce ? (
          <>
            <motion.span className="absolute inset-0 rounded-full border-2 border-primary" initial={{ scale: 0.6, opacity: 0.8 }} animate={{ scale: 1.15, opacity: 0 }} transition={{ duration: 1.2, repeat: Infinity, ease: "easeOut" }} />
            <motion.span className="absolute inset-4 rounded-full border-2 border-primary" initial={{ scale: 0.6, opacity: 0.8 }} animate={{ scale: 1.15, opacity: 0 }} transition={{ duration: 1.2, delay: 0.4, repeat: Infinity, ease: "easeOut" }} />
          </>
        ) : null}
        <span className={stateTone[state]}>
          {state === "approved" ? <CheckCircle2 className="size-14" /> : state === "declined" ? <XCircle className="size-14" /> : state === "present" ? <Nfc className="size-14" /> : <CreditCard className="size-14" />}
        </span>
      </div>
      <div aria-live="polite" className="min-h-12">
        {state === "present" ? (
          <>
            <p className="text-lg font-semibold">{t("present")}</p>
            <p className="text-sm text-muted-foreground">{t("presentHint")}</p>
          </>
        ) : state === "approved" ? (
          <p className="text-lg font-semibold text-success-ink">{t("approved")}</p>
        ) : state === "declined" ? (
          <p className="text-lg font-semibold text-destructive-ink">{t("declined")}</p>
        ) : (
          <p className="text-sm text-muted-foreground">{t("presentHint")}</p>
        )}
      </div>
      {state === "declined" ? (
        <Button size="2xl" className="w-full" onClick={start}>
          <RotateCcw />
          {t("retry")}
        </Button>
      ) : (
        <Button size="2xl" className="w-full" disabled={state !== "idle" || due <= 0} onClick={start}>
          {state === "present" ? <Loader2 className="animate-spin" /> : <CreditCard />}
          {t("send", { amount: fmt.money(due) })}
        </Button>
      )}
    </div>
  );
}

const stateTone = {
  idle: "text-muted-foreground",
  present: "text-primary-ink",
  approved: "text-success-ink",
  declined: "text-destructive-ink",
} as const;

/** Digital wallet / QR pay: a real QR the guest scans; the demo approves it after a moment. */
export function TenderWallet({ order, payerDue, tip, due, method }: TenderProps & { method: "wallet" | "qr" }) {
  const t = useTranslations("pos.payment.wallet");
  const fmt = useFormat();
  const { pay } = usePayActions();
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (due <= 0) return;
    const id = window.setTimeout(async () => {
      setDone(true);
      await pay(method, payerDue, { tip, payerDue, reference: `W-${last4()}` });
    }, 2600);
    return () => window.clearTimeout(id);
  }, [due, method, pay, payerDue, tip]);
  const url = `${typeof window !== "undefined" ? window.location.origin : ""}/pay/${order.id}?amount=${due}&currency=${order.currency}`;
  return (
    <div className="flex flex-col items-center gap-3 py-2 text-center">
      <p className="text-lg font-semibold">{t("scan", { amount: fmt.money(due) })}</p>
      <div className="rounded-2xl border bg-white p-3 shadow-sm">
        <QrCode value={url} size={196} title={t("scan", { amount: fmt.money(due) })} />
      </div>
      <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
        {done ? <CheckCircle2 className="size-4 text-success-ink" /> : <Loader2 className="size-4 animate-spin" />}
        {done ? t("approved") : t("waiting")}
      </p>
    </div>
  );
}
