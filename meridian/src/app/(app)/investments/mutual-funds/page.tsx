import type { Metadata } from "next"

import { FundsOverview } from "@/features/investments/funds-overview"

export const metadata: Metadata = { title: "Mutual funds" }

export default function MutualFundsPage() {
  return <FundsOverview />
}
