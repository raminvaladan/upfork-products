"use client";

import { useLocale, useTranslations } from "next-intl";
import { LogoMark } from "@/components/brand/logo";
import { currencies } from "@/config/currency";
import { createFormat } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PaymentMethod, Shift } from "@/mock/types";
import { useDb } from "@/store/hooks";
import type { ShiftSummary } from "@/store/selectors-finance";
import { useUi } from "@/store/ui";

/**
 * The X-report (mid-shift, nothing counted yet) or Z-report (closed: counted, variance and the notes and coins).
 * One layout for the 80 mm roll and A4 — the paper decides the width, the text scales with it.
 */
export function ShiftReport({ shift, summary, kind, paper, byMethod, now }: { shift: Shift; summary: ShiftSummary; kind: "x" | "z"; paper: "80mm" | "a4"; byMethod: { method: PaymentMethod; amount: number; count: number }[]; now: number }) {
  const t = useTranslations("finance.shifts");
  const tm = useTranslations("data.paymentMethod");
  const locale = useLocale() as "en" | "fa";
  const digits = useUi((s) => s.digits);
  const settings = useDb((d) => d.settings);
  const staff = useDb((d) => d.staff);
  const registers = useDb((d) => d.registers);
  const fmt = createFormat({ locale, digits, calendar: settings.calendar[locale], timeZone: settings.timezone, currency: settings.currency });
  const name = (id?: string) => (id && staff[id] ? (locale === "fa" ? staff[id].nameFa || staff[id].name : staff[id].name) : "—");
  const L = (x: { en: string; fa: string } | undefined) => (x ? x[locale] || x.en : "");
  const variance = kind === "z" && shift.countedTotal !== undefined ? shift.countedTotal - (shift.expectedCash ?? summary.expected) : null;
  const a4 = paper === "a4";
  const spec = currencies[settings.currency];

  return (
    <div className={cn("bg-white text-black", a4 ? "min-h-[297mm] px-[18mm] py-[16mm] text-[13px]" : "px-[4mm] py-[5mm] font-mono text-[11px] leading-[1.5]")} dir={locale === "fa" ? "rtl" : "ltr"}>
      <header className={cn("text-center", a4 && "mb-6 flex items-center justify-between text-start")}>
        <div className={cn(a4 ? "flex items-center gap-3" : "")}>
          <LogoMark size={a4 ? 44 : 34} className={a4 ? "" : "mx-auto mb-1"} />
          <div>
            <p className={cn("font-display font-semibold", a4 ? "text-[20px]" : "text-[1.4em]")}>{L(settings.storeName)}</p>
            <p>{L(registers[shift.registerId]?.name)}</p>
          </div>
        </div>
        <p className={cn("font-bold tracking-widest uppercase", a4 ? "text-[24px]" : "mt-2 text-[1.3em]")}>{kind === "z" ? t("report.z") : t("report.x")}</p>
      </header>
      {!a4 ? <Rule /> : null}
      <section className={cn(a4 && "grid grid-cols-2 gap-x-10")}>
        <div>
          <Row k={t("report.opened")} v={`${name(shift.openedBy)} · ${fmt.dateTime(shift.openedAt)}`} />
          {shift.closedAt ? <Row k={t("report.closed")} v={`${name(shift.closedBy)} · ${fmt.dateTime(shift.closedAt)}`} /> : null}
          <Row k={t("report.printed")} v={fmt.dateTime(now)} />
        </div>
      </section>
      <Rule />
      <p className="mb-1 font-bold">{t("report.byMethod")}</p>
      {byMethod.map((m) => (
        <Row key={m.method} k={`${tm(m.method)} (${fmt.integer(m.count)})`} v={fmt.money(m.amount)} />
      ))}
      <Rule />
      <p className="mb-1 font-bold">{t("report.drawer")}</p>
      <Row k={t("float")} v={fmt.money(summary.float)} />
      <Row k={t("cashSales")} v={fmt.money(summary.cashSales)} />
      {summary.refunds ? <Row k={t("cashRefunds")} v={`− ${fmt.money(summary.refunds)}`} /> : null}
      {summary.payIns ? <Row k={t("payIns")} v={fmt.money(summary.payIns)} /> : null}
      {summary.payOuts ? <Row k={t("payOuts")} v={`− ${fmt.money(summary.payOuts)}`} /> : null}
      <Row k={t("expected")} v={fmt.money(shift.expectedCash ?? summary.expected)} strong />
      {kind === "z" && shift.countedTotal !== undefined ? (
        <>
          <Row k={t("count.counted")} v={fmt.money(shift.countedTotal)} strong />
          <Row k={t("count.variance")} v={variance === 0 ? t("count.exact") : `${variance! > 0 ? "+" : "−"}${fmt.money(Math.abs(variance!))}`} strong />
          {shift.counted ? (
            <>
              <Rule />
              <p className="mb-1 font-bold">{t("report.denominations")}</p>
              {spec.denominations
                .filter((dn) => (shift.counted?.[String(dn)] ?? 0) > 0)
                .map((dn) => (
                  <Row key={dn} k={`${fmt.money(dn)} × ${fmt.integer(shift.counted![String(dn)])}`} v={fmt.money(dn * shift.counted![String(dn)])} />
                ))}
            </>
          ) : null}
        </>
      ) : null}
      {shift.movements.length ? (
        <>
          <Rule />
          {shift.movements.map((m) => (
            <Row key={m.id} k={`${m.type === "pay_in" ? t("payIn") : t("payOut")} · ${m.reason}`} v={`${m.type === "pay_in" ? "" : "− "}${fmt.money(m.amount)}`} />
          ))}
        </>
      ) : null}
      <div className={cn("grid grid-cols-2 gap-6", a4 ? "mt-24" : "mt-8")}>
        <div className="border-t border-black pt-1 text-center text-[0.9em]">{t("report.signature")}</div>
        <div className="border-t border-black pt-1 text-center text-[0.9em]">{t("report.signature")}</div>
      </div>
    </div>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className={cn("flex justify-between gap-3", strong && "text-[1.15em] font-bold")}>
      <span>{k}</span>
      <span className="tabular-nums">{v}</span>
    </div>
  );
}

function Rule() {
  return <div className="my-2 border-t border-dashed border-black" />;
}
