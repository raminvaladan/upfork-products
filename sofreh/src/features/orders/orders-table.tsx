"use client";

import type { ColumnDef, Table } from "@tanstack/react-table";
import { CheckCheck, Download, Printer } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, type ReactNode } from "react";
import { toast } from "sonner";
import { DataTable } from "@/components/data-table/data-table";
import { exportCsv } from "@/components/data-table/toolbar";
import { ElapsedTimer } from "@/components/domain/elapsed";
import { Money } from "@/components/domain/money";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { OrderStatusChip } from "@/components/domain/status-chip";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useFormat, useL } from "@/hooks/use-format";
import { dateKey } from "@/lib/time";
import { api } from "@/mock/api";
import type { Order } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";
import { KITCHEN, slaFor } from "@/store/selectors";
import { ChannelLabel, OrderFor, OrderThumbs, PaidChip } from "./order-bits";
import { OrderActionsMenu } from "./order-actions";
import { paidState } from "./selectors";

export function OrdersTable({ rows, loading, onOpen, empty, toolbar }: { rows: Order[]; loading?: boolean; onOpen: (o: Order) => void; empty: ReactNode; toolbar?: (table: Table<Order>) => ReactNode }) {
  const t = useTranslations("orders");
  const td = useTranslations("data");
  const fmt = useFormat();
  const l = useL();
  const now = useNow(30_000);
  const staff = useDb((d) => d.staff);
  const payments = useDb((d) => d.payments);
  const tables = useDb((d) => d.tables);
  const customers = useDb((d) => d.customers);
  const stations = useDb((d) => d.stations);
  const settings = useDb((d) => d.settings);
  const db = useMemo(() => ({ staff, payments, tables, customers, stations, settings }), [staff, payments, tables, customers, stations, settings]);

  const columns = useMemo<ColumnDef<Order, unknown>[]>(() => {
    const today = now ? dateKey(now) : "";
    return [
      {
        id: "number",
        accessorFn: (o) => o.number,
        header: t("columns.number"),
        meta: { label: t("columns.number"), csv: (o) => `#${o.number}` },
        cell: ({ row: { original: o } }) => (
          <span className="flex flex-col leading-tight">
            <span className="font-mono text-[0.8125rem] font-semibold" dir="ltr">
              #{fmt.digits(o.number)}
            </span>
            {dateKey(new Date(o.createdAt)) !== today ? <span className="text-[11px] text-muted-foreground">{fmt.date(o.createdAt, "monthDay")}</span> : null}
          </span>
        ),
      },
      {
        id: "channel",
        accessorFn: (o) => o.channel,
        header: t("columns.channel"),
        meta: { label: t("columns.channel"), csv: (o) => td(`channel.${o.channel}`) },
        cell: ({ row: { original: o } }) => <ChannelLabel channel={o.channel} />,
      },
      {
        id: "status",
        accessorFn: (o) => o.status,
        header: t("columns.status"),
        meta: { label: t("columns.status"), csv: (o) => td(`orderStatus.${o.status}`) },
        cell: ({ row: { original: o } }) => <OrderStatusChip status={o.status} size="sm" />,
      },
      {
        id: "for",
        accessorFn: (o) => o.tableIds?.[0] ?? o.guestName ?? "",
        header: t("columns.for"),
        meta: { label: t("columns.for"), className: "max-w-56" },
        cell: ({ row: { original: o } }) => <OrderFor order={o} db={db} />,
      },
      {
        id: "items",
        accessorFn: (o) => o.lines.reduce((s, x) => s + (x.voided ? 0 : x.qty), 0),
        header: t("columns.items"),
        meta: { label: t("columns.items") },
        cell: ({ row: { original: o } }) => <OrderThumbs order={o} />,
      },
      {
        id: "server",
        accessorFn: (o) => o.serverId,
        header: t("columns.server"),
        meta: { label: t("columns.server"), csv: (o) => db.staff[o.serverId]?.name ?? "" },
        cell: ({ row: { original: o } }) => {
          const s = db.staff[o.serverId];
          return s ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex items-center gap-2">
                  <PersonAvatar name={s.name} seed={s.id} size="xs" />
                  <span className="hidden text-[0.8125rem] xl:inline">{l.name(s).split(" ")[0]}</span>
                </span>
              </TooltipTrigger>
              <TooltipContent>{l.name(s)}</TooltipContent>
            </Tooltip>
          ) : null;
        },
      },
      {
        id: "total",
        accessorFn: (o) => o.totals.total,
        header: t("columns.total"),
        meta: { label: t("columns.total"), align: "end", csv: (o) => fmt.moneyNumber(o.totals.total) },
        cell: ({ row: { original: o } }) => <Money value={o.totals.total} className="font-semibold" />,
      },
      {
        id: "paid",
        accessorFn: (o) => paidState(o, db.payments),
        header: t("columns.paid"),
        meta: { label: t("columns.paid"), csv: (o) => t(`paid.${paidState(o, db.payments)}`) },
        cell: ({ row: { original: o } }) => (o.status === "cancelled" ? <span className="text-muted-foreground">—</span> : <PaidChip state={paidState(o, db.payments)} />),
      },
      {
        id: "placed",
        accessorFn: (o) => o.createdAt,
        header: t("columns.placed"),
        meta: { label: t("columns.placed"), csv: (o) => o.createdAt },
        cell: ({ row: { original: o } }) => (
          <span className="text-[0.8125rem] whitespace-nowrap text-muted-foreground tabular-nums" title={fmt.dateTime(o.createdAt)}>
            {now ? fmt.relative(o.createdAt, now) : fmt.time(o.createdAt)}
          </span>
        ),
      },
      {
        id: "sla",
        enableSorting: false,
        header: t("columns.sla"),
        meta: { label: t("columns.sla") },
        cell: ({ row: { original: o } }) => {
          if (KITCHEN.includes(o.status)) {
            const station = o.lines.find((x) => x.sentAt && x.kdsState !== "done")?.stationId ?? "grill";
            const sla = slaFor(db, station);
            return <ElapsedTimer since={o.acceptedAt ?? o.createdAt} warn={sla.warn} late={sla.late} className="text-[0.8125rem] font-semibold" />;
          }
          if (o.status === "ready") return <ElapsedTimer since={o.readyAt} warn={4} late={8} className="text-[0.8125rem] font-semibold" />;
          return <span className="text-muted-foreground/50">—</span>;
        },
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        header: () => <span className="sr-only">{t("actions.label")}</span>,
        meta: { align: "end" },
        cell: ({ row: { original: o } }) => <OrderActionsMenu order={o} onView={() => onOpen(o)} />,
      },
    ];
  }, [t, td, fmt, l, db, now, onOpen]);

  return (
    <DataTable
      data={rows}
      columns={columns}
      getRowId={(o) => o.id}
      loading={loading}
      onRowClick={onOpen}
      selectable
      storageKey="orders"
      toolbar={toolbar}
      initialSorting={[{ id: "placed", desc: true }]}
      empty={empty}
      rowClassName={(o) => (o.flags.includes("rush") && KITCHEN.includes(o.status) ? "bg-chip-danger/30" : undefined)}
      bulkActions={(sel, clear) => (
        <>
          <Button
            size="sm"
            variant="ghost"
            onClick={async () => {
              const ready = sel.filter((o) => o.status === "ready" || o.status === "preparing" || o.status === "accepted");
              for (const o of ready) await api.orders.serve(o.id).catch(() => undefined);
              toast.success(t("bulk.served", { count: ready.length }));
              clear();
            }}
          >
            <CheckCheck />
            {t("bulk.markServed")}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              toast.success(t("bulk.printed", { count: sel.length }));
              clear();
            }}
          >
            <Printer />
            {t("bulk.print")}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              const lines = ["number,channel,status,total,placed", ...sel.map((o) => [`#${o.number}`, o.channel, o.status, fmt.moneyNumber(o.totals.total), o.createdAt].join(","))];
              const a = document.createElement("a");
              a.href = URL.createObjectURL(new Blob(["﻿" + lines.join("\n")], { type: "text/csv" }));
              a.download = "orders-selection.csv";
              a.click();
              clear();
            }}
          >
            <Download />
            {t("bulk.export")}
          </Button>
        </>
      )}
    />
  );
}

export { exportCsv };
