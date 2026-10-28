import type { Metadata } from "next"

import { BudgetOverview } from "@/features/budget/budget-overview"

export const metadata: Metadata = { title: "Budget" }

export default function BudgetPage() {
  return <BudgetOverview />
}
