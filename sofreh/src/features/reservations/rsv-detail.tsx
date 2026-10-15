"use client";

import { Armchair, BellRing, Check, Clock3, Crown, Pencil, Phone, UserCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { useCan } from "@/components/domain/can";
import { Money } from "@/components/domain/money";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { ReservationStatusChip, StatusChip } from "@/components/domain/status-chip";
import { Button } from "@/components/ui/button";
import { SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useFormat, useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { endMs } from "@/lib/reservations";
import { cn } from "@/lib/utils";
import type { Reservation } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { RsvIcons, TagLabel, useRsvName } from "./rsv-bits";
import { nextSteps, RsvActionsMenu, useRsvActions } from "./rsv-actions";

const STEPS = ["booked", "confirmed", "arrived", "seated", "done"] as const;
const reached: Record<Reservation["status"], number> = { pending: 0, confirmed: 1, arrived: 2, seated: 3, completed: 4, no_show: 1, cancelled: 0 };

export function RsvDetail({ r, onEdit }: { r: Reservation; onEdit: () => void }) {
  const t = useTranslations("reservations");
  const td = useTranslations("data");
  const fmt = useFormat();
  const l = useL();
  const name = useRsvName();
  const a = useRsvActions();
  const { can } = useCan();
  const tables = useDb((d) => d.tables);
  const staff = useDb((d) => d.staff);
  const steps = can("reservations", "edit") ? nextSteps(r) : [];
  const stopped = r.status === "cancelled" || r.status === "no_show";
  const codes = r.tableIds.map((id) => tables[id]?.code).filter(Boolean).join(" + ");
  const by = r.createdBy === "web" ? t("list.web") : staff[r.createdBy] ? l.name(staff[r.createdBy]) : "—";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <SheetHeader className="gap-3 border-b pe-12">
        <div className="flex flex-wrap items-center gap-2">
          <SheetTitle className="font-display text-xl">{name(r)}</SheetTitle>
          <ReservationStatusChip status={r.status} />
          <RsvIcons r={r} max={6} />
        </div>
        <SheetDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-mono text-xs" dir="ltr">
            {r.code}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock3 className="size-3.5" />
            {fmt.date(r.startAt, "weekdayShort")} {fmt.date(r.startAt, "monthDay")} · {fmt.time(r.startAt)}–{fmt.time(endMs(r))}
          </span>
          <span>{t("party", { count: r.partySize })}</span>
          {codes ? (
            <span className="font-mono font-semibold text-foreground" dir="ltr">
              {codes}
            </span>
          ) : null}
        </SheetDescription>
        <div className="flex flex-wrap items-center gap-2">
          {steps.includes("confirm") ? (
            <Button size="sm" onClick={() => void a.confirm(r)}>
              <Check />
              {t("actions.confirm")}
            </Button>
          ) : null}
          {steps.includes("arrive") ? (
            <Button size="sm" variant={steps.includes("confirm") ? "outline" : "default"} onClick={() => void a.arrive(r)}>
              <UserCheck />
              {t("actions.arrive")}
            </Button>
          ) : null}
          {steps.includes("seat") ? (
            <Button size="sm" variant={r.status === "arrived" ? "default" : "outline"} onClick={() => void a.seat(r)}>
              <Armchair />
              {codes ? t("actions.seatHere", { tables: codes }) : t("actions.seat")}
            </Button>
          ) : null}
          {steps.includes("remind") ? (
            <Button size="sm" variant="outline" onClick={() => void a.remind(r)}>
              <BellRing />
              {t("actions.remind")}
            </Button>
          ) : null}
          {steps.includes("reopen") ? (
            <Button size="sm" variant="outline" onClick={() => void a.reopen(r)}>
              {t("actions.reopen")}
            </Button>
          ) : null}
          {can("reservations", "edit") && r.status !== "completed" ? (
            <Button size="sm" variant="ghost" onClick={onEdit}>
              <Pencil />
              {t("actions.edit")}
            </Button>
          ) : null}
          <RsvActionsMenu r={r} />
        </div>
      </SheetHeader>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <ol className={cn("grid grid-cols-5 gap-1", stopped && "opacity-60")}>
          {STEPS.map((s, i) => {
            const done = i <= reached[r.status] && !(stopped && i > 0 && r.status === "cancelled");
            return (
              <li key={s} className="flex flex-col items-center gap-1 text-center">
                <span className={cn("h-1.5 w-full rounded-full", done ? (stopped ? "bg-destructive/60" : "bg-success") : "bg-border")} />
                <span className={cn("text-[11px]", done ? "font-medium text-foreground" : "text-muted-foreground")}>{t(`detail.steps.${s}`)}</span>
              </li>
            );
          })}
        </ol>

        <GuestCard r={r} />

        <dl className="divide-y rounded-lg border text-sm">
          <Row label={t("detail.tables")}>
            <span className="font-mono font-semibold" dir="ltr">
              {codes || "—"}
            </span>
          </Row>
          {r.occasion ? <Row label={t("form.occasion")}>{td(`occasion.${r.occasion}`)}</Row> : null}
          {r.tags.length ? (
            <Row label={t("form.tags")}>
              <span className="flex flex-wrap justify-end gap-x-3 gap-y-1">
                {r.tags.map((tag) => (
                  <TagLabel key={tag} tag={tag} />
                ))}
              </span>
            </Row>
          ) : null}
          {r.deposit ? (
            <Row label={t("detail.deposit")}>
              <Money value={r.deposit} />
            </Row>
          ) : null}
          <Row label={t("detail.source")}>{td(`rsvSource.${r.source}`)}</Row>
          <Row label={t("detail.createdBy")}>
            {by} · {fmt.date(r.createdAt, "monthDay")}
          </Row>
          {r.confirmation ? <Row label={t("form.confirmation")}>{r.confirmation === "sms" ? "SMS" : r.confirmation === "email" ? "Email" : "WhatsApp"}</Row> : null}
        </dl>

        {r.notes || r.internalNotes ? (
          <div className="space-y-2">
            {r.notes ? (
              <p className="rounded-lg bg-chip-warning/60 px-3 py-2 text-sm">
                <span className="font-medium">{t("form.requests")}: </span>
                {r.notes}
              </p>
            ) : null}
            {r.internalNotes ? (
              <p className="rounded-lg bg-muted px-3 py-2 text-sm">
                <span className="font-medium">{t("form.internal")}: </span>
                {r.internalNotes}
              </p>
            ) : null}
          </div>
        ) : null}

        <section>
          <h3 className="mb-2 text-sm font-semibold">{t("detail.log")}</h3>
          <ol className="space-y-2">
            {[...r.log].reverse().map((e, i) => (
              <li key={`${e.at}-${i}`} className="flex gap-3 text-[0.8125rem]">
                <span className="w-24 shrink-0 text-xs text-muted-foreground tabular-nums">
                  {fmt.date(e.at, "monthDay")} {fmt.time(e.at)}
                </span>
                <span className="min-w-0">
                  {l.t(e.text)}
                  {e.by && staff[e.by] ? <span className="text-muted-foreground"> · {l.name(staff[e.by])}</span> : null}
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-end font-medium">{children}</dd>
    </div>
  );
}

function GuestCard({ r }: { r: Reservation }) {
  const t = useTranslations("reservations");
  const tt = useTranslations("data.tier");
  const fmt = useFormat();
  const l = useL();
  const name = useRsvName();
  const customer = useDb((d) => (r.customerId ? d.customers[r.customerId] : undefined));
  const orders = useDb((d) => d.orders);
  const reservations = useDb((d) => d.reservations);
  const stats = useMemo(() => {
    if (!r.customerId) return null;
    let visits = 0;
    let spent = 0;
    let last = "";
    for (const o of Object.values(orders)) {
      if (o.customerId !== r.customerId || o.status === "cancelled" || o.status === "draft") continue;
      visits++;
      spent += o.totals.total;
      if (o.createdAt > last) last = o.createdAt;
    }
    const past = Object.values(reservations)
      .filter((x) => x.customerId === r.customerId && x.id !== r.id && x.startAt < r.startAt)
      .sort((a, b) => b.startAt.localeCompare(a.startAt));
    return { visits, spent, last, noShows: past.filter((x) => x.status === "no_show").length, past: past.slice(0, 3) };
  }, [orders, reservations, r.customerId, r.id, r.startAt]);

  return (
    <section className="rounded-lg border p-3">
      <div className="flex items-center gap-3">
        <PersonAvatar name={r.guestName} seed={r.customerId ?? r.id} size="lg" />
        <div className="min-w-0 flex-1">
          {customer ? (
            <Link href={`/guests/customers/${customer.id}`} className="font-medium hover:underline">
              {l.name(customer)}
            </Link>
          ) : (
            <p className="font-medium">{name(r)}</p>
          )}
          <p className="flex items-center gap-1 text-xs text-muted-foreground" dir="ltr">
            <Phone className="size-3" />
            {fmt.digits(r.phone)}
          </p>
        </div>
        {customer ? (
          <StatusChip tone={customer.tier === "saffron" ? "plum" : customer.tier === "gold" ? "warning" : "neutral"} size="sm">
            {customer.tier === "saffron" ? <Crown className="size-3" /> : null}
            {tt(customer.tier)}
          </StatusChip>
        ) : null}
      </div>
      {stats ? (
        <>
          <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
            <Stat label={t("detail.stat.visits")} value={fmt.integer(stats.visits)} />
            <Stat label={t("detail.stat.spent")} value={fmt.money(stats.spent, { compact: true })} />
            <Stat label={t("detail.stat.noShows")} value={fmt.integer(stats.noShows)} warn={stats.noShows > 0} />
          </dl>
          <p className="mt-2 text-xs text-muted-foreground">{stats.last ? t("detail.lastVisit", { date: fmt.date(stats.last, "medium") }) : t("detail.firstVisit")}</p>
          {stats.past.length ? (
            <ul className="mt-2 space-y-1">
              {stats.past.map((x) => (
                <li key={x.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-muted-foreground tabular-nums">
                    {fmt.date(x.startAt, "medium")} · {t("partyShort", { count: fmt.integer(x.partySize) })}
                  </span>
                  <ReservationStatusChip status={x.status} size="sm" />
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">{t("detail.firstVisit")}</p>
      )}
    </section>
  );
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="rounded-md bg-muted/60 px-2 py-1.5">
      <dd className={cn("text-sm font-semibold tabular-nums", warn && "text-destructive")}>{value}</dd>
      <dt className="truncate text-[11px] text-muted-foreground">{label}</dt>
    </div>
  );
}
