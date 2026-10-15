"use client";

import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type Row,
  type RowSelectionState,
  type SortingState,
  type Table as TanTable,
  type VisibilityState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { useUi } from "@/store/ui";

export type ColumnMeta = {
  label?: string;
  align?: "start" | "end" | "center";
  /** Value for CSV export (defaults to the accessor value). */
  csv?: (row: unknown) => string | number;
  className?: string;
  headerClassName?: string;
  /** Stick to the start edge when the table scrolls sideways. */
  sticky?: boolean;
};

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData, TValue> {
    label?: string;
    align?: "start" | "end" | "center";
    csv?: (row: TData) => string | number;
    className?: string;
    headerClassName?: string;
    sticky?: boolean;
  }
}

const readPrefs = (key?: string): VisibilityState => {
  if (!key) return {};
  try {
    return JSON.parse(localStorage.getItem(`sofreh:table:${key}`) ?? "{}") as VisibilityState;
  } catch {
    return {};
  }
};

export type DataTableProps<T> = {
  data: T[];
  columns: ColumnDef<T, unknown>[];
  getRowId: (row: T) => string;
  loading?: boolean;
  onRowClick?: (row: T) => void;
  selectable?: boolean;
  bulkActions?: (rows: T[], clear: () => void) => ReactNode;
  pageSize?: number;
  storageKey?: string;
  empty?: ReactNode;
  initialSorting?: SortingState;
  toolbar?: (table: TanTable<T>) => ReactNode;
  rowClassName?: (row: T) => string | undefined;
  /** Rows per page choices; set to null to hide paging (short lists). */
  pageSizes?: number[] | null;
  className?: string;
};

