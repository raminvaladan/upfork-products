"use client";

import { Check, Sparkles } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { GirihPattern } from "@/components/brand/logo";
import { Money } from "@/components/domain/money";
import { site } from "@/config/site";
import { useFormat, useL } from "@/hooks/use-format";
import type { PosDraft } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { Bi } from "./bi";
import { QrCode } from "./qr-code";

/** Done: thank you, the points the guest just earned, their change, and a QR to tell us how it was. */
export function StageDone({ draft }: { draft: PosDraft }) {
  const t = useTranslations("display");
  const l = useL();
  const fmt = useFormat();
  const reduce = useReducedMotion();
  const customer = useDb((d) => (draft.customerId ? d.customers[draft.customerId] : undefined));
  const reviewUrl = `${site.url}/review/${encodeURIComponent(draft.orderId ?? draft.id)}`;
  return (
    <div className="relative isolate grid min-h-svh md:h-full md:min-h-0 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <GirihPattern className="absolute inset-0 -z-10 text-foreground" opacity={0.04} id="cd-done-girih" />
      <section className="flex flex-col justify-center px-6 py-10 md:px-14 md:py-0">
        <motion.span
          initial={reduce ? { opacity: 0 } : { scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 380, damping: 18 }}
          className="grid size-24 place-items-center rounded-full bg-success text-success-foreground shadow-[0_0_60px_-10px_color-mix(in_oklch,var(--success)_70%,transparent)]"
        >
          <Check className="size-12" strokeWidth={3} aria-hidden />
        </motion.span>
        <Bi k="thanks" as="h1" className="mt-8 font-display text-6xl leading-none font-semibold md:text-8xl" altClassName="mt-3 text-4xl" />
        <p className="mt-6 text-2xl text-muted-foreground">{customer ? t("thanksName", { name: l.name(customer).split(" ")[0] }) : t("seeYou")}</p>
        <div className="mt-10 flex flex-wrap gap-4">
          {draft.pointsEarned ? (
            <span className="inline-flex items-center gap-3 rounded-2xl bg-chip-plum px-6 py-4 text-2xl font-semibold text-chip-plum-foreground">
              <Sparkles className="size-7" aria-hidden />
              {t("pointsEarned", { points: fmt.integer(draft.pointsEarned) })}
            </span>
          ) : null}
          {draft.changeDue ? (
            <span className="inline-flex items-center gap-3 rounded-2xl bg-muted px-6 py-4 text-2xl">
              <span className="text-muted-foreground">{t("change")}</span>
              <Money value={draft.changeDue} className="font-semibold" />
            </span>
          ) : null}
        </div>
      </section>
      <aside className="flex flex-col items-center justify-center gap-6 border-t bg-card px-6 py-10 text-center md:border-s md:border-t-0 md:px-10 md:py-0">
        <QrCode value={reviewUrl} size={260} label={t("bi.review")} />
        <Bi k="review" className="text-3xl font-semibold" altClassName="mt-1 text-xl" />
        <p className="max-w-xs text-lg text-muted-foreground">{t("reviewHint")}</p>
      </aside>
    </div>
  );
}
