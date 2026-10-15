"use client";

import { useLocale, useTranslations } from "next-intl";
import { LogoMark } from "@/components/brand/logo";
import { createFormat } from "@/lib/format";
import type { PurchaseOrder } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { useUi } from "@/store/ui";
import { poTotal } from "./lib";

/** The purchase order as an A4 page: letterhead, supplier, lines, total, signature. Printed in light colours. */
export function PoDocument({ po }: { po: PurchaseOrder }) {
  const t = useTranslations("inventory.po");
  const ti = useTranslations("inventory");
  const tu = useTranslations("common.units");
  const locale = useLocale() as "en" | "fa";
  const digits = useUi((s) => s.digits);
  const settings = useDb((d) => d.settings);
  const supplier = useDb((d) => d.suppliers[po.supplierId]);
  const ingredients = useDb((d) => d.ingredients);
  const staff = useDb((d) => d.staff);
  const fmt = createFormat({ locale, digits, calendar: settings.calendar[locale], timeZone: settings.timezone, currency: settings.currency });
  const L = (x: { en: string; fa: string } | undefined) => (x ? x[locale] || x.en : "");
  const by = staff[po.createdBy];

  return (
    <article className="flex min-h-[297mm] flex-col bg-white p-[16mm] text-[12px] text-[#1F1A16]" dir={locale === "fa" ? "rtl" : "ltr"}>
      <header className="flex items-start justify-between gap-6 border-b-2 border-[#1F1A16] pb-5">
        <div className="flex items-center gap-3">
          <LogoMark size={44} />
          <div>
            <p className="font-display text-[20px] leading-tight font-semibold">{L(settings.storeName)}</p>
            <p className="text-[11px] text-[#6B5E52]">{L(settings.address)}</p>
            <p className="text-[11px] text-[#6B5E52]" dir="ltr">
              {settings.phone} · {settings.email}
            </p>
          </div>
        </div>
        <div className="text-end">
          <p className="font-display text-[22px] font-semibold tracking-tight uppercase">{t("detail.document")}</p>
          <p className="font-mono text-[14px] font-semibold" dir="ltr">
            {po.code}
          </p>
          <p className="mt-1 text-[11px] text-[#6B5E52]">{fmt.date(po.createdAt, "long")}</p>
        </div>
      </header>

      <section className="mt-6 grid grid-cols-2 gap-8">
        <div>
          <p className="mb-1 text-[10px] font-semibold tracking-widest text-[#6B5E52] uppercase">{t("detail.to")}</p>
          <p className="text-[14px] font-semibold">{L(supplier?.name)}</p>
          <p>{supplier?.contactName}</p>
          <p dir="ltr" className="text-start rtl:text-end">
            {supplier?.phone}
          </p>
          <p dir="ltr" className="text-start rtl:text-end">
            {supplier?.email}
          </p>
        </div>
        <div>
          <p className="mb-1 text-[10px] font-semibold tracking-widest text-[#6B5E52] uppercase">{t("detail.deliverBy")}</p>
          <p className="text-[14px] font-semibold">{fmt.date(po.expectedAt, "full")}</p>
          <p>{L(settings.address)}</p>
          {by ? <p className="mt-2 text-[11px] text-[#6B5E52]">{t("detail.createdBy", { name: locale === "fa" ? by.nameFa || by.name : by.name })}</p> : null}
        </div>
      </section>

      <table className="mt-8 w-full border-collapse text-[12px]">
        <thead>
          <tr className="border-y border-[#1F1A16] text-[10px] tracking-wider uppercase">
            <th className="w-8 py-2 text-start font-semibold">#</th>
            <th className="py-2 text-start font-semibold">{ti("stock.columns.ingredient")}</th>
            <th className="py-2 text-end font-semibold">{t("detail.ordered")}</th>
            <th className="py-2 text-end font-semibold">{t("detail.cost")}</th>
            <th className="py-2 text-end font-semibold">{t("detail.total")}</th>
          </tr>
        </thead>
        <tbody>
          {po.lines.map((l, i) => {
            const ing = ingredients[l.ingredientId];
            return (
              <tr key={l.ingredientId} className="border-b border-[#E5DDD3]">
                <td className="py-2 tabular-nums">{fmt.integer(i + 1)}</td>
                <td className="py-2">
                  <span className="font-medium">{L(ing?.name)}</span>
                  <span className="ms-2 text-[10px] text-[#6B5E52]">{locale === "fa" ? ing?.name.en : ing?.name.fa}</span>
                </td>
                <td className="py-2 text-end tabular-nums">
                  {fmt.number(l.qty, { maximumFractionDigits: 3 })} {ing ? tu(ing.unit) : ""}
                </td>
                <td className="py-2 text-end tabular-nums">{fmt.money(l.unitCost)}</td>
                <td className="py-2 text-end font-medium tabular-nums">{fmt.money(Math.round(l.qty * l.unitCost))}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={4} className="pt-3 text-end text-[13px] font-semibold">
              {t("detail.total")}
            </td>
            <td className="pt-3 text-end text-[15px] font-bold tabular-nums">{fmt.money(poTotal(po))}</td>
          </tr>
        </tfoot>
      </table>

      {po.notes ? <p className="mt-6 rounded border border-[#E5DDD3] p-3 text-[11px]">{po.notes}</p> : null}

      <footer className="mt-auto grid grid-cols-2 gap-10 pt-16 text-[11px] text-[#6B5E52]">
        <div className="border-t border-[#1F1A16] pt-1.5">{t("detail.from")}: {L(settings.storeName)}</div>
        <div className="border-t border-[#1F1A16] pt-1.5">{t("detail.to")}: {L(supplier?.name)}</div>
      </footer>
    </article>
  );
}
