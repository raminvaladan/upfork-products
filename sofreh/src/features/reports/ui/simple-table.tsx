"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { CsvCell, CsvRows } from "./csv";

export type Col<T> = {
  key: string;
  label: string;
  align?: "start" | "end";
  render: (row: T) => ReactNode;
  /** Value for sorting and CSV (numbers sort numerically). */
  value?: (row: T) => CsvCell;
  className?: string;
};

export function tableCsv<T>(cols: Col<T>[], rows: readonly T[], total?: Partial<Record<string, CsvCell>>): CsvRows {
  const out: CsvRows = [cols.map((c) => c.label), ...rows.map((r) => cols.map((c) => (c.value ? c.value(r) : String(c.render(r) ?? ""))))];
  if (total) out.push(cols.map((c) => total[c.key] ?? ""));
  return out;
}

/**
 * A compact, sortable report table: tabular numbers, numbers aligned to the end edge, an optional totals row,
 * and a sticky header when it scrolls.
 */
export function SimpleTable<T>({
  cols,
  rows,
  rowKey,
  total,
  maxHeight,
  caption,
  className,
  initialSort,
  onRowClick,
}: {
  cols: Col<T>[];
  rows: readonly T[];
  rowKey: (row: T) => string;
  total?: Partial<Record<string, ReactNode>>;
  maxHeight?: number;
  caption?: string;
  className?: string;
  initialSort?: { key: string; desc: boolean };
  onRowClick?: (row: T) => void;
}) {
  const [sort, setSort] = useState(initialSort);
  const sorted = useMemo(() => {
    const col = sort && cols.find((c) => c.key === sort.key);
    if (!col?.value) return rows;
    const v = col.value;
    return [...rows].sort((a, b) => {
      const x = v(a);
      const y = v(b);
      const nx = typeof x === "number" ? x : x === "" || x == null ? NaN : Number(x);
      const ny = typeof y === "number" ? y : y === "" || y == null ? NaN : Number(y);
      const r = Number.isFinite(nx) && Number.isFinite(ny) ? nx - ny : String(x ?? "").localeCompare(String(y ?? ""));
      return sort!.desc ? -r : r;
    });
  }, [rows, cols, sort]);
  return (
    <div className={cn("overflow-auto rounded-md border", className)} style={maxHeight ? { maxHeight } : undefined}>
      <table className="w-full min-w-max border-collapse text-[0.8125rem]">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead className="sticky top-0 z-[1] bg-muted/80 backdrop-blur">
          <tr>
            {cols.map((c) => {
              const active = sort?.key === c.key;
              return (
                <th key={c.key} scope="col" className={cn("h-9 px-3 font-medium whitespace-nowrap text-muted-foreground", c.align === "end" ? "text-end" : "text-start")} aria-sort={active ? (sort!.desc ? "descending" : "ascending") : undefined}>
                  {c.value ? (
                    <button type="button" className={cn("inline-flex items-center gap-1 hover:text-foreground", active && "text-foreground")} onClick={() => setSort((s) => ({ key: c.key, desc: s?.key === c.key ? !s.desc : true }))}>
                      {c.label}
                      {active ? sort!.desc ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" /> : null}
                    </button>
                  ) : (
                    c.label
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={rowKey(r)} className={cn("border-t transition-colors hover:bg-muted/40", onRowClick && "cursor-pointer")} onClick={onRowClick ? () => onRowClick(r) : undefined}>
              {cols.map((c) => (
                <td key={c.key} className={cn("h-10 px-3 whitespace-nowrap tabular-nums", c.align === "end" ? "text-end" : "text-start", c.className)}>
                  {c.render(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {total ? (
          <tfoot className="sticky bottom-0 bg-muted/80 font-semibold backdrop-blur">
            <tr className="border-t">
              {cols.map((c) => (
                <td key={c.key} className={cn("h-10 px-3 whitespace-nowrap tabular-nums", c.align === "end" ? "text-end" : "text-start")}>
                  {total[c.key] ?? null}
                </td>
              ))}
            </tr>
          </tfoot>
        ) : null}
      </table>
    </div>
  );
}
