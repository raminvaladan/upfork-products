"use client"

import { Plus } from "lucide-react"
import * as React from "react"

import { ExportMenu } from "@/components/kit/export-menu"
import { PageHeader } from "@/components/kit/page-header"
import { UpdatedMeta } from "@/components/kit/updated-meta"
import { Button } from "@/components/ui/button"
import { CashActivity } from "@/features/cash-flow/activity"
import { CashFlowChart, CashFlowKpis, ThisMonthCard } from "@/features/cash-flow/cash-flow-charts"
import { UpcomingBills } from "@/features/bills/upcoming-bills"
import { SavingsGoal, TopFlowSources } from "@/features/cash-flow/goal-sources-bills"
import { AddTransactionSheet } from "@/features/transactions/add-transaction-sheet"
import { useWorkspace } from "@/hooks/use-workspace"
import { periodPhrase } from "@/lib/period"
import { useCashFlow, useCashTotals, useProfitSummary, useTopFlowSources } from "@/lib/queries/cash"

/** Cash flow (§12.2): money in and out across every account of the selected entity. */
export function CashFlowOverview() {
  const { period, range } = useWorkspace()
  const [adding, setAdding] = React.useState(false)
  const cash = useCashTotals()
  const profit = useProfitSummary()
  const months = useCashFlow("month", 12)
  const sources = useTopFlowSources()

  const csv = () => {
    if (!cash.data || !months.data || !sources.data || !profit.data) return null
    return {
      title: "Cash flow",
      header: ["Section", "Item", "Inflow", "Outflow", "Net"],
      rows: [
        ["Period", periodPhrase(period, range), cash.data.current.income, cash.data.current.expense, cash.data.current.net],
        ["Runway (months)", "At current spend", profit.data.runway.months ?? "", profit.data.runway.burn, ""],
        ...months.data.map((month) => ["Month", month.label, month.inflow, month.outflow, month.net]),
        ...sources.data.map((entry) => ["Source", entry.name, entry.signed > 0 ? entry.amount : "", entry.signed < 0 ? entry.amount : "", entry.signed]),
      ],
    }
  }

  return (
    <div className="flex flex-col gap-4 xl:gap-5">
      <PageHeader
        title="Cash flow"
        description="Inflows and outflows across all accounts."
        meta={<UpdatedMeta />}
        actions={
          <>
            <ExportMenu csv={csv} />
            <Button onClick={() => setAdding(true)}>
              <Plus strokeWidth={1.75} />
              Add transaction
            </Button>
          </>
        }
        className="mb-1"
      />
      <CashFlowKpis />
      <div className="grid gap-4 xl:grid-cols-12 xl:gap-5">
        <CashFlowChart className="xl:col-span-8" />
        <ThisMonthCard className="grid gap-4 sm:grid-cols-2 xl:col-span-4 xl:flex xl:flex-col xl:gap-5" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-5">
        <SavingsGoal />
        <TopFlowSources />
        <UpcomingBills className="md:col-span-2 xl:col-span-1" />
      </div>
      <CashActivity />
      <AddTransactionSheet open={adding} onOpenChange={setAdding} />
    </div>
  )
}
