"use client";

import { Banknote, Building2, CreditCard, Gift, QrCode, Sparkles, Wallet, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Ltr } from "@/components/domain/money";
import { useFormat } from "@/hooks/use-format";
import type { Order, PaymentMethod } from "@/mock/types";
import { useDb } from "@/store/hooks";

export const methodIcon: Record<PaymentMethod, LucideIcon> = { cash: Banknote, card: CreditCard, wallet: Wallet, qr: QrCode, gift_card: Gift, points: Sparkles, bank_transfer: Building2 };

/** Payments already taken on this order (part payments, split guests), with the balance left. */
export function PaymentsList({ order }: { order: Order }) {
  const t = useTranslations("pos.payment");
  const tm = useTranslations("data.paymentMethod");
  const tt = useTranslations("pos.totals");
  const fmt = useFormat();
  const all = useDb((d) => d.payments);
  const list = order.paymentIds.map((id) => all[id]).filter(Boolean);
  return (
    <section className="space-y-2" aria-live="polite">
      <h3 className="font-semibold">{t("payments")}</h3>
      {list.length ? (
        <ul className="divide-y rounded-xl border bg-card">
          {list.map((p) => {
            const Ico = methodIcon[p.method];
            return (
              <li key={p.id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
                <span className="grid size-9 place-items-center rounded-lg bg-chip-success text-chip-success-foreground">
                  <Ico className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{tm(p.method)}</span>
                  <span className="block text-xs text-muted-foreground tabular-nums">
                    {fmt.time(p.at)}
                    {p.reference ? (
                      <>
                        {" · "}
                        <Ltr mono>{p.reference}</Ltr>
                      </>
                    ) : null}
                    {p.tip ? ` · ${tt("tip")} ${fmt.money(p.tip)}` : ""}
                  </span>
                </span>
                <span className="font-semibold tabular-nums">{fmt.money(p.amount)}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed px-3 py-4 text-center text-sm text-muted-foreground">{t("noPayments")}</p>
      )}
    </section>
  );
}
