"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { currencies } from "@/config/currency";
import { Money } from "@/components/domain/money";
import { site } from "@/config/site";
import { useFormat } from "@/hooks/use-format";
import { roundToStep } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import type { PosDraft, Totals } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { Bi } from "./bi";
import { QrCode } from "./qr-code";
import { Summary } from "./stage-order";
import { setDraftTip, tipBase } from "./use-draft";

/** Payment: the guest picks a tip on the screen (the register sees it at once) and can pay by QR. */
export function StagePayment({ draft, totals }: { draft: PosDraft; totals: Totals }) {
  const t = useTranslations("display");
  const fmt = useFormat();
  const tipping = useDb((d) => d.settings.payments.tipping);
  const currency = useDb((d) => d.settings.currency);
  const base = tipBase(totals, tipping.base);
  const step = currencies[currency].roundTo;
  const options = tipping.presets.map((pct) => ({ pct, amount: pct ? roundToStep((base * pct) / 100, step) : 0 }));
  const custom = draft.tipAmount > 0 && !options.some((o) => o.amount === draft.tipAmount);
  const due = Math.max(0, totals.total - (draft.paidAmount ?? 0));
  const payUrl = `${site.url}/pay/${encodeURIComponent(draft.id)}?amount=${due}`;
  return (
    <div className="grid min-h-svh md:h-full md:min-h-0 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <section className="flex min-h-0 flex-col px-5 pt-6 pb-8 md:px-10 md:pt-10">
        {tipping.enabled ? (
          <>
            <Bi k="addTip" as="h1" className="font-display text-4xl leading-tight font-semibold md:text-5xl" altClassName="mt-1 text-2xl" />
            <p className="mt-3 text-xl text-muted-foreground">{t("tipHint")}</p>
            <div className="mt-8 grid grid-cols-2 gap-4" role="radiogroup" aria-label={t("bi.addTip")}>
              {options.map((o) => {
                const on = !custom && draft.tipAmount === o.amount;
                return (
                  <button
                    key={o.pct}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setDraftTip(draft.id, o.amount)}
                    className={cn(
                      "relative flex h-32 flex-col items-center justify-center rounded-3xl border-2 transition-[background-color,border-color,transform] duration-200 active:scale-[0.98]",
                      on ? "border-primary-ink bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/60",
                    )}
                  >
                    {on ? <Check className="absolute top-3 end-3 size-6" aria-hidden /> : null}
                    {o.pct ? (
                      <>
                        <span className="font-display text-5xl font-semibold tabular-nums">{fmt.percent(o.pct / 100, o.pct % 1 ? 1 : 0)}</span>
                        <Money value={o.amount} className={cn("mt-1 text-xl", on ? "" : "text-muted-foreground")} />
                      </>
                    ) : (
                      <span className="text-3xl font-semibold">{t("noTip")}</span>
                    )}
                  </button>
                );
              })}
            </div>
            {custom ? (
              <p className="mt-4 text-xl text-muted-foreground">
                {t("customTip")} <Money value={draft.tipAmount} className="font-semibold text-foreground" />
              </p>
            ) : null}
          </>
        ) : (
          <Bi k="howToPay" as="h1" className="font-display text-4xl leading-tight font-semibold md:text-5xl" altClassName="mt-1 text-2xl" />
        )}
        <div className="mt-auto flex items-center gap-8 rounded-3xl border bg-muted/40 p-6">
          <QrCode value={payUrl} size={196} label={t("bi.scanToPay")} />
          <div className="min-w-0">
            <Bi k="scanToPay" className="text-3xl font-semibold" altClassName="mt-1 text-xl" />
            <p className="mt-3 text-lg text-muted-foreground">{t("payHint")}</p>
          </div>
        </div>
      </section>
      <Summary draft={draft} totals={totals}>
        <div className="flex-1" />
        {draft.paidAmount ? (
          <div className="mt-6 flex items-baseline justify-between text-xl">
            <span className="text-muted-foreground">{t("stillDue")}</span>
            <Money value={due} className="text-3xl font-semibold" />
          </div>
        ) : null}
      </Summary>
    </div>
  );
}
