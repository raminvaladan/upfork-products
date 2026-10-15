"use client";

import type { Table } from "@tanstack/react-table";
import { Columns3, Download, Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** The page search box. `/` focuses it (data-page-search). */
export function SearchInput({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <div className={cn("relative w-full sm:w-72", className)}>
      <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input data-page-search value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="h-9 ps-9 pe-8" aria-label={placeholder} />
      {value ? (
        <button type="button" onClick={() => onChange("")} className="absolute end-2 top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:text-foreground" aria-label="Clear">
          <X className="size-3.5" />
        </button>
      ) : (
        <kbd className="pointer-events-none absolute end-2.5 top-1/2 hidden -translate-y-1/2 rounded border bg-muted px-1.5 text-[10px] text-muted-foreground sm:block">/</kbd>
      )}
    </div>
  );
}

export function ColumnsMenu<T>({ table }: { table: Table<T> }) {
  const t = useTranslations("common.actions");
  const cols = table.getAllLeafColumns().filter((c) => c.getCanHide());
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          <Columns3 />
          <span className="hidden sm:inline">{t("columns")}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel className="text-xs text-muted-foreground">{t("columns")}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {cols.map((c) => (
          <DropdownMenuCheckboxItem key={c.id} checked={c.getIsVisible()} onCheckedChange={(v) => c.toggleVisibility(!!v)} onSelect={(e) => e.preventDefault()}>
            {c.columnDef.meta?.label ?? c.id}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** CSV of what the table shows (visible columns, current sort and filters, every page). */
export function exportCsv<T>(table: Table<T>, name: string) {
  const cols = table.getVisibleLeafColumns().filter((c) => c.id !== "_select" && c.columnDef.meta?.label);
  const esc = (v: unknown) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [cols.map((c) => esc(c.columnDef.meta?.label)).join(",")];
  for (const row of table.getPrePaginationRowModel().rows) {
    lines.push(cols.map((c) => esc(c.columnDef.meta?.csv ? c.columnDef.meta.csv(row.original) : row.getValue(c.id))).join(","));
  }
  const blob = new Blob(["﻿" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${name}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function ExportButton<T>({ table, name }: { table: Table<T>; name: string }) {
  const t = useTranslations("common.actions");
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => {
        exportCsv(table, name);
        toast.success(`${name}.csv`);
      }}
    >
      <Download />
      <span className="hidden sm:inline">{t("exportCsv")}</span>
    </Button>
  );
}
