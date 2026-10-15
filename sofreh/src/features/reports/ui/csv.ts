/** CSV download for report tables and dashboard cards (UTF-8 with BOM so spreadsheets read Persian). */
export type CsvCell = string | number | null | undefined;
export type CsvRows = CsvCell[][];

const esc = (v: CsvCell) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const toCsv = (rows: CsvRows) => rows.map((r) => r.map(esc).join(",")).join("\n");

export function downloadCsv(name: string, rows: CsvRows) {
  const blob = new Blob(["﻿" + toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${name.replace(/[^\p{L}\p{N}_-]+/gu, "-").replace(/-+$/, "")}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Money minor units → plain decimal for spreadsheets (no symbol, no grouping). */
export const csvMoney = (minor: number, decimals = 2) => (minor / 10 ** decimals).toFixed(decimals);
