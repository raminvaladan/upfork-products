"use client";

import { useLocale, useTranslations } from "next-intl";
import { GirihPattern, LogoMark } from "@/components/brand/logo";
import { QrCode } from "@/components/domain/qr-code";
import { createFormat } from "@/lib/format";
import { partyName } from "@/lib/invoice";
import { cn } from "@/lib/utils";
import type { Invoice, Payment } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { useUi } from "@/store/ui";

const stampStyle = { paid: "border-[#2E7D4F] text-[#2E7D4F]", void: "border-[#B4232F] text-[#B4232F]", refunded: "border-[#7E4A96] text-[#7E4A96]", overdue: "border-[#B4232F] text-[#B4232F]" } as const;

/**
 * The invoice as an A4 page in light colours (it's paper): bilingual heading, letterhead with tax IDs, bill-to,
 * lines with tax classes, the tax breakdown, totals, payments, a QR code and the girih pattern along the foot.
 * Works on a saved invoice and on the editor's draft alike.
 */
export function InvoiceDocument({ inv, payments = [], className }: { inv: Invoice; payments?: Payment[]; className?: string }) {
  const t = useTranslations("finance.invoice.doc");
  const tf = useTranslations("finance");
  const tm = useTranslations("data.paymentMethod");
  const locale = useLocale() as "en" | "fa";
  const digits = useUi((s) => s.digits);
  const settings = useDb((d) => d.settings);
  const order = useDb((d) => (inv.orderId ? d.orders[inv.orderId] : undefined));
  const fmt = createFormat({ locale, digits, calendar: settings.calendar[locale], timeZone: settings.timezone, currency: inv.currency });
  const L = (x: { en: string; fa: string } | undefined) => (x ? x[locale] || x.en : "");
  const other = (x: { en: string; fa: string } | undefined) => (x ? (locale === "fa" ? x.en : x.fa) : "");
  const taxRate = (id: string) => settings.taxClasses.find((x) => x.id === id)?.rate ?? 0;
  const stamp = inv.status === "paid" || inv.status === "void" || inv.status === "refunded" || inv.status === "overdue" ? inv.status : null;
  const url = typeof window !== "undefined" ? `${window.location.origin}/${locale}/finance/invoices/${inv.id}` : inv.code;
  const tt = inv.totals;

  return (
    <article className={cn("relative flex min-h-[297mm] flex-col overflow-hidden bg-white text-[12px] text-[#1F1A16]", className)} dir={locale === "fa" ? "rtl" : "ltr"} style={{ colorScheme: "light" }}>
      <div className="flex-1 px-[16mm] pt-[14mm]">
        <header className="flex items-start justify-between gap-8">
          <div className="flex items-start gap-3">
            <LogoMark size={52} />
            <div>
              <p className="font-display text-[22px] leading-tight font-semibold">{L(settings.storeName)}</p>
              <p className="text-[13px] text-[#6B5E52]" lang={locale === "fa" ? "en" : "fa"}>
                {other(settings.storeName)}
              </p>
              <p className="mt-1.5 max-w-[80mm] text-[11px] leading-relaxed text-[#6B5E52]">
                {L(settings.address)}
                <br />
                <span dir="ltr">
                  {settings.phone} · {settings.email} · {settings.website}
                </span>
              </p>
            </div>
          </div>
          <div className="text-end">
            <p className="font-display text-[30px] leading-none font-semibold tracking-tight">{locale === "fa" ? t("titleFa") : t("title")}</p>
            <p className="mt-1 text-[14px] text-[#6B5E52]">{locale === "fa" ? t("title") : t("titleFa")}</p>
            <dl className="mt-3 space-y-0.5 text-[11px]">
              <div className="flex justify-end gap-2">
                <dt className="text-[#6B5E52]">{t("number")}</dt>
                <dd className="font-mono font-semibold" dir="ltr">
                  {inv.code}
                </dd>
              </div>
              <div className="flex justify-end gap-2">
                <dt className="text-[#6B5E52]">{t("issued")}</dt>
                <dd>{fmt.date(inv.issuedAt, "long")}</dd>
              </div>
              {inv.dueAt ? (
                <div className="flex justify-end gap-2">
                  <dt className="text-[#6B5E52]">{t("due")}</dt>
                  <dd className="font-semibold">{fmt.date(inv.dueAt, "long")}</dd>
                </div>
              ) : null}
              {order ? (
                <div className="flex justify-end gap-2">
                  <dt className="text-[#6B5E52]">{t("order")}</dt>
                  <dd className="font-mono" dir="ltr">
                    #{order.number}
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>
        </header>

        <section className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-6 border-y border-[#E5DDD3] py-5">
          <div>
            <p className="mb-1 text-[10px] font-semibold tracking-[0.18em] text-[#6B5E52] uppercase">{t("billTo")}</p>
            <p className="text-[15px] font-semibold">{partyName(inv.customer.name, tf("walkInGuest"))}</p>
            {inv.customer.address ? <p className="text-[11px] text-[#6B5E52]">{inv.customer.address}</p> : null}
            <p className="text-[11px] text-[#6B5E52]" dir="ltr">
              {[inv.customer.phone, inv.customer.email].filter(Boolean).join(" · ")}
            </p>
            {inv.customer.taxId ? (
              <p className="mt-1 text-[11px]">
                {t("taxId")}: <span className="font-mono" dir="ltr">{inv.customer.taxId}</span>
              </p>
            ) : null}
          </div>
          <div className="flex justify-center">
            {stamp ? <div className={cn("pointer-events-none rotate-[-12deg] rounded-md border-[3px] px-4 py-1 font-display text-[24px] font-bold tracking-[0.18em] whitespace-nowrap uppercase opacity-75", stampStyle[stamp])}>{t(`stamp.${stamp}`)}</div> : null}
          </div>
          <div className="text-end text-[11px] text-[#6B5E52]">
            <p>
              {t("taxId")}: <span className="font-mono text-[#1F1A16]" dir="ltr">{settings.taxId}</span>
            </p>
            <p>
              {t("businessId")}: <span className="font-mono text-[#1F1A16]" dir="ltr">{settings.businessId}</span>
            </p>
          </div>
        </section>

        <table className="mt-6 w-full border-collapse">
          <thead>
            <tr className="border-b-2 border-[#1F1A16] text-[10px] tracking-wider uppercase">
              <th className="w-8 py-2 text-start font-semibold">#</th>
              <th className="py-2 text-start font-semibold">{t("item")}</th>
              <th className="w-14 py-2 text-end font-semibold">{t("qty")}</th>
              <th className="w-28 py-2 text-end font-semibold">{t("price")}</th>
              <th className="w-16 py-2 text-end font-semibold">{t("tax")}</th>
              <th className="w-28 py-2 text-end font-semibold">{t("amount")}</th>
            </tr>
          </thead>
          <tbody>
            {inv.lines.map((l, i) => (
              <tr key={l.id} className="border-b border-[#EFE8DF] align-top">
                <td className="py-2.5 text-[#6B5E52] tabular-nums">{fmt.integer(i + 1)}</td>
                <td className="py-2.5">
                  <span className="font-medium">{L(l.description)}</span>
                  {other(l.description) && other(l.description) !== L(l.description) ? <span className="block text-[10px] text-[#8A7D70]">{other(l.description)}</span> : null}
                  {l.discount ? <span className="block text-[10px] text-[#2E7D4F]">− {fmt.money(l.discount)}</span> : null}
                </td>
                <td className="py-2.5 text-end tabular-nums">{fmt.number(l.qty)}</td>
                <td className="py-2.5 text-end tabular-nums">{fmt.money(l.unitPrice)}</td>
                <td className="py-2.5 text-end text-[#6B5E52] tabular-nums">{fmt.percent(taxRate(l.taxClassId) / 100)}</td>
                <td className="py-2.5 text-end font-medium tabular-nums">{fmt.money(l.qty * l.unitPrice - (l.discount ?? 0))}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <section className="mt-6 flex items-start justify-between gap-10">
          <div className="max-w-[80mm] space-y-4 text-[11px]">
            {payments.length ? (
              <div>
                <p className="mb-1 text-[10px] font-semibold tracking-[0.18em] text-[#6B5E52] uppercase">{t("payments")}</p>
                <ul className="space-y-0.5">
                  {payments.map((p) => (
                    <li key={p.id} className="flex justify-between gap-6">
                      <span>
                        {tm(p.method)} · {fmt.date(p.at, "medium")}
                        {p.reference ? <span className="ms-1 font-mono text-[10px] text-[#8A7D70]">{p.reference}</span> : null}
                      </span>
                      <span className="tabular-nums">{fmt.money(p.amount - p.tip)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {inv.notes ? (
              <div>
                <p className="mb-1 text-[10px] font-semibold tracking-[0.18em] text-[#6B5E52] uppercase">{t("notes")}</p>
                <p className="leading-relaxed">{inv.notes}</p>
              </div>
            ) : null}
            {inv.voidReason ? <p className="font-medium text-[#B4232F]">{inv.voidReason}</p> : null}
          </div>
          <dl className="w-[78mm] shrink-0 space-y-1 text-[12px]">
            <Row label={t("subtotal")} value={fmt.money(tt.subtotal)} />
            {tt.lineDiscounts + tt.orderDiscounts ? <Row label={t("discounts")} value={`− ${fmt.money(tt.lineDiscounts + tt.orderDiscounts)}`} /> : null}
            {tt.serviceCharge ? <Row label={t("service")} value={fmt.money(tt.serviceCharge)} /> : null}
            {tt.taxes.map((x) => (
              <Row key={x.taxClassId} label={`${L(x.name)} ${fmt.percent(x.rate / 100)}`} value={fmt.money(x.amount)} muted />
            ))}
            <div className="!mt-2 flex items-baseline justify-between border-t-2 border-[#1F1A16] pt-2">
              <dt className="text-[14px] font-semibold">{t("total")}</dt>
              <dd className="font-display text-[20px] font-semibold tabular-nums">{fmt.money(tt.total)}</dd>
            </div>
            {tt.paid ? <Row label={t("paid")} value={`− ${fmt.money(tt.paid)}`} /> : null}
            {inv.status !== "void" && tt.balance > 0 ? (
              <div className="flex items-baseline justify-between rounded bg-[#F6EEDF] px-2 py-1.5">
                <dt className="font-semibold">{t("balance")}</dt>
                <dd className="text-[15px] font-bold tabular-nums">{fmt.money(tt.balance)}</dd>
              </div>
            ) : null}
          </dl>
        </section>
      </div>

      <footer className="relative mt-10 px-[16mm] pb-[10mm]">
        <div className="flex items-end justify-between gap-6 border-t border-[#E5DDD3] pt-5">
          <div>
            <p className="font-display text-[15px] font-semibold">{t("thanks")}</p>
            <p className="text-[11px] text-[#6B5E52]">{L(settings.tagline)}</p>
          </div>
          <div className="flex items-center gap-3">
            <p className="max-w-[40mm] text-end text-[10px] text-[#6B5E52]">{t("scan")}</p>
            <QrCode value={url} size={72} title={inv.code} />
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-[6mm] overflow-hidden text-[#C98B2B]">
          <GirihPattern className="absolute inset-0" opacity={0.55} id={`inv-girih-${inv.id}`} />
        </div>
      </footer>
    </article>
  );
}

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className={cn("flex items-baseline justify-between gap-4", muted && "text-[11px] text-[#6B5E52]")}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