export function DataTable<T>({
  data,
  columns,
  getRowId,
  loading,
  onRowClick,
  selectable,
  bulkActions,
  pageSize = 25,
  storageKey,
  empty,
  initialSorting = [],
  toolbar,
  rowClassName,
  pageSizes = [10, 25, 50, 100],
  className,
}: DataTableProps<T>) {
  const t = useTranslations("common.table");
  const fmt = useFormat();
  const density = useUi((s) => s.density);
  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const [selection, setSelection] = useState<RowSelectionState>({});
  const [visibility, setVisibility] = useState<VisibilityState>({});
  useEffect(() => setVisibility(readPrefs(storageKey)), [storageKey]);
  useEffect(() => {
    if (!storageKey) return;
    try {
      localStorage.setItem(`sofreh:table:${storageKey}`, JSON.stringify(visibility));
    } catch {
      /* ignore */
    }
  }, [visibility, storageKey]);

  const allColumns = useMemo<ColumnDef<T, unknown>[]>(
    () =>
      selectable
        ? [
            {
              id: "_select",
              enableSorting: false,
              enableHiding: false,
              meta: { className: "w-10", headerClassName: "w-10" },
              header: ({ table }) => (
                <Checkbox
                  aria-label={t("selected", { count: 0 })}
                  checked={table.getIsAllPageRowsSelected() ? true : table.getIsSomePageRowsSelected() ? "indeterminate" : false}
                  onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
                />
              ),
              cell: ({ row }) => <Checkbox aria-label="Select row" checked={row.getIsSelected()} onCheckedChange={(v) => row.toggleSelected(!!v)} onClick={(e) => e.stopPropagation()} />,
            },
            ...columns,
          ]
        : columns,
    [columns, selectable, t],
  );

  const table = useReactTable({
    data,
    columns: allColumns,
    getRowId: (r) => getRowId(r),
    state: { sorting, rowSelection: selection, columnVisibility: visibility },
    onSortingChange: setSorting,
    onRowSelectionChange: setSelection,
    onColumnVisibilityChange: setVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: pageSizes ? getPaginationRowModel() : undefined,
    initialState: { pagination: { pageSize } },
    enableRowSelection: !!selectable,
    autoResetPageIndex: false,
  });

  // Keep the page in range when filters shrink the data.
  const pageCount = table.getPageCount();
  useEffect(() => {
    if (table.getState().pagination.pageIndex >= pageCount && pageCount > 0) table.setPageIndex(pageCount - 1);
  }, [pageCount, table]);

  const selected = table.getSelectedRowModel().rows.map((r) => r.original);
  const rows = table.getRowModel().rows;
  const rowH = density === "compact" ? "h-10" : "h-[52px]";
  const align = (a?: string) => (a === "end" ? "text-end" : a === "center" ? "text-center" : "text-start");

  const onRowKey = (e: React.KeyboardEvent<HTMLTableRowElement>, row: Row<T>) => {
    if (e.key === "Enter" && onRowClick) onRowClick(row.original);
    else if (e.key === " " && selectable) {
      e.preventDefault();
      row.toggleSelected();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const sib = e.key === "ArrowDown" ? e.currentTarget.nextElementSibling : e.currentTarget.previousElementSibling;
      (sib as HTMLElement | null)?.focus();
    }
  };

  const { pageIndex, pageSize: size } = table.getState().pagination;
  const total = table.getPrePaginationRowModel().rows.length;

  return (
    <div className={cn("min-w-0", className)}>
      {toolbar ? <div className="mb-3">{toolbar(table)}</div> : null}
      <div className="relative overflow-hidden rounded-lg border bg-card shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full caption-bottom text-sm">
            <thead className="sticky top-0 z-[2] bg-muted/50 backdrop-blur">
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id} className="border-b">
                  {hg.headers.map((h) => {
                    const meta = h.column.columnDef.meta;
                    const sortable = h.column.getCanSort();
                    const dir = h.column.getIsSorted();
                    return (
                      <th
                        key={h.id}
                        aria-sort={dir === "asc" ? "ascending" : dir === "desc" ? "descending" : undefined}
                        className={cn(
                          "h-10 px-3 text-xs font-semibold whitespace-nowrap text-muted-foreground first:ps-4 last:pe-4",
                          align(meta?.align),
                          meta?.sticky && "sticky start-0 z-[1] bg-muted",
                          meta?.headerClassName,
                        )}
                      >
                        {h.isPlaceholder ? null : sortable ? (
                          <button type="button" onClick={h.column.getToggleSortingHandler()} className={cn("-mx-1 inline-flex items-center gap-1 rounded px-1 py-0.5 hover:text-foreground", meta?.align === "end" && "flex-row-reverse")}>
                            {flexRender(h.column.columnDef.header, h.getContext())}
                            {dir === "asc" ? <ArrowUp className="size-3.5" /> : dir === "desc" ? <ArrowDown className="size-3.5" /> : <ChevronsUpDown className="size-3.5 opacity-40" />}
                          </button>
                        ) : (
                          flexRender(h.column.columnDef.header, h.getContext())
                        )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {loading
                ? Array.from({ length: Math.min(size, 8) }, (_, i) => (
                    <tr key={i} className={cn("border-b last:border-0", rowH)}>
                      {table.getVisibleLeafColumns().map((c, j) => (
                        <td key={c.id} className="px-3 first:ps-4 last:pe-4">
                          <Skeleton className={cn("h-4", j === 0 ? "w-16" : j % 3 === 0 ? "w-24" : "w-full max-w-36")} />
                        </td>
                      ))}
                    </tr>
                  ))
                : rows.map((row) => (
                    <tr
                      key={row.id}
                      tabIndex={onRowClick ? 0 : undefined}
                      onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                      onKeyDown={(e) => onRowKey(e, row)}
                      data-state={row.getIsSelected() ? "selected" : undefined}
                      className={cn(
                        "group border-b transition-colors outline-none last:border-0 hover:bg-muted/50 focus-visible:bg-accent/60 data-[state=selected]:bg-accent/50",
                        onRowClick && "cursor-pointer",
                        rowH,
                        rowClassName?.(row.original),
                      )}
                    >
                      {row.getVisibleCells().map((cell) => {
                        const meta = cell.column.columnDef.meta;
                        return (
                          <td key={cell.id} className={cn("px-3 align-middle first:ps-4 last:pe-4", align(meta?.align), meta?.sticky && "sticky start-0 z-[1] bg-card group-hover:bg-muted", meta?.className)}>
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
        {!loading && rows.length === 0 ? <div className="border-t">{empty}</div> : null}
        {pageSizes && !loading && total > Math.min(...pageSizes) ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-2.5 text-xs text-muted-foreground">
            <span className="tabular-nums">{t("showing", { from: fmt.integer(pageIndex * size + 1), to: fmt.integer(Math.min(total, (pageIndex + 1) * size)), total: fmt.integer(total) })}</span>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline">{t("rowsPerPage")}</span>
                <Select value={String(size)} onValueChange={(v) => table.setPageSize(Number(v))}>
                  <SelectTrigger size="sm" className="h-7 w-[72px] text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {pageSizes.map((p) => (
                      <SelectItem key={p} value={String(p)}>
                        {fmt.integer(p)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <span className="tabular-nums">{t("pageOf", { page: fmt.integer(pageIndex + 1), pages: fmt.integer(Math.max(1, table.getPageCount())) })}</span>
              <div className="flex gap-1">
                <Button size="icon-xs" variant="outline" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} aria-label="Previous page">
                  <ChevronLeft className="rtl:-scale-x-100" />
                </Button>
                <Button size="icon-xs" variant="outline" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} aria-label="Next page">
                  <ChevronRight className="rtl:-scale-x-100" />
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
      <AnimatePresence>
        {selectable && selected.length > 0 && bulkActions ? (
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
            className="fixed inset-x-0 bottom-5 z-40 mx-auto flex w-fit max-w-[calc(100vw-2rem)] items-center gap-3 rounded-xl border bg-foreground px-3 py-2 text-background shadow-lg"
            role="toolbar"
          >
            <span className="ps-1 text-sm font-medium tabular-nums">{t("selected", { count: selected.length })}</span>
            <span className="h-5 w-px bg-background/20" />
            <div className="flex flex-wrap items-center gap-1.5 [&_button]:text-background [&_button:hover]:bg-background/10">{bulkActions(selected, () => setSelection({}))}</div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
