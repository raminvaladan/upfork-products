"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { CircleDot, Globe, Tag } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { DataTable } from "@/components/data-table/data-table";
import { ColumnsMenu, ExportButton, SearchInput } from "@/components/data-table/toolbar";
import { NoResults } from "@/components/domain/empty-state";
import { FilterPopover } from "@/components/domain/filter-popover";
import { ReservationStatusChip } from "@/components/domain/status-chip";
import { Segmented } from "@/components/ui/segmented";
import { useFormat, useL } from "@/hooks/use-format";
import { endMs, startMs } from "@/lib/reservations";
import { dayStart, DAY } from "@/lib/time";
import type { Reservation, ReservationStatus } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { RsvIcons, TAGS, TagLabel, useRsvName } from "./rsv-bits";
import { RsvActionsMenu } from "./rsv-actions";
import { useRsvUrl } from "./use-rsv-url";

const STATUSES: ReservationStatus[] = ["pending", "confirmed", "arrived", "seated", "completed", "no_show", "cancelled"];
const SOURCES = ["phone", "walk_in", "website", "social", "partner"] as const;
export type ListScope = "day" | "upcoming" | "past";

export function ListView({ day, scope, onScope, onOpen, onEdit }: { day: string; scope: ListScope; onScope: (s: ListScope) => void; onOpen: (r: Reservation) => void; onEdit: (r: Reservation) => void }) {
  const t = useTranslations("reservations");
  const td = useTranslations("data");
  const fmt = useFormat();
  const l = useL();
  const name = useRsvName();
  const { q, set } = useRsvUrl();
  const reservations = useDb((d) => d.reservations);
  const tables = useDb((d) => d.tables);
  const staff = useDb((d) => d.staff);

  const inScope = useMemo(() => {
    const from = dayStart(day).getTime() + (scope === "past" ? -29 * DAY : 0);
    const to = dayStart(day).getTime() + (scope === "upcoming" ? 14 * DAY : DAY) + 6 * 3_600_000;
    const start = from + (scope === "day" ? 6 * 3_600_000 : 0);
    return Object.values(reservations).filter((r) => {
      const s = startMs(r);
      return s >= start && s < to;
    });
  }, [reservations, day, scope]);

  const rows = useMemo(() => {
    const needle = q.q.trim().toLowerCase();
    return inScope
      .filter((r) => (!q.status.length || q.status.includes(r.status)) && (!q.source.length || q.source.includes(r.source)) && (!q.tag.length || q.tag.some((x) => r.tags.includes(x))))
      .filter((r) => !needle || `${r.guestName} ${r.guestNameFa ?? ""} ${r.phone.replace(/\s/g, "")} ${r.code}`.toLowerCase().includes(needle.replace(/\s/g, "")))
      .sort((a, b) => (scope === "past" ? b.startAt.localeCompare(a.startAt) : a.startAt.localeCompare(b.startAt)));
  }, [inScope, q.q, q.status, q.source, q.tag, scope]);

  const count = <K extends string>(get: (r: Reservation) => K | K[]) => {
    const m = new Map<string, number>();
    for (const r of inScope) for (const k of ([] as K[]).concat(get(r))) m.set(k, (m.get(k) ?? 0) + 1);
    return m;
  };
  const sCount = count((r) => r.status);
  const srcCount = count((r) => r.source);
  const tagCount = count((r) => r.tags);

  const columns = useMemo<ColumnDef<Reservation, unknown>[]>(
    () => [
      {
        id: "guest",
        accessorFn: (r) => r.guestName,
        header: t("list.columns.guest"),
        meta: { label: t("list.columns.guest"), csv: (r) => `${r.guestName} (${r.phone})` },
        cell: ({ row: { original: r } }) => (
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="flex items-center gap-1.5 truncate font-medium">
              {name(r)}
              <RsvIcons r={r} max={3} className="text-muted-foreground" />
            </span>
            <span className="text-[11px] text-muted-foreground" dir="ltr">
              {fmt.digits(r.phone)}
            </span>
          </span>
        ),
      },
      {
        id: "when",
        accessorFn: (r) => r.startAt,
        header: t("list.columns.when"),
        meta: { label: t("list.columns.when"), csv: (r) => r.startAt },
        cell: ({ row: { original: r } }) => (
          <span className="flex flex-col leading-tight whitespace-nowrap tabular-nums">
            <span className="font-medium">{fmt.time(r.startAt)}</span>
            <span className="text-[11px] text-muted-foreground">{fmt.date(r.startAt, "monthDay")}</span>
          </span>
        ),
      },
      { id: "party", accessorFn: (r) => r.partySize, header: t("list.columns.party"), meta: { label: t("list.columns.party"), align: "end" }, cell: ({ row: { original: r } }) => <span className="font-semibold tabular-nums">{fmt.integer(r.partySize)}</span> },
      {
        id: "tables",
        accessorFn: (r) => r.tableIds.map((id) => tables[id]?.code).join("+"),
        header: t("list.columns.tables"),
        meta: { label: t("list.columns.tables") },
        cell: ({ row: { original: r } }) => (
          <span className="font-mono text-[0.8125rem] font-semibold whitespace-nowrap" dir="ltr">
            {r.tableIds.map((id) => tables[id]?.code).join(" + ") || "—"}
          </span>
        ),
      },
      { id: "duration", accessorFn: (r) => r.durationMin, header: t("list.columns.duration"), meta: { label: t("list.columns.duration") }, cell: ({ row: { original: r } }) => <span className="text-[0.8125rem] whitespace-nowrap text-muted-foreground tabular-nums" title={`${fmt.time(r.startAt)}–${fmt.time(endMs(r))}`}>{t("minutes", { count: fmt.integer(r.durationMin) })}</span> },
      { id: "status", accessorFn: (r) => r.status, header: t("list.columns.status"), meta: { label: t("list.columns.status"), csv: (r) => td(`reservationStatus.${r.status}`) }, cell: ({ row: { original: r } }) => <ReservationStatusChip status={r.status} size="sm" /> },
      {
        id: "tags",
        enableSorting: false,
        header: t("list.columns.tags"),
        meta: { label: t("list.columns.tags"), csv: (r) => r.tags.join(", ") },
        cell: ({ row: { original: r } }) =>
          r.tags.length || r.occasion ? (
            <span className="flex max-w-56 flex-wrap gap-x-2.5 gap-y-0.5 text-[0.75rem] text-muted-foreground">
              {r.occasion ? <span className="font-medium text-foreground">{td(`occasion.${r.occasion}`)}</span> : null}
              {r.tags.map((tag) => (
                <TagLabel key={tag} tag={tag} />
              ))}
            </span>
          ) : (
            <span className="text-muted-foreground/50">—</span>
          ),
      },
      { id: "source", accessorFn: (r) => r.source, header: t("list.columns.source"), meta: { label: t("list.columns.source"), csv: (r) => r.source }, cell: ({ row: { original: r } }) => <span className="text-[0.8125rem] whitespace-nowrap">{td(`rsvSource.${r.source}`)}</span> },
      {
        id: "createdBy",
        accessorFn: (r) => r.createdBy,
        header: t("list.columns.createdBy"),
        meta: { label: t("list.columns.createdBy") },
        cell: ({ row: { original: r } }) => <span className="text-[0.8125rem] whitespace-nowrap text-muted-foreground">{r.createdBy === "web" ? t("list.web") : staff[r.createdBy] ? l.name(staff[r.createdBy]).split(" ")[0] : "—"}</span>,
      },
      { id: "actions", enableSorting: false, enableHiding: false, header: () => <span className="sr-only">{t("list.columns.actions")}</span>, meta: { align: "end" }, cell: ({ row: { original: r } }) => <RsvActionsMenu r={r} onView={() => onOpen(r)} onEdit={() => onEdit(r)} /> },
    ],
    [t, td, fmt, l, name, tables, staff, onOpen, onEdit],
  );

  return (
    <DataTable
      data={rows}
      columns={columns}
      getRowId={(r) => r.id}
      onRowClick={onOpen}
      storageKey="reservations"
      initialSorting={[{ id: "when", desc: scope === "past" }]}
      empty={<NoResults onClear={() => void set({ q: "", status: [], source: [], tag: [] })} />}
      rowClassName={(r) => (r.status === "cancelled" || r.status === "no_show" ? "opacity-60" : undefined)}
      toolbar={(table) => (
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput value={q.q} onChange={(v) => void set({ q: v })} placeholder={t("list.search")} className="w-full sm:w-64" />
            <Segmented
              label={t("list.filters.range")}
              size="sm"
              value={scope}
              onChange={onScope}
              options={[
                { value: "day", label: t("list.scope.day") },
                { value: "upcoming", label: t("list.scope.upcoming") },
                { value: "past", label: t("list.scope.past") },
              ]}
            />
            <FilterPopover label={t("list.filters.status")} icon={<CircleDot className="size-3.5" />} value={q.status} onChange={(v) => void set({ status: v as ReservationStatus[] })} options={STATUSES.map((s) => ({ value: s, label: td(`reservationStatus.${s}`), count: sCount.get(s) ?? 0 }))} />
            <FilterPopover label={t("list.filters.source")} icon={<Globe className="size-3.5" />} value={q.source} onChange={(v) => void set({ source: v as (typeof SOURCES)[number][] })} options={SOURCES.map((s) => ({ value: s, label: td(`rsvSource.${s}`), count: srcCount.get(s) ?? 0 }))} />
            <FilterPopover label={t("list.filters.tag")} icon={<Tag className="size-3.5" />} value={q.tag} onChange={(v) => void set({ tag: v })} options={TAGS.map((s) => ({ value: s, label: <TagLabel tag={s} />, count: tagCount.get(s) ?? 0 }))} />
          </div>
          <div className="flex items-center gap-2">
            <ColumnsMenu table={table} />
            <ExportButton table={table} name="reservations" />
          </div>
        </div>
      )}
    />
  );
}
