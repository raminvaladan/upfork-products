"use client";

import { AlertTriangle, Bike, ChefHat, Crown, FileText, MapPin, Phone, Printer, RotateCcw, StepForward, Zap } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { useCan } from "@/components/domain/can";
import { Money } from "@/components/domain/money";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { OrderStatusChip, StatusChip } from "@/components/domain/status-chip";
import { DishImage } from "@/components/media/dish-image";
import { Button } from "@/components/ui/button";
import { useFormat, useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { lineTotal } from "@/lib/order-math";
import { cn } from "@/lib/utils";
import { methodIcon } from "@/features/pos/payment/payments-list";
import type { Course, Order, OrderLine } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { ChannelLabel, PaidChip } from "./order-bits";
import { OrderActionsMenu, useAdvance, useOrdersUi } from "./order-actions";
import { OrderStepper } from "./order-stepper";
import { isOpen, nextStatuses, paidState } from "./selectors";

const COURSES: Course[] = ["starter", "main", "dessert", "drink"];
const flagIcon = { rush: Zap, vip: Crown, allergy: AlertTriangle } as const;
const flagTone = { rush: "danger", vip: "plum", allergy: "warning" } as const;

/** Everything about one order. Shared by the side sheet (compact) and the full page. */
export function OrderDetail({ order: o, variant }: { order: Order; variant: "sheet" | "page" }) {
  const page = variant === "page";
  return (
    <div className={cn("flex flex-col gap-4", page && "lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-6")}>
      <div className="flex min-w-0 flex-col gap-4">
        <Panel className="px-3 py-4 sm:px-4">
          <OrderStepper order={o} />
        </Panel>
        <Lines order={o} />
        <TotalsPanel order={o} />
        <Payments order={o} />
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <GuestPanel order={o} />
        {o.delivery ? <DeliveryPanel order={o} /> : null}
        <InfoPanel order={o} />
        <Timeline order={o} />
      </div>
    </div>
  );
}

/** Title row for the order: number, status, channel, flags and the main actions. */
export function OrderHead({ order: o, size = "md" }: { order: Order; size?: "md" | "lg" }) {
  const t = useTranslations("orders.detail");
  const fmt = useFormat();
  const l = useL();
  const server = useDb((d) => d.staff[o.serverId]);
  const Heading = size === "lg" ? "h1" : "h2";
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Heading className={cn("font-display font-semibold tracking-tight rtl:font-bold", size === "lg" ? "text-[1.75rem] sm:text-[2rem]" : "text-xl")}>
          {t("title", { number: "" })}
          <span className="font-mono" dir="ltr">
            #{fmt.digits(o.number)}
          </span>
        </Heading>
        <OrderStatusChip status={o.status} />
        {o.flags.map((f) => {
          const Ico = flagIcon[f];
          return (
            <StatusChip key={f} tone={flagTone[f]} size="sm">
              <Ico className="size-3" />
              {t(`flags.${f}`)}
            </StatusChip>
          );
        })}
      </div>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem] text-muted-foreground">
        <ChannelLabel channel={o.channel} className="text-foreground" />
        <span>{t("placedAt", { time: fmt.dateTime(o.createdAt) })}</span>
        {server ? <span>{t("placedBy", { name: l.name(server) })}</span> : null}
      </p>
    </div>
  );
}

/** Advance, receipt, refund: the buttons an order needs most, at hand. */
export function OrderPrimaryActions({ order: o, compact }: { order: Order; compact?: boolean }) {
  const t = useTranslations("orders.actions");
  const ts = useTranslations("data.orderStatus");
  const set = useOrdersUi((s) => s.set);
  const advance = useAdvance();
  const { can, special } = useCan();
  const payments = useDb((d) => d.payments);
  const next = nextStatuses(o)[0];
  const paid = paidState(o, payments);
  return (
    <div className="flex flex-wrap items-center gap-2">
      {next && can("orders", "edit") ? (
        <Button size={compact ? "sm" : "default"} onClick={() => void advance(o, next)}>
          <StepForward className="rtl:-scale-x-100" />
          {t("advance", { status: ts(next) })}
        </Button>
      ) : null}
      <Button size={compact ? "sm" : "default"} variant="outline" onClick={() => set({ print: { kind: "receipt", orderId: o.id } })}>
        <Printer />
        {t("printReceipt")}
      </Button>
      {isOpen(o) ? (
        <Button size={compact ? "sm" : "default"} variant="outline" onClick={() => set({ print: { kind: "kot", orderId: o.id } })}>
          <ChefHat />
          <span className="max-sm:sr-only">{t("printKot")}</span>
        </Button>
      ) : null}
      {(paid === "paid" || paid === "partial") && special("issue_refunds") ? (
        <Button size={compact ? "sm" : "default"} variant="outline" onClick={() => set({ refund: o.id })}>
          <RotateCcw />
          {t("refund")}
        </Button>
      ) : null}
      <OrderActionsMenu order={o} />
    </div>
  );
}

