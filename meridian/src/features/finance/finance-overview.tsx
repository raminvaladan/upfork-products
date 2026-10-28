"use client"

import { Plus } from "lucide-react"
import * as React from "react"

import { ExportMenu } from "@/components/kit/export-menu"
import { PageHeader } from "@/components/kit/page-header"
import { UpdatedMeta } from "@/components/kit/updated-meta"
import { Button } from "@/components/ui/button"
import { FinanceInsights, FinanceKpis } from "@/features/finance/finance-kpis"
import { PaymentChannels, TopCounterparties } from "@/features/finance/payments"
import { RevenueReport, TopRevenueSources } from "@/features/finance/revenue-report"
import { TeamAccess } from "@/features/finance/team-access"
import { AddTransactionSheet } from "@/features/transactions/add-transaction-sheet"
import { useWorkspace } from "@/hooks/use-workspace"
import { periodPhrase } from "@/lib/period"
import { useCashTotals, useProcessing, useRevenueStreams } from "@/lib/queries/cash"
import { useComparisonLabel } from "@/lib/queries/client"

/** Finance overview (§12.1): company-wide performance for the global period, entity and currency. */
export function FinanceOverview() {
  const { period, range } = useWorkspace()
  const [adding, setAdding] = React.useState(false)
  const versus = useComparisonLabel()
  const cash = useCashTotals()
  const processing = useProcessing()
  const streams = useRevenueStreams("ytd")
  const phrase = periodPhrase(period, range)

  const csv = () => {
    if (!cash.data || !processing.data || !streams.data) return null
    const { current, previous } = cash.data
    return {
      title: "Finance overview",
      header: ["Section", "Measure", "Value", `Compared (${versus.replace(/^vs /, "")})`],
      rows: [
        ["Period", phrase, "", ""],
        ["Cash", "Revenue", current.income, previous.income],
        ["Cash", "Expenses", current.expense, previous.expense],
        ["Cash", "Net profit", current.net, previous.net],
        ["Payments", "Payments processed", processing.data.total, ""],
        ["Payments", "Payment volume", processing.data.volume, ""],
        ...processing.data.channels.map((channel) => ["Payments", `Channel: ${channel.key}`, channel.count, channel.previous]),
        ...streams.data.map((month) => ["Revenue by stream", month.label, month.total, ""]),
      ],
    }
  }

  return (
    <div className="flex flex-col gap-4 xl:gap-5">
      <PageHeader
        title="Finance overview"
        description={`Company-wide performance for ${phrase}.`}
        meta={<UpdatedMeta />}
        actions={
          <>
            <ExportMenu csv={csv} />
            <Button onClick={() => setAdding(true)}>
              <Plus strokeWidth={1.75} />
              New transaction
            </Button>
          </>
        }
        className="mb-1"
      />
      <FinanceInsights />
      <FinanceKpis />
      <RevenueReport />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-5">
        <PaymentChannels />
        <TopRevenueSources />
        <TopCounterparties className="md:col-span-2 xl:col-span-1" />
      </div>
      <TeamAccess />
      <AddTransactionSheet open={adding} onOpenChange={setAdding} />
    </div>
  )
}
