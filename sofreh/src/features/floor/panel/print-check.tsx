"use client";

/** The guest check for a table on an 80 mm roll: store header, table and server, lines, totals, thank-you. */
import { useTranslations } from "next-intl";
import { useFormat, useL } from "@/hooks/use-format";
import type { DiningTable, Order } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";

export function PrintCheck({ table, order }: { table: DiningTable; order: Order }) {
  const t = useTranslations("floor.check");
  const fmt = useFormat();
  const l = useL();
  const settings = useDb((d) => d.settings);
  const server = useDb((d) => d.staff[order.serverId]);
  const now = useNow(60_000);
  const row = (label: string, value: number, strong?: boolean) => (
    <div className={strong ? "flex justify-between border-t border-dashed border-black/40 pt-1.5 text-[15px] font-bold" : "flex justify-between"}>
      <span>{label}</span>
      <span className="tabular-nums">{fmt.money(value)}</span>
    </div>
  );
  const lines = order.lines.filter((x) => !x.voided);
  const tot = order.totals;
  return (
    <div className="px-5 py-6 font-mono text-[12px] leading-relaxed" dir={l.fa ? "rtl" : "ltr"}>
      <div className="text-center">
        <div className="font-display text-xl font-semibold">{l.t(settings.storeName)}</div>
        <div className="text-[11px]">{l.t(settings.address)}</div>
        <div className="mt-2 text-[13px] font-bold tracking-wide uppercase rtl:tracking-normal">{t("title")}</div>
      </div>
      <div className="my-3 grid grid-cols-2 gap-x-2 border-y border-dashed border-black/40 py-2 text-[11px]">
        <span>
          {t("table")}: <b>{fmt.digits(table.code)}</b>
        </span>
        <span className="text-end">
          {t("order")}: <b>{fmt.digits(`#${order.number}`)}</b>
        </span>
        <span>
          {t("guests")}: {fmt.integer(order.guests ?? table.guests ?? 0)}
        </span>
        <span className="text-end">{server ? l.name(server) : ""}</span>
        <span className="col-span-2">{now ? fmt.dateTime(now) : ""}</span>
      </div>
      <div className="space-y-1">
        {lines.map((x) => (
          <div key={x.id}>
            <div className="flex justify-between gap-2">
              <span>
                {fmt.integer(x.qty)} × {l.t(x.nameSnapshot)}
              </span>
              <span className="tabular-nums">{fmt.money((x.unitPrice + x.modifiers.reduce((s, m) => s + m.priceDelta * (m.qty ?? 1), 0)) * x.qty)}</span>
            </div>
            {x.modifiers.length ? <div className="ps-4 text-[11px] opacity-75">{x.modifiers.map((m) => l.t(m.nameSnapshot)).join(" · ")}</div> : null}
          </div>
        ))}
      </div>
      <div className="mt-3 space-y-0.5 border-t border-dashed border-black/40 pt-2">
        {row(t("subtotal"), tot.subtotal)}
        {tot.lineDiscounts + tot.orderDiscounts ? row(t("discount"), -(tot.lineDiscounts + tot.orderDiscounts)) : null}
        {tot.serviceCharge ? row(t("service"), tot.serviceCharge) : null}
        {tot.tax ? row(settings.taxInclusive ? t("taxIncluded") : t("tax"), tot.tax) : null}
        {tot.paid ? row(t("paid"), -tot.paid) : null}
        {row(t("total"), tot.paid ? tot.balance : tot.total, true)}
      </div>
      <p className="mt-4 text-center text-[11px]">{t("tipLine")}</p>
      <p className="mt-1 text-center text-[11px]">{l.t(settings.receipt.footer)}</p>
    </div>
  );
}
