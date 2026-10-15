"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { useMemo, type ReactNode } from "react";
import { DataTable } from "@/components/data-table/data-table";
import { ColumnsMenu } from "@/components/data-table/toolbar";
import { useFormat, useL } from "@/hooks/use-format";
import type { Promotion } from "@/mock/types";
import { ChannelIcons } from "../components/channel-toggles";
import { ScheduleChip } from "../components/schedule";
import type { PromoState, PromoStats } from "../lib/promo";
import { useWindowText } from "./coupon-ticket";
import { CouponCode, PromoStateChip, UsageBar, usePromoValue } from "./promo-bits";

export type PromoRow = { p: Promotion; state: PromoState; stats: PromoStats | undefined };

/** Every promotion with its rules, timing, usage and what it cost or brought in. */
export function PromotionsTable({ rows, counting, onOpen, empty, coupons }: { rows: PromoRow[]; counting: boolean; onOpen: (p: Promotion) => void; empty: ReactNode; coupons: boolean }) {
  const t = useTranslations("menu.promotions");
  const tk = useTranslations("data.promotionKind");
  const fmt = useFormat();
  const l = useL();
  const value = usePromoValue();
  const windowText = useWindowText();

  const columns = useMemo<ColumnDef<PromoRow, unknown>[]>(() => {
    const cols: ColumnDef<PromoRow, unknown>[] = [];
    if (coupons) cols.push({ id: "code", accessorFn: (r) => r.p.code ?? "", header: t("col.code"), meta: { label: t("col.code"), sticky: true }, cell: ({ row: { original: r } }) => (r.p.code ? <CouponCode code={r.p.code} /> : null) });
    cols.push(
      {
        id: "name",
        accessorFn: (r) => l.t(r.p.name),
        header: t("col.name"),
        meta: { label: t("col.name"), className: "min-w-48" },
        cell: ({ row: { original: r } }) => (
          <div>
            <p className="font-medium">{l.t(r.p.name)}</p>
            <p className="text-xs text-muted-foreground">{tk(r.p.kind)}</p>
          </div>
        ),
      },
      { id: "value", accessorFn: (r) => r.p.discount.value, header: t("col.value"), meta: { label: t("col.value"), align: "end" }, cell: ({ row: { original: r } }) => <span className="font-semibold tabular-nums">{value(r.p)}</span> },
      { id: "min", accessorFn: (r) => r.p.minOrder ?? 0, header: t("col.minOrder"), meta: { label: t("col.minOrder"), align: "end" }, cell: ({ row: { original: r } }) => <span className="tabular-nums">{r.p.minOrder ? fmt.money(r.p.minOrder) : "—"}</span> },
      { id: "cap", accessorFn: (r) => r.p.discount.cap ?? 0, header: t("col.cap"), meta: { label: t("col.cap"), align: "end" }, cell: ({ row: { original: r } }) => <span className="tabular-nums">{r.p.discount.cap ? fmt.money(r.p.discount.cap) : "—"}</span> },
      { id: "channels", header: t("col.channels"), enableSorting: false, meta: { label: t("col.channels") }, cell: ({ row: { original: r } }) => <ChannelIcons value={r.p.channels} /> },
      { id: "schedule", header: t("col.schedule"), enableSorting: false, meta: { label: t("col.schedule") }, cell: ({ row: { original: r } }) => <ScheduleChip schedule={r.p.schedule} /> },
      { id: "window", accessorFn: (r) => r.p.startsAt ?? "", header: t("col.validity"), meta: { label: t("col.validity") }, cell: ({ row: { original: r } }) => <span className="text-xs whitespace-nowrap">{windowText(r.p)}</span> },
      { id: "usage", accessorFn: (r) => r.stats?.uses ?? 0, header: t("col.usage"), meta: { label: t("col.usage") }, cell: ({ row: { original: r } }) => <UsageBar used={counting ? null : (r.stats?.uses ?? 0)} limit={r.p.usageLimit} /> },
      {
        id: "impact",
        accessorFn: (r) => r.stats?.discount ?? 0,
        header: t("col.impact"),
        meta: { label: t("col.impact"), align: "end" },
        cell: ({ row: { original: r } }) =>
          counting ? (
            <span className="inline-block h-3 w-16 animate-pulse rounded bg-muted" />
          ) : (
            <div className="text-end text-xs tabular-nums">
              <p className="font-medium">{fmt.money(r.stats?.sales ?? 0, { compact: true })}</p>
              <p className="text-destructive-ink">−{fmt.money(r.stats?.discount ?? 0, { compact: true })}</p>
            </div>
          ),
      },
      { id: "state", accessorFn: (r) => r.state, header: t("col.status"), meta: { label: t("col.status") }, cell: ({ row: { original: r } }) => <PromoStateChip state={r.state} /> },
    );
    return cols;
  }, [coupons, t, tk, l, fmt, value, windowText, counting]);

  return (
    <DataTable
      data={rows}
      columns={columns}
      getRowId={(r) => r.p.id}
      onRowClick={(r) => onOpen(r.p)}
      pageSizes={null}
      storageKey={coupons ? "menu-coupons" : "menu-auto-promos"}
      empty={empty}
      toolbar={(table) => (
        <div className="flex justify-end">
          <ColumnsMenu table={table} />
        </div>
      )}
    />
  );
}
