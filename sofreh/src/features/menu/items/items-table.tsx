"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { useMemo, type ReactNode } from "react";
import { DataTable } from "@/components/data-table/data-table";
import { ColumnsMenu } from "@/components/data-table/toolbar";
import { StatusChip } from "@/components/domain/status-chip";
import { AllergenIcon, DietMarks } from "@/components/icons/diet";
import { Icon } from "@/components/icons/icon";
import { Ltr } from "@/components/domain/money";
import { Switch } from "@/components/ui/switch";
import { useFormat, useL } from "@/hooks/use-format";
import { useRouter } from "@/i18n/navigation";
import { useDb, useNow } from "@/store/hooks";
import { ItemThumb } from "../components/item-thumb";
import type { ItemRow } from "../selectors";
import { InlinePrice } from "./inline-price";
import { MarginChip } from "./margin-chip";

type Props = {
  rows: ItemRow[];
  canEdit: boolean;
  showCosts: boolean;
  empty: ReactNode;
  summary: ReactNode;
  bulkActions: (rows: ItemRow[], clear: () => void) => ReactNode;
  onToggle86: (row: ItemRow, on: boolean) => void;
};

/** The dense view: every column a menu manager scans, sortable, with in-place price and 86 switches. */
export function ItemsTable({ rows, canEdit, showCosts, empty, summary, bulkActions, onToggle86 }: Props) {
  const t = useTranslations("menu.items");
  const fmt = useFormat();
  const l = useL();
  const router = useRouter();
  const now = useNow(60_000);
  const categories = useDb((d) => d.categories);
  const stations = useDb((d) => d.stations);
  const dietStyle = useDb((d) => d.settings.dietMarking);

  const columns = useMemo<ColumnDef<ItemRow, unknown>[]>(() => {
    const cols: ColumnDef<ItemRow, unknown>[] = [
      {
        id: "name",
        accessorFn: (r) => l.t(r.item.name),
        header: t("col.dish"),
        enableHiding: false,
        meta: { label: t("col.dish"), sticky: true, className: "min-w-64", csv: (r) => `${r.item.name.en} / ${r.item.name.fa}` },
        cell: ({ row: { original: r } }) => (
          <div className="flex items-center gap-3 py-1.5">
            <ItemThumb itemId={r.item.id} size={44} className={r.item.availability.status !== "available" ? "grayscale" : undefined} />
            <div className="min-w-0">
              <p className="truncate font-medium">{l.t(r.item.name)}</p>
              <p className="truncate text-xs text-muted-foreground">
                <span dir={l.fa ? "ltr" : "rtl"}>{l.fa ? r.item.name.en : r.item.name.fa}</span>
                <span className="mx-1.5 opacity-50">·</span>
                <Ltr mono className="text-[11px]">{r.item.sku}</Ltr>
              </p>
            </div>
          </div>
        ),
      },
      {
        id: "category",
        accessorFn: (r) => l.t(categories[r.item.categoryId]?.name),
        header: t("col.category"),
        meta: { label: t("col.category") },
        cell: ({ row: { original: r } }) => {
          const c = categories[r.item.categoryId];
          return c ? (
            <span className="inline-flex h-6 items-center gap-1.5 rounded-full px-2 text-xs font-medium text-foreground/80" style={{ background: `var(--plate-${c.key})` }}>
              <Icon name={c.icon} className="size-3.5" />
              {l.t(c.name)}
            </span>
          ) : null;
        },
      },
      {
        id: "price",
        accessorFn: (r) => r.item.price.amount,
        header: t("col.price"),
        meta: { label: t("col.price"), align: "end", csv: (r) => fmt.moneyNumber(r.item.price.amount) },
        cell: ({ row: { original: r } }) => <InlinePrice item={r.item} disabled={!canEdit} />,
      },
    ];
    if (showCosts)
      cols.push(
        {
          id: "cost",
          accessorFn: (r) => r.cost,
          header: t("col.cost"),
          meta: { label: t("col.cost"), align: "end", csv: (r) => fmt.moneyNumber(r.cost) },
          cell: ({ row: { original: r } }) => (
            <span className="text-muted-foreground tabular-nums">
              {fmt.money(r.cost)}
              {r.costMode === "manual" ? <span className="ms-1 text-[10px] uppercase">{t("manualShort")}</span> : null}
            </span>
          ),
        },
        {
          id: "margin",
          accessorFn: (r) => r.margin.marginPct,
          header: t("col.margin"),
          meta: { label: t("col.margin"), align: "end", csv: (r) => Math.round(r.margin.marginPct * 100) },
          cell: ({ row: { original: r } }) => <MarginChip row={r} />,
        },
      );
    cols.push(
      {
        id: "diet",
        header: t("col.diet"),
        enableSorting: false,
        meta: { label: t("col.diet"), csv: (r) => [...r.item.diet, ...r.item.allergens].join(" ") },
        cell: ({ row: { original: r } }) => (
          <div className="flex items-center gap-2">
            <DietMarks diet={r.item.diet} style={dietStyle} max={2} />
            {r.item.allergens.length ? (
              <span className="flex items-center gap-0.5 border-s ps-2 text-muted-foreground">
                {r.item.allergens.slice(0, 3).map((a) => (
                  <AllergenIcon key={a} allergen={a} />
                ))}
                {r.item.allergens.length > 3 ? <span className="text-[11px] tabular-nums">+{fmt.integer(r.item.allergens.length - 3)}</span> : null}
              </span>
            ) : null}
          </div>
        ),
      },
      {
        id: "modifiers",
        accessorFn: (r) => r.item.modifierGroupIds.length,
        header: t("col.modifiers"),
        meta: { label: t("col.modifiers"), align: "end" },
        cell: ({ getValue }) => <span className="tabular-nums text-muted-foreground">{fmt.integer(getValue() as number)}</span>,
      },
      {
        id: "station",
        accessorFn: (r) => l.t(stations[r.item.stationId]?.name),
        header: t("col.station"),
        meta: { label: t("col.station") },
        cell: ({ row: { original: r } }) => (
          <span className="inline-flex items-center gap-1.5 text-sm whitespace-nowrap">
            <span className="size-2 rounded-full" style={{ background: stations[r.item.stationId]?.color }} />
            {l.t(stations[r.item.stationId]?.name)}
          </span>
        ),
      },
      {
        id: "available",
        accessorFn: (r) => r.item.availability.status,
        header: t("col.available"),
        meta: { label: t("col.available"), align: "center" },
        cell: ({ row: { original: r } }) => (
          <div className="flex justify-center" onClick={(e) => e.stopPropagation()}>
            <Switch checked={r.item.availability.status === "available"} disabled={!canEdit || r.item.availability.status === "hidden"} onCheckedChange={(on) => onToggle86(r, !on)} aria-label={t("availableLabel", { name: l.t(r.item.name) })} />
          </div>
        ),
      },
      {
        id: "status",
        accessorFn: (r) => (r.item.active ? r.item.availability.status : "inactive"),
        header: t("col.status"),
        meta: { label: t("col.status") },
        cell: ({ row: { original: r } }) =>
          !r.item.active ? (
            <StatusChip tone="neutral">{t("status.inactive")}</StatusChip>
          ) : r.item.availability.status === "86" ? (
            <StatusChip tone="danger">{r.item.availability.auto86 ? t("auto86") : t("availability.86")}</StatusChip>
          ) : r.item.availability.status === "hidden" ? (
            <StatusChip tone="plum">{t("availability.hidden")}</StatusChip>
          ) : (
            <StatusChip tone="success">{t("status.onSale")}</StatusChip>
          ),
      },
      {
        id: "updated",
        accessorFn: (r) => r.item.updatedAt,
        header: t("col.updated"),
        meta: { label: t("col.updated"), align: "end" },
        cell: ({ row: { original: r } }) => <span className="text-xs whitespace-nowrap text-muted-foreground">{now ? fmt.relative(r.item.updatedAt, now) : fmt.date(r.item.updatedAt, "monthDay")}</span>,
      },
    );
    return cols;
  }, [t, l, fmt, categories, stations, dietStyle, canEdit, showCosts, now, onToggle86]);

  return (
    <DataTable
      data={rows}
      columns={columns}
      getRowId={(r) => r.item.id}
      selectable={canEdit}
      bulkActions={bulkActions}
      onRowClick={(r) => router.push(`/menu/items/${r.item.id}`)}
      storageKey="menu-items"
      empty={empty}
      pageSize={25}
      rowClassName={(r) => (!r.item.active ? "opacity-70" : undefined)}
      toolbar={(table) => (
        <div className="flex items-center justify-between gap-3">
          {summary}
          <ColumnsMenu table={table} />
        </div>
      )}
    />
  );
}
