"use client";

/**
 * The 80 mm (or 58 mm) customer receipt. Pure layout from data — the POS, Orders (reprints) and the Settings
 * receipt designer all use it; `receipt` overrides the store's receipt options for live previews.
 * Always shown through <PrintPreview>. Black on white: thermal paper has no dark mode.
 */
import { useLocale, useTranslations } from "next-intl";
import { GirihPattern, LogoMark } from "@/components/brand/logo";
import { QrCode } from "@/components/domain/qr-code";
import type { Paper } from "@/components/print/print-preview";
import { createFormat } from "@/lib/format";
import { lineTotal } from "@/lib/order-math";
import { discountAmount } from "@/lib/pricing";
import { useUi } from "@/store/ui";
import type { Customer, DiningTable, Order, Payment, Settings, StaffMember } from "@/mock/types";
import { useDb } from "@/store/hooks";

export type ReceiptProps = {
  order: Order;
  payments: Payment[];
  settings: Settings;
  server?: StaffMember;
  customer?: Customer;
  tables?: DiningTable[];
  reprint?: boolean;
  /** Absolute review link for the QR; defaults to /{locale}/m/<table>?review=<order> on this site. */
  reviewUrl?: string;
  /** Live overrides from the receipt designer. */
  receipt?: Partial<Settings["receipt"]>;
};

export const receiptPaper = (settings: Pick<Settings, "receipt">, override?: Partial<Settings["receipt"]>): Paper => ((override?.paperWidth ?? settings.receipt.paperWidth) === 58 ? "58mm" : "80mm");

const Rule = ({ dashed = true }: { dashed?: boolean }) => <div className={`my-2 border-t border-black ${dashed ? "border-dashed" : ""}`} />;

function Line({ label, value, strong, sub }: { label: React.ReactNode; value: React.ReactNode; strong?: boolean; sub?: boolean }) {
  return (
    <div className={`flex justify-between gap-2 ${strong ? "text-[1.15em] font-bold" : ""} ${sub ? "ps-3 text-[0.9em]" : ""}`}>
      <span className="min-w-0">{label}</span>
      <span className="shrink-0 tabular-nums">{value}</span>
    </div>
  );
}

