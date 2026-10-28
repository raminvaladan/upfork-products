import type { Metadata } from "next"

import { TransactionsOverview } from "@/features/transactions/transactions-overview"

export const metadata: Metadata = { title: "Transactions" }

export default function TransactionsPage() {
  return <TransactionsOverview />
}
