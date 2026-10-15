"use client";

/** List view: every table in a sortable table (status, party, time seated, server, check, next booking). */
import type { ColumnDef } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { DataTable } from "@/components/data-table/data-table";
import { ExportButton, SearchInput } from "@/components/data-table/toolbar";
import { ElapsedTimer } from "@/components/domain/elapsed";
import { NoResults } from "@/components/domain/empty-state";
import { Money } from "@/components/domain/money";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { TableStatusChip } from "@/components/domain/status-chip";
import { useFormat, useL } from "@/hooks/use-format";
import type { DiningTable, Reservation, StaffMember, TableStatus } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";
import { isOccupied, nextReservationByTable } from "../selectors";

type Row = { t: DiningTable; zone: string; server?: StaffMember; total: number; rsv?: Reservation; seated: number };
const ORDER: TableStatus[] = ["bill_requested", "dessert", "served", "ordered", "seated", "reserved", "cleaning", "available", "out_of_service"];

export function FloorList({ zone, onOpen }: { zone: string; onOpen: (id: string) => void }) {
  const t = useTranslations("floor.list");
  const ts = useTranslations("data.tableStatus");
  const fmt = useFormat();
  const l = useL();
  const tables = useDb((d) => d.tables);
  const zones = useDb((d) => d.zones);
  const staff = useDb((d) => d.staff);
  const orders = useDb((d) => d.orders);
  const reservations = useDb((d) => d.reservations);
  const now = useNow(30_000);
  const [q, setQ] = useState("");

  const rows = useMemo<Row[]>(() => {
    const soon = now ? nextReservationByTable({ reservations }, now, 180) : new Map<string, Reservation>();
    const needle = q.trim().toLowerCase();
    return Object.values(tables)
      .filter((x) => zone === "all" || x.zoneId === zone)
      .map((x) => {
        const busy = isOccupied(x) && !x.mergedInto;
        const server = busy && x.serverId ? staff[x.serverId] : undefined;
        return { t: x, zone: l.t(zones[x.zoneId]?.name), server, total: busy && x.currentOrderId ? orders[x.currentOrderId]?.totals.total ?? 0 : 0, rsv: soon.get(x.id), seated: busy && x.seatedAt ? new Date(x.seatedAt).getTime() : 0 };
      })
      .filter((r) => !needle || r.t.code.toLowerCase().includes(needle) || r.zone.toLowerCase().includes(needle) || (r.server && (r.server.name.toLowerCase().includes(needle) || r.server.nameFa.includes(needle))));
  }, [tables, zones, staff, orders, reservations, now, zone, q, l]);

  const columns = useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      {
        id: "code",
        accessorFn: (r) => r.t.code,
        header: t("table"),
        sortingFn: (a, b) => a.original.t.code.localeCompare(b.original.t.code, "en", { numeric: true }),
        meta: { csv: (r) => r.t.code },
        cell: ({ row }) => (
          <div className="leading-tight">
            <div className="font-semibold tabular-nums">{fmt.digits(row.original.t.code)}</div>
            <div className="text-xs text-muted-foreground">{row.original.zone}</div>
          </div>
        ),
      },
      { id: "seats", accessorFn: (r) => r.t.seats, header: t("seats"), meta: { align: "end" }, cell: ({ row }) => <span className="tabular-nums">{fmt.integer(row.original.t.seats)}</span> },
      {
        id: "status",
        accessorFn: (r) => ORDER.indexOf(r.t.status),
        header: t("status"),
        meta: { csv: (r) => ts(r.t.status) },
        cell: ({ row }) => <TableStatusChip status={row.original.t.status} size="sm" />,
      },
      { id: "guests", accessorFn: (r) => (isOccupied(r.t) ? r.t.guests ?? 0 : 0), header: t("guests"), meta: { align: "end" }, cell: ({ row }) => <span className="tabular-nums">{isOccupied(row.original.t) && !row.original.t.mergedInto ? fmt.integer(row.original.t.guests ?? 0) : "—"}</span> },
      {
        id: "seated",
        accessorFn: (r) => (r.seated ? -r.seated : Number.NEGATIVE_INFINITY),
        header: t("seated"),
        meta: { align: "end", csv: (r) => (r.seated ? fmt.time(r.seated) : "") },
        cell: ({ row }) => (row.original.seated ? <ElapsedTimer since={row.original.seated} warn={60} late={90} format="minutes" /> : <span className="text-muted-foreground">—</span>),
      },
      {
        id: "server",
        accessorFn: (r) => (r.server ? l.name(r.server) : ""),
        header: t("server"),
        cell: ({ row }) =>
          row.original.server ? (
            <span className="flex items-center gap-2">
              <PersonAvatar name={row.original.server.name} seed={row.original.server.id} size="xs" />
              <span className="truncate">{l.name(row.original.server)}</span>
            </span>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      { id: "check", accessorFn: (r) => r.total, header: t("check"), meta: { align: "end", csv: (r) => fmt.moneyNumber(r.total) }, cell: ({ row }) => (row.original.total ? <Money value={row.original.total} className="font-medium" /> : <span className="text-muted-foreground">—</span>) },
      {
        id: "next",
        accessorFn: (r) => r.rsv?.startAt ?? "~",
        header: t("next"),
        meta: { csv: (r) => (r.rsv ? `${fmt.time(r.rsv.startAt)} ${r.rsv.guestName}` : "") },
        cell: ({ row }) =>
          row.original.rsv ? (
            <span className="text-sm">
              <span className="font-medium tabular-nums">{fmt.time(row.original.rsv.startAt)}</span> <span className="text-muted-foreground">{l.fa ? row.original.rsv.guestNameFa ?? row.original.rsv.guestName : row.original.rsv.guestName}</span>
            </span>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
    ],
    [t, ts, fmt, l],
  );

  return (
    <DataTable
      data={rows}
      columns={columns}
      getRowId={(r) => r.t.id}
      onRowClick={(r) => onOpen(r.t.id)}
      initialSorting={[{ id: "code", desc: false }]}
      storageKey="floor-list"
      pageSizes={null}
      empty={<NoResults onClear={() => setQ("")} />}
      toolbar={(table) => (
        <div className="flex items-center justify-between gap-2">
          <SearchInput value={q} onChange={setQ} placeholder={t("search")} className="w-full max-w-xs" />
          <ExportButton table={table} name="tables" />
        </div>
      )}
    />
  );
}
