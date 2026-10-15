"use client";

import { Ban, Check, Mail, MessageSquareText, Plus, Printer } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useFormat, useL } from "@/hooks/use-format";
import type { Order } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { usePosUi } from "../state";
import { Confetti } from "./confetti";
import { usePay } from "./use-payment";
import { usePayActions } from "./use-pay-actions";

/** Paid: the order number, the change in big type, points earned, receipt options and "New order". */
export function PaymentSuccess({ order }: { order: Order }) {
  const t = useTranslations("pos.payment.success");
  const tc = useTranslations("common");
  const l = useL();
  const fmt = useFormat();
  const reduce = useReducedMotion();
  const success = usePay((s) => s.success)!;
  const set = usePosUi((s) => s.set);
  const { finish } = usePayActions();
  const customer = useDb((d) => (order.customerId ? d.customers[order.customerId] : undefined));
  const primary = useRef<HTMLButtonElement>(null);
  useEffect(() => primary.current?.focus(), []);

  const simulated = (action: string) => toast.success(tc("demo.simulatedToast", { action }));
  const options = [
    { key: "print", icon: Printer, onClick: () => set({ print: { kind: "receipt", orderId: order.id } }) },
    { key: "email", icon: Mail, onClick: () => simulated(`${t("emailAction")}${customer?.email ? ` · ${customer.email}` : ""}`) },
    { key: "sms", icon: MessageSquareText, onClick: () => simulated(`${t("smsAction")}${order.guestPhone || customer?.phone ? ` · ${order.guestPhone || customer?.phone}` : ""}`) },
    { key: "none", icon: Ban, onClick: finish },
  ] as const;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-8 text-center">
      {!reduce ? <Confetti /> : null}
      <motion.span
        initial={reduce ? { opacity: 0 } : { scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 22 }}
        className="grid size-20 place-items-center rounded-full bg-success text-success-foreground shadow-lg"
      >
        <Check className="size-10" strokeWidth={3} />
      </motion.span>
      <h2 className="mt-4 font-display text-3xl font-semibold">{t("title")}</h2>
      <p className="mt-1 font-mono text-5xl font-semibold tracking-tight tabular-nums md:text-6xl">{fmt.digits(t("order", { number: order.number }))}</p>
      <div className="mt-6 w-full max-w-sm rounded-2xl border bg-card p-5 shadow-xs">
        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{success.changeDue ? t("change") : t("noChange")}</p>
        <p className="font-display text-5xl font-semibold tabular-nums">{fmt.money(success.changeDue)}</p>
        {success.pointsEarned && customer ? <p className="mt-2 text-sm font-medium text-plum-ink">{t("points", { points: fmt.integer(success.pointsEarned), name: l.name(customer) })}</p> : null}
      </div>
      <p className="mt-6 text-sm font-semibold">{t("receipt")}</p>
      <div className="mt-2 grid w-full max-w-md grid-cols-4 gap-2">
        {options.map((o) => (
          <Button key={o.key} variant="outline" className="h-16 flex-col gap-1 rounded-xl text-xs" onClick={o.onClick}>
            <o.icon className="size-5" />
            {t(o.key)}
          </Button>
        ))}
      </div>
      <Button ref={primary} size="2xl" className="mt-6 w-full max-w-md" onClick={finish}>
        <Plus />
        {t("newOrder")}
      </Button>
    </div>
  );
}
