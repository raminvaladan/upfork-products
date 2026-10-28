import type { Metadata } from "next"

import { CashFlowOverview } from "@/features/cash-flow/cash-flow-overview"

export const metadata: Metadata = { title: "Cash flow" }

export default function CashFlowPage() {
  return <CashFlowOverview />
}
