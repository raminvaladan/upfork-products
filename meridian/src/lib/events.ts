/**
 * Window events between the shell and page components. The command palette's "Export current table" dispatches
 * EXPORT_TABLE_EVENT with `{ handled: false }`; the first DataTable on the page exports its filtered rows and sets
 * `handled`, so the palette can say when there is nothing to export.
 */
export const EXPORT_TABLE_EVENT = "meridian:export-table"

export type ExportTableDetail = { handled: boolean }
