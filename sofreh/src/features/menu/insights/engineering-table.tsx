"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { DataTable } from "@/components/data-table/data-table";
import { useFormat, useL } from "@/hooks/use-format";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useDb } from "@/store/hooks";
import { ItemThumb } from "../components/item-thumb";
import type { EngRow } from "../lib/engineering";
import { classTone } from "./engineering-chart";

/** The matrix as a table: the numbers behind each point, the class and what to do about it. */
export function EngineeringTable({ rows }: { rows: EngRow[] }) {
  const t = useTranslations("menu.insights");
  const fmt = useFormat();
  const l = useL();
  const router = useRouter();
  const items = useDb((d) => d.items);
  const categories = useDb((d) => d.categories);
  const columns = useMemo<ColumnDef<EngRow, unknown>[]>(
    () => [
      {
        id: "dish",
        accessorFn: (r) => l.t(items[r.itemId]?.name),
        header: t("col.dish"),
        meta: { label: t("col.dish"), sticky: true },
        cell: ({ row: { original: r } }) => (
          <div className="flex items-center gap-2.5 py-1">
            <ItemThumb itemId={r.itemId} size={36} />
            <div className="min-w-0">
              <p className="truncate font-medium">{l.t(items[r.itemId]?.name)}</p>
              <p className="text-xs text-muted-foreground">{l.t(categories[r.categoryId]?.name)}</p>
            </div>
          </div>
        ),
      },
      { id: "sold", accessorFn: (r) => r.sold, header: t("col.sold"), meta: { label: t("col.sold"), align: "end" }, cell: ({ getValue }) => <span className="tabular-nums">{fmt.integer(getValue() as number)}</span> },
      { id: "mix", accessorFn: (r) => r.mix, header: t("col.mix"), meta: { label: t("col.mix"), align: "end" }, cell: ({ getValue }) => <span className="tabular-nums">{fmt.percent(getValue() as number, 1)}</span> },
      { id: "pop", accessorFn: (r) => r.popIndex, header: t("col.pop"), meta: { label: t("col.pop"), align: "end" }, cell: ({ getValue }) => <span className="tabular-nums">{fmt.number(getValue() as number, { maximumFractionDigits: 2 })}</span> },
      { id: "price", accessorFn: (r) => r.avgPrice, header: t("col.price"), meta: { label: t("col.price"), align: "end" }, cell: ({ getValue }) => <span className="tabular-nums">{fmt.money(getValue() as number)}</span> },
      { id: "cost", accessorFn: (r) => r.cost, header: t("col.cost"), meta: { label: t("col.cost"), align: "end" }, cell: ({ getValue }) => <span className="text-muted-foreground tabular-nums">{fmt.money(getValue() as number)}</span> },
      { id: "cm", accessorFn: (r) => r.cm, header: t("col.cm"), meta: { label: t("col.cm"), align: "end" }, cell: ({ getValue }) => <span className="font-medium tabular-nums">{fmt.money(getValue() as number)}</span> },
      { id: "totalCm", accessorFn: (r) => r.totalCm, header: t("col.totalCm"), meta: { label: t("col.totalCm"), align: "end" }, cell: ({ getValue }) => <span className="tabular-nums">{fmt.money(getValue() as number, { compact: true })}</span> },
      {
        id: "class",
        accessorFn: (r) => r.cls,
        header: t("col.class"),
        meta: { label: t("col.class") },
        cell: ({ row: { original: r } }) => <span className={cn("inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium", classTone[r.cls].chip)}>{t(`class.${r.cls}`)}</span>,
      },
      {
        id: "action",
        accessorFn: (r) => r.action,
        header: t("col.action"),
        meta: { label: t("col.action") },
        cell: ({ row: { original: r } }) => (
          <div className="max-w-56">
            <p className="text-sm font-medium">{t(`action.${r.action}`)}</p>
            <p className="line-clamp-1 text-xs text-muted-foreground">{t(`actionHint.${r.action}`)}</p>
          </div>
        ),
      },
    ],
    [t, l, fmt, items, categories],
  );
  return <DataTable data={rows} columns={columns} getRowId={(r) => r.itemId} initialSorting={[{ id: "totalCm", desc: true }]} onRowClick={(r) => router.push(`/menu/items/${r.itemId}?tab=pricing`)} storageKey="menu-engineering" pageSize={10} />;
}
