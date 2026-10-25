import type { Metadata } from "next"
import { DataGate } from "@/components/system/data-gate"
import { PageSkeleton } from "@/components/system/states"
import { StockLedgerView } from "@/features/inventory/stock-ledger-view"

export const metadata: Metadata = { title: "Stock ledger" }

export default function Page() {
  return (
    <DataGate fallback={<PageSkeleton variant="table" />}>
      <StockLedgerView />
    </DataGate>
  )
}