function Panel({ title, children, className, action }: { title?: string; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return (
    <section className={cn("rounded-lg border bg-card", className)}>
      {title ? (
        <header className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
          <h3 className="text-sm font-semibold">{title}</h3>
          {action}
        </header>
      ) : null}
      {children}
    </section>
  );
}

const kdsTone = { unsent: "neutral", queued: "info", cooking: "warning", done: "success" } as const;

function Lines({ order: o }: { order: Order }) {
  const t = useTranslations("orders.detail");
  const tc = useTranslations("data.course");
  const fmt = useFormat();
  const l = useL();
  const groups = COURSES.map((c) => ({ course: c, lines: o.lines.filter((x) => x.course === c) })).filter((g) => g.lines.length);
  const count = o.lines.filter((x) => !x.voided).reduce((s, x) => s + x.qty, 0);
  return (
    <Panel title={t("lines")} action={<span className="text-xs text-muted-foreground tabular-nums">{fmt.integer(count)}</span>}>
      <div className="divide-y">
        {groups.map((g) => (
          <div key={g.course} className="px-4 py-2">
            <p className="flex items-center gap-2 py-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              {tc(g.course)}
              {o.firedCourses.includes(g.course) ? <span className="size-1.5 rounded-full bg-success" aria-hidden /> : null}
            </p>
            <ul>
              {g.lines.map((line) => (
                <LineRow key={line.id} line={line} />
              ))}
            </ul>
          </div>
        ))}
      </div>
      {o.notes ? (
        <p className="border-t bg-muted/40 px-4 py-2.5 text-[0.8125rem]">
          <span className="font-medium">{t("note")}: </span>
          {o.notes}
        </p>
      ) : null}
    </Panel>
  );
  function LineRow({ line }: { line: OrderLine }) {
    const state = line.sentAt ? line.kdsState : "unsent";
    const img = line.itemId ?? line.comboChoices?.[0]?.itemId;
    return (
      <li className={cn("flex items-start gap-3 py-2", line.voided && "opacity-60")}>
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-muted">{img ? <DishImage itemId={img} size={36} plate={false} glow={false} /> : null}</span>
        <div className="min-w-0 flex-1">
          <p className={cn("flex flex-wrap items-baseline gap-x-2 text-sm", line.voided && "line-through")}>
            <span className="font-semibold tabular-nums">{fmt.integer(line.qty)}×</span>
            <span className="font-medium">{l.t(line.nameSnapshot)}</span>
            {line.comboId ? <span className="text-xs text-muted-foreground">· {t("combo")}</span> : null}
            {line.seat ? <span className="text-xs text-muted-foreground">· {t("seat", { n: fmt.integer(line.seat) })}</span> : null}
            {line.allergy ? <AlertTriangle className="size-3.5 self-center text-warning" aria-label={t("flags.allergy")} /> : null}
          </p>
          {line.comboChoices?.length ? <p className="text-xs text-muted-foreground">{line.comboChoices.map((c) => l.t(c.nameSnapshot)).join(" · ")}</p> : null}
          {line.modifiers.length ? (
            <p className="text-xs text-muted-foreground">
              {line.modifiers.map((m) => `${(m.qty ?? 1) > 1 ? `${fmt.integer(m.qty ?? 1)}× ` : ""}${l.t(m.nameSnapshot)}`).join(" · ")}
            </p>
          ) : null}
          {line.note ? <p className="text-xs text-warning-ink italic">“{line.note}”</p> : null}
          {line.voided ? <p className="text-xs text-destructive">{t("voided", { reason: line.voided.reason })}</p> : null}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <Money value={line.voided ? 0 : lineTotal(line)} className="text-sm font-medium" />
          {!line.voided && o.status !== "cancelled" ? (
            <StatusChip tone={kdsTone[state]} size="sm">
              {t(`kds.${state}`)}
            </StatusChip>
          ) : null}
        </div>
      </li>
    );
  }
}

function TotalsPanel({ order: o }: { order: Order }) {
  const t = useTranslations("orders.detail");
  const fmt = useFormat();
  const l = useL();
  const tt = o.totals;
  const row = (label: string, v: number, opts: { neg?: boolean; strong?: boolean; hide?: boolean } = {}) =>
    opts.hide ? null : (
      <div className={cn("flex items-center justify-between gap-4 py-1", opts.strong ? "text-base font-semibold" : "text-[0.8125rem]")}>
        <span className={opts.strong ? "" : "text-muted-foreground"}>{label}</span>
        <Money value={opts.neg ? -v : v} />
      </div>
    );
  return (
    <Panel title={t("totals")}>
      <div className="px-4 py-3">
        {row(t("subtotal"), tt.subtotal)}
        {row(t("lineDiscounts"), tt.lineDiscounts, { neg: true, hide: !tt.lineDiscounts })}
        {o.discounts.map((d) => (
          <div key={d.id} className="flex items-center justify-between gap-4 py-1 text-[0.8125rem]">
            <span className="text-muted-foreground">
              {l.t(d.label)}
              {d.code ? (
                <span className="ms-1 font-mono text-xs" dir="ltr">
                  {d.code}
                </span>
              ) : null}
            </span>
            <Money value={-d.amount} className="text-success-ink" />
          </div>
        ))}
        {row(t("service"), tt.serviceCharge, { hide: !tt.serviceCharge })}
        {tt.taxes.length
          ? tt.taxes.map((x) => (
              <div key={x.taxClassId} className="flex items-center justify-between gap-4 py-1 text-[0.8125rem]">
                <span className="text-muted-foreground">
                  {t("tax")} · {l.t(x.name)} {fmt.percent(x.rate / 100)}
                </span>
                <Money value={x.amount} />
              </div>
            ))
          : row(t("tax"), tt.tax, { hide: !tt.tax })}
        {row(t("tip"), tt.tip, { hide: !tt.tip })}
        {row(t("rounding"), tt.rounding, { hide: !tt.rounding })}
        <div className="my-2 border-t border-dashed" />
        {row(t("total"), tt.total, { strong: true })}
        {o.status !== "cancelled" ? (
          <>
            {row(t("paidSoFar"), tt.paid, { hide: !tt.paid })}
            {tt.balance > 0 ? (
              <div className="mt-1 flex items-center justify-between gap-4 rounded-md bg-chip-warning px-2.5 py-1.5 text-sm font-semibold text-chip-warning-foreground">
                <span>{t("balance")}</span>
                <Money value={tt.balance} />
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    </Panel>
  );
}

function Payments({ order: o }: { order: Order }) {
  const t = useTranslations("orders.detail");
  const tm = useTranslations("data.paymentMethod");
  const tr = useTranslations("orders.refund.methods");
  const fmt = useFormat();
  const all = useDb((d) => d.payments);
  const invoice = useDb((d) => (o.invoiceId ? d.invoices[o.invoiceId] : undefined));
  const list = o.paymentIds.map((id) => all[id]).filter(Boolean);
  return (
    <Panel
      title={t("payments")}
      action={
        invoice ? (
          <Link href={`/finance/invoices/${invoice.id}`} className="inline-flex items-center gap-1 text-xs font-medium text-primary-ink hover:underline">
            <FileText className="size-3.5" />
            {t("invoice", { code: invoice.code })}
          </Link>
        ) : (
          <PaidChip state={paidState(o, all)} />
        )
      }
    >
      {list.length ? (
        <ul className="divide-y">
          {list.map((p) => {
            const Ico = methodIcon[p.method];
            return (
              <li key={p.id} className="px-4 py-2.5">
                <div className="flex items-center gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted">
                    <Ico className="size-4 text-muted-foreground" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{tm(p.method)}</p>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-mono" dir="ltr">
                        {p.code}
                      </span>{" "}
                      · {fmt.time(p.at)}
                      {p.reference ? (
                        <>
                          {" "}
                          ·{" "}
                          <span className="font-mono" dir="ltr">
                            {p.reference}
                          </span>
                        </>
                      ) : null}
                    </p>
                  </div>
                  <div className="text-end">
                    <Money value={p.amount} className="text-sm font-semibold" />
                    {p.tip ? (
                      <p className="text-[11px] text-muted-foreground">
                        + {t("tip")} <Money value={p.tip} />
                      </p>
                    ) : null}
                  </div>
                </div>
                {p.refunds.map((r) => (
                  <div key={r.id} className="ms-11 mt-1.5 flex items-center justify-between gap-2 rounded-md bg-chip-plum px-2.5 py-1 text-xs text-chip-plum-foreground">
                    <span className="flex items-center gap-1.5">
                      <RotateCcw className="size-3" />
                      {r.reason} · {tr(r.method)} · {fmt.time(r.at)}
                    </span>
                    <Money value={-r.amount} className="font-semibold" />
                  </div>
                ))}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="px-4 py-6 text-center text-sm text-muted-foreground">{t("noPayments")}</p>
      )}
    </Panel>
  );
}

function GuestPanel({ order: o }: { order: Order }) {
  const t = useTranslations("orders.detail");
  const tf = useTranslations("orders.for");
  const tt = useTranslations("data.tier");
  const ta = useTranslations("data.allergen");
  const fmt = useFormat();
  const l = useL();
  const customer = useDb((d) => (o.customerId ? d.customers[o.customerId] : undefined));
  const orders = useDb((d) => d.orders);
  const stats = useMemo(() => {
    if (!o.customerId) return null;
    let visits = 0;
    let spent = 0;
    for (const x of Object.values(orders)) {
      if (x.customerId !== o.customerId || x.status === "cancelled" || x.status === "draft") continue;
      visits++;
      spent += x.totals.total;
    }
    return { visits, spent };
  }, [orders, o.customerId]);

  if (!customer) {
    const name = o.guestName ?? (o.channel === "takeaway" ? tf("counter") : tf("walkIn"));
    return (
      <Panel title={t("guest")}>
        <div className="flex items-center gap-3 px-4 py-3">
          <PersonAvatar name={name} seed={o.id} />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{name}</p>
            {o.guestPhone ? (
              <p className="text-xs text-muted-foreground" dir="ltr">
                {fmt.digits(o.guestPhone)}
              </p>
            ) : null}
          </div>
        </div>
      </Panel>
    );
  }
  return (
    <Panel
      title={t("guest")}
      action={
        <StatusChip tone={customer.tier === "saffron" ? "plum" : customer.tier === "gold" ? "warning" : "neutral"} size="sm">
          {tt(customer.tier)}
        </StatusChip>
      }
    >
      <div className="space-y-3 px-4 py-3">
        <Link href={`/guests/customers/${customer.id}`} className="flex items-center gap-3 rounded-md outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-primary/40">
          <PersonAvatar name={customer.name} seed={customer.id} size="lg" />
          <div className="min-w-0">
            <p className="truncate font-medium">{l.name(customer)}</p>
            <p className="flex items-center gap-1 text-xs text-muted-foreground" dir="ltr">
              <Phone className="size-3" />
              {fmt.digits(customer.phone)}
            </p>
          </div>
        </Link>
        {stats ? (
          <dl className="grid grid-cols-3 gap-2 text-center">
            <Stat label={t("stat.visits")} value={fmt.integer(stats.visits)} />
            <Stat label={t("stat.spent")} value={fmt.money(stats.spent, { compact: true })} />
            <Stat label={t("stat.points")} value={fmt.integer(customer.points)} />
          </dl>
        ) : null}
        <div>
          <p className="mb-1 text-xs font-medium text-muted-foreground">{t("allergies")}</p>
          {customer.allergies.length ? (
            <div className="flex flex-wrap gap-1.5">
              {customer.allergies.map((a) => (
                <StatusChip key={a.allergen} tone={a.severity === "severe" ? "danger" : "warning"} size="sm">
                  <AlertTriangle className="size-3" />
                  {ta(a.allergen)}
                </StatusChip>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">{t("noAllergies")}</p>
          )}
        </div>
      </div>
    </Panel>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-muted/60 px-2 py-1.5">
      <dd className="text-sm font-semibold tabular-nums">{value}</dd>
      <dt className="truncate text-[11px] text-muted-foreground">{label}</dt>
    </div>
  );
}

function DeliveryPanel({ order: o }: { order: Order }) {
  const t = useTranslations("orders.detail");
  const fmt = useFormat();
  const d = o.delivery!;
  return (
    <Panel title={t("delivery")} action={<StatusChip tone="info" size="sm">{t("eta", { min: fmt.integer(d.etaMin) })}</StatusChip>}>
      <dl className="space-y-2 px-4 py-3 text-[0.8125rem]">
        <div className="flex gap-2">
          <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <dd>{d.address}</dd>
        </div>
        {d.riderName ? (
          <div className="flex gap-2">
            <Bike className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <dd>
              {t("rider")}: {d.riderName}
            </dd>
          </div>
        ) : null}
        {d.platform ? (
          <div className="flex justify-between gap-2">
            <dt className="text-muted-foreground">{t("platform")}</dt>
            <dd>{d.platform}</dd>
          </div>
        ) : null}
      </dl>
    </Panel>
  );
}

function InfoPanel({ order: o }: { order: Order }) {
  const t = useTranslations("orders.detail");
  const tsrc = useTranslations("data.orderSource");
  const fmt = useFormat();
  const l = useL();
  const tables = useDb((d) => d.tables);
  const server = useDb((d) => d.staff[o.serverId]);
  const register = useDb((d) => (o.registerId ? d.registers[o.registerId] : undefined));
  const codes = (o.tableIds ?? []).map((id) => tables[id]?.code).filter(Boolean);
  const rows: [string, React.ReactNode][] = [
    [t("source"), tsrc(o.source)],
    ...(codes.length
      ? ([
          [
            t("table"),
            <span key="t" className="font-mono" dir="ltr">
              {codes.join(" + ")}
            </span>,
          ],
        ] as [string, React.ReactNode][])
      : []),
    ...(o.guests ? ([[t("guests"), fmt.integer(o.guests)]] as [string, React.ReactNode][]) : []),
    ...(server
      ? ([
          [
            t("server"),
            <span key="s" className="inline-flex items-center gap-1.5">
              <PersonAvatar name={server.name} seed={server.id} size="xs" />
              {l.name(server)}
            </span>,
          ],
        ] as [string, React.ReactNode][])
      : []),
    ...(register ? ([[t("register"), l.t(register.name)]] as [string, React.ReactNode][]) : []),
  ];
  return (
    <Panel>
      <dl className="divide-y text-[0.8125rem]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-3 px-4 py-2">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="text-end font-medium">{v}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

const eventTone: Partial<Record<string, string>> = {
  created: "bg-info",
  paid: "bg-success",
  completed: "bg-success",
  served: "bg-success",
  ready: "bg-success",
  cancelled: "bg-destructive",
  voided: "bg-destructive",
  refunded: "bg-plum",
  recalled: "bg-warning",
};

function Timeline({ order: o }: { order: Order }) {
  const t = useTranslations("orders.detail");
  const te = useTranslations("orders.timeline");
  const fmt = useFormat();
  const l = useL();
  const staff = useDb((d) => d.staff);
  const events = [...o.timeline].sort((a, b) => a.at.localeCompare(b.at));
  return (
    <Panel title={t("timeline")}>
      <ol className="relative px-4 py-3">
        {events.map((e, i) => (
          <li key={`${e.at}-${e.kind}-${i}`} className="relative flex gap-3 pb-3 last:pb-0">
            {i < events.length - 1 ? <span className="absolute top-3 bottom-0 start-[5px] w-px bg-border" aria-hidden /> : null}
            <span className={cn("relative mt-1.5 size-[11px] shrink-0 rounded-full border-2 border-card", eventTone[e.kind] ?? "bg-muted-foreground/50")} />
            <div className="min-w-0 flex-1">
              <p className="flex items-baseline justify-between gap-2 text-[0.8125rem]">
                <span className="font-medium">{te(e.kind)}</span>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{fmt.time(e.at)}</span>
              </p>
              {e.text || (e.by && staff[e.by]) ? (
                <p className="text-xs text-muted-foreground">
                  {e.text ? l.t(e.text) : null}
                  {e.text && e.by && staff[e.by] ? " · " : null}
                  {e.by && staff[e.by] ? l.name(staff[e.by]) : null}
                </p>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
