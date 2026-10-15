"use client";

import { MessageSquareReply, Send, Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { useCan } from "@/components/domain/can";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useFormat, useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { Review } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-label={`${value} / 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cn("size-3.5", i <= Math.round(value) ? "fill-warning text-warning" : "text-muted-foreground/30")} />
      ))}
    </span>
  );
}

const CANNED: Record<"en" | "fa", ("thanks" | "sorry" | "slow" | "thanksFa" | "sorryFa" | "slowFa")[]> = { en: ["thanks", "sorry", "slow"], fa: ["thanksFa", "sorryFa", "slowFa"] };

/** One review with its tags, a link to the order and an inline reply (canned replies in the review's language). */
export function ReviewCard({ r, showAuthor = true }: { r: Review; showAuthor?: boolean }) {
  const t = useTranslations("guests.reviews");
  const tg = useTranslations("guests");
  const tc = useTranslations("common.actions");
  const ttag = useTranslations("data.reviewTag");
  const fmt = useFormat();
  const l = useL();
  const now = useNow(60_000);
  const { can } = useCan();
  const order = useDb((d) => (r.orderId ? d.orders[r.orderId] : undefined));
  const customer = useDb((d) => (r.customerId ? d.customers[r.customerId] : undefined));
  const staff = useDb((d) => d.staff);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const send = async () => {
    if (!text.trim()) return;
    try {
      await api.reviews.reply(r.id, text.trim());
      toast.success(t("replied"));
      setOpen(false);
      setText("");
    } catch {
      toast.error(tg("failed"));
    }
  };
  return (
    <article className="space-y-2.5 rounded-lg border bg-card p-4">
      <header className="flex items-start gap-3">
        {showAuthor ? <PersonAvatar name={r.authorName} seed={r.customerId ?? r.id} size="sm" /> : null}
        <div className="min-w-0 flex-1">
          {showAuthor ? (
            customer ? (
              <Link href={`/customers/${customer.id}`} className="font-medium hover:underline">
                {l.name(customer)}
              </Link>
            ) : (
              <p className="font-medium">{r.authorName}</p>
            )
          ) : null}
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
            <Stars value={r.rating} />
            <span>{now ? fmt.relative(r.at, now) : fmt.date(r.at, "monthDay")}</span>
            <span>· {t(`source.${r.source}`)}</span>
            {order ? (
              <Link href={`/orders/${order.id}`} className="text-primary-ink hover:underline">
                · {t("order", { number: `#${fmt.digits(order.number)}` })}
              </Link>
            ) : null}
          </p>
        </div>
      </header>
      {r.comment ? (
        <p className="text-sm leading-relaxed" dir={r.locale === "fa" ? "rtl" : "ltr"} lang={r.locale}>
          {r.comment}
        </p>
      ) : null}
      {r.tags.length ? (
        <div className="flex flex-wrap gap-1">
          {r.tags.map((x) => (
            <span key={x} className="rounded-full bg-muted px-2 py-0.5 text-[11px]">
              {ttag(x)}
            </span>
          ))}
        </div>
      ) : null}
      {r.reply ? (
        <div className="rounded-md border-s-2 border-primary bg-accent/40 px-3 py-2 text-sm" dir={r.locale === "fa" ? "rtl" : "ltr"}>
          <p className="mb-0.5 text-[11px] font-medium text-muted-foreground" dir="auto">
            {t("yourReply")} · {staff[r.reply.by] ? l.name(staff[r.reply.by]) : ""}
          </p>
          {r.reply.text}
        </div>
      ) : can("reviews", "edit") ? (
        open ? (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1.5">
              <span className="self-center text-xs text-muted-foreground">{t("canned")}:</span>
              {CANNED[r.locale === "fa" ? "fa" : "en"].map((k) => (
                <button key={k} type="button" onClick={() => setText(t(`cannedReplies.${k}`))} className="max-w-56 truncate rounded-full border px-2.5 py-1 text-xs hover:bg-muted" dir={r.locale === "fa" ? "rtl" : "ltr"}>
                  {t(`cannedReplies.${k}`)}
                </button>
              ))}
            </div>
            <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder={t("replyPlaceholder")} dir={r.locale === "fa" ? "rtl" : "ltr"} autoFocus />
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
                {tc("cancel")}
              </Button>
              <Button size="sm" onClick={() => void send()} disabled={!text.trim()}>
                <Send className="rtl:-scale-x-100" />
                {t("send")}
              </Button>
            </div>
          </div>
        ) : (
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
            <MessageSquareReply />
            {t("reply")}
          </Button>
        )
      ) : null}
    </article>
  );
}
