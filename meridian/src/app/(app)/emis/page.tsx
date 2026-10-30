import type { Metadata } from "next"

import { LoansOverview } from "@/features/loans/loans-overview"

export const metadata: Metadata = { title: "Loans & EMIs" }

export default function LoansPage() {
  return <LoansOverview />
}