export function Receipt({ order, payments, settings, server, customer, tables = [], reprint, reviewUrl, receipt }: ReceiptProps) {
  const t = useTranslations("print");
  const td = useTranslations("data");
  const locale = useLocale() as "en" | "fa";
  const digits = useUi((s) => s.digits);
  const r = { ...settings.receipt, ...receipt };
  const fmt = createFormat({ locale, digits, calendar: settings.calendar[locale], timeZone: settings.timezone, currency: order.currency });
  const other = locale === "fa" ? "en" : "fa";
  const L = (x: { en: string; fa: string } | undefined) => (x ? x[locale] || x.en : "");
  const money = (n: number) => fmt.money(n);
  const codes = tables.map((x) => x.code).join(" + ");
  const live = order.lines.filter((l) => !l.voided);
  const cash = payments.filter((p) => p.method === "cash" && p.tendered);
  const change = cash.reduce((s, p) => s + Math.max(0, (p.tendered ?? 0) - p.amount), 0);
  const review = reviewUrl ?? (typeof window !== "undefined" ? `${window.location.origin}/${locale}/m/${tables[0]?.code ?? "takeaway"}?review=${order.id}` : "");
  const name = (p?: { name: string; nameFa?: string }) => (p ? (locale === "fa" ? p.nameFa || p.name : p.name) : "");

  return (
    <div className="relative bg-white px-[4mm] pt-[5mm] pb-[3mm] font-mono text-black" style={{ fontSize: `${11 * r.fontScale}px`, lineHeight: 1.45 }} dir={locale === "fa" ? "rtl" : "ltr"}>
      {reprint ? <div className="absolute end-[4mm] top-[4mm] rotate-[-8deg] border-2 border-black px-1.5 text-[1.1em] font-bold tracking-widest">{t("reprint")}</div> : null}
      <header className="text-center">
        {r.showLogo ? <LogoMark size={40} className="mx-auto mb-1.5" /> : null}
        <p className="font-display text-[1.6em] leading-tight font-semibold">{L(r.header)}</p>
        {r.bilingual ? <p className="text-[0.95em]">{r.header[other]}</p> : null}
        <p className="mt-1">{L(settings.address)}</p>
        <p dir="ltr">{settings.phone}</p>
        <p>
          {t("receipt.taxId")} <bdi dir="ltr">{settings.taxId}</bdi> · {t("receipt.businessId")} <bdi dir="ltr">{settings.businessId}</bdi>
        </p>
      </header>
      <Rule dashed={false} />
      <div className="space-y-0.5">
        <Line label={<span className="text-[1.3em] font-bold">{fmt.digits(`#${order.number}`)}</span>} value={<span>{fmt.dateTime(order.closedAt ?? order.createdAt)}</span>} />
        <Line label={td(`channel.${order.channel}`)} value={codes ? `${t("receipt.table")} ${fmt.digits(codes)}` : order.guestName ?? ""} />
        {order.guests && order.channel === "dine_in" ? <Line label={t("receipt.guests")} value={fmt.integer(order.guests)} /> : null}
        {server ? <Line label={t("receipt.server")} value={name(server)} /> : null}
        {customer ? <Line label={t("receipt.customer")} value={name(customer)} /> : null}
      </div>
      <Rule />
      <div className="space-y-1.5">
        {live.map((l) => {
          const gross = lineTotal(l);
          const off = l.discount ? discountAmount({ kind: l.discount.kind, value: l.discount.value, cap: l.discount.cap }, gross) : 0;
          return (
            <div key={l.id}>
              <Line label={<span className="font-semibold">{`${fmt.integer(l.qty)} × ${L(l.nameSnapshot)}`}</span>} value={money(gross)} />
              {r.bilingual ? <div className="ps-3 text-[0.85em] opacity-80">{l.nameSnapshot[other]}</div> : null}
              {l.comboChoices?.map((c) => <div key={c.slotId} className="ps-3 text-[0.9em]">· {L(c.nameSnapshot)}</div>)}
              {l.modifiers.map((m) => (
                <Line key={`${m.groupId}:${m.optionId}`} sub label={`+ ${L(m.nameSnapshot)}${m.qty ? ` × ${fmt.integer(m.qty)}` : ""}`} value={m.priceDelta ? money(m.priceDelta * (m.qty ?? 1) * l.qty) : ""} />
              ))}
              {l.qty > 1 ? <div className="ps-3 text-[0.85em]">{t("receipt.each", { price: money(gross / l.qty) })}</div> : null}
              {off ? <Line sub label={L(l.discount?.label)} value={`−${money(off)}`} /> : null}
            </div>
          );
        })}
      </div>
      <Rule />
      <div className="space-y-0.5">
        <Line label={t("receipt.subtotal")} value={money(order.totals.subtotal - order.totals.lineDiscounts)} />
        {order.discounts.filter((d) => d.amount).map((d) => (
          <Line key={d.id} label={d.code ? `${t("receipt.discount")} ${d.code}` : L(d.label)} value={`−${money(d.amount)}`} />
        ))}
        {order.totals.serviceCharge ? <Line label={t("receipt.service", { pct: fmt.percent(order.serviceChargePct / 100) })} value={money(order.totals.serviceCharge)} /> : null}
        {r.showTaxBreakdown
          ? order.totals.taxes.filter((x) => x.amount).map((x) => <Line key={x.taxClassId} label={`${settings.taxInclusive ? t("receipt.taxIncluded") : t("receipt.tax")} ${L(x.name)} ${fmt.percent(x.rate / 100)}`} value={money(x.amount)} />)
          : <Line label={settings.taxInclusive ? t("receipt.taxIncluded") : t("receipt.tax")} value={money(order.totals.tax)} />}
        {order.totals.tip ? <Line label={t("receipt.tip")} value={money(order.totals.tip)} /> : null}
        {order.totals.rounding ? <Line label={t("receipt.rounding")} value={money(order.totals.rounding)} /> : null}
      </div>
      <Rule dashed={false} />
      <Line strong label={t("receipt.total")} value={money(order.totals.total)} />
      <Rule dashed={false} />
      <div className="space-y-0.5">
        {payments.map((p) => (
          <div key={p.id}>
            <Line label={`${td(`paymentMethod.${p.method}`)}${p.reference ? ` ${p.reference}` : ""}`} value={money(p.amount)} />
            {p.method === "cash" && p.tendered ? <Line sub label={t("receipt.tendered")} value={money(p.tendered)} /> : null}
          </div>
        ))}
        {change ? <Line strong label={t("receipt.change")} value={money(change)} /> : null}
        {order.totals.balance > 0 ? <Line strong label={t("receipt.balance")} value={money(order.totals.balance)} /> : null}
      </div>
      {customer ? (
        <>
          <Rule />
          <Line label={t("receipt.pointsBalance")} value={fmt.integer(customer.points)} />
        </>
      ) : null}
      {r.showQr && review ? (
        <div className="mt-3 flex flex-col items-center gap-1 text-center">
          <QrCode value={review} size={96} quiet={1} title={t("receipt.review")} />
          <p className="text-[0.9em]">{t("receipt.review")}</p>
        </div>
      ) : null}
      <footer className="relative mt-3 overflow-hidden border-t border-black pt-2 pb-3 text-center">
        <GirihPattern className="absolute inset-0 text-black" opacity={0.14} id="receipt-girih" />
        <p className="relative font-semibold">{r.footer[locale]}</p>
        {r.bilingual ? <p className="relative" dir={other === "fa" ? "rtl" : "ltr"}>{r.footer[other]}</p> : null}
        <p className="relative mt-1 text-[0.8em]">{L(settings.legalText)}</p>
      </footer>
    </div>
  );
}

/** The receipt of a stored order, read from the store (Orders reprints, the POS). */
export function OrderReceipt({ orderId, reprint, receipt }: { orderId: string; reprint?: boolean; receipt?: Partial<Settings["receipt"]> }) {
  const order = useDb((d) => d.orders[orderId]);
  const allPayments = useDb((d) => d.payments);
  const settings = useDb((d) => d.settings);
  const staff = useDb((d) => d.staff);
  const customers = useDb((d) => d.customers);
  const tables = useDb((d) => d.tables);
  if (!order) return null;
  return (
    <Receipt
      order={order}
      payments={order.paymentIds.map((id) => allPayments[id]).filter(Boolean)}
      settings={settings}
      server={staff[order.serverId]}
      customer={order.customerId ? customers[order.customerId] : undefined}
      tables={(order.tableIds ?? []).map((id) => tables[id]).filter(Boolean)}
      reprint={reprint}
      receipt={receipt}
    />
  );
}
